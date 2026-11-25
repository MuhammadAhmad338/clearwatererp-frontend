import { NextResponse, type NextRequest } from "next/server";

// Must match lib/session.ts and lib/admin.ts.
const SESSION_COOKIE = "cw_session";
const ADMIN_SESSION_COOKIE = "cw_admin_session";
const AUTH_PAGES = ["/login", "/register"];

/**
 * Optimistic routing only (cookie present or not). The real checks happen on the server
 * against the API (getCurrentUser / adminFetch).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const redirectTo = (path: string, next?: string) => {
    const url = new URL(path, request.url);
    if (next) url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  };

  // Platform admin area: its own login and cookie.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const hasAdmin = request.cookies.has(ADMIN_SESSION_COOKIE);
    if (pathname === "/admin/logout") return NextResponse.next();
    if (pathname === "/admin/login") return hasAdmin ? redirectTo("/admin") : NextResponse.next();
    return hasAdmin ? NextResponse.next() : redirectTo("/admin/login", pathname + search);
  }

  // Company app.
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (pathname === "/") return redirectTo(hasSession ? "/dashboard" : "/login");
  if (isAuthPage && hasSession) return redirectTo("/dashboard");
  if (!isAuthPage && !hasSession) return redirectTo("/login", pathname + search);

  return NextResponse.next();
}

export const config = {
  // Everything except the company logout route, Next internals and static files.
  matcher: ["/((?!logout|api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
