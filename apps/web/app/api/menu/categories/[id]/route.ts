import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb, MenuCategory, MenuItem } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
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

  const itemCount = await MenuItem.countDocuments({
    hotelId: new Types.ObjectId(hotel._id),
    category: new Types.ObjectId(id),
  });
  if (itemCount > 0) {
    return NextResponse.json(
      { success: false, error: { code: "HAS_ITEMS", message: `Cannot delete — ${itemCount} item(s) use this category. Remove them first.` } },
      { status: 409 },
    );
  }

  const cat = await MenuCategory.findOneAndDelete({
    _id: new Types.ObjectId(id),
    hotelId: new Types.ObjectId(hotel._id),
  }).lean();
  if (!cat) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: { deleted: true } });
}
