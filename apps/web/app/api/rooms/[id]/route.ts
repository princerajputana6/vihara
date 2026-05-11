import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Room } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);

const ROOM_TYPES = ["single", "double", "deluxe", "suite", "penthouse", "family"] as const;
const ROOM_STATUS = ["available", "occupied", "reserved", "checkout", "maintenance", "cleaning"] as const;

const patchSchema = z.object({
  roomNumber: z.string().trim().min(1).optional(),
  roomType: z.enum(ROOM_TYPES).optional(),
  floor: z.number().int().optional(),
  capacity: z.object({
    adults: z.number().int().min(1).optional(),
    children: z.number().int().min(0).optional(),
    total: z.number().int().min(1).optional(),
  }).optional(),
  basePrice: z.number().nonnegative().optional(),
  extraPersonCharge: z.number().nonnegative().optional(),
  amenities: z.array(z.string()).optional(),
  status: z.enum(ROOM_STATUS).optional(),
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
  if (parsed.data.roomNumber) update.roomNumber = parsed.data.roomNumber;
  if (parsed.data.roomType) update.roomType = parsed.data.roomType;
  if (parsed.data.floor !== undefined) update.floor = parsed.data.floor;
  if (parsed.data.capacity) update.capacity = parsed.data.capacity;
  if (parsed.data.basePrice !== undefined) update["pricing.basePrice"] = parsed.data.basePrice;
  if (parsed.data.extraPersonCharge !== undefined) update["pricing.extraPersonCharge"] = parsed.data.extraPersonCharge;
  if (parsed.data.amenities) update.amenities = parsed.data.amenities;
  if (parsed.data.status) update.status = parsed.data.status;

  const room = await Room.findOneAndUpdate(
    { _id: new Types.ObjectId(id), hotelId: auth.hotelId },
    { $set: update },
    { new: true },
  ).lean();
  if (!room) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Room not found" } },
      { status: 404 },
    );
  }
  return NextResponse.json({ success: true, data: { id: String(room._id) } });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await authorize();
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  await connectDb();
  const room = await Room.findOneAndDelete({ _id: new Types.ObjectId(id), hotelId: auth.hotelId }).lean();
  if (!room) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Room not found" } },
      { status: 404 },
    );
  }
  return NextResponse.json({ success: true, data: { deleted: true } });
}
