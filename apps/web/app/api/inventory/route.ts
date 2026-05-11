import { proxy } from "@/lib/proxy";
export async function GET() {
  return proxy("inventory", "/api/inventory");
}
export async function POST(req: Request) {
  const body = await req.json();
  return proxy("inventory", "/api/inventory", { method: "POST", body });
}
