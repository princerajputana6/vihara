import { proxy } from "@/lib/proxy";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  return proxy("menu", `/api/menu/items/${id}`, { method: "PUT", body });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxy("menu", `/api/menu/items/${id}`, { method: "DELETE" });
}
