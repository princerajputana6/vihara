"use client";
import { ShoppingBag, Minus, Plus, X, Check } from "lucide-react";
import type { useCart } from "./useCart";

type Cart = ReturnType<typeof useCart>;

/**
 * Floating cart bar + slide-up order sheet + post-order confirmation.
 * Themed via the `--brand` CSS var set by the storefront wrapper.
 */
export function CartSheet({
  cart,
  open,
  setOpen,
}: {
  cart: Cart;
  open: boolean;
  setOpen: (v: boolean) => void;
}) {
  const { itemCount, subtotal, placed, setPlaced } = cart;

  if (placed) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-6">
        <div className="card text-center max-w-md w-full">
          <div
            className={`h-16 w-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
              placed.paid ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
            }`}
          >
            <Check size={32} />
          </div>
          <h1 className="font-display text-3xl text-slate-900 mb-1">
            {placed.paid ? "Payment received!" : "Order placed"}
          </h1>
          <p className="font-mono text-sm text-slate-500">{placed.orderNumber}</p>
          <p className="text-3xl font-semibold mt-3 text-slate-900">₹{placed.total}</p>
          <p className="text-sm text-slate-500 mt-4">
            {placed.paid
              ? "We'll let you know when it's ready."
              : "Payment is pending — please complete it to confirm your order."}
          </p>
          <button onClick={() => setPlaced(null)} className="btn-secondary mt-5 w-full">
            Order more
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {itemCount > 0 && !open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-4 left-4 right-4 max-w-md mx-auto text-white rounded-xl py-3.5 px-5 flex items-center justify-between shadow-elevated transition z-50"
          style={{ background: "rgb(var(--brand))" }}
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <ShoppingBag size={20} />
              <span className="absolute -top-1.5 -right-1.5 h-4 w-4 bg-white text-[10px] rounded-full flex items-center justify-center font-bold" style={{ color: "rgb(var(--brand))" }}>
                {itemCount}
              </span>
            </div>
            <span className="font-medium">View cart</span>
          </div>
          <span className="font-semibold">₹{subtotal}</span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white sm:rounded-2xl shadow-elevated max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="font-semibold text-lg">Your order</h2>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {Object.values(cart.cart).map((l) => (
                <div key={l.item._id} className="flex items-start justify-between gap-3 text-sm">
                  <div className="flex-1">
                    <p className="text-slate-900">{l.item.name}</p>
                    <p className="text-xs text-slate-500">
                      ₹{l.item.discountedPrice ?? l.item.price} × {l.qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-slate-200 rounded-md overflow-hidden">
                      <button onClick={() => cart.remove(l.item)} className="px-2 py-1 text-slate-600 hover:bg-slate-50">
                        <Minus size={12} />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold">{l.qty}</span>
                      <button onClick={() => cart.add(l.item)} className="px-2 py-1 text-slate-600 hover:bg-slate-50">
                        <Plus size={12} />
                      </button>
                    </div>
                    <span className="w-14 text-right font-medium">
                      ₹{(l.item.discountedPrice ?? l.item.price) * l.qty}
                    </span>
                  </div>
                </div>
              ))}
              {itemCount === 0 && <p className="text-sm text-slate-500 text-center py-6">Your cart is empty.</p>}

              {itemCount > 0 && (
                <>
                  <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold">
                    <span>Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="space-y-2 pt-3 border-t border-slate-200">
                    <input
                      className="input"
                      placeholder="Your name"
                      value={cart.name}
                      onChange={(e) => cart.setName(e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Phone number"
                      value={cart.phone}
                      onChange={(e) => cart.setPhone(e.target.value)}
                    />
                  </div>
                  {cart.err && (
                    <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                      {cart.err}
                    </p>
                  )}
                  <button
                    onClick={cart.startCheckout}
                    disabled={cart.phase !== "idle"}
                    className="w-full rounded-lg py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
                    style={{ background: "rgb(var(--brand))" }}
                  >
                    {cart.phase === "placing" && "Placing order…"}
                    {cart.phase === "paying" && "Opening payment…"}
                    {cart.phase === "verifying" && "Verifying payment…"}
                    {cart.phase === "idle" && `Pay ₹${subtotal}`}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center">
                    Secured by Razorpay · UPI, cards & netbanking
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
