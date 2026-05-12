"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ChevronDown, ChevronUp, Clock, IndianRupee } from "lucide-react";

export interface QueueOrder {
  _id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  customer: { name?: string; phone?: string };
  location: { tableNumber?: string; roomNumber?: string };
  items: { name: string; quantity: number; unitPrice: number; total: number }[];
  pricing: { subtotal: number; tax: number; total: number };
  payment: { status: string };
  specialInstructions?: string;
  timeline: {
    placedAt: string;
    confirmedAt?: string;
    preparingAt?: string;
    readyAt?: string;
    deliveredAt?: string;
    cancelledAt?: string;
  };
}

const ALL_STATUSES = ["pending", "confirmed", "preparing", "ready", "served", "delivered", "cancelled"];

const STATUS_STYLE: Record<string, string> = {
  pending:          "bg-rose-100 text-rose-700",
  confirmed:        "bg-amber-100 text-amber-700",
  preparing:        "bg-blue-100 text-blue-700",
  ready:            "bg-emerald-100 text-emerald-700",
  served:           "bg-slate-100 text-slate-600",
  delivered:        "bg-slate-100 text-slate-600",
  out_for_delivery: "bg-purple-100 text-purple-700",
  cancelled:        "bg-red-100 text-red-500",
};

const NEXT_STATUS: Record<string, string> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
  ready: "served",
};

