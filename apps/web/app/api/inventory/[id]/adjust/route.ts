import { proxy } from "@/lib/proxy";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  return proxy("inventory", `/api/inventory/${id}/adjust`, { method: "PATCH", body });
}
