import { proxy } from "@/lib/proxy";

export async function GET() {
  return proxy("auth", "/api/tenants");
}

export async function POST(req: Request) {
  const body = await req.json();
  return proxy("auth", "/api/tenants", { method: "POST", body });
}
