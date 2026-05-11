import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Restaurant } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);

const createSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  cuisine: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  settings: z
    .object({
      currency: z.string().optional(),
      taxRate: z.number().nonnegative().optional(),
      serviceCharge: z.number().nonnegative().optional(),
      minimumOrderAmount: z.number().nonnegative().optional(),
      deliveryCharge: z.number().nonnegative().optional(),
      packagingCharge: z.number().nonnegative().optional(),
    })
    .optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return NextResponse.json(
      { success: false, error: { code: "FORBIDDEN", message: "Admin or manager only" } },
      { status: 403 },
    );
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json(
      { success: false, error: { code: "NO_HOTEL", message: "No hotel context" } },
      { status: 400 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }
  const d = parsed.data;
  await connectDb();

  const r = await Restaurant.create({
    hotelId: new Types.ObjectId(hotel._id),
    name: d.name,
    description: d.description,
    email: d.email || undefined,
    phone: d.phone,
    cuisine: d.cuisine ?? [],
    features: d.features ?? ["dine_in"],
    settings: {
      currency: d.settings?.currency ?? "INR",
      taxRate: d.settings?.taxRate ?? 18,
      serviceCharge: d.settings?.serviceCharge ?? 10,
      minimumOrderAmount: d.settings?.minimumOrderAmount ?? 0,
      deliveryCharge: d.settings?.deliveryCharge ?? 0,
      packagingCharge: d.settings?.packagingCharge ?? 0,
    },
    isActive: true,
    metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
  });

  return NextResponse.json({ success: true, data: { id: String(r._id) } }, { status: 201 });
}
