import { proxy } from "@/lib/proxy";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  return proxy("menu", `/api/menu/items/${id}/availability`, { method: "PATCH", body });
}
