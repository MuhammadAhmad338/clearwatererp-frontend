import { NextResponse, type NextRequest } from "next/server";

// Must match SESSION_COOKIE in lib/session.ts.
const SESSION_COOKIE = "cw_session";
const AUTH_PAGES = ["/login", "/register"];

/**
 * Optimistic routing only (cookie present or not). The real check happens in
 * getCurrentUser(), which validates the token against the API.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (pathname === "/") {
    return NextResponse.redirect(new URL(hasSession ? "/dashboard" : "/login", request.url));
  }

  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (!isAuthPage && !hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Everything except the logout route, Next internals and static files.
  matcher: ["/((?!logout|api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
