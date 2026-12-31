import "server-only";
import { cookies } from "next/headers";
import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { getFirmSession } from "@/lib/firm-auth";
import { getOrCreateUserProfile } from "@/lib/reviews-queries";

export type ReviewsSession =
  | {
      authorized: true;
      googleSub: string;
      profileId: string;
      email: string;
      name: string | null;
    }
  | {
      authorized: false;
    };

/**
 * Resolve the signed-in trader from server-side cookies and ensure a trader
 * profile exists for the stable Google identity. Never trust client-supplied IDs.
 */
export async function getReviewsSession(): Promise<ReviewsSession> {
  const backendUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!backendUrl || !publishableKey) {
    return { authorized: false };
  }

  try {
    const cookieStore = await cookies();
    const auth = createServerAuth({
      baseUrl: `${backendUrl}/auth`,
      publishableKey,
      cookies: cookieStore,
    });

    const { data } = await auth.getUser();
    const user = data?.user;
    if (!user?.id) {
      return { authorized: false };
    }

    const email = user.email ?? "";
    if (!email) {
      return { authorized: false };
    }

    const profile = await getOrCreateUserProfile({
      googleSub: user.id,
      email,
      name: user.name ?? null,
    });

    return {
      authorized: true,
      googleSub: user.id,
      profileId: profile.id,
      email,
      name: user.name ?? null,
    };
  } catch {
    return { authorized: false };
  }
}

/**
 * Resolve a signed-in prop firm account (without redirecting) for official
 * firm responses on public review threads.
 */
export async function getFirmReviewerSession(): Promise<{
  firmUserId: string;
  companyId: string;
} | null> {
  const session = await getFirmSession();
  if (!session || session.mustChangePassword) return null;
  return {
    firmUserId: session.firmUserId,
    companyId: session.companyId,
  };
}
