import { connectDb, QrCode, Table, Room, Restaurant } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";
import { GenerateQrButton, type QrOption } from "./GenerateQrButton";

interface QrRow {
  _id: string;
  type: string;
  referenceType?: string | null;
  code: string;
  url: string;
  qrImageUrl?: string | null;
  label?: string;
  scanCount: number;
  isActive: boolean;
  referenceId?: string;
  createdAt: string;
}
interface RawTable { _id: unknown; tableNumber: string }
interface RawRoom { _id: unknown; roomNumber: string; roomType?: string; qrCode?: string | null }
interface RawResto { _id: unknown; name: string }

export default async function QrPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  const [qrs, tables, rooms, restaurants] = hotel
    ? await Promise.all([
        QrCode.find({ hotelId: hotel._id }).sort({ createdAt: -1 }).lean<QrRow[]>().exec(),
        Table.find({ hotelId: hotel._id, isActive: true }).select("_id tableNumber").sort({ tableNumber: 1 }).lean<RawTable[]>().exec(),
        Room.find({ hotelId: hotel._id, isActive: true }).select("_id roomNumber roomType qrCode").sort({ roomNumber: 1 }).lean<RawRoom[]>().exec(),
        Restaurant.find({ hotelId: hotel._id, isActive: true }).select("_id name").sort({ name: 1 }).lean<RawResto[]>().exec(),
      ])
    : [[], [], [], []];

  const tableOpts: QrOption[] = tables.map((t) => ({ id: String(t._id), label: `Table ${t.tableNumber}` }));
  const roomOpts: QrOption[] = rooms.map((r) => ({
    id: String(r._id),
    label: `Room ${r.roomNumber}${r.roomType ? ` · ${r.roomType}` : ""}`,
  }));
  const restOpts: QrOption[] = restaurants.map((r) => ({ id: String(r._id), label: r.name }));

  // Rooms that don't have a QR yet — used to show the bulk generate button
  const roomsWithoutQr = rooms.filter((r) => !r.qrCode).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">QR Codes</h1>
          <p className="page-subtitle">{qrs.length} active codes for tables, rooms, restaurants and menus</p>
        </div>
        <GenerateQrButton
          tables={tableOpts}
          rooms={roomOpts}
          restaurants={restOpts}
          roomsWithoutQr={roomsWithoutQr}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {qrs.map((qr) => (
          <div key={String(qr._id)} className="card text-center">
            <div className="aspect-square mb-3 bg-slate-50 rounded-lg flex items-center justify-center overflow-hidden">
              {qr.qrImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr.qrImageUrl} alt={qr.label ?? qr.code} className="w-full h-full object-contain" />
              ) : (
                <span className="text-xs text-slate-400">QR not generated</span>
              )}
            </div>
            <p className="font-semibold text-slate-900">{qr.label ?? qr.code}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              <span className="capitalize">
                {qr.referenceType ? qr.referenceType.toLowerCase() : qr.type}
              </span>
              {" · "}
              {qr.scanCount} scans
            </p>
            <p className="text-[11px] text-slate-400 font-mono mt-1 truncate">{qr.code}</p>
          </div>
        ))}
        {qrs.length === 0 && (
          <div className="col-span-full card text-center py-16">
            <p className="text-sm text-slate-500">No QR codes yet. Click <strong>Generate QR</strong> to create one.</p>
          </div>
        )}
      </div>
    </div>
  );
}
