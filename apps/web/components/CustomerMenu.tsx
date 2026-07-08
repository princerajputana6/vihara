"use client";
import { useState } from "react";
import { MapPin, ScanLine } from "lucide-react";
import { useCart, type MenuItemLike } from "./storefront/useCart";
import { CartSheet } from "./storefront/CartSheet";
import { MenuList } from "./storefront/MenuList";
import { hexToRgb } from "@/lib/landing";

interface Category {
  _id: string;
  name: string;
}
interface Hotel {
  _id: string;
  name: string;
  slug: string;
  primaryColor?: string;
}

/**
 * Scan-resolved menu: a guest reached this via a table/room QR. Reuses the
 * shared cart + checkout so it stays in sync with the public storefront.
 */
export function CustomerMenu({
  hotel,
  categories,
  items,
  qrCode,
  qrInfo,
}: {
  hotel: Hotel;
  categories: Category[];
  items: MenuItemLike[];
  qrCode?: string;
  qrInfo?: { type: string; label?: string };
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const cart = useCart({
    hotel,
    qrCode,
    defaultOrderType:
      qrInfo?.type === "room" ? "room_service" : qrInfo?.type === "table" ? "dine_in" : "takeaway",
  });

  const themeStyle = { ["--brand" as string]: hexToRgb(hotel.primaryColor ?? "#D4A24C") } as React.CSSProperties;

  return (
    <div className="min-h-screen bg-slate-50 pb-28" style={themeStyle}>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 pt-5 pb-4">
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
            <a href="/scan" className="text-slate-400 hover:text-slate-600 p-2 -mr-2" title="Scan again">
              <ScanLine size={20} />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5">
        <MenuList items={items} categories={categories} qty={(id) => cart.cart[id]?.qty ?? 0} onAdd={cart.add} onRemove={cart.remove} />
      </main>

      <CartSheet cart={cart} open={cartOpen} setOpen={setCartOpen} />
    </div>
  );
}
