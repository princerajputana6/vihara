import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb, Room } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";
import { generateQrInProcess } from "@/lib/generateQr";

/**
 * Register many rooms at once. Designed for admins who want to provision a
 * whole property quickly — e.g. "Ground floor: 4 rooms; First: 6; Second: 6".
 *
 * Two input modes:
 *  - groups: list of floor groups with a count + numbering rules
 *  - rooms:  flat list of explicit room numbers (rarely used directly, but
 *            we accept it for power users)
 *
 * Number generation per group:
 *   pattern         = "{floor}{seq}"      (default)
 *   floor token     = `floorLabel` if set, else the numeric `floor`
 *   seq             = padded to `pad` digits (default 2), starting from
 *                     `startAt` (default 1)
 *   For floor 1 with count=6, pad=2, startAt=1 → "101","102",…,"106"
 *
 * Duplicates: any room number already in this hotel is skipped (returned in
 * `skipped`); the rest are created. Returns counts.
 */

const ROLE_ALLOW = new Set(["admin", "manager"]);
const ROOM_TYPES = ["single", "double", "deluxe", "suite", "penthouse", "family"] as const;

const groupSchema = z.object({
  count: z.number().int().min(1).max(500),
  floor: z.number().int().optional(),
  floorLabel: z.string().optional(),
  pattern: z.string().optional(), // e.g. "{floor}{seq}"  or  "G-{seq}"
  pad: z.number().int().min(0).max(6).optional(),
  startAt: z.number().int().min(0).optional(),
  roomType: z.enum(ROOM_TYPES).optional(),
  basePrice: z.number().nonnegative().optional(),
});

const bodySchema = z.object({
  groups: z.array(groupSchema).optional(),
  rooms: z
    .array(
      z.object({
        roomNumber: z.string().trim().min(1),
        floor: z.number().int().optional(),
        roomType: z.enum(ROOM_TYPES).optional(),
        basePrice: z.number().nonnegative().optional(),
      }),
    )
    .optional(),
});

function expandGroup(g: z.infer<typeof groupSchema>): { roomNumber: string; floor?: number; roomType?: string; basePrice?: number }[] {
  const pad = g.pad ?? 2;
  const start = g.startAt ?? 1;
  const floorToken = g.floorLabel ?? (g.floor != null ? String(g.floor) : "");
  const pattern = g.pattern ?? "{floor}{seq}";
  const out: { roomNumber: string; floor?: number; roomType?: string; basePrice?: number }[] = [];
  for (let i = 0; i < g.count; i++) {
    const seq = String(start + i).padStart(pad, "0");
    const roomNumber = pattern.replace("{floor}", floorToken).replace("{seq}", seq);
    out.push({ roomNumber, floor: g.floor, roomType: g.roomType, basePrice: g.basePrice });
  }
  return out;
}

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
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_INPUT", message: parsed.error.message } },
      { status: 400 },
    );
  }
  if (!parsed.data.groups?.length && !parsed.data.rooms?.length) {
    return NextResponse.json(
      { success: false, error: { code: "EMPTY", message: "Provide at least one group or room." } },
      { status: 400 },
    );
  }

  await connectDb();
  const hotelId = new Types.ObjectId(hotel._id);

  // Build the desired list
  const desired: { roomNumber: string; floor?: number; roomType?: string; basePrice?: number }[] = [];
  if (parsed.data.groups) {
    for (const g of parsed.data.groups) desired.push(...expandGroup(g));
  }
  if (parsed.data.rooms) desired.push(...parsed.data.rooms);

  // Deduplicate within the input (caller may overlap groups by accident)
  const byNumber = new Map(desired.map((d) => [d.roomNumber, d]));

  // Skip any room number already in this hotel
  const existing = await Room.find({
    hotelId,
    roomNumber: { $in: Array.from(byNumber.keys()) },
  })
    .select("roomNumber")
    .lean();
  const existingSet = new Set(existing.map((e) => e.roomNumber));

  const toInsert = Array.from(byNumber.values())
    .filter((d) => !existingSet.has(d.roomNumber))
    .map((d) => ({
      hotelId,
      roomNumber: d.roomNumber,
      roomType: d.roomType ?? "double",
      floor: d.floor,
      capacity: { adults: 2, children: 0, total: 2 },
      amenities: [],
      pricing: { basePrice: d.basePrice ?? 0, extraPersonCharge: 0 },
      status: "available",
      isActive: true,
      metadata: { createdBy: session.sub ? new Types.ObjectId(session.sub) : undefined },
    }));

  const inserted = toInsert.length > 0 ? await Room.insertMany(toInsert, { ordered: false }) : [];

  // Auto-generate a QR code for every newly created room (in-process, no microservice)
  const createdBy = session.sub ? new Types.ObjectId(session.sub) : undefined;
  let qrGenerated = 0;
  for (const room of inserted) {
    try {
      await generateQrInProcess({
        hotelId,
        hotelSubdomain: hotel.subdomain,
        type: "room",
        referenceType: "Room",
        referenceId: String(room._id),
        label: `Room ${room.roomNumber}`,
        createdBy,
      });
      qrGenerated++;
    } catch {
      // Non-fatal — room is created, QR can be generated later
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      requested: desired.length,
      created: inserted.length,
      skipped: existingSet.size,
      skippedNumbers: Array.from(existingSet),
      qrGenerated,
    },
  });
}
