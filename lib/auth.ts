import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "./api";
import { getSessionToken } from "./session";
import type { Me, PublicConfig, Subscription } from "./types";

/**
 * Data Access Layer: the signed-in user, their company, permissions and subscription.
 * Deduplicated per request. Reads cookies, so callers must sit inside <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<Me> => {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  try {
    return await apiFetch<Me>("/api/auth/me", { token });
  } catch (err) {
    // Expired / revoked token or deactivated company: the logout route clears the cookie.
    if (err instanceof ApiError && err.status === 401) redirect("/logout?reason=expired");
    throw err;
  }
});

/** The user for pages inside the app. Sends users with a temporary password to set a new one first. */
export async function getAppUser(): Promise<Me> {
  const user = await getCurrentUser();
  if (user.mustChangePassword) redirect("/change-password");
  return user;
}

export const getSubscription = cache(async (): Promise<Subscription> => {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  return apiFetch<Subscription>("/api/tenant/subscription", { token });
});

/** Public settings: whether self sign-up is on and how to reach support. Read per request. */
export const getPublicConfig = cache(async (): Promise<PublicConfig> => {
  try {
    return await apiFetch<PublicConfig>("/api/public/config");
  } catch {
    // API unreachable: fail closed (no sign-up) rather than break the page.
    return { registrationEnabled: false, supportWhatsApp: null, supportEmail: null };
  }
});

export function hasPermission(user: Me, permission: string) {
  return user.permissions.includes(permission);
}
