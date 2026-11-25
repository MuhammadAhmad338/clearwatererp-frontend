import "server-only";

const API_URL = (process.env.API_URL ?? "http://localhost:5089").replace(/\/$/, "");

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

export async function apiFetch<T>(path: string, { method = "GET", body, token }: ApiOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(503, "Can't reach the ClearwaterERP server. Please try again in a moment.");
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const fieldErrors: Record<string, string[]> = {};
    if (data?.errors && typeof data.errors === "object") {
      for (const [key, messages] of Object.entries(data.errors as Record<string, string[]>)) {
        // "Email" -> "email", "CompanyName" -> "companyName"
        const field = key.charAt(0).toLowerCase() + key.slice(1);
        fieldErrors[field] = messages;
      }
    }
    const message =
      Object.keys(fieldErrors).length > 0
        ? "Please fix the highlighted fields."
        : (data?.title ?? data?.detail ?? `Request failed (${res.status}).`);
    throw new ApiError(res.status, message, fieldErrors, typeof data?.code === "string" ? data.code : undefined);
  }

  return data as T;
}
