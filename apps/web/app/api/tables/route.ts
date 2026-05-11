import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Table } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";

const ROLE_ALLOW = new Set(["admin", "manager"]);
const STATUS = ["available", "occupied", "reserved", "cleaning", "out_of_service"] as const;

const createSchema = z.object({
  tableNumber: z.string().trim().min(1),
  restaurantId: z.string().optional(),
  floor: z.string().optional(),
  // Section is free-form (e.g. terrace, open, in-house, garden, poolside).
  section: z.string().trim().min(1).max(40).optional(),
  capacity: z.number().int().min(1).optional(),
  status: z.enum(STATUS).optional(),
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

  const hotelId = new Types.ObjectId(hotel._id);
  const dup = await Table.findOne({ hotelId, tableNumber: d.tableNumber }).lean();
  if (dup) {
    return NextResponse.json(
      { success: false, error: { code: "DUPLICATE", message: `Table ${d.tableNumber} already exists.` } },
      { status: 409 },
    );
  }

  const t = await Table.create({
    hotelId,
    restaurantId: d.restaurantId ? new Types.ObjectId(d.restaurantId) : undefined,
    tableNumber: d.tableNumber,
    floor: d.floor,
    section: (d.section ?? "indoor").toLowerCase(),
    capacity: d.capacity ?? 4,
    status: d.status ?? "available",
    isActive: true,
    metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
  });

  return NextResponse.json({ success: true, data: { id: String(t._id) } }, { status: 201 });
}
