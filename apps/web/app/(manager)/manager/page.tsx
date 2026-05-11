import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";

interface Order {
  _id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  customer: { name?: string; phone?: string };
  pricing: { total: number };
  timeline: { placedAt: string };
  items: { name: string; quantity: number }[];
  location?: { tableNumber?: string; roomNumber?: string };
}

const COLUMNS = [
  { key: "pending", label: "Pending", accent: "border-amber-300" },
  { key: "confirmed", label: "Confirmed", accent: "border-blue-300" },
  { key: "preparing", label: "Preparing", accent: "border-blue-400" },
  { key: "ready", label: "Ready", accent: "border-brand-400" },
  { key: "delivered", label: "Delivered", accent: "border-emerald-400" },
];

export default async function OrderBoard() {
  const token = await getAccessToken();
  const orders = await callService<Order[]>("order", "/api/orders?limit=100", { token }).catch(() => []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Order Board</h1>
          <p className="page-subtitle">Live view of every active order</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {COLUMNS.map((col) => {
          const items = orders.filter((o) => o.status === col.key);
          return (
            <div key={col.key} className={`bg-white rounded-xl border border-slate-200 border-t-4 ${col.accent} shadow-soft min-h-[400px]`}>
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">{col.label}</p>
                <span className="tag">{items.length}</span>
              </div>
              <div className="p-3 space-y-2">
                {items.map((o) => (
                  <div key={o._id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm hover:shadow-elevated transition">
                    <div className="flex justify-between mb-1">
                      <span className="font-mono text-xs text-slate-500">{o.orderNumber}</span>
                      <span className="text-sm font-semibold text-slate-900">₹{o.pricing.total}</span>
                    </div>
                    <p className="font-medium text-slate-900">{o.customer.name ?? "Guest"}</p>
                    {o.location?.tableNumber && <p className="text-xs text-brand-600 font-medium mt-0.5">{o.location.tableNumber}</p>}
                    {o.location?.roomNumber && <p className="text-xs text-brand-600 font-medium mt-0.5">Room {o.location.roomNumber}</p>}
                    <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                      {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-2">{new Date(o.timeline.placedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                ))}
                {items.length === 0 && <p className="text-xs text-slate-400 text-center py-4">No orders</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
