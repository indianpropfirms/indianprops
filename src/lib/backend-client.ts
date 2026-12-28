import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

/**
 * Browser-side Amplify Gen 3 backend client.
 * The backend URL and publishable key are inlined at build time via next.config.ts.
 * Call only from client components, effects, or event handlers (never while rendering on the server).
 */
export function getBackend() {
  if (!client) {
    const url = process.env.AMPLIFY_BACKEND_URL ?? "";
    const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "";
    if (!url || !publishableKey) {
      throw new Error("Amplify backend is not configured for this build.");
    }
    client = createClient(url, publishableKey, {
      auth: { sessionStore: "cookie" },
    });
  }
  return client;
}
