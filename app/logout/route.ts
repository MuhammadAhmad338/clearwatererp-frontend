import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Clears the session cookie and sends the user to /login.
 * Used when the API rejects the token (expired/revoked), since Server Components can't
 * modify cookies themselves.
 */
export function GET(request: NextRequest) {
  const url = new URL("/login", request.url);
  if (request.nextUrl.searchParams.get("reason") === "expired") url.searchParams.set("reason", "expired");
  const res = NextResponse.redirect(url);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
