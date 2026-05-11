import { Router } from "express";
import { z } from "zod";
import crypto from "node:crypto";
import Razorpay from "razorpay";
import {
  startService,
  asyncHandler,
  ok,
  BadRequest,
  NotFound,
  envInt,
  optionalEnv,
  requireAuth,
  requireHotel,
} from "@atithira/shared-utils";
import { connectDb, Payment, Order, Booking } from "@atithira/database";
import { Types } from "mongoose";

const router = Router();

// ---------- Razorpay client (lazy) ----------
let _rzp: Razorpay | null = null;
function razorpay(): Razorpay {
  if (_rzp) return _rzp;
  const key_id = optionalEnv("RAZORPAY_KEY_ID", "");
  const key_secret = optionalEnv("RAZORPAY_KEY_SECRET", "");
  if (!key_id || !key_secret) throw BadRequest("Razorpay not configured on server");
  _rzp = new Razorpay({ key_id, key_secret });
  return _rzp;
}

// ---------- Razorpay: create order ----------
// Public — guests call this to start checkout. Order ownership is recorded
// inside the Atithira Order document by order-service before reaching here.
const createOrderSchema = z.object({
  orderId: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().default("INR"),
});

router.post(
  "/api/razorpay/order",
  asyncHandler(async (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const { orderId, amount, currency } = parsed.data;

    const servioOrder = await Order.findById(orderId).select("_id orderNumber pricing hotelId").lean().exec();
    if (!servioOrder) throw NotFound("Order not found");

    const rzpOrder = await razorpay().orders.create({
      amount: Math.round(amount * 100), // paise
      currency,
      receipt: servioOrder.orderNumber || String(servioOrder._id),
      notes: { servioOrderId: String(servioOrder._id), hotelId: String(servioOrder.hotelId) },
    });

    await Order.updateOne(
      { _id: orderId },
      {
        "payment.method": "online",
        "payment.transactionId": rzpOrder.id,
      },
    ).exec();

    return ok(res, {
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: optionalEnv("RAZORPAY_KEY_ID", ""),
    });
  }),
);

// ---------- Razorpay: verify signature & mark paid ----------
const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

router.post(
  "/api/razorpay/verify",
  asyncHandler(async (req, res) => {
    const parsed = verifySchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    const secret = optionalEnv("RAZORPAY_KEY_SECRET", "");
    if (!secret) throw BadRequest("Razorpay not configured");

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expected !== razorpaySignature) {
      throw BadRequest("Payment signature mismatch");
    }

    const order = await Order.findById(orderId).exec();
    if (!order) throw NotFound("Order not found");

    order.payment = {
      ...(order.payment ?? {}),
      method: "online",
      status: "paid",
      transactionId: razorpayPaymentId,
      paidAt: new Date(),
    } as typeof order.payment;
    if (order.status === "pending") order.status = "confirmed";
    await order.save();

    await Payment.create({
      hotel: order.hotelId,
      amount: order.pricing?.total ?? 0,
      method: "online",
      status: "paid",
      order: order._id,
      transactionId: razorpayPaymentId,
      description: `Razorpay ${razorpayOrderId}`,
    });

    return ok(res, { verified: true, orderId: order._id, status: order.status });
  }),
);

// ---------- Razorpay: webhook (best-effort) ----------
router.post(
  "/api/razorpay/webhook",
  asyncHandler(async (req, res) => {
    const secret = optionalEnv("RAZORPAY_WEBHOOK_SECRET", "");
    if (secret) {
      const sig = req.get("x-razorpay-signature") ?? "";
      const expected = crypto
        .createHmac("sha256", secret)
        .update(JSON.stringify(req.body))
        .digest("hex");
      if (sig !== expected) throw BadRequest("Webhook signature mismatch");
    }
    return ok(res, { received: true });
  }),
);

const recordSchema = z.object({
  bookingId: z.string().optional(),
  orderId: z.string().optional(),
  guestId: z.string().optional(),
  amount: z.number().positive(),
  method: z.enum(["cash", "card", "upi", "wallet", "online", "bank_transfer"]),
  transactionId: z.string().optional(),
  description: z.string().optional(),
});

router.post(
  "/api/payments",
  requireAuth(["admin", "manager", "serviceboy"]),
  requireHotel,
  asyncHandler(async (req, res) => {
    const parsed = recordSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const data = parsed.data;

    const payment = await Payment.create({
      hotel,
      amount: data.amount,
      method: data.method,
      status: "paid",
      booking: data.bookingId ? new Types.ObjectId(data.bookingId) : null,
      order: data.orderId ? new Types.ObjectId(data.orderId) : null,
      guest: data.guestId ? new Types.ObjectId(data.guestId) : null,
      transactionId: data.transactionId,
      description: data.description,
      processedBy: new Types.ObjectId(req.user!.sub),
    });

    if (data.bookingId) {
      const booking = await Booking.findById(data.bookingId).exec();
      if (booking) {
        booking.paidAmount = (booking.paidAmount ?? 0) + data.amount;
        booking.paymentStatus =
          booking.paidAmount >= booking.totalAmount
            ? "paid"
            : booking.paidAmount > 0
            ? "partially_paid"
            : "pending";
        await booking.save();
      }
    }

    if (data.orderId) {
      await Order.updateOne(
        { _id: data.orderId, hotelId: hotel },
        { "payment.status": "paid", "payment.method": data.method, "payment.paidAt": new Date() },
      ).exec();
    }

    return ok(res, payment, 201);
  }),
);

router.get(
  "/api/payments",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const list = await Payment.find({ hotel }).sort({ createdAt: -1 }).limit(100).lean().exec();
    return ok(res, list);
  }),
);

router.get(
  "/api/payments/:id",
  requireAuth(),
  requireHotel,
  asyncHandler(async (req, res) => {
    const hotel = new Types.ObjectId(req.user!.hotelId!);
    const p = await Payment.findOne({ _id: req.params.id, hotel }).lean().exec();
    if (!p) throw NotFound("Payment not found");
    return ok(res, p);
  }),
);

await startService({
  name: "payment-service",
  port: envInt("PAYMENT_SERVICE_PORT", 4007),
  connectDb,
  routes: (app) => app.use(router),
});
