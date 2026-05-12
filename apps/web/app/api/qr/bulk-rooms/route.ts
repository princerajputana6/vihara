import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb, Room } from "@atithira/database";
import { getSession } from "@/lib/session";
import { getActiveHotel } from "@/lib/hotel";
import { generateQrInProcess } from "@/lib/generateQr";

const ROLE_ALLOW = new Set(["admin", "manager"]);

/**
 * POST /api/qr/bulk-rooms
 * Generates QR codes for all active rooms that don't have one yet.
 * Optionally accepts { roomIds: string[] } to target specific rooms.
 */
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

  const body = await req.json().catch(() => ({}));
  const specificIds: string[] | undefined = Array.isArray(body?.roomIds) ? body.roomIds : undefined;

  await connectDb();
  const hotelId = new Types.ObjectId(hotel._id);
  const createdBy = session.sub ? new Types.ObjectId(session.sub) : undefined;

  const roomQuery: Record<string, unknown> = {
    hotelId,
    isActive: true,
    $or: [{ qrCode: null }, { qrCode: { $exists: false } }],
  };
  if (specificIds?.length) {
    roomQuery._id = { $in: specificIds.map((id) => new Types.ObjectId(id)) };
  }

  const rooms = await Room.find(roomQuery)
    .select("_id roomNumber")
    .sort({ floor: 1, roomNumber: 1 })
    .lean()
    .exec();

  if (rooms.length === 0) {
    return NextResponse.json({
      success: true,
      data: { generated: 0, failed: 0, total: 0, message: "All rooms already have QR codes." },
    });
  }

  let generated = 0;
  let failed = 0;

  for (const room of rooms) {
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
      generated++;
    } catch {
      failed++;
    }
  }

  return NextResponse.json({
    success: true,
    data: { generated, failed, total: rooms.length },
  });
}
