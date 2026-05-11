"use client";
import { useEffect, useMemo, useState } from "react";
import { ShoppingBag, Minus, Plus, X, Check, MapPin, ScanLine } from "lucide-react";

interface Item {
  _id: string;
  name: string;
  description?: string;
  price: number;
  discountedPrice?: number;
  images?: string[];
  tags?: string[];
  isVegetarian?: boolean;
  category: string;
  isAvailable: boolean;
}
interface Category { _id: string; name: string }
interface Hotel { _id: string; name: string; slug: string; primaryColor?: string }

interface CartLine { item: Item; qty: number }

interface RazorpayResp {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

export function CustomerMenu({
  hotel,
  categories,
  items,
  qrCode,
  qrInfo,
}: {
  hotel: Hotel;
  categories: Category[];
  items: Item[];
  qrCode?: string;
  qrInfo?: { type: string; label?: string };
}) {
  const [activeCat, setActiveCat] = useState<string>("all");
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [phase, setPhase] = useState<"idle" | "placing" | "paying" | "verifying">("idle");
  const [placed, setPlaced] = useState<{ orderNumber: string; total: number; paid: boolean } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Lazy-load Razorpay checkout
  useEffect(() => {
    if (typeof window === "undefined" || window.Razorpay) return;
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
  }, []);

  const visible = useMemo(
    () => (activeCat === "all" ? items : items.filter((i) => i.category === activeCat)),
    [items, activeCat],
  );
  const subtotal = useMemo(
    () => Object.values(cart).reduce((s, l) => s + (l.item.discountedPrice ?? l.item.price) * l.qty, 0),
    [cart],
  );
  const itemCount = useMemo(() => Object.values(cart).reduce((s, l) => s + l.qty, 0), [cart]);

  function add(item: Item) {
    setCart((c) => ({ ...c, [item._id]: { item, qty: (c[item._id]?.qty ?? 0) + 1 } }));
  }
  function remove(item: Item) {
    setCart((c) => {
      const cur = c[item._id]?.qty ?? 0;
      if (cur <= 1) {
        const { [item._id]: _, ...rest } = c;
        return rest;
      }
      return { ...c, [item._id]: { item, qty: cur - 1 } };
    });
  }

  async function startCheckout() {
    if (Object.keys(cart).length === 0 || !name || !phone) {
      setErr("Please add items, your name and phone.");
      return;
    }
    setPhase("placing");
    setErr(null);
    try {
      // 1. Create Atithira order
      const orderRes = await fetch(
        `${process.env.NEXT_PUBLIC_ORDER_SERVICE_URL ?? "http://localhost:4002"}/api/orders/guest`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hotelSlug: hotel.slug,
            qrCode,
            orderType: qrInfo?.type === "room" ? "room_service" : qrInfo?.type === "table" ? "dine_in" : "takeaway",
            customer: { name, phone },
            items: Object.values(cart).map((l) => ({ menuItemId: l.item._id, quantity: l.qty })),
          }),
        },
      );
      const orderJson = await orderRes.json();
      if (!orderJson.success) throw new Error(orderJson.error?.message ?? "Order failed");
      const order = orderJson.data.order as { _id: string; orderNumber: string; pricing: { total: number } };

