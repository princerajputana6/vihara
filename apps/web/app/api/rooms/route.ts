import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Room } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);

const ROOM_TYPES = ["single", "double", "deluxe", "suite", "penthouse", "family"] as const;
const ROOM_STATUS = ["available", "occupied", "reserved", "checkout", "maintenance", "cleaning"] as const;

const createSchema = z.object({
  roomNumber: z.string().trim().min(1),
  // roomType is now optional — admins commonly register rooms in bulk and
  // fill in the type per-room later.
  roomType: z.enum(ROOM_TYPES).optional(),
  floor: z.number().int().optional(),
  capacity: z
    .object({
      adults: z.number().int().min(1).default(1),
      children: z.number().int().min(0).default(0),
      total: z.number().int().min(1).optional(),
    })
    .optional(),
  basePrice: z.number().nonnegative().optional(),
  extraPersonCharge: z.number().nonnegative().optional(),
  amenities: z.array(z.string()).optional(),
  status: z.enum(ROOM_STATUS).optional(),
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
      { success: false, error: { code: "NO_HOTEL", message: "No hotel context for this request" } },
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

  const hotelId = new Types.ObjectId(hotel._id);
  const dup = await Room.findOne({ hotelId, roomNumber: d.roomNumber }).lean();
  if (dup) {
    return NextResponse.json(
      { success: false, error: { code: "DUPLICATE", message: `Room ${d.roomNumber} already exists.` } },
      { status: 409 },
    );
  }

  const adults = d.capacity?.adults ?? 1;
  const children = d.capacity?.children ?? 0;
  const room = await Room.create({
    hotelId,
    roomNumber: d.roomNumber,
    roomType: d.roomType ?? "double",
    floor: d.floor,
    capacity: { adults, children, total: d.capacity?.total ?? adults + children },
    amenities: d.amenities ?? [],
    pricing: { basePrice: d.basePrice ?? 0, extraPersonCharge: d.extraPersonCharge ?? 0 },
    status: d.status ?? "available",
    isActive: true,
    metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
  });

  return NextResponse.json({ success: true, data: { id: String(room._id) } }, { status: 201 });
}
