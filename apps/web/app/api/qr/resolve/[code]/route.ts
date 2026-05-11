import { NextResponse } from "next/server";
import { callService } from "@/lib/api";

/**
 * Public — guests resolve a QR before they've authenticated. Bypasses the
 * Clerk-bridged proxy and hits qr-service directly (the endpoint is public).
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  try {
    const data = await callService("qr", `/api/qr/resolve/${encodeURIComponent(code)}`);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "RESOLVE_FAILED", message: (err as Error).message } },
      { status: 404 },
    );
  }
}
