import { connectDb, Restaurant, MenuCategory, MenuItem } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { RestaurantMenuManager } from "@/components/RestaurantMenuManager";

interface RawCategory { _id: unknown; name: string; sortOrder?: number }
interface RawItem {
  _id: unknown;
  name: string;
  description?: string;
  price: number;
  isVegetarian?: boolean;
  isAvailable: boolean;
  tags?: string[];
  category: unknown;
  preparationTime?: number;
  spiceLevel?: number;
}

export default async function RestaurantMenuPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const hotel = await getActiveHotel();
  await connectDb();

  const restaurant = hotel
    ? await Restaurant.findOne({
        _id: new Types.ObjectId(id),
        hotelId: new Types.ObjectId(hotel._id),
      })
        .select("name")
        .lean()
        .exec()
    : null;

  if (!restaurant) notFound();

  const [categories, items] = await Promise.all([
    MenuCategory.find({ hotelId: new Types.ObjectId(hotel!._id), restaurantId: new Types.ObjectId(id) })
      .sort({ sortOrder: 1 })
      .lean<RawCategory[]>()
      .exec(),
    MenuItem.find({ hotelId: new Types.ObjectId(hotel!._id), restaurantId: new Types.ObjectId(id) })
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean<RawItem[]>()
      .exec(),
  ]);

  return (
    <RestaurantMenuManager
      restaurantId={id}
      restaurantName={restaurant.name}
      initialItems={items.map((i) => ({
        _id: String(i._id),
        name: i.name,
        description: i.description,
        price: i.price,
        isVegetarian: i.isVegetarian,
        isAvailable: i.isAvailable,
        tags: i.tags,
        category: String(i.category),
        preparationTime: i.preparationTime,
        spiceLevel: i.spiceLevel,
      }))}
      categories={categories.map((c) => ({ _id: String(c._id), name: c.name, sortOrder: c.sortOrder }))}
    />
  );
}
