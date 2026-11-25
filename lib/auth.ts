import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "./api";
import { getSessionToken } from "./session";
import type { Me } from "./types";

/**
 * Data Access Layer: the signed-in user, their company and permissions.
 * Deduplicated per request. Reads cookies, so callers must sit inside <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<Me> => {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  try {
    return await apiFetch<Me>("/api/auth/me", { token });
  } catch (err) {
    // Expired / revoked token: the logout route clears the cookie, then sends to /login.
    if (err instanceof ApiError && err.status === 401) redirect("/logout?reason=expired");
    throw err;
  }
});

export function hasPermission(user: Me, permission: string) {
  return user.permissions.includes(permission);
}
