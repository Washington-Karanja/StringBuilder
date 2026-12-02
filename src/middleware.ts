import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SITE_SUSPENDED = false;

const PUBLIC_PATHS = new Set([
  "/suspended",
  "/favicon.ico",
  "/logo.svg",
  "/logo.png",
  "/apple-touch-icon.png",
  "/android-chrome-192x192.png",
  "/android-chrome-512x512.png",
  "/opengraph-image.png",
  "/twitter-image.png",
]);

/**
 * The admin dashboard lives in src/app/admin, but it is only reachable at the
 * secret path in the ADMIN_PATH env var (e.g. ADMIN_PATH=quiet-harbour-7391 →
 * https://site/quiet-harbour-7391). Requests to /admin itself get a 404, and
 * if ADMIN_PATH is not set the dashboard is not reachable at all.
 */
function adminPath(): string | null {
  const raw = process.env["ADMIN_PATH"]?.trim().replace(/^\/+|\/+$/g, "");
  return raw ? `/${raw}` : null;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const secretPath = adminPath();

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/404";
    return NextResponse.rewrite(url, { status: 404 });
  }

  if (secretPath && pathname === secretPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    const response = NextResponse.rewrite(url);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  if (!SITE_SUSPENDED) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname) || pathname.startsWith("/_next/") || pathname.startsWith("/images/")) {
    return NextResponse.next();
  }

  if (pathname !== "/suspended") {
    const url = request.nextUrl.clone();
    url.pathname = "/suspended";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image).*)"],
};
