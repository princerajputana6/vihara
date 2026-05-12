import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, MenuItem } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW_EDIT = new Set(["admin", "manager", "kitchen_manager"]);
const ROLE_ALLOW_DELETE = new Set(["admin", "manager"]);

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  price: z.number().nonnegative().optional(),
  category: z.string().optional(),
  isVegetarian: z.boolean().optional(),
  spiceLevel: z.number().min(0).max(5).optional(),
  preparationTime: z.number().optional(),
  tags: z.array(z.string()).optional(),
  isAvailable: z.boolean().optional(),
});

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW_EDIT.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }
  await connectDb();
  const update: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.category) update.category = new Types.ObjectId(parsed.data.category);

  const item = await MenuItem.findOneAndUpdate(
    { _id: new Types.ObjectId(id), hotelId: new Types.ObjectId(hotel._id) },
    { $set: update },
    { new: true },
  ).lean();
  if (!item) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: item });
}

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return PATCH(req, ctx);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || !ROLE_ALLOW_DELETE.has(session.role)) {
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN" } }, { status: 403 });
  }
  const hotel = await getActiveHotel();
  if (!hotel) {
    return NextResponse.json({ success: false, error: { code: "NO_HOTEL" } }, { status: 400 });
  }
  const { id } = await ctx.params;
  await connectDb();
  const item = await MenuItem.findOneAndDelete({
    _id: new Types.ObjectId(id),
    hotelId: new Types.ObjectId(hotel._id),
  }).lean();
  if (!item) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: { deleted: true } });
}
