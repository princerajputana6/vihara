import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Table } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);
const STATUS = ["available", "occupied", "reserved", "cleaning", "out_of_service"] as const;

const patchSchema = z.object({
  tableNumber: z.string().trim().min(1).optional(),
  restaurantId: z.string().optional().nullable(),
  floor: z.string().optional(),
  section: z.string().trim().min(1).max(40).optional(),
  capacity: z.number().int().min(1).optional(),
  status: z.enum(STATUS).optional(),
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
  if (d.tableNumber) update.tableNumber = d.tableNumber;
  if (d.restaurantId !== undefined) {
    update.restaurantId = d.restaurantId ? new Types.ObjectId(d.restaurantId) : null;
  }
  if (d.floor !== undefined) update.floor = d.floor;
  if (d.section) update.section = d.section.toLowerCase();
  if (d.capacity !== undefined) update.capacity = d.capacity;
  if (d.status) update.status = d.status;

  const t = await Table.findOneAndUpdate(
    { _id: new Types.ObjectId(id), hotelId: auth.hotelId },
    { $set: update },
    { new: true },
  ).lean();
  if (!t) return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  return NextResponse.json({ success: true, data: { id: String(t._id) } });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await authorize();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  await connectDb();
  const t = await Table.findOneAndDelete({ _id: new Types.ObjectId(id), hotelId: auth.hotelId }).lean();
  if (!t) return NextResponse.json({ success: false, error: { code: "NOT_FOUND" } }, { status: 404 });
  return NextResponse.json({ success: true, data: { deleted: true } });
}