      // 2. Create Razorpay order
      setPhase("paying");
      const rzpRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order._id, amount: order.pricing.total }),
      });
      const rzpJson = await rzpRes.json();
      if (!rzpJson.success) throw new Error(rzpJson.error?.message ?? "Payment init failed");
      const { razorpayOrderId, amount, currency, keyId } = rzpJson.data as {
        razorpayOrderId: string; amount: number; currency: string; keyId: string;
      };

      // 3. Open Razorpay checkout
      if (!window.Razorpay) throw new Error("Payment SDK not ready, please try again.");
      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: hotel.name,
        description: `Order ${order.orderNumber}`,
        order_id: razorpayOrderId,
        prefill: { name, contact: phone },
        theme: { color: hotel.primaryColor ?? "#D4A24C" },
        modal: {
          ondismiss: () => {
            setPhase("idle");
            setPlaced({ orderNumber: order.orderNumber, total: order.pricing.total, paid: false });
            setCart({});
            setShowCart(false);
          },
        },
        handler: async (resp: RazorpayResp) => {
          setPhase("verifying");
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: order._id,
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            const verifyJson = await verifyRes.json();
            if (!verifyJson.success) throw new Error(verifyJson.error?.message ?? "Verification failed");
            setPlaced({ orderNumber: order.orderNumber, total: order.pricing.total, paid: true });
            setCart({});
            setShowCart(false);
          } catch (e) {
            setErr((e as Error).message);
          } finally {
            setPhase("idle");
          }
        },
      });
      rzp.open();
    } catch (e) {
      setErr((e as Error).message);
      setPhase("idle");
    }
  }

  if (placed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-white to-orange-50 p-6">
        <div className="card text-center max-w-md w-full">
          <div className={`h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl ${placed.paid ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"}`}>
            <Check size={32} />
          </div>
          <h1 className="font-display text-3xl text-slate-900 mb-1">
            {placed.paid ? "Payment received!" : "Order placed"}
          </h1>
          <p className="font-mono text-sm text-slate-500">{placed.orderNumber}</p>
          <p className="text-3xl font-semibold mt-3 text-slate-900">₹{placed.total}</p>
          <p className="text-sm text-slate-500 mt-4">
            {placed.paid ? "We'll let you know when it's ready." : "Payment is pending — please complete to confirm your order."}
          </p>
          <button onClick={() => setPlaced(null)} className="btn-secondary mt-5 w-full">Order more</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 pt-5 pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-2xl md:text-3xl text-slate-900 truncate">{hotel.name}</h1>
              {qrInfo && (
                <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500">
                  <MapPin size={12} />
                  <span>
                    {qrInfo.type === "room" ? "Room service" : qrInfo.type === "table" ? "Dine-in" : "Takeaway"}
                    {qrInfo.label && ` · ${qrInfo.label}`}
                  </span>
                </div>
              )}
            </div>
            <a href="/" className="text-slate-400 hover:text-slate-600 p-2 -mr-2" title="Scan again">
              <ScanLine size={20} />
            </a>
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-thin">
          <button
            onClick={() => setActiveCat("all")}
            className={pillCls(activeCat === "all")}
          >
            All
          </button>
          {categories.map((c) => (
            <button key={c._id} onClick={() => setActiveCat(c._id)} className={pillCls(activeCat === c._id)}>
              {c.name}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-3">
        {visible.length === 0 && (
          <div className="card text-center text-slate-500">No items in this category yet.</div>
        )}
        {visible.map((it) => {
          const qty = cart[it._id]?.qty ?? 0;
          const price = it.discountedPrice ?? it.price;
          return (
            <div key={it._id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`h-3 w-3 rounded-sm border-2 inline-block ${it.isVegetarian ? "border-emerald-500" : "border-rose-500"}`}>
                    <span className={`block h-1 w-1 rounded-full mx-auto mt-[1px] ${it.isVegetarian ? "bg-emerald-500" : "bg-rose-500"}`} />
                  </span>
                  <p className="font-semibold text-slate-900">{it.name}</p>
                </div>
                {it.description && <p className="text-xs text-slate-500 line-clamp-2 mb-2">{it.description}</p>}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-semibold text-slate-900">₹{price}</span>
                  {it.discountedPrice && it.discountedPrice < it.price && (
                    <span className="text-xs text-slate-400 line-through">₹{it.price}</span>
                  )}
                  {it.tags?.slice(0, 2).map((t) => (
                    <span key={t} className="text-[10px] uppercase tracking-wide bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              {qty === 0 ? (
                <button
                  onClick={() => add(it)}
                  className="text-sm font-semibold text-brand-700 border-2 border-brand-200 hover:border-brand-400 hover:bg-brand-50 px-4 py-2 rounded-lg transition flex-shrink-0"
                >
                  Add
                </button>
              ) : (
                <div className="flex items-center border-2 border-brand-500 rounded-lg overflow-hidden flex-shrink-0">
                  <button onClick={() => remove(it)} className="px-3 py-2 text-brand-700 hover:bg-brand-50"><Minus size={14} /></button>
                  <span className="text-sm font-semibold w-6 text-center">{qty}</span>
                  <button onClick={() => add(it)} className="px-3 py-2 text-brand-700 hover:bg-brand-50"><Plus size={14} /></button>
                </div>
              )}
            </div>
          );
        })}
      </main>

      {itemCount > 0 && !showCart && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-4 left-4 right-4 max-w-md mx-auto bg-slate-900 text-white rounded-xl py-3.5 px-5 flex items-center justify-between shadow-elevated hover:bg-slate-800 transition"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <ShoppingBag size={20} />
              <span className="absolute -top-1.5 -right-1.5 h-4 w-4 bg-brand-500 text-[10px] rounded-full flex items-center justify-center font-bold">{itemCount}</span>
            </div>
            <span className="font-medium">View cart</span>
          </div>
          <span className="font-semibold">₹{subtotal}</span>
        </button>
      )}

      {showCart && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowCart(false)}>
          <div className="w-full sm:max-w-md bg-white sm:rounded-2xl shadow-elevated max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="font-semibold text-lg">Your order</h2>
              <button onClick={() => setShowCart(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {Object.values(cart).map((l) => (
                <div key={l.item._id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="flex-1">
                    <p className="text-slate-900">{l.item.name}</p>
                    <p className="text-xs text-slate-500">₹{l.item.discountedPrice ?? l.item.price} × {l.qty}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-slate-200 rounded-md overflow-hidden">
                      <button onClick={() => remove(l.item)} className="px-2 py-1 text-slate-600 hover:bg-slate-50"><Minus size={12} /></button>
                      <span className="w-5 text-center text-xs font-semibold">{l.qty}</span>
                      <button onClick={() => add(l.item)} className="px-2 py-1 text-slate-600 hover:bg-slate-50"><Plus size={12} /></button>
                    </div>
                    <span className="w-14 text-right font-medium">₹{(l.item.discountedPrice ?? l.item.price) * l.qty}</span>
                  </div>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              <div className="space-y-2 pt-3 border-t border-slate-200">
                <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
                <input className="input" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              {err && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{err}</p>}
              <button
                onClick={startCheckout}
                disabled={phase !== "idle"}
                className="btn-primary w-full"
              >
                {phase === "placing" && "Placing order…"}
                {phase === "paying" && "Opening payment…"}
                {phase === "verifying" && "Verifying payment…"}
                {phase === "idle" && `Pay ₹${subtotal}`}
              </button>
              <p className="text-[11px] text-slate-400 text-center">
                Secured by Razorpay · UPI, cards & netbanking
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function pillCls(active: boolean) {
  return `whitespace-nowrap px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
    active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
  }`;
}
