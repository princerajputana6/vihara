import { connectDb, Hotel, MenuItem, MenuCategory } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { withLandingDefaults } from "@/lib/landing";
import { LandingCustomizer } from "@/components/admin/LandingCustomizer";

export const dynamic = "force-dynamic";

export default async function AppearancePage() {
  const active = await getActiveHotel();
  await connectDb();

  if (!active) return <div className="card">No hotel context.</div>;

  const [hotelDoc, items, categories] = await Promise.all([
    Hotel.findById(active._id)
      .select("_id name slug subdomain logo primaryColor type contact address settings landing")
      .lean<Record<string, unknown>>()
      .exec(),
    MenuItem.find({ hotelId: active._id })
      .select("_id name price discountedPrice images isVegetarian category isAvailable description tags")
      .sort({ sortOrder: 1 })
      .lean<Record<string, unknown>[]>()
      .exec(),
    MenuCategory.find({ hotelId: active._id })
      .select("_id name sortOrder")
      .sort({ sortOrder: 1 })
      .lean<Record<string, unknown>[]>()
      .exec(),
  ]);

  if (!hotelDoc) return <div className="card">Hotel not found.</div>;

  const landing = withLandingDefaults(
    hotelDoc.landing as never,
    hotelDoc.name as string,
    hotelDoc.primaryColor as string,
  );

  // Serialize ObjectIds / dates to plain JSON for the client component.
  const plainHotel = JSON.parse(JSON.stringify(hotelDoc));
  const plainItems = JSON.parse(JSON.stringify(items));
  const plainCategories = JSON.parse(JSON.stringify(categories));

  return (
    <LandingCustomizer
      hotel={plainHotel}
      initialLanding={landing}
      items={plainItems}
      categories={plainCategories}
    />
  );
}
