import http from "node:http";
import express, { Router } from "express";
import { Server as IOServer } from "socket.io";
import { z } from "zod";
import {
  createLogger,
  asyncHandler,
  ok,
  BadRequest,
  NotFound,
  envInt,
  optionalEnv,
  requireAuth,
  requireHotel,
} from "@atithira/shared-utils";
import { connectDb, Order, MenuItem, Hotel, Table, QrCode, Notification } from "@atithira/database";
import { Types } from "mongoose";

const log = createLogger("order-service");

// ----- Express app -----
const app = express();
app.use(express.json({ limit: "1mb" }));
app.get("/health", (_req, res) => res.json({ status: "ok", service: "order-service" }));

const router = Router();

// ---------- Public: place order via QR (guest checkout) ----------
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
        customizations: z.record(z.unknown()).optional(),
      }),
    )
    .min(1),
  specialInstructions: z.string().optional(),
});

router.post(
  "/api/orders/guest",
  asyncHandler(async (req, res) => {
    const parsed = placeOrderSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const data = parsed.data;

    const hotel = await Hotel.findOne({
      $or: [{ slug: data.hotelSlug }, { subdomain: data.hotelSlug }],
    })
      .select("_id settings name slug")
      .exec();
    if (!hotel) throw NotFound("Hotel not found");

    // Resolve QR -> table/room location if provided
    let location: Record<string, unknown> = {};
    if (data.qrCode) {
      const qr = await QrCode.findOne({ code: data.qrCode, hotelId: hotel._id }).exec();
      if (qr) {
        if (qr.type === "table") {
          const t = await Table.findById(qr.referenceId).exec();
          if (t) location = { tableId: t._id, tableNumber: t.tableNumber, qrId: qr._id };
        }
        await QrCode.updateOne({ _id: qr._id }, { $inc: { scanCount: 1 }, $set: { lastScannedAt: new Date() } });
      }
    }

    // Resolve items with current prices
    const itemIds = data.items.map((i) => new Types.ObjectId(i.menuItemId));
    const menuItems = await MenuItem.find({ _id: { $in: itemIds }, hotelId: hotel._id }).lean().exec();
    if (menuItems.length !== data.items.length) throw BadRequest("One or more items invalid");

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
        customizations: i.customizations ?? {},
        status: "pending" as const,
      };
    });

    const subtotal = itemDocs.reduce((s, x) => s + x.total, 0);
    const taxRate = hotel.settings?.taxRate ?? 18;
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

    // Emit live event to hotel kitchen + manager rooms
    io.to(`hotel:${hotel._id}:kitchen`).emit("order.new", { orderId: order._id, order });
    io.to(`hotel:${hotel._id}:manager`).emit("order.new", { orderId: order._id, order });

    // Persist a notification for managers
    await Notification.create({
      hotelId: hotel._id,
      recipientId: hotel._id, // broadcast — managers query by hotel
      recipientRole: "manager",
      type: "new_order",
      title: `New order ${order.orderNumber}`,
      message: `${data.customer.name} placed an order`,
      data: { orderId: order._id },
    });

    return ok(res, { order }, 201);
  }),
);

// ---------- Authenticated list (filtered by role) ----------
router.get(
  "/api/orders",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotelId = new Types.ObjectId(req.user!.hotelId!);
    const { status, orderType, limit = "50" } = req.query as Record<string, string>;
    const q: Record<string, unknown> = { hotelId };
    if (status) q.status = status;
    if (orderType) q.orderType = orderType;

    const orders = await Order.find(q)
      .sort({ "timeline.placedAt": -1 })
      .limit(Math.min(parseInt(limit, 10) || 50, 200))
      .lean()
      .exec();
    return ok(res, orders);
  }),
);

router.get(
  "/api/orders/:id",
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).lean().exec();
    if (!order) throw NotFound("Order not found");
    return ok(res, order);
  }),
);

// ---------- Update status ----------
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

router.patch(
  "/api/orders/:id/status",
  requireAuth(["admin", "manager", "kitchen_manager", "serviceboy"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const hotelId = new Types.ObjectId(req.user!.hotelId!);

    const update: Record<string, unknown> = { status: parsed.data.status };
    const stamp: Record<string, Date> = {};
    const now = new Date();
    switch (parsed.data.status) {
      case "confirmed": stamp["timeline.confirmedAt"] = now; break;
      case "preparing": stamp["timeline.preparingAt"] = now; break;
      case "ready": stamp["timeline.readyAt"] = now; break;
      case "out_for_delivery": stamp["timeline.outForDeliveryAt"] = now; break;
      case "delivered":
      case "served": stamp["timeline.deliveredAt"] = now; break;
      case "cancelled": stamp["timeline.cancelledAt"] = now; break;
    }

    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, hotelId },
      { $set: { ...update, ...stamp } },
      { new: true },
    ).exec();
    if (!order) throw NotFound("Order not found");

    // Live update for the customer's tracking page (room: order:<id>) and staff rooms
    io.to(`order:${order._id}`).emit("order.status", { orderId: order._id, status: order.status });
    io.to(`hotel:${hotelId}:manager`).emit("order.status", { orderId: order._id, status: order.status });
    io.to(`hotel:${hotelId}:service`).emit("order.status", { orderId: order._id, status: order.status });

    return ok(res, order);
  }),
);

// ---------- Rate ----------
router.post(
  "/api/orders/:id/rate",
  asyncHandler(async (req, res) => {
    const schema = z.object({
      food: z.number().min(1).max(5).optional(),
      service: z.number().min(1).max(5).optional(),
      comment: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { rating: { ...parsed.data, ratedAt: new Date() } },
      { new: true },
    ).exec();
    if (!order) throw NotFound("Order not found");
    return ok(res, order);
  }),
);

app.use(router);

// ---------- HTTP + Socket.IO ----------
const server = http.createServer(app);
const io = new IOServer(server, {
  cors: {
    origin: optionalEnv("CORS_ORIGINS", "http://localhost:3000").split(",").map((s) => s.trim()),
    credentials: true,
  },
});

io.on("connection", (socket) => {
  socket.on("join:order", (orderId: string) => socket.join(`order:${orderId}`));
  socket.on("join:hotel-room", (room: string) => socket.join(room));
  socket.on("leave:order", (orderId: string) => socket.leave(`order:${orderId}`));
});

const port = envInt("ORDER_SERVICE_PORT", 4002);
(async () => {
  try {
    await connectDb();
    server.listen(port, () => log.info({ port }, "order-service listening (HTTP + Socket.IO)"));
  } catch (err) {
    log.error({ err }, "Failed to start order-service");
    process.exit(1);
  }
})();
