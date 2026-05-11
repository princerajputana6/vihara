import { proxy } from "@/lib/proxy";

export async function POST(req: Request) {
  const body = await req.json();
  return proxy("menu", "/api/menu/items", { method: "POST", body });
}
