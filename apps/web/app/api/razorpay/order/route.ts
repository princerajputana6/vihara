import { NextResponse } from "next/server";
import { z } from "zod";
import Razorpay from "razorpay";
import { connectDb, Order } from "@atithira/database";

const schema = z.object({
  orderId: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().default("INR"),
});

function getRazorpay() {
  const key_id = process.env.RAZORPAY_KEY_ID?.trim();
  const key_secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!key_id || !key_secret) {
    throw new Error("Razorpay credentials not configured (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
  }
  return new Razorpay({ key_id, key_secret });
}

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

    const { orderId, amount, currency } = parsed.data;
    await connectDb();

    const servioOrder = await Order.findById(orderId)
      .select("_id orderNumber pricing hotelId")
      .lean()
      .exec();
    if (!servioOrder) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Order not found" } },
        { status: 404 },
      );
    }

    const rzp = getRazorpay();
    const rzpOrder = await rzp.orders.create({
      amount: Math.round(amount * 100), // paise
      currency,
      receipt: servioOrder.orderNumber || String(servioOrder._id),
      notes: {
        servioOrderId: String(servioOrder._id),
        hotelId: String(servioOrder.hotelId),
      },
    });

    // Store Razorpay order ID on the Servio order
    await Order.updateOne(
      { _id: orderId },
      { "payment.method": "online", "payment.transactionId": rzpOrder.id },
    ).exec();

    return NextResponse.json({
      success: true,
      data: {
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID?.trim(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "RAZORPAY_ORDER_FAILED", message: (err as Error).message } },
      { status: 400 },
    );
  }
}
