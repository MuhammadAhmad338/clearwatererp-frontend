import "server-only";
import axios, { type AxiosError } from "axios";

/**
 * Axios client for the ClearwaterERP .NET API. Server-side only: it runs in server components
 * and server actions, so the API needs no CORS and tokens never reach the browser.
 */
export const api = axios.create({
  baseURL: (process.env.API_URL ?? "http://localhost:5089").replace(/\/$/, ""),
  timeout: 15_000,
  headers: { Accept: "application/json" },
});

/** Error thrown for any non-2xx API response, parsed from RFC 7807 ProblemDetails. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Field errors from ValidationProblemDetails, keyed by camelCase field name. */
    public fieldErrors: Record<string, string[]> = {},
    /** Machine-readable reason from the API, e.g. "subscription_expired". */
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
};

/** `code` values the API returns in ProblemDetails. */
export const ErrorCode = {
  RegistrationDisabled: "registration_disabled",
  PasswordChangeRequired: "password_change_required",
  SubscriptionExpired: "subscription_expired",
  PlanLimitReached: "plan_limit_reached",
} as const;

type ProblemDetails = { title?: string; detail?: string; code?: unknown; errors?: Record<string, string[]> };

/**
 * Maps ASP.NET validation errors onto our camelCase field names and replaces model-binding
 * internals with plain messages:
 *   "Email"                -> email
 *   "Lines[0].Quantity"    -> lines[0].Quantity      (shown as "Line 1: ...")
 *   "$.supplierId" (JSON value couldn't be converted) -> supplierId: "This value isn't valid."
 *   "request" ("The request field is required.")     -> dropped; it only accompanies the above
 */
function normalizeFieldErrors(errors: Record<string, string[]> | undefined): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!errors || typeof errors !== "object") return out;
  for (const [rawKey, messages] of Object.entries(errors)) {
    if (rawKey === "request" || rawKey === "") continue;
    if (rawKey.startsWith("$.")) {
      const key = rawKey.slice(2);
      out[key.charAt(0).toLowerCase() + key.slice(1)] = ["This value isn't valid."];
      continue;
    }
    out[rawKey.charAt(0).toLowerCase() + rawKey.slice(1)] = messages;
  }
  // Nothing usable left (only binding noise): report the request as invalid in general.
  if (Object.keys(out).length === 0 && Object.keys(errors).length > 0) out.$ = ["Some of the information sent wasn't valid."];
  return out;
}

/** Turns an axios failure into an ApiError the forms and pages understand. */
function toApiError(err: AxiosError<ProblemDetails>): ApiError {
  if (!err.response) {
    return err.code === "ECONNABORTED" || err.code === "ETIMEDOUT"
      ? new ApiError(504, "The ClearwaterERP server took too long to respond. Please try again.")
      : new ApiError(503, "Can't reach the ClearwaterERP server. Please try again in a moment.");
  }

  const { status, data } = err.response;
  const fieldErrors = normalizeFieldErrors(data?.errors);
  const message =
    Object.keys(fieldErrors).length > 0
      ? "Please fix the highlighted fields."
      : (data?.title ?? data?.detail ?? `Request failed (${status}).`);
  return new ApiError(status, message, fieldErrors, typeof data?.code === "string" ? data.code : undefined);
}

/**
 * Calls the API and returns the response body (undefined for 204 No Content).
 * Throws ApiError for error responses, timeouts and connection failures.
 */
export async function apiFetch<T>(path: string, { method = "GET", body, token }: ApiOptions = {}): Promise<T> {
  try {
    const res = await api.request<T>({
      url: path,
      method,
      data: body,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return (res.status === 204 ? undefined : res.data) as T;
  } catch (err) {
    if (axios.isAxiosError<ProblemDetails>(err)) throw toApiError(err);
    throw err;
  }
}
