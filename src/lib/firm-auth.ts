import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { queryDb } from "@/lib/db";

export const FIRM_SESSION_COOKIE = "ip_firm_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const IP_WINDOW_MINUTES = 15;
const MAX_IP_ATTEMPTS = 30;

export type FirmSession = {
  firmUserId: string;
  companyId: string;
  username: string;
  firmName: string;
  slug: string;
  mustChangePassword: boolean;
};

export function generateTemporaryPassword(length = 20): string {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.randomBytes(length);
  let password = "";
  for (let i = 0; i < length; i++) {
    password += alphabet[bytes[i] % alphabet.length];
  }
  return password;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function getClientIpHash(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return hashToken(`ip:${ip}`);
}

export async function createFirmSession(input: {
  firmUserId: string;
  companyId: string;
  mustChangePassword: boolean;
}): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await queryDb(
    `insert into public.prop_firm_sessions
       (firm_user_id, company_id, token_hash, must_change_password, expires_at)
     values ($1, $2, $3, $4, $5)`,
    [
      input.firmUserId,
      input.companyId,
      tokenHash,
      input.mustChangePassword,
      expiresAt.toISOString(),
    ]
  );

  const cookieStore = await cookies();
  cookieStore.set(FIRM_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/propfirm",
    expires: expiresAt,
  });
}

export async function getFirmSession(): Promise<FirmSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(FIRM_SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await queryDb<{
    firm_user_id: string;
    company_id: string;
    username: string;
    firm_name: string;
    slug: string;
    must_change_password: boolean;
    session_id: string;
  }>(
    `select
       s.id as session_id,
       s.firm_user_id,
       s.company_id,
       u.username,
       c.name as firm_name,
       c.slug,
       s.must_change_password
     from public.prop_firm_sessions s
     join public.prop_firm_users u on u.id = s.firm_user_id and u.active = true
     join public.companies c on c.id = s.company_id
     where s.token_hash = $1 and s.expires_at > now()
     limit 1`,
    [hashToken(token)]
  );

  const row = rows[0];
  if (!row) return null;

  // Best-effort activity timestamp; never blocks authentication.
  await queryDb(
    `update public.prop_firm_sessions set last_seen_at = now() where id = $1`,
    [row.session_id]
  ).catch(() => {});

  return {
    firmUserId: row.firm_user_id,
    companyId: row.company_id,
    username: row.username,
    firmName: row.firm_name,
    slug: row.slug,
    mustChangePassword: row.must_change_password,
  };
}

export async function requireFirmSession(): Promise<FirmSession> {
  const session = await getFirmSession();
  if (!session) redirect("/propfirm/login");
  return session;
}

export async function requireFirmDashboardSession(): Promise<FirmSession> {
  const session = await requireFirmSession();
  if (session.mustChangePassword) redirect("/propfirm/change-password");
  return session;
}

export async function destroyFirmSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(FIRM_SESSION_COOKIE)?.value;
  if (token) {
    await queryDb(`delete from public.prop_firm_sessions where token_hash = $1`, [
      hashToken(token),
    ]);
  }
  cookieStore.delete({
    name: FIRM_SESSION_COOKIE,
    path: "/propfirm",
  });
}

export async function recordLoginAttempt(input: {
  username: string;
  ipHash: string;
  succeeded: boolean;
}): Promise<void> {
  await queryDb(
    `insert into public.prop_firm_login_attempts (username, ip_hash, succeeded)
     values ($1, $2, $3)`,
    [input.username.toLowerCase(), input.ipHash, input.succeeded]
  );
}

export async function isRateLimited(input: {
  username: string;
  ipHash: string;
}): Promise<boolean> {
  const rows = await queryDb<{ attempts: number }>(
    `select count(*)::int as attempts
     from public.prop_firm_login_attempts
     where succeeded = false
       and created_at > now() - ($3::int * interval '1 minute')
       and (username = $1 or ip_hash = $2)`,
    [input.username.toLowerCase(), input.ipHash, IP_WINDOW_MINUTES]
  );
  return (rows[0]?.attempts ?? 0) >= MAX_IP_ATTEMPTS;
}

export async function getLockedUntil(username: string): Promise<Date | null> {
  const rows = await queryDb<{ locked_until: string | null }>(
    `select locked_until::text
     from public.prop_firm_users
     where username = $1
     limit 1`,
    [username.toLowerCase()]
  );
  const value = rows[0]?.locked_until;
  return value ? new Date(value) : null;
}

export async function handleFailedLogin(
  firmUserId: string,
  username: string,
  ipHash: string
): Promise<void> {
  await recordLoginAttempt({ username, ipHash, succeeded: false });
  await queryDb(
    `update public.prop_firm_users
     set failed_login_count = failed_login_count + 1,
         locked_until = case
           when failed_login_count + 1 >= $2
             then now() + ($3::int * interval '1 minute')
           else null
         end,
         updated_at = now()
     where id = $1`,
    [firmUserId, MAX_FAILED_ATTEMPTS, LOCKOUT_MINUTES]
  );
}

export async function clearFailedLogins(firmUserId: string): Promise<void> {
  await queryDb(
    `update public.prop_firm_users
     set failed_login_count = 0, locked_until = null, last_login_at = now(),
         updated_at = now()
     where id = $1`,
    [firmUserId]
  );
}
