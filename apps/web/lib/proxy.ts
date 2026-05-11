/**
 * Browser ↔ Microservice proxy: takes the access cookie set on /api/auth/login
 * and forwards it as a Bearer token to the right backend service. The browser
 * never talks directly to localhost:4001 etc., so all CORS surface stays at
 * the Next.js origin.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { callService, type ServiceName } from "./api";

export async function proxy<T>(
  service: ServiceName,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<NextResponse> {
  const c = await cookies();
  const token = c.get("atithira_access")?.value ?? null;

  try {
    const data = await callService<T>(service, path, {
      method: init.method ?? "GET",
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      token,
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "PROXY_ERROR", message: (err as Error).message } },
      { status: 400 },
    );
  }
}
