import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb, Order } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager", "kitchen_manager", "serviceboy"]);

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }
  const { id } = await ctx.params;
  await connectDb();
  const order = await Order.findOne({
    _id: new Types.ObjectId(id),
    hotelId: new Types.ObjectId(hotel._id),
  }).lean().exec();
  if (!order) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: order });
}
