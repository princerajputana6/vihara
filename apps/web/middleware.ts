import { NextResponse, type NextRequest } from "next/server";

/**
 * Routing model — path-first, subdomain-optional.
 *
 *  • Path-based access is always supported on every host:
 *      /auth/login   /admin   /manager   /kitchen   /service
 *      /inventory    /housekeeping       /superadmin
 *    This is the canonical pattern for Vercel previews and any host
 *    without wildcard-subdomain DNS.
 *
 *  • If the host resolves to a known role subdomain
 *    (admin.localhost, kitchen.atithira.com, …) we transparently
 *    rewrite "/" → "/<role>" so the same pages can be reached either way.
 *
 *  • If the host is a tenant subdomain (<slug>.atithira.com) we set
 *    x-hotel-slug for customer-facing pages.
 *
 *  • Guarded prefixes require the atithira_access cookie. The cookie's
 *    JWT carries role + hotelId; the matching layout re-checks role and
 *    redirects to /auth/login if it's the wrong one. Microservices
 *    re-verify the JWT on every API call.
 */

const ROOT_DOMAIN = (process.env.ROOT_DOMAIN || "atithira.local").toLowerCase();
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
  if (path === "/scan" || path.startsWith("/scan")) return true;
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
  const host = hostHeader.split(":")[0].toLowerCase();
  const path = url.pathname;

  // Static / framework assets — always pass through
  if (path.startsWith("/_next") || path === "/favicon.ico" || path === "/robots.txt") {
    return NextResponse.next();
  }

  const { isLocalhost, subdomain } = parseHost(host);
  const headers = new Headers(req.headers);

  // Default hotel-slug header:
  //  • localhost dev  → "demo"  (so single-tenant dev "just works")
  //  • everywhere else → empty  (getActiveHotel falls back to JWT.hotelId)
  headers.set("x-hotel-slug", isLocalhost ? DEV_FALLBACK_SLUG : "");

  // ---------- Role subdomain (admin.localhost, kitchen.atithira.local, …) ----------
  // Rewrites bare "/" on these hosts to "/<role>" so links keep working.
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

  // Tenant subdomain in prod (<slug>.atithira.com) — sets the hotel slug
  // header so customer-facing pages can resolve which hotel they belong to.
  if (!isLocalhost && subdomain) {
    headers.set("x-hotel-slug", subdomain);
  }

  // Public routes (scanner, menu, partner, auth, etc.)
  if (isPublicPath(path)) {
    return NextResponse.next({ request: { headers } });
  }

  // Path-based role guards on any host.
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
    // Preserve where the user wanted to go so we can return them after login.
    login.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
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
  // Unknown host (Vercel preview, custom domain not matching ROOT_DOMAIN, …).
  // Treat it like a root host with no subdomain — path-based routing takes over.
  return { isLocalhost: false, subdomain: null };
}
