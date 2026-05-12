import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Order, MenuItem, Hotel, Table, QrCode, Notification } from "@atithira/database";

const placeOrderSchema = z.object({
  hotelSlug: z.string().min(1),
  qrCode: z.string().optional(),
  orderType: z.enum(["room_service", "dine_in", "takeaway", "delivery"]),
  customer: z.object({
    name: z.string().min(1),
    phone: z.string().min(8),
    email: z.string().email().optional(),
  }),
  items: z
    .array(
      z.object({
        menuItemId: z.string(),
        quantity: z.number().int().min(1),
        notes: z.string().optional(),
      }),
    )
    .min(1),
  specialInstructions: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = placeOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }

  const data = parsed.data;
  await connectDb();

  const hotel = await Hotel.findOne({
    $or: [{ slug: data.hotelSlug }, { subdomain: data.hotelSlug }],
  })
    .select("_id settings name slug")
    .lean()
    .exec();
  if (!hotel) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Hotel not found" } },
      { status: 404 },
    );
  }

  // Resolve QR → table/room location
  let location: Record<string, unknown> = {};
  if (data.qrCode) {
    const qr = await QrCode.findOne({ code: data.qrCode, hotelId: hotel._id }).lean().exec();
    if (qr) {
      if (qr.type === "table" && qr.referenceId) {
        const t = await Table.findById(qr.referenceId).lean().exec();
        if (t) location = { tableId: t._id, tableNumber: t.tableNumber, qrId: qr._id };
      }
      // Increment scan count
      await QrCode.updateOne(
        { _id: qr._id },
        { $inc: { scanCount: 1 }, $set: { lastScannedAt: new Date() } },
      );
    }
  }

  // Resolve menu items with current prices
  const itemIds = data.items.map((i) => new Types.ObjectId(i.menuItemId));
  const menuItems = await MenuItem.find({ _id: { $in: itemIds }, hotelId: hotel._id }).lean().exec();
  if (menuItems.length !== data.items.length) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_ITEMS", message: "One or more items are invalid or unavailable" } },
      { status: 400 },
    );
  }

  const itemDocs = data.items.map((i) => {
    const m = menuItems.find((mi) => String(mi._id) === i.menuItemId)!;
    const unitPrice = m.discountedPrice ?? m.price;
    return {
      menuItem: m._id,
      name: m.name,
      quantity: i.quantity,
      unitPrice,
      total: unitPrice * i.quantity,
      notes: i.notes,
      customizations: {},
      status: "pending" as const,
    };
  });

  const subtotal = itemDocs.reduce((s, x) => s + x.total, 0);
  const taxRate = (hotel.settings as { taxRate?: number } | undefined)?.taxRate ?? 18;
  const tax = Math.round((subtotal * taxRate) / 100);
  const total = subtotal + tax;

  const order = await Order.create({
    hotelId: hotel._id,
    orderType: data.orderType,
    source: data.qrCode ? "qr" : "online",
    customer: data.customer,
    location,
    items: itemDocs,
    pricing: { subtotal, tax, total },
    payment: { status: "pending" },
    specialInstructions: data.specialInstructions,
    status: "pending",
  });

  // Persist notification for managers
  await Notification.create({
    hotelId: hotel._id,
    recipientId: hotel._id,
    recipientRole: "manager",
    type: "new_order",
    title: `New order ${order.orderNumber}`,
    message: `${data.customer.name} placed an order`,
    data: { orderId: order._id },
  }).catch(() => {/* non-fatal */});

  return NextResponse.json({ success: true, data: { order } }, { status: 201 });
}