function fmt(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function locationLabel(o: QueueOrder) {
  if (o.location?.tableNumber) return `Table ${o.location.tableNumber}`;
  if (o.location?.roomNumber) return `Room ${o.location.roomNumber}`;
  return o.orderType.replace(/_/g, " ");
}

export function QueueBoard({ initial }: { initial: QueueOrder[] }) {
  const [orders, setOrders] = useState(initial);
  const [filter, setFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchOrders = useCallback(async () => {
    try {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const r = await fetch(`/api/orders?since=${encodeURIComponent(since)}&limit=200`, {
        cache: "no-store",
      });
      const json = await r.json();
      if (json.success) {
        setOrders(
          (json.data as QueueOrder[]).sort(
            (a, b) => new Date(b.timeline.placedAt).getTime() - new Date(a.timeline.placedAt).getTime(),
          ),
        );
        setLastRefresh(new Date());
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const id = setInterval(fetchOrders, 20_000);
    return () => clearInterval(id);
  }, [fetchOrders]);

  async function updateStatus(id: string, status: string) {
    setBusy(id);
    try {
      const r = await fetch(`/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await r.json();
      if (json.success) {
        setOrders((prev) =>
          prev.map((o) =>
            o._id === id
              ? {
                  ...o,
                  status,
                  timeline: {
                    ...o.timeline,
                    ...(status === "confirmed" ? { confirmedAt: new Date().toISOString() } : {}),
                    ...(status === "preparing" ? { preparingAt: new Date().toISOString() } : {}),
                    ...(status === "ready" ? { readyAt: new Date().toISOString() } : {}),
                    ...(status === "served" || status === "delivered" ? { deliveredAt: new Date().toISOString() } : {}),
                    ...(status === "cancelled" ? { cancelledAt: new Date().toISOString() } : {}),
                  },
                }
              : o,
          ),
        );
      }
    } finally {
      setBusy(null);
    }
  }

  const visible = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const counts = ALL_STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = orders.filter((o) => o.status === s).length;
    return acc;
  }, {});

  return (
    <div>
      {/* Header */}
      <div className="page-header mb-6">
        <div>
          <h1 className="page-title">Order Queue</h1>
          <p className="page-subtitle">Last 24 hours · {orders.length} orders</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Updated {lastRefresh.toLocaleTimeString()}</span>
          <button onClick={fetchOrders} className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1">
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-6">
        {ALL_STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(filter === s ? "all" : s)}
            className={`card !p-3 text-center transition ${filter === s ? "ring-2 ring-brand-500" : ""}`}
          >
            <p className="text-xl font-bold text-slate-900">{counts[s] ?? 0}</p>
            <p className="text-[10px] text-slate-500 capitalize mt-0.5">{s.replace(/_/g, " ")}</p>
          </button>
        ))}
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap mb-4">
        <button
          onClick={() => setFilter("all")}
          className={`tag ${filter === "all" ? "!bg-brand-600 !text-white" : ""}`}
        >
          All ({orders.length})
        </button>
        {ALL_STATUSES.filter((s) => counts[s] > 0).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(filter === s ? "all" : s)}
            className={`tag capitalize ${filter === s ? "!bg-brand-600 !text-white" : ""}`}
          >
            {s.replace(/_/g, " ")} ({counts[s]})
          </button>
        ))}
      </div>

      {/* Order list */}
      <div className="space-y-2">
        {visible.map((o) => {
          const isExpanded = expanded === o._id;
          const next = NEXT_STATUS[o.status];
          return (
            <div key={o._id} className="card !p-0 overflow-hidden">
              {/* Row */}
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 transition"
                onClick={() => setExpanded(isExpanded ? null : o._id)}
              >
                <div className="flex-1 min-w-0 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-0.5">
                  <div>
                    <p className="font-mono text-xs text-slate-400">{o.orderNumber}</p>
                    <p className="font-semibold text-sm text-slate-900 truncate">{locationLabel(o)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">{o.customer?.name ?? "Guest"}</p>
                    <p className="text-xs text-slate-400">{o.customer?.phone ?? ""}</p>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock size={11} /> {fmt(o.timeline.placedAt)}
                    </p>
                    <p className="text-xs text-slate-400 capitalize">{o.orderType.replace(/_/g, " ")}</p>
                  </div>
                  <div className="hidden sm:flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_STYLE[o.status] ?? "bg-slate-100 text-slate-600"}`}>
                      {o.status.replace(/_/g, " ")}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 flex items-center gap-0.5">
                      <IndianRupee size={12} />{o.pricing.total}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {next && (
                    <button
                      disabled={busy === o._id}
                      onClick={(e) => { e.stopPropagation(); updateStatus(o._id, next); }}
                      className="btn-primary !py-1.5 !px-3 text-xs"
                    >
                      {busy === o._id ? "…" : `→ ${next.replace(/_/g, " ")}`}
                    </button>
                  )}
                  {isExpanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                </div>
              </div>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="border-t border-slate-100 px-4 py-4 bg-slate-50 space-y-4">
                  {/* Items */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Items</p>
                    <div className="space-y-1">
                      {o.items.map((it, i) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span>
                            <span className="font-bold text-brand-600 mr-1.5">{it.quantity}×</span>
                            {it.name}
                          </span>
                          <span className="text-slate-600">₹{it.total}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-200 space-y-1 text-xs text-slate-500">
                      <div className="flex justify-between"><span>Subtotal</span><span>₹{o.pricing.subtotal}</span></div>
                      <div className="flex justify-between"><span>Tax</span><span>₹{o.pricing.tax}</span></div>
                      <div className="flex justify-between font-semibold text-slate-900 text-sm"><span>Total</span><span>₹{o.pricing.total}</span></div>
                    </div>
                  </div>

                  {/* Special instructions */}
                  {o.specialInstructions && (
                    <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                      ⚠ {o.specialInstructions}
                    </div>
                  )}

                  {/* Timeline */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Timeline</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      {[
                        ["Placed", o.timeline.placedAt],
                        ["Confirmed", o.timeline.confirmedAt],
                        ["Preparing", o.timeline.preparingAt],
                        ["Ready", o.timeline.readyAt],
                        ["Delivered", o.timeline.deliveredAt],
                        ["Cancelled", o.timeline.cancelledAt],
                      ].map(([label, ts]) => ts && (
                        <div key={label as string} className="bg-white rounded-lg border border-slate-200 px-3 py-2">
                          <p className="text-slate-400">{label as string}</p>
                          <p className="font-medium text-slate-700">{fmt(ts as string)}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-wrap">
                    {next && (
                      <button
                        disabled={busy === o._id}
                        onClick={() => updateStatus(o._id, next)}
                        className="btn-primary !py-2 text-sm"
                      >
                        {busy === o._id ? "…" : `Mark as ${next.replace(/_/g, " ")}`}
                      </button>
                    )}
                    {!["cancelled", "served", "delivered"].includes(o.status) && (
                      <button
                        disabled={busy === o._id}
                        onClick={() => updateStatus(o._id, "cancelled")}
                        className="btn-secondary !py-2 text-sm text-rose-600 hover:bg-rose-50"
                      >
                        Cancel order
                      </button>
                    )}
                    <span className={`self-center text-xs px-2 py-1 rounded-full font-medium capitalize ${STATUS_STYLE[o.payment.status] ?? "bg-slate-100 text-slate-600"}`}>
                      Payment: {o.payment.status}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {visible.length === 0 && (
          <div className="card text-center py-16">
            <p className="text-slate-500">No orders match this filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
