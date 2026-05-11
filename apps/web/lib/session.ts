/**
 * Read JWT from `atithira_access` cookie on the server. Decoding is
 * unverified — middleware already gates access; trusting cookie payload here
 * is fine for hints (role, hotelSlug, name) but never for authorization.
 */
import { cookies } from "next/headers";
import type { JwtAccessPayload } from "@atithira/shared-types";

export async function getSession(): Promise<JwtAccessPayload | null> {
  const c = await cookies();
  const token = c.get("atithira_access")?.value;
  if (!token) return null;
  return decodeJwtUnverified(token);
}

export async function getAccessToken(): Promise<string | null> {
  const c = await cookies();
  return c.get("atithira_access")?.value ?? null;
}

export function decodeJwtUnverified(token: string): JwtAccessPayload | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const json = Buffer.from(payload, "base64url").toString("utf8");
    return JSON.parse(json) as JwtAccessPayload;
  } catch {
    return null;
  }
}
