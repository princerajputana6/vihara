import { proxy } from "@/lib/proxy";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxy("auth", `/api/tenants/${id}`);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  return proxy("auth", `/api/tenants/${id}`, { method: "PATCH", body });
}
