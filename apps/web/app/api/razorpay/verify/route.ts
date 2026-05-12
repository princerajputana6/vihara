import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { connectDb, Order } from "@atithira/database";

const schema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
        { status: 400 },
      );
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!secret) {
      return NextResponse.json(
        { success: false, error: { code: "CONFIG_ERROR", message: "Razorpay secret not configured" } },
        { status: 500 },
      );
    }

    // Verify HMAC signature
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    if (expected !== razorpaySignature) {
      return NextResponse.json(
        { success: false, error: { code: "SIGNATURE_MISMATCH", message: "Payment signature verification failed" } },
        { status: 400 },
      );
    }

    await connectDb();
    const order = await Order.findById(orderId).exec();
    if (!order) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Order not found" } },
        { status: 404 },
      );
    }

    // Mark order as paid and auto-confirm
    order.payment = {
      ...(order.payment ?? {}),
      method: "online",
      status: "paid",
      transactionId: razorpayPaymentId,
      paidAt: new Date(),
    } as typeof order.payment;

    if (order.status === "pending") order.status = "confirmed";
    await order.save();

    return NextResponse.json({
      success: true,
      data: { verified: true, orderId: String(order._id), status: order.status },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "RAZORPAY_VERIFY_FAILED", message: (err as Error).message } },
      { status: 400 },
    );
  }
}
