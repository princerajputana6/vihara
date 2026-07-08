"use client";
import { useEffect, useMemo, useState } from "react";

export interface MenuItemLike {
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
export interface CartLine {
  item: MenuItemLike;
  qty: number;
}
export interface PlacedOrder {
  orderNumber: string;
  total: number;
  paid: boolean;
}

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

type OrderType = "room_service" | "dine_in" | "takeaway" | "delivery";

/**
 * Cart + Razorpay checkout, shared by the public storefront (no QR → takeaway)
 * and the scan-resolved menu (QR → dine_in / room_service). Extracted from the
 * original CustomerMenu so both flows stay in sync.
 */
export function useCart(opts: {
  hotel: { name: string; slug: string; primaryColor?: string };
  qrCode?: string;
  defaultOrderType?: OrderType;
}) {
  const { hotel, qrCode, defaultOrderType = "takeaway" } = opts;
  const [cart, setCart] = useState<Record<string, CartLine>>({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [phase, setPhase] = useState<"idle" | "placing" | "paying" | "verifying">("idle");
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Lazy-load Razorpay checkout once.
  useEffect(() => {
    if (typeof window === "undefined" || window.Razorpay) return;
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    document.body.appendChild(s);
  }, []);

  const subtotal = useMemo(
    () => Object.values(cart).reduce((s, l) => s + (l.item.discountedPrice ?? l.item.price) * l.qty, 0),
    [cart],
  );
  const itemCount = useMemo(() => Object.values(cart).reduce((s, l) => s + l.qty, 0), [cart]);

  function add(item: MenuItemLike) {
    setCart((c) => ({ ...c, [item._id]: { item, qty: (c[item._id]?.qty ?? 0) + 1 } }));
  }
  function remove(item: MenuItemLike) {
    setCart((c) => {
      const cur = c[item._id]?.qty ?? 0;
      if (cur <= 1) {
        const { [item._id]: _omit, ...rest } = c;
        return rest;
      }
      return { ...c, [item._id]: { item, qty: cur - 1 } };
    });
  }
  function clear() {
    setCart({});
  }

  async function startCheckout() {
    if (Object.keys(cart).length === 0 || !name || !phone) {
      setErr("Please add items, your name and phone.");
      return;
    }
    setPhase("placing");
    setErr(null);
    try {
      const orderRes = await fetch("/api/orders/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hotelSlug: hotel.slug,
          qrCode,
          orderType: defaultOrderType,
          customer: { name, phone },
          items: Object.values(cart).map((l) => ({ menuItemId: l.item._id, quantity: l.qty })),
        }),
      });
      const orderJson = await orderRes.json();
      if (!orderJson.success) throw new Error(orderJson.error?.message ?? "Order failed");
      const order = orderJson.data.order as { _id: string; orderNumber: string; pricing: { total: number } };

      setPhase("paying");
      const rzpRes = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order._id, amount: order.pricing.total }),
      });
      const rzpJson = await rzpRes.json();
      if (!rzpJson.success) throw new Error(rzpJson.error?.message ?? "Payment init failed");
      const { razorpayOrderId, amount, currency, keyId } = rzpJson.data as {
        razorpayOrderId: string;
        amount: number;
        currency: string;
        keyId: string;
      };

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
            clear();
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
            clear();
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

  return {
    cart,
    add,
    remove,
    clear,
    subtotal,
    itemCount,
    name,
    setName,
    phone,
    setPhone,
    phase,
    placed,
    setPlaced,
    err,
    setErr,
    startCheckout,
  };
}
