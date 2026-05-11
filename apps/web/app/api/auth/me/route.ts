import { proxy } from "@/lib/proxy";
export async function GET() {
  return proxy("auth", "/api/auth/me");
}
