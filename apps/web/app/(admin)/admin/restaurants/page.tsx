import { connectDb, Restaurant } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { RestaurantsManager, type RestaurantRow } from "@/components/RestaurantsManager";

interface Raw {
  _id: unknown;
  name: string;
  description?: string;
  email?: string;
  phone?: string;
  cuisine?: string[];
  features?: string[];
  isActive: boolean;
  settings?: { taxRate?: number; serviceCharge?: number };
}

export default async function RestaurantsPage() {
  const hotel = await getActiveHotel();
  await connectDb();
  const docs = hotel
    ? await Restaurant.find({ hotelId: hotel._id })
        .select("name description email phone cuisine features isActive settings")
        .sort({ createdAt: -1 })
        .lean<Raw[]>()
        .exec()
    : [];

  const rows: RestaurantRow[] = docs.map((r) => ({
    _id: String(r._id),
    name: r.name,
    description: r.description,
    email: r.email,
    phone: r.phone,
    cuisine: r.cuisine,
    features: r.features,
    isActive: r.isActive,
    settings: r.settings,
  }));

  return <RestaurantsManager hotelName={hotel?.name ?? "this hotel"} restaurants={rows} />;
}
