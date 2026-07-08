import { proxy } from "@/lib/proxy";

export async function GET() {
  return proxy("menu", "/api/menu/landing");
}

export async function PUT(req: Request) {
  const body = await req.json();
  return proxy("menu", "/api/menu/landing", { method: "PUT", body });
}
