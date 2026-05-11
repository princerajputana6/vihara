import { proxy } from "@/lib/proxy";

export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxy("auth", `/api/tenants/${id}/activate`, { method: "PATCH" });
}
