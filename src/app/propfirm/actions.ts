"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearFailedLogins,
  createFirmSession,
  destroyFirmSession,
  FIRM_SESSION_COOKIE,
  getClientIpHash,
  getFirmSession,
  getLockedUntil,
  handleFailedLogin,
  hashPassword,
  hashToken,
  isRateLimited,
  recordLoginAttempt,
  verifyPassword,
} from "@/lib/firm-auth";
import { queryDb } from "@/lib/db";

const DUMMY_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5j8mJ4W8V9m3BZz5kR0sJ0p5O1G2yK";

export type AuthFormState = { error: string | null };

function cleanString(value: FormDataEntryValue | null, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function isStrongPassword(password: string): boolean {
  return (
    password.length >= 10 &&
    password.length <= 128 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

export async function firmLoginAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const username = cleanString(formData.get("username"), 60).toLowerCase();
  const password = cleanString(formData.get("password"), 200);
  const ipHash = await getClientIpHash();

  if (!username || !password) {
    return { error: "Enter your username and password." };
  }

  if (await isRateLimited({ username, ipHash })) {
    return { error: "Too many attempts. Please try again later." };
  }

  const lockedUntil = await getLockedUntil(username);
  if (lockedUntil && lockedUntil.getTime() > Date.now()) {
    return { error: "Account temporarily locked. Please try again later." };
  }

  const rows = await queryDb<{
    id: string;
    company_id: string;
    password_hash: string;
    active: boolean;
    must_change_password: boolean;
    locked_until: string | null;
    company_status: string;
  }>(
    `select u.id, u.company_id, u.password_hash, u.active,
            u.must_change_password, u.locked_until::text,
            c.company_status
     from public.prop_firm_users u
     join public.companies c on c.id = u.company_id
     where u.username = $1
     limit 1`,
    [username]
  );

  const user = rows[0];
  const valid =
    user && user.active && user.company_status === "Active"
      ? await verifyPassword(password, user.password_hash)
      : (await verifyPassword(password, DUMMY_HASH), false);

  if (!user || !valid) {
    if (user && user.active) {
      await handleFailedLogin(user.id, username, ipHash);
    } else {
      await recordLoginAttempt({ username, ipHash, succeeded: false });
    }
    return { error: "Invalid username or password." };
  }

  await clearFailedLogins(user.id);
  await recordLoginAttempt({ username, ipHash, succeeded: true });
  await createFirmSession({
    firmUserId: user.id,
    companyId: user.company_id,
    mustChangePassword: user.must_change_password,
  });

  redirect(
    user.must_change_password
      ? "/propfirm/change-password"
      : "/propfirm/dashboard"
  );
}

export async function firmChangePasswordAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const session = await getFirmSession();
  if (!session) redirect("/propfirm/login");

  const currentPassword = cleanString(formData.get("current_password"), 200);
  const newPassword = cleanString(formData.get("new_password"), 200);
  const confirmPassword = cleanString(formData.get("confirm_password"), 200);

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { error: "Complete all password fields." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "New passwords do not match." };
  }
  if (!isStrongPassword(newPassword)) {
    return {
      error:
        "Use at least 10 characters with uppercase, lowercase, a number and a symbol.",
    };
  }

  const rows = await queryDb<{ password_hash: string }>(
    `select password_hash from public.prop_firm_users where id = $1`,
    [session.firmUserId]
  );
  const hash = rows[0]?.password_hash;
  if (!hash || !(await verifyPassword(currentPassword, hash))) {
    return { error: "Current password is incorrect." };
  }
  if (await verifyPassword(newPassword, hash)) {
    return { error: "Choose a different password from your current one." };
  }

  const newHash = await hashPassword(newPassword);
  const cookieStore = await cookies();
  const currentToken = cookieStore.get(FIRM_SESSION_COOKIE)?.value;
  const currentTokenHash = currentToken ? hashToken(currentToken) : null;

  await queryDb(
    `update public.prop_firm_users
     set password_hash = $1, must_change_password = false,
         password_changed_at = now(), failed_login_count = 0,
         locked_until = null, updated_at = now()
     where id = $2`,
    [newHash, session.firmUserId]
  );

  // Invalidate all other sessions for this firm account.
  await queryDb(
    `delete from public.prop_firm_sessions
     where firm_user_id = $1 and ($2::text is null or token_hash <> $2)`,
    [session.firmUserId, currentTokenHash]
  );
  if (currentTokenHash) {
    await queryDb(
      `update public.prop_firm_sessions
       set must_change_password = false where token_hash = $1`,
      [currentTokenHash]
    );
  }

  await queryDb(
    `insert into public.firm_audit_logs
       (company_id, actor_type, actor_label, action, entity_type, entity_id, status)
     values ($1, 'firm_admin', $2, 'password_change', 'prop_firm_user', $3, 'Recorded')`,
    [session.companyId, session.username, session.firmUserId]
  );

  // Randomise the session token after a password change as a session-fixation safeguard.
  await destroyFirmSession();
  await createFirmSession({
    firmUserId: session.firmUserId,
    companyId: session.companyId,
    mustChangePassword: false,
  });

  redirect("/propfirm/dashboard");
}

export async function firmLogoutAction(): Promise<void> {
  await destroyFirmSession();
  redirect("/propfirm/login");
}
