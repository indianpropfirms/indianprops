import "server-only";
import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { queryDb } from "@/lib/db";

export type AdminSessionResult =
  | {
      authorized: true;
      user: { id: string; email: string; name?: string | null };
      role: string;
    }
  | {
      authorized: false;
      reason: "unauthenticated" | "forbidden" | "not_configured";
      user: { id: string; email?: string | null; name?: string | null } | null;
    };

export async function getAdminSession(): Promise<AdminSessionResult> {
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!backendUrl || !publishableKey) {
    return { authorized: false, reason: "not_configured", user: null };
  }

  const cookieStore = await cookies();
  const auth = createServerAuth({
    baseUrl: `${backendUrl}/auth`,
    publishableKey,
    cookies: cookieStore,
  });

  const { data } = await auth.getUser();
  const user = data?.user;
  if (!user) {
    return { authorized: false, reason: "unauthenticated", user: null };
  }

  const email = user.email?.trim().toLowerCase() ?? "";
  if (!email) {
    return {
      authorized: false,
      reason: "forbidden",
      user: { id: user.id, email: user.email, name: user.name },
    };
  }

  const envAdmins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (envAdmins.includes(email)) {
    return {
      authorized: true,
      user: { id: user.id, email, name: user.name },
      role: "admin",
    };
  }

  const rows = await queryDb<{ role: string }>(
    `select role
     from public.admin_users
     where active = true and (lower(email) = $1 or user_id = $2)
     limit 1`,
    [email, user.id]
  );

  if (rows.length === 0) {
    return {
      authorized: false,
      reason: "forbidden",
      user: { id: user.id, email, name: user.name },
    };
  }

  return {
    authorized: true,
    user: { id: user.id, email, name: user.name },
    role: rows[0].role,
  };
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.authorized) {
    throw new Error(
      session.reason === "unauthenticated"
        ? "Authentication required."
        : "Administrator access required."
    );
  }
  return session;
}
