/**
 * Server-side API helpers. Use these in server components / route handlers
 * to talk to the microservices. Browser code goes through `/api/*` route
 * handlers which forward with cookies.
 */

const SERVICES = {
  auth: process.env.AUTH_SERVICE_URL ?? "http://localhost:4001",
  order: process.env.ORDER_SERVICE_URL ?? "http://localhost:4002",
  menu: process.env.MENU_SERVICE_URL ?? "http://localhost:4003",
  inventory: process.env.INVENTORY_SERVICE_URL ?? "http://localhost:4004",
  notification: process.env.NOTIFICATION_SERVICE_URL ?? "http://localhost:4005",
  qr: process.env.QR_SERVICE_URL ?? "http://localhost:4006",
  payment: process.env.PAYMENT_SERVICE_URL ?? "http://localhost:4007",
} as const;

export type ServiceName = keyof typeof SERVICES;

export async function callService<T = unknown>(
  service: ServiceName,
  path: string,
  init: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = init;
  const url = `${SERVICES[service]}${path}`;
  const res = await fetch(url, {
    ...rest,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as { success?: boolean; data?: T; error?: { code: string; message: string } };
  if (!res.ok || body.success === false) {
    throw new Error(body.error?.message ?? `Request failed: ${res.status}`);
  }
  return body.data as T;
}

export const services = SERVICES;
