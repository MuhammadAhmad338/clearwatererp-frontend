import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "./api";
import type { AdminProfile, AdminTenant, AdminTenantUser, PagedResult } from "./types";

// Separate from the company session: an admin token only works on /api/admin/*.
// Keep in sync with proxy.ts.
export const ADMIN_SESSION_COOKIE = "cw_admin_session";
const ADMIN_PROFILE_COOKIE = "cw_admin_profile";

const cookieOptions = (expiresAt: string) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  expires: new Date(expiresAt),
});

export async function setAdminSession(token: string, expiresAt: string, admin: AdminProfile) {
  const jar = await cookies();
  jar.set(ADMIN_SESSION_COOKIE, token, cookieOptions(expiresAt));
  // The API has no admin "me" endpoint, so remember who signed in for the header.
  jar.set(ADMIN_PROFILE_COOKIE, JSON.stringify({ fullName: admin.fullName, email: admin.email }), cookieOptions(expiresAt));
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(ADMIN_SESSION_COOKIE);
  jar.delete(ADMIN_PROFILE_COOKIE);
}

export async function getAdminProfile(): Promise<{ fullName: string; email: string } | null> {
  const raw = (await cookies()).get(ADMIN_PROFILE_COOKIE)?.value;
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Calls an admin endpoint with the admin token. Missing token -> /admin/login;
 * rejected token -> /admin/logout (clears cookies). Other errors are thrown as ApiError.
 */
export async function adminFetch<T>(path: string, options: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {}) {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) redirect("/admin/login");

  try {
    return await apiFetch<T>(path, { ...options, token });
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403) && !err.code) {
      redirect("/admin/logout?reason=expired");
    }
    throw err;
  }
}

export type TenantQuery = { search?: string; status?: string; expiring?: boolean; page?: number };

export const listTenants = cache(async (q: TenantQuery) => {
  const params = new URLSearchParams({ page: String(q.page ?? 1), pageSize: "25" });
  if (q.search) params.set("search", q.search);
  if (q.status) params.set("status", q.status);
  if (q.expiring) params.set("expiringWithinDays", "7");
  return adminFetch<PagedResult<AdminTenant>>(`/api/admin/tenants?${params}`);
});

export const getTenant = cache((id: string) => adminFetch<AdminTenant>(`/api/admin/tenants/${encodeURIComponent(id)}`));

export const getTenantUsers = cache((id: string) =>
  adminFetch<AdminTenantUser[]>(`/api/admin/tenants/${encodeURIComponent(id)}/users`),
);
