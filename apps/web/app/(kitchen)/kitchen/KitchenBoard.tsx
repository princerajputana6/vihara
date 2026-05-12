"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, ChefHat, CheckCircle2, Bell, RefreshCw, X, Flame } from "lucide-react";

export interface KdsOrder {
  _id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  customer: { name?: string };
  location: { tableNumber?: string; roomNumber?: string };
  items: { name: string; quantity: number; notes?: string }[];
  specialInstructions?: string;
  pricing: { total: number };
  timeline: { placedAt: string };
}

const NEXT_STATUS: Record<string, string> = {
  pending: "confirmed",
  confirmed: "preparing",
  preparing: "ready",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "New",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
};

const COLUMNS: { key: string; label: string; color: string; bg: string }[] = [
  { key: "pending",   label: "New Orders",  color: "border-rose-500",   bg: "bg-rose-50" },
  { key: "confirmed", label: "Confirmed",   color: "border-amber-500",  bg: "bg-amber-50" },
  { key: "preparing", label: "Preparing",   color: "border-brand-500",  bg: "bg-brand-50" },
];

function elapsed(iso: string) {
  return Math.round((Date.now() - new Date(iso).getTime()) / 60000);
}

function locationLabel(o: KdsOrder) {
  if (o.location?.tableNumber) return `Table ${o.location.tableNumber}`;
  if (o.location?.roomNumber) return `Room ${o.location.roomNumber}`;
  return o.orderType === "takeaway" ? "Takeaway" : "Dine-in";
}

