import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Order } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager", "kitchen_manager", "serviceboy"]);

const statusSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "served",
    "cancelled",
  ]),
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
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  await connectDb();

  const now = new Date();
  const stamp: Record<string, Date> = {};
  switch (parsed.data.status) {
    case "confirmed":       stamp["timeline.confirmedAt"] = now; break;
    case "preparing":       stamp["timeline.preparingAt"] = now; break;
    case "ready":           stamp["timeline.readyAt"] = now; break;
    case "out_for_delivery":stamp["timeline.outForDeliveryAt"] = now; break;
    case "delivered":
    case "served":          stamp["timeline.deliveredAt"] = now; break;
    case "cancelled":       stamp["timeline.cancelledAt"] = now; break;
  }

  const order = await Order.findOneAndUpdate(
    { _id: new Types.ObjectId(id), hotelId: new Types.ObjectId(hotel._id) },
    { $set: { status: parsed.data.status, ...stamp } },
    { new: true },
  ).lean().exec();

  if (!order) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: order });
}
