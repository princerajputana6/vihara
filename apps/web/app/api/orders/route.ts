import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb, Order } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager", "kitchen_manager", "serviceboy"]);

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const orderType = searchParams.get("orderType");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "100", 10), 200);
  const since = searchParams.get("since"); // ISO date string — only orders after this

  await connectDb();
  const q: Record<string, unknown> = { hotelId: new Types.ObjectId(hotel._id) };
  if (status) {
    // support comma-separated: "pending,confirmed,preparing"
    const statuses = status.split(",").map((s) => s.trim()).filter(Boolean);
    q.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
  }
  if (orderType) q.orderType = orderType;
  if (since) q["timeline.placedAt"] = { $gte: new Date(since) };

  const orders = await Order.find(q)
    .sort({ "timeline.placedAt": -1 })
    .limit(limit)
    .lean()
    .exec();

  return NextResponse.json({ success: true, data: orders });
}
