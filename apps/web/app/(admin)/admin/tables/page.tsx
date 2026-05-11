import { connectDb, Table, Restaurant } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { TablesManager, type TableRow, type RestaurantOption } from "@/components/TablesManager";

interface RawTable {
  _id: unknown;
  tableNumber: string;
  restaurantId?: unknown;
  floor?: string;
  section: string;
  capacity: number;
  status: string;
}
interface RawResto { _id: unknown; name: string }

export default async function TablesPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  const [tableDocs, restDocs] = hotel
    ? await Promise.all([
        Table.find({ hotelId: hotel._id })
          .select("tableNumber restaurantId floor section capacity status")
          .sort({ section: 1, tableNumber: 1 })
          .lean<RawTable[]>()
          .exec(),
        Restaurant.find({ hotelId: hotel._id, isActive: true })
          .select("name")
          .sort({ name: 1 })
          .lean<RawResto[]>()
          .exec(),
      ])
    : [[], []];

  const restaurants: RestaurantOption[] = restDocs.map((r) => ({ _id: String(r._id), name: r.name }));
  const restMap = new Map(restaurants.map((r) => [r._id, r.name]));

  const tables: TableRow[] = tableDocs.map((t) => {
    const restId = t.restaurantId ? String(t.restaurantId) : undefined;
    return {
      _id: String(t._id),
      tableNumber: t.tableNumber,
      restaurantId: restId,
      restaurantName: restId ? restMap.get(restId) : undefined,
      floor: t.floor,
      section: t.section,
      capacity: t.capacity,
      status: t.status,
    };
  });

  return (
    <TablesManager hotelName={hotel?.name ?? "this hotel"} tables={tables} restaurants={restaurants} />
  );
}