export function KitchenBoard({ initial }: { initial: KdsOrder[] }) {
  const [orders, setOrders] = useState<KdsOrder[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [polling, setPolling] = useState(true);
  const prevIds = useRef(new Set(initial.map((o) => o._id)));
  const audioCtx = useRef<AudioContext | null>(null);

  // Beep on new order
  function beep() {
    try {
      if (!audioCtx.current) audioCtx.current = new AudioContext();
      const ctx = audioCtx.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } catch { /* ignore */ }
  }

  const fetchOrders = useCallback(async () => {
    try {
      const r = await fetch("/api/orders?status=pending,confirmed,preparing&limit=100", {
        cache: "no-store",
      });
      const json = await r.json();
      if (!json.success) return;
      const fresh: KdsOrder[] = (json.data as KdsOrder[]).sort(
        (a, b) => new Date(a.timeline.placedAt).getTime() - new Date(b.timeline.placedAt).getTime(),
      );
      // Detect new orders
      const newIds = fresh.filter((o) => !prevIds.current.has(o._id));
      if (newIds.length > 0) beep();
      prevIds.current = new Set(fresh.map((o) => o._id));
      setOrders(fresh);
      setLastRefresh(new Date());
    } catch { /* ignore */ }
  }, []);

  // Auto-poll every 15 seconds
  useEffect(() => {
    if (!polling) return;
    const id = setInterval(fetchOrders, 15_000);
    return () => clearInterval(id);
  }, [polling, fetchOrders]);

  async function advance(id: string, current: string) {
    const next = NEXT_STATUS[current];
    if (!next) return;
    setBusy(id);
    try {
      const r = await fetch(`/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (r.ok) {
        if (next === "ready") {
          // Remove from board when ready
          setOrders((prev) => prev.filter((o) => o._id !== id));
          prevIds.current.delete(id);
        } else {
          setOrders((prev) =>
            prev.map((o) => (o._id === id ? { ...o, status: next } : o)),
          );
        }
      }
    } finally {
      setBusy(null);
    }
  }

  async function cancel(id: string) {
    if (!confirm("Cancel this order?")) return;
    setBusy(id);
    try {
      const r = await fetch(`/api/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (r.ok) {
        setOrders((prev) => prev.filter((o) => o._id !== id));
        prevIds.current.delete(id);
      }
    } finally {
      setBusy(null);
    }
  }

  const total = orders.length;
  const newCount = orders.filter((o) => o.status === "pending").length;

  return (
    <div>
      {/* Header */}
      <div className="page-header mb-6">
        <div className="flex items-center gap-3">
          <ChefHat size={24} className="text-brand-600" />
          <div>
            <h1 className="page-title">Kitchen Display</h1>
            <p className="page-subtitle">
              {total} active order{total !== 1 ? "s" : ""}
              {newCount > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 text-rose-600 font-semibold">
                  <Bell size={12} /> {newCount} new
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">
            Updated {lastRefresh.toLocaleTimeString()}
          </span>
          <button
            onClick={fetchOrders}
            className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1"
          >
            <RefreshCw size={13} /> Refresh
          </button>
          <button
            onClick={() => setPolling((v) => !v)}
            className={`btn-secondary !py-1.5 !px-3 text-xs ${polling ? "text-emerald-700" : "text-slate-500"}`}
          >
            {polling ? "● Auto" : "○ Paused"}
          </button>
        </div>
      </div>

      {/* KDS Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {COLUMNS.map((col) => {
          const colOrders = orders.filter((o) => o.status === col.key);
          return (
            <div key={col.key}>
              <div className={`flex items-center justify-between mb-3 px-1`}>
                <h2 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">
                  {col.label}
                </h2>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.bg} ${col.color.replace("border-", "text-")}`}>
                  {colOrders.length}
                </span>
              </div>

              <div className="space-y-3">
                {colOrders.map((o) => (
                  <OrderCard
                    key={o._id}
                    order={o}
                    colColor={col.color}
                    busy={busy === o._id}
                    onAdvance={() => advance(o._id, o.status)}
                    onCancel={() => cancel(o._id)}
                  />
                ))}
                {colOrders.length === 0 && (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
                    No orders here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderCard({
  order: o,
  colColor,
  busy,
  onAdvance,
  onCancel,
}: {
  order: KdsOrder;
  colColor: string;
  busy: boolean;
  onAdvance: () => void;
  onCancel: () => void;
}) {
  const mins = elapsed(o.timeline.placedAt);
  const overdue = mins > 15;
  const nextLabel = NEXT_STATUS[o.status]
    ? STATUS_LABEL[NEXT_STATUS[o.status]]
    : null;

  return (
    <div className={`bg-white rounded-xl border-l-4 ${colColor} shadow-sm border border-slate-200 overflow-hidden`}>
      {/* Card header */}
      <div className="px-4 pt-3 pb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[11px] text-slate-400 leading-none">{o.orderNumber}</p>
          <p className="font-semibold text-slate-900 mt-0.5 truncate">
            {locationLabel(o)}
          </p>
          {o.customer?.name && (
            <p className="text-xs text-slate-500 truncate">{o.customer.name}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${overdue ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
            {overdue && <Flame size={11} />}
            <Clock size={11} />
            {mins}m
          </span>
          <span className="text-[10px] text-slate-400 capitalize">
            {o.orderType.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="px-4 py-2 border-t border-slate-100 space-y-1">
        {o.items.map((it, i) => (
          <div key={i} className="flex items-start justify-between gap-2 text-sm">
            <span>
              <span className="font-bold text-brand-600 mr-1.5">{it.quantity}×</span>
              <span className="text-slate-800">{it.name}</span>
            </span>
            {it.notes && (
              <span className="text-[11px] text-amber-700 italic text-right">{it.notes}</span>
            )}
          </div>
        ))}
      </div>

      {/* Special instructions */}
      {o.specialInstructions && (
        <div className="mx-4 mb-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
          ⚠ {o.specialInstructions}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 pb-3 pt-2 flex gap-2">
        {nextLabel && (
          <button
            disabled={busy}
            onClick={onAdvance}
            className="btn-primary flex-1 !py-2 text-sm flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 size={14} />
            {busy ? "…" : `Mark ${nextLabel}`}
          </button>
        )}
        {o.status === "pending" && (
          <button
            disabled={busy}
            onClick={onCancel}
            className="btn-secondary !py-2 !px-3 text-slate-500 hover:text-rose-600"
            title="Cancel order"
          >
            <X size={14} />
          </button>
        )}
        {!nextLabel && (
          <div className="flex-1 text-center text-xs text-slate-400 py-2">
            No further action
          </div>
        )}
      </div>
    </div>
  );
}
