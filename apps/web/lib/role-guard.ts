/**
 * Server-side role guard shared by every role-portal layout.
 *
 * Three outcomes:
 *   1. No session                  → redirect to /auth/login?next=<current>
 *   2. Wrong role for this portal  → redirect to that user's own landing
 *      (so we never bounce a signed-in user back to the login screen,
 *      which would be confusing).
 *   3. Right role                  → return the session
 *
 * Path-first: redirects use /<role> paths so they work on any host
 * (Vercel preview, custom domain with or without wildcard subdomains).
 */
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import type { JwtAccessPayload, Role } from "@atithira/shared-types";
import { getSession } from "./session";

const LANDING_BY_ROLE: Record<string, string> = {
  superadmin: "/superadmin/dashboard",
  admin: "/admin",
  manager: "/manager",
  kitchen_manager: "/kitchen",
  serviceboy: "/service",
  inventory_staff: "/inventory",
  housekeeping: "/housekeeping",
};

export async function requireRole(allowed: Role[]): Promise<JwtAccessPayload> {
  const session = await getSession();
  const h = await headers();
  const currentPath = h.get("x-invoke-path") ?? h.get("x-pathname") ?? "/";

  if (!session) {
    const next = encodeURIComponent(currentPath);
    redirect(`/auth/login?next=${next}`);
  }

  if (!allowed.includes(session.role)) {
    const target = LANDING_BY_ROLE[session.role] ?? "/";
    redirect(target);
  }

  return session;
}
