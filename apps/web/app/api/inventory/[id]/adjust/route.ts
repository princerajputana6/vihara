import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Inventory } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager", "kitchen_manager", "inventory_staff"]);

const adjustSchema = z.object({
  delta: z.number(),
  reason: z.string().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = adjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  await connectDb();
  const item = await Inventory.findOne({
    _id: new Types.ObjectId(id),
    hotel: new Types.ObjectId(hotel._id),
  }).exec();
  if (!item) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }

  item.currentStock = Math.max(0, (item.currentStock ?? 0) + parsed.data.delta);
  if (parsed.data.delta > 0) item.lastRestockedAt = new Date();
  item.status =
    item.currentStock <= 0
      ? "out_of_stock"
      : item.currentStock <= (item.minimumStock ?? 0)
      ? "low_stock"
      : "in_stock";
  await item.save();

  return NextResponse.json({ success: true, data: item });
}
