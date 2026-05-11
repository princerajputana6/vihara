import { proxy } from "@/lib/proxy";
export async function POST(req: Request) {
  const body = await req.json();
  return proxy("qr", "/api/qr/generate", { method: "POST", body });
}
