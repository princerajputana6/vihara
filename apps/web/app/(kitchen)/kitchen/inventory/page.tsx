import { connectDb, Inventory } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { Types } from "mongoose";
import { KitchenInventory, type InventoryItem } from "./KitchenInventory";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function KitchenInventoryPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  const docs = hotel
    ? await Inventory.find({ hotel: new Types.ObjectId(hotel._id) })
        .sort({ status: 1, name: 1 })
        .lean()
        .exec()
    : [];

  const items: InventoryItem[] = docs.map((i) => ({
    _id: String(i._id),
    itemCode: i.itemCode ?? "",
    name: i.name,
    description: i.description,
    category: i.category,
    unit: i.unit,
    currentStock: i.currentStock ?? 0,
    minimumStock: i.minimumStock ?? 0,
    maximumStock: i.maximumStock ?? 0,
    reorderLevel: i.reorderLevel ?? 0,
    costPrice: i.costPrice ?? 0,
    status: i.status ?? "in_stock",
    supplier: i.supplier ? { name: i.supplier.name, contact: i.supplier.contact } : undefined,
    location: i.location,
    lastRestockedAt: i.lastRestockedAt?.toISOString(),
  }));

  return <KitchenInventory initial={items} />;
}
