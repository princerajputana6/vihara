import { proxy } from "@/lib/proxy";

export async function GET() {
  return proxy("menu", "/api/menu/categories");
}
export async function POST(req: Request) {
  const body = await req.json();
  return proxy("menu", "/api/menu/categories", { method: "POST", body });
}
