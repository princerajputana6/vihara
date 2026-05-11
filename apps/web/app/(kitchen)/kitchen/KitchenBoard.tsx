"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, CheckCircle2 } from "lucide-react";

export interface KdsOrder {
  _id: string;
  orderNumber: string;
  status: string;
  customer: { name?: string };
  location: { tableNumber?: string; roomNumber?: string };
  items: { name: string; quantity: number; notes?: string }[];
  specialInstructions?: string;
  timeline: { placedAt: string };
}

const NEXT: Record<string, string> = {
  pending: "preparing",
  confirmed: "preparing",
  preparing: "ready",
};

export function KitchenBoard({ initial }: { initial: KdsOrder[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function advance(id: string, current: string) {
    const next = NEXT[current];
    if (!next) return;
    setBusy(id);
    try {
      const r = await fetch(`/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (r.ok) {
        setOrders((prev) => prev.filter((o) => o._id !== id || next !== "ready"));
        router.refresh();
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Kitchen Display</h1>
          <p className="page-subtitle">{orders.length} orders in kitchen</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {orders.map((o) => {
          const elapsed = Math.round((Date.now() - new Date(o.timeline.placedAt).getTime()) / 60000);
          const overdue = elapsed > 15;
          return (
            <div key={o._id} className={`card border-l-4 ${overdue ? "border-l-rose-500" : "border-l-brand-500"}`}>
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-mono text-xs text-slate-500">{o.orderNumber}</p>
                  <p className="font-semibold mt-0.5">
                    {o.location?.tableNumber ?? (o.location?.roomNumber ? `Room ${o.location.roomNumber}` : "Takeaway")}
                    {" · "}{o.customer?.name ?? "Guest"}
                  </p>
                </div>
                <span className={overdue ? "tag-rose" : "tag-amber"}>
                  <Clock size={12} className="inline mr-1" />{elapsed}m
                </span>
              </div>

              <ul className="space-y-1 text-sm border-y border-slate-100 py-3 my-3">
                {o.items.map((it, i) => (
                  <li key={i} className="flex justify-between items-start">
                    <span><span className="text-brand-600 font-bold mr-2">{it.quantity}×</span>{it.name}</span>
                    {it.notes && <span className="text-xs text-amber-700 italic">{it.notes}</span>}
                  </li>
                ))}
              </ul>

              {o.specialInstructions && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2 py-1.5 mb-3">
                  ⚠ {o.specialInstructions}
                </p>
              )}

              <button
                disabled={busy === o._id || !NEXT[o.status]}
                onClick={() => advance(o._id, o.status)}
                className="btn-primary w-full"
              >
                <CheckCircle2 size={16} />
                {busy === o._id ? "…" : `Mark ${NEXT[o.status] ?? o.status}`}
              </button>
            </div>
          );
        })}
        {orders.length === 0 && <div className="col-span-full card text-center py-16"><p className="text-slate-500">No active orders. Take a breather.</p></div>}
      </div>
    </div>
  );
}
