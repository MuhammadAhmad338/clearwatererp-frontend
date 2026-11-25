import "server-only";
import { cookies } from "next/headers";

// Keep in sync with proxy.ts (which can't import server-only modules).
export const SESSION_COOKIE = "cw_session";

/** Stores the API's JWT in an httpOnly cookie so browser JS never sees it. */
export async function setSession(token: string, expiresAt: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
