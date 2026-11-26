// Helpers for reading Next.js `searchParams` safely in pages.

export type SearchParams = Record<string, string | string[] | undefined>;

export function param(sp: SearchParams, key: string): string {
  const v = sp[key];
  return ((Array.isArray(v) ? v[0] : v) ?? "").trim();
}

export function pageParam(sp: SearchParams): number {
  return Math.max(1, Number(param(sp, "page")) || 1);
}

/** A "yyyy-MM-dd" date or "" (rejects anything else so it isn't sent to the API). */
export function dateParam(sp: SearchParams, key: string): string {
  const v = param(sp, key);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
}

/** One of the allowed values or "". */
export function oneOf<T extends string>(sp: SearchParams, key: string, allowed: readonly T[]): T | "" {
  const v = param(sp, key);
  return (allowed as readonly string[]).includes(v) ? (v as T) : "";
}

/** Rebuilds a URL for `path` from the current params plus overrides ("" removes a key). */
export function hrefWith(path: string, sp: SearchParams, overrides: Record<string, string>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) q.set(k, value);
  }
  for (const [k, v] of Object.entries(overrides)) {
    if (v) q.set(k, v);
    else q.delete(k);
  }
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
