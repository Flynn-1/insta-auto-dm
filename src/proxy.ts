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
  const MARKETING_HOST = cleanEnvHost(process.env.MARKETING_HOST) || "cylrc.in";
  const APP_HOST = cleanEnvHost(process.env.APP_HOST);
  const ADMIN_HOST = cleanEnvHost(process.env.ADMIN_HOST);
  const appMode = (process.env.APP_MODE || "").trim().toLowerCase();
  const isAdminDeployment = appMode === "admin";
  const blockAdminOnPublic =
    (process.env.ADMIN_BLOCK_ON_PUBLIC || "").trim().toLowerCase() === "true";
  const subdomainRouting = process.env.ENABLE_SUBDOMAIN_ROUTING === "true";

  const rawHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const host = rawHost.split(",")[0].trim().toLowerCase().split(":")[0];
  const { pathname, search } = request.nextUrl;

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

  // Standalone admin deployment (APP_MODE=admin): serve only /admin, /login, /reset-password.
  if (isAdminDeployment) {
    if (
      pathname === "/admin" ||
      pathname.startsWith("/admin/") ||
      pathname === "/login" ||
      pathname === "/reset-password"
    ) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url, 307);
  }

  // Optional: hide /admin on the public app once standalone admin deployment is live.
  // Allow AdminPage itself to invoke notFound() so it renders the custom 404 page.
  if (
    blockAdminOnPublic &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  ) {
    return NextResponse.next();
  }

  // Single-domain fallback (default until Hostinger injects full env vars on subdomains):
  // Redirect dm.* and staging-admin.* cleanly onto the primary MARKETING_HOST so every
  // auth, dashboard, OAuth, and /admin route runs with full process.env.
  if (!subdomainRouting) {
    const isAdminSub =
      host.startsWith("staging-admin.") ||
      (ADMIN_HOST && ADMIN_HOST !== MARKETING_HOST && host === ADMIN_HOST);
    const isAppSub =
      host.startsWith("dm.") ||
      (APP_HOST && APP_HOST !== MARKETING_HOST && host === APP_HOST);

    if (isAdminSub) {
      const targetPath =
        pathname === "/"
          ? "/admin"
          : pathname.startsWith("/admin") ||
              pathname === "/login" ||
              pathname === "/reset-password"
            ? pathname
            : `/admin${pathname}`;
      return NextResponse.redirect(
        `https://${MARKETING_HOST}${targetPath}${search}`,
        307
      );
    }

    if (isAppSub) {
      const targetPath = pathname === "/" ? "/dashboard" : pathname;
      return NextResponse.redirect(
        `https://${MARKETING_HOST}${targetPath}${search}`,
        307
      );
    }
  }

  // Agent-readiness headers & Accept: text/markdown negotiation on marketing homepage.
  if (
    pathname === "/" &&
    (!APP_HOST || host !== APP_HOST || !subdomainRouting) &&
    (!ADMIN_HOST || host !== ADMIN_HOST || !subdomainRouting) &&
    !host.startsWith("dm.") &&
    !host.startsWith("staging-admin.")
  ) {
    const accept = request.headers.get("accept") || "";
    const baseUrl = `https://${MARKETING_HOST}`;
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

  if (!subdomainRouting) {
    return NextResponse.next();
  }

  // Let AdminPage call notFound() on non-admin domains so it renders custom not-found.tsx.
  if (
    ADMIN_HOST &&
    host !== ADMIN_HOST &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  ) {
    return NextResponse.next();
  }

  // Admin host: rewrite root and subpaths into /admin/*
  if (ADMIN_HOST && host === ADMIN_HOST) {
    if (pathname === "/login" || pathname === "/reset-password") {
      return NextResponse.next();
    }
    if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url, 307);
    }
    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = search;
      return NextResponse.rewrite(url);
    }
    if (!pathname.startsWith("/admin")) {
      const url = request.nextUrl.clone();
      url.pathname = `/admin${pathname}`;
      url.search = search;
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
