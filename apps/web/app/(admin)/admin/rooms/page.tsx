import { connectDb, Room, QrCode } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { RoomsManager, type RoomRow } from "@/components/RoomsManager";

interface RawRoom {
  _id: unknown;
  roomNumber: string;
  roomType: string;
  floor?: number;
  status: string;
  pricing?: { basePrice?: number; extraPersonCharge?: number };
  capacity?: { adults?: number; children?: number };
  amenities?: string[];
  qrCode?: string | null;
}

interface RawQr {
  _id: unknown;
  referenceId?: unknown;
  code: string;
  qrImageUrl?: string | null;
}

export default async function RoomsPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  const docs = hotel
    ? await Room.find({ hotelId: hotel._id })
        .select("roomNumber roomType floor status pricing capacity amenities qrCode")
        .sort({ floor: 1, roomNumber: 1 })
        .lean<RawRoom[]>()
        .exec()
    : [];

  // Fetch QR images for rooms that have a qrCode
  const roomIds = docs.map((r) => String(r._id));
  const qrDocs = hotel && roomIds.length
    ? await QrCode.find({ hotelId: hotel._id, referenceType: "Room", referenceId: { $in: roomIds } })
        .select("referenceId code qrImageUrl")
        .lean<RawQr[]>()
        .exec()
    : [];

  const qrByRoomId = new Map(qrDocs.map((q) => [String(q.referenceId), q]));

  const rooms: RoomRow[] = docs.map((r) => {
    const qr = qrByRoomId.get(String(r._id));
    return {
      _id: String(r._id),
      roomNumber: r.roomNumber,
      roomType: r.roomType,
      floor: r.floor,
      status: r.status,
      pricing: r.pricing,
      capacity: r.capacity,
      amenities: r.amenities,
      qrCode: r.qrCode ?? qr?.code ?? null,
      qrImageUrl: qr?.qrImageUrl ?? null,
    };
  });

  return <RoomsManager hotelName={hotel?.name ?? "this hotel"} rooms={rooms} />;
}
