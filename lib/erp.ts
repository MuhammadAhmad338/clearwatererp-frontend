import "server-only";
import { notFound, redirect } from "next/navigation";
import { apiFetch, ApiError, ErrorCode } from "./api";
import { getSessionToken } from "./session";
import type { PartyKind } from "./types";

type Method = "GET" | "POST" | "PUT" | "DELETE";

/**
 * Calls a company endpoint with the signed-in user's token.
 * - no session / rejected token  -> sign-in (cookie cleared)
 * - password change pending      -> /change-password
 * Everything else is thrown as ApiError for the caller (page or action) to handle.
 */
export async function erpFetch<T>(path: string, options: { method?: Method; body?: unknown } = {}): Promise<T> {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  try {
    return await apiFetch<T>(path, { ...options, token });
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401) redirect("/logout?reason=expired");
      if (err.code === ErrorCode.PasswordChangeRequired) redirect("/change-password");
    }
    throw err;
  }
}

/** For page loads of a single record: 404 (or a malformed id) renders the not-found page. */
export async function erpGetOr404<T>(path: string): Promise<T> {
  try {
    return await erpFetch<T>(path);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  }
}

/** Builds "?a=1&b=x", skipping empty values. Arrays repeat the key (?kind=A&kind=B). */
export function qs(params: Record<string, string | number | boolean | readonly string[] | null | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) {
      for (const item of v) if (item) q.append(k, item);
      continue;
    }
    if (v === undefined || v === null || v === "" || v === false) continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export function isPartyKind(v: unknown): v is PartyKind {
  return v === "customers" || v === "suppliers";
}
