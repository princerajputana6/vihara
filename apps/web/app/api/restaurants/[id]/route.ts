import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Restaurant } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);

const patchSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  cuisine: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  settings: z
    .object({
      taxRate: z.number().nonnegative().optional(),
      serviceCharge: z.number().nonnegative().optional(),
      minimumOrderAmount: z.number().nonnegative().optional(),
      deliveryCharge: z.number().nonnegative().optional(),
      packagingCharge: z.number().nonnegative().optional(),
    })
    .optional(),
});

async function authorize() {
  const session = await getSession();
  if (!session || !ROLE_ALLOW.has(session.role)) {
    return { error: NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 }) };
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return { error: NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 }) };
  }
  return { hotelId: new Types.ObjectId(hotel._id) };
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await authorize();
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }
  await connectDb();

  const update: Record<string, unknown> = {};
  const d = parsed.data;
  if (d.name) update.name = d.name;
  if (d.description !== undefined) update.description = d.description;
  if (d.email !== undefined) update.email = d.email || undefined;
  if (d.phone !== undefined) update.phone = d.phone;
  if (d.cuisine) update.cuisine = d.cuisine;
  if (d.features) update.features = d.features;
  if (d.isActive !== undefined) update.isActive = d.isActive;
  if (d.settings?.taxRate !== undefined) update["settings.taxRate"] = d.settings.taxRate;
  if (d.settings?.serviceCharge !== undefined) update["settings.serviceCharge"] = d.settings.serviceCharge;
  if (d.settings?.minimumOrderAmount !== undefined) update["settings.minimumOrderAmount"] = d.settings.minimumOrderAmount;
  if (d.settings?.deliveryCharge !== undefined) update["settings.deliveryCharge"] = d.settings.deliveryCharge;
  if (d.settings?.packagingCharge !== undefined) update["settings.packagingCharge"] = d.settings.packagingCharge;

  const r = await Restaurant.findOneAndUpdate(
    { _id: new Types.ObjectId(id), hotelId: auth.hotelId },
    { $set: update },
    { new: true },
  ).lean();
  if (!r) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: { id: String(r._id) } });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await authorize();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  await connectDb();
  const r = await Restaurant.findOneAndDelete({ _id: new Types.ObjectId(id), hotelId: auth.hotelId }).lean();
  if (!r) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: { deleted: true } });
}
