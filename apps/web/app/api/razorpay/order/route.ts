import { NextResponse } from "next/server";
import { callService } from "@/lib/api";

/** Public — guest checkout starts here. No auth (Clerk) required. */
export async function POST(req: Request) {
  const body = await req.json();
  try {
    const data = await callService("payment", "/api/razorpay/order", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "RAZORPAY_ORDER_FAILED", message: (err as Error).message } },
      { status: 400 },
    );
  }
}
