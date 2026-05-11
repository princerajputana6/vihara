import { connectDb, Room } from "@atithira/database";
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
}

export default async function RoomsPage() {
  const hotel = await getActiveHotel();
  await connectDb();
  const docs = hotel
    ? await Room.find({ hotelId: hotel._id })
        .select("roomNumber roomType floor status pricing capacity amenities")
        .sort({ floor: 1, roomNumber: 1 })
        .lean<RawRoom[]>()
        .exec()
    : [];

  const rooms: RoomRow[] = docs.map((r) => ({
    _id: String(r._id),
    roomNumber: r.roomNumber,
    roomType: r.roomType,
    floor: r.floor,
    status: r.status,
    pricing: r.pricing,
    capacity: r.capacity,
    amenities: r.amenities,
  }));

  return <RoomsManager hotelName={hotel?.name ?? "this hotel"} rooms={rooms} />;
}
