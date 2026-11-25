import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin";

/** Clears the admin cookies (used when the API rejects the admin token) and goes to the admin login. */
export function GET(request: NextRequest) {
  const url = new URL("/admin/login", request.url);
  if (request.nextUrl.searchParams.get("reason") === "expired") url.searchParams.set("reason", "expired");
  const res = NextResponse.redirect(url);
  res.cookies.delete(ADMIN_SESSION_COOKIE);
  res.cookies.delete("cw_admin_profile");
  return res;
}
