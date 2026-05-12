import { connectDb, Order } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { Types } from "mongoose";
import { QueueBoard, type QueueOrder } from "./QueueBoard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function QueuePage() {
  const hotel = await getActiveHotel();
  await connectDb();

  // Today's orders (last 24 hours)
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const docs = hotel
    ? await Order.find({
        hotelId: new Types.ObjectId(hotel._id),
        "timeline.placedAt": { $gte: since },
      })
        .sort({ "timeline.placedAt": -1 })
        .limit(200)
        .lean()
        .exec()
    : [];

  const orders: QueueOrder[] = docs.map((o) => ({
    _id: String(o._id),
    orderNumber: o.orderNumber ?? "",
    status: o.status,
    orderType: o.orderType,
    customer: { name: o.customer?.name ?? undefined, phone: o.customer?.phone ?? undefined },
    location: {
      tableNumber: o.location?.tableNumber ?? undefined,
      roomNumber: o.location?.roomNumber ?? undefined,
    },
    items: o.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      total: i.total,
    })),
    pricing: {
      subtotal: o.pricing?.subtotal ?? 0,
      tax: o.pricing?.tax ?? 0,
      total: o.pricing?.total ?? 0,
    },
    payment: { status: o.payment?.status ?? "pending" },
    specialInstructions: o.specialInstructions ?? undefined,
    timeline: {
      placedAt: o.timeline?.placedAt?.toISOString() ?? new Date().toISOString(),
      confirmedAt: o.timeline?.confirmedAt?.toISOString(),
      preparingAt: o.timeline?.preparingAt?.toISOString(),
      readyAt: o.timeline?.readyAt?.toISOString(),
      deliveredAt: o.timeline?.deliveredAt?.toISOString(),
      cancelledAt: o.timeline?.cancelledAt?.toISOString(),
    },
  }));

  return <QueueBoard initial={orders} />;
}
