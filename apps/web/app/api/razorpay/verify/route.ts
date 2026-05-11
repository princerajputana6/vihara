import { NextResponse } from "next/server";
import { callService } from "@/lib/api";

/** Public — verify checkout signature, then mark Atithira order paid. */
export async function POST(req: Request) {
  const body = await req.json();
  try {
    const data = await callService("payment", "/api/razorpay/verify", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return NextResponse.json({ success: true, data });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: "RAZORPAY_VERIFY_FAILED", message: (err as Error).message } },
      { status: 400 },
    );
  }
}
