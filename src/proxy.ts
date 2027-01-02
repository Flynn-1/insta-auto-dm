import { NextRequest, NextResponse } from "next/server";

function cleanEnvHost(raw: string | undefined): string {
  return (raw || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
}

const APP_PREFIXES = ["/dashboard", "/login", "/reset-password", "/r/"];

function isAppPath(pathname: string): boolean {
  return APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

export function proxy(request: NextRequest) {
  const MARKETING_HOST = cleanEnvHost(process.env.MARKETING_HOST);
  const APP_HOST = cleanEnvHost(process.env.APP_HOST);
  const ADMIN_HOST = cleanEnvHost(process.env.ADMIN_HOST);

  // Skip subdomain routing when host env vars aren't configured (e.g. local dev).
  const rawHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const host = rawHost.split(",")[0].trim().toLowerCase().split(":")[0];
  const { pathname, search } = request.nextUrl;

  if (
    pathname === "/" &&
    (!APP_HOST || host !== APP_HOST) &&
    (!ADMIN_HOST || host !== ADMIN_HOST) &&
    !host.startsWith("dm.") &&
    !host.startsWith("staging-admin.")
  ) {
    const accept = request.headers.get("accept") || "";
    const baseHost = MARKETING_HOST || host || "cylrc.in";
    const baseUrl =
      baseHost === "localhost" || baseHost === "127.0.0.1"
        ? request.nextUrl.origin
        : `https://${baseHost}`;
    const linkHeader = [
      `<${baseUrl}/llms.txt>; rel="alternate"; type="text/markdown"`,
      `<${baseUrl}/.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"`,
      `<${baseUrl}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
    ].join(", ");

    if (accept.includes("text/markdown")) {
      const url = request.nextUrl.clone();
      url.pathname = "/llms.txt";
      const res = NextResponse.rewrite(url);
      res.headers.set("Link", linkHeader);
      res.headers.set("Vary", "Accept");
      return res;
    }

    const res = NextResponse.next();
    res.headers.set("Link", linkHeader);
    res.headers.set("Vary", "Accept");
    return res;
  }

  if (!MARKETING_HOST && !APP_HOST && !ADMIN_HOST) {
    return NextResponse.next();
  }

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/.well-known/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/llms.txt"
  ) {
    return NextResponse.next();
  }

  // Block /admin from non-admin domains.
  if (
    ADMIN_HOST &&
    host !== ADMIN_HOST &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Admin host: rewrite root and subpaths into /admin/*
  if (ADMIN_HOST && host === ADMIN_HOST) {
    if (pathname === "/login" || pathname === "/reset-password") {
      return NextResponse.next();
    }
    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.rewrite(url);
    }
    if (!pathname.startsWith("/admin")) {
      const url = request.nextUrl.clone();
      url.pathname = `/admin${pathname}`;
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // Marketing host: send app paths to APP_HOST.
  if (MARKETING_HOST && APP_HOST && host === MARKETING_HOST) {
    if (isAppPath(pathname)) {
      return NextResponse.redirect(
        `https://${APP_HOST}${pathname}${search}`,
        307
      );
    }
    return NextResponse.next();
  }

  // App host: redirect bare root to /dashboard.
  if (APP_HOST && host === APP_HOST && pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url, 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|woff2?)$).*)"],
};
