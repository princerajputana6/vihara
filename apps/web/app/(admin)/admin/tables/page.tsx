import { connectDb, Table, Restaurant, QrCode } from "@atithira/database";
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
  qrCodeId?: unknown;
}
interface RawResto { _id: unknown; name: string }
interface RawQr {
  _id: unknown;
  referenceId?: unknown;
  qrImageUrl?: string | null;
}

export default async function TablesPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  const [tableDocs, restDocs] = hotel
    ? await Promise.all([
        Table.find({ hotelId: hotel._id })
          .select("tableNumber restaurantId floor section capacity status qrCodeId")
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

  // Fetch QR images for tables that have a qrCodeId
  const tableIds = tableDocs.map((t) => String(t._id));
  const qrDocs = hotel && tableIds.length
    ? await QrCode.find({ hotelId: hotel._id, referenceType: "Table", referenceId: { $in: tableIds } })
        .select("referenceId qrImageUrl")
        .lean<RawQr[]>()
        .exec()
    : [];

  const qrByTableId = new Map(qrDocs.map((q) => [String(q.referenceId), q]));

  const restaurants: RestaurantOption[] = restDocs.map((r) => ({ _id: String(r._id), name: r.name }));
  const restMap = new Map(restaurants.map((r) => [r._id, r.name]));

  const tables: TableRow[] = tableDocs.map((t) => {
    const restId = t.restaurantId ? String(t.restaurantId) : undefined;
    const qr = qrByTableId.get(String(t._id));
    return {
      _id: String(t._id),
      tableNumber: t.tableNumber,
      restaurantId: restId,
      restaurantName: restId ? restMap.get(restId) : undefined,
      floor: t.floor,
      section: t.section,
      capacity: t.capacity,
      status: t.status,
      qrCodeId: t.qrCodeId ? String(t.qrCodeId) : (qr ? String(qr._id) : null),
      qrImageUrl: qr?.qrImageUrl ?? null,
    };
  });

  return (
    <TablesManager hotelName={hotel?.name ?? "this hotel"} tables={tables} restaurants={restaurants} />
  );
}
