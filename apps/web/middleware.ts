import { NextResponse, type NextRequest } from "next/server";

/**
 * Three responsibilities:
 *  1. Role subdomains (admin.localhost, kitchen.localhost, …) rewrite to the
 *     corresponding route group path so the URL the user sees stays clean.
 *  2. Tenant subdomains (<slug>.atithira.com) set x-hotel-slug for customer
 *     pages.
 *  3. Role gates: anything under a guarded prefix requires the atithira_access
 *     cookie. The cookie payload (JWT) carries role/hotelId — services
 *     re-verify it via requireAuth.
 *
 * Public paths: /, /menu (after scan), /partner, /auth/*, public APIs.
 */

const ROOT_DOMAIN = process.env.ROOT_DOMAIN || "atithira.local";
const DEV_FALLBACK_SLUG = "demo";

const ROLE_SUBDOMAINS = new Set([
  "admin",
  "manager",
  "kitchen",
  "service",
  "inventory",
  "housekeeping",
  "superadmin",
]);

const ROLE_GATES: Record<string, string[]> = {
  "/admin": ["admin"],
  "/manager": ["admin", "manager"],
  "/kitchen": ["admin", "manager", "kitchen_manager"],
  "/service": ["admin", "manager", "serviceboy"],
  "/inventory": ["admin", "manager", "inventory_staff"],
  "/housekeeping": ["admin", "manager", "housekeeping"],
  "/superadmin": ["superadmin"],
};

const PUBLIC_PATHS = new Set([
  "/",
  "/auth/login",
  "/auth/forgot-password",
  "/auth/reset-password",
]);

function isPublicPath(path: string): boolean {
  if (PUBLIC_PATHS.has(path)) return true;
  if (path.startsWith("/auth/")) return true;
  if (path.startsWith("/menu")) return true;
  if (path.startsWith("/partner")) return true;
  if (path.startsWith("/api/qr/")) return true;
  if (path.startsWith("/api/partner/")) return true;
  if (path.startsWith("/api/razorpay/")) return true;
  if (path === "/api/orders/guest" || path.startsWith("/api/orders/guest")) return true;
  if (path.startsWith("/api/menu/by-slug/")) return true;
  if (path === "/api/health") return true;
  return false;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

export default function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const hostHeader = req.headers.get("host") ?? "";
  const host = hostHeader.split(":")[0];
  const path = url.pathname;

  if (path.startsWith("/_next") || path === "/favicon.ico") {
    return NextResponse.next();
  }

  const { isLocalhost, subdomain } = parseHost(host);
  const headers = new Headers(req.headers);
  headers.set("x-hotel-slug", DEV_FALLBACK_SLUG);

  // ---------- Role subdomain (admin.localhost, kitchen.atithira.local, …) ----------
  if (subdomain && ROLE_SUBDOMAINS.has(subdomain)) {
    if (path.startsWith("/auth/") || path.startsWith("/api/")) {
      return NextResponse.next({ request: { headers } });
    }
    if (path === `/${subdomain}` || path.startsWith(`/${subdomain}/`)) {
      return guardCookie(req, headers, ROLE_GATES[`/${subdomain}`]);
    }
    const target = path === "/" ? `/${subdomain}` : `/${subdomain}${path}`;
    return guardCookie(req, headers, ROLE_GATES[`/${subdomain}`], target);
  }

  // Tenant subdomain in prod
  if (!isLocalhost && subdomain) {
    headers.set("x-hotel-slug", subdomain);
  }

  if (isPublicPath(path)) {
    return NextResponse.next({ request: { headers } });
  }

  // Path-based role guards on the root host (dev convenience)
  for (const [prefix, roles] of Object.entries(ROLE_GATES)) {
    if (path === prefix || path.startsWith(prefix + "/")) {
      return guardCookie(req, headers, roles);
    }
  }

  return NextResponse.next({ request: { headers } });
}

function guardCookie(
  req: NextRequest,
  headers: Headers,
  allowed: string[] | undefined,
  rewriteTo?: string,
) {
  const access = req.cookies.get("atithira_access")?.value;
  if (!access) {
    const login = new URL("/auth/login", req.url);
    login.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  if (allowed?.length) headers.set("x-required-roles", allowed.join(","));
  if (rewriteTo) {
    return NextResponse.rewrite(new URL(rewriteTo, req.url), { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

function parseHost(host: string): { isLocalhost: boolean; subdomain: string | null } {
  if (!host) return { isLocalhost: false, subdomain: null };
  if (host === "localhost" || host === "127.0.0.1") {
    return { isLocalhost: true, subdomain: null };
  }
  if (host.endsWith(".localhost")) {
    const sub = host.slice(0, -".localhost".length);
    return { isLocalhost: true, subdomain: sub || null };
  }
  if (host === ROOT_DOMAIN) return { isLocalhost: false, subdomain: null };
  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = host.slice(0, -1 - ROOT_DOMAIN.length);
    return { isLocalhost: false, subdomain: sub || null };
  }
  return { isLocalhost: false, subdomain: null };
}
