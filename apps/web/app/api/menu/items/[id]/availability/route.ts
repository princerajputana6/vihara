import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb, MenuItem } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager", "kitchen_manager"]);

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
  const body = await req.json().catch(() => ({}));
  const isAvailable = !!body?.isAvailable;

  await connectDb();
  const item = await MenuItem.findOneAndUpdate(
    { _id: new Types.ObjectId(id), hotelId: new Types.ObjectId(hotel._id) },
    { $set: { isAvailable } },
    { new: true },
  ).lean();
  if (!item) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: item });
}
