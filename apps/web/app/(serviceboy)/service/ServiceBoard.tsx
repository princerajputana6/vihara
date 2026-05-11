"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Truck, CheckCircle2 } from "lucide-react";

export interface ServiceOrder {
  _id: string;
  orderNumber: string;
  status: string;
  location: { tableNumber?: string; roomNumber?: string };
  customer: { name?: string };
  pricing: { total: number };
}

export function ServiceBoard({ initial }: { initial: ServiceOrder[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function deliver(id: string) {
    setBusy(id);
    try {
      const r = await fetch(`/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "delivered" }),
      });
      if (r.ok) {
        setOrders((prev) => prev.filter((o) => o._id !== id));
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
          <h1 className="page-title">Ready for Delivery</h1>
          <p className="page-subtitle">{orders.length} orders awaiting pickup</p>
        </div>
      </div>
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o._id} className="card flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="h-12 w-12 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                <Truck size={20} />
              </div>
              <div>
                <p className="font-mono text-xs text-slate-500">{o.orderNumber}</p>
                <p className="font-semibold mt-0.5">
                  {o.location.tableNumber ?? (o.location.roomNumber ? `Room ${o.location.roomNumber}` : "Takeaway")}
                </p>
                <p className="text-sm text-slate-500">{o.customer.name ?? "Guest"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-lg font-semibold text-slate-900">₹{o.pricing.total}</span>
              <button onClick={() => deliver(o._id)} disabled={busy === o._id} className="btn-primary">
                <CheckCircle2 size={16} /> {busy === o._id ? "…" : "Delivered"}
              </button>
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="card text-center py-16">
            <p className="text-slate-500">No orders ready for delivery right now.</p>
          </div>
        )}
      </div>
    </div>
  );
}
