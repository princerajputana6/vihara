import { NextResponse } from "next/server";
import { callService } from "@/lib/api";

/** Public — no auth required to view a hotel's menu. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  try {
    const data = await callService("menu", `/api/menu/by-slug/${encodeURIComponent(slug)}`);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "MENU_FETCH_FAILED", message: (err as Error).message } },
      { status: 404 },
    );
  }
}
