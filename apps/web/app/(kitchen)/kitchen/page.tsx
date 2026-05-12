import { connectDb, Order } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { KitchenBoard, type KdsOrder } from "./KitchenBoard";
import { Types } from "mongoose";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function KDS() {
  const hotel = await getActiveHotel();
  await connectDb();

  const docs = hotel
    ? await Order.find({
        hotelId: new Types.ObjectId(hotel._id),
        status: { $in: ["pending", "confirmed", "preparing"] },
      })
        .sort({ "timeline.placedAt": 1 })
        .limit(100)
        .lean()
        .exec()
    : [];

  const orders: KdsOrder[] = docs.map((o) => ({
    _id: String(o._id),
    orderNumber: o.orderNumber ?? "",
    status: o.status,
    orderType: o.orderType,
    customer: { name: o.customer?.name ?? undefined },
    location: {
      tableNumber: o.location?.tableNumber ?? undefined,
      roomNumber: o.location?.roomNumber ?? undefined,
    },
    items: o.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      notes: i.notes ?? undefined,
    })),
    specialInstructions: o.specialInstructions ?? undefined,
    pricing: { total: o.pricing?.total ?? 0 },
    timeline: { placedAt: o.timeline?.placedAt?.toISOString() ?? new Date().toISOString() },
  }));

  return <KitchenBoard initial={orders} />;
}
