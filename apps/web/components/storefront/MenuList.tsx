"use client";
import { useMemo, useState } from "react";
import { Search, Minus, Plus, Leaf } from "lucide-react";
import type { MenuItemLike } from "./useCart";

interface Category {
  _id: string;
  name: string;
}

/** Category filter + search + veg toggle + item cards. Theme via --brand. */
export function MenuList({
  items,
  categories,
  qty,
  onAdd,
  onRemove,
}: {
  items: MenuItemLike[];
  categories: Category[];
  qty: (id: string) => number;
  onAdd: (i: MenuItemLike) => void;
  onRemove: (i: MenuItemLike) => void;
}) {
  const [activeCat, setActiveCat] = useState("all");
  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (activeCat !== "all" && i.category !== activeCat) return false;
      if (vegOnly && !i.isVegetarian) return false;
      if (q && !(`${i.name} ${i.description ?? ""}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [items, activeCat, query, vegOnly]);

  return (
    <div>
      {/* Search + veg filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Search dishes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          onClick={() => setVegOnly((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
            vegOnly
              ? "border-emerald-500 bg-emerald-50 text-emerald-700"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Leaf size={15} /> Veg only
        </button>
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto scrollbar-thin pb-3 -mx-1 px-1">
        <Pill active={activeCat === "all"} onClick={() => setActiveCat("all")}>
          All
        </Pill>
        {categories.map((c) => (
          <Pill key={c._id} active={activeCat === c._id} onClick={() => setActiveCat(c._id)}>
            {c.name}
          </Pill>
        ))}
      </div>

      {/* Items */}
      <div className="space-y-3 mt-2">
        {visible.length === 0 && (
          <div className="card text-center text-slate-500">No items match your search.</div>
        )}
        {visible.map((it) => (
          <ItemCard key={it._id} item={it} qty={qty(it._id)} onAdd={onAdd} onRemove={onRemove} />
        ))}
      </div>
    </div>
  );
}

export function ItemCard({
  item: it,
  qty,
  onAdd,
  onRemove,
}: {
  item: MenuItemLike;
  qty: number;
  onAdd: (i: MenuItemLike) => void;
  onRemove: (i: MenuItemLike) => void;
}) {
  const price = it.discountedPrice ?? it.price;
  const hasImg = (it.images?.length ?? 0) > 0;
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-4">
      {hasImg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={it.images![0]}
          alt={it.name}
          className="h-20 w-20 rounded-lg object-cover flex-shrink-0 bg-slate-100"
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className={`h-3.5 w-3.5 rounded-sm border-2 inline-flex items-center justify-center ${
              it.isVegetarian ? "border-emerald-500" : "border-rose-500"
            }`}
          >
            <span
              className={`block h-1.5 w-1.5 rounded-full ${
                it.isVegetarian ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
          </span>
          <p className="font-semibold text-slate-900">{it.name}</p>
        </div>
        {it.description && <p className="text-xs text-slate-500 line-clamp-2 mb-2">{it.description}</p>}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-base font-semibold text-slate-900">₹{price}</span>
          {it.discountedPrice != null && it.discountedPrice < it.price && (
            <span className="text-xs text-slate-400 line-through">₹{it.price}</span>
          )}
          {it.tags?.slice(0, 2).map((t) => (
            <span
              key={t}
              className="text-[10px] uppercase tracking-wide bg-slate-100 text-slate-600 px-2 py-0.5 rounded"
            >
              {t}
            </span>
          ))}
        </div>
      </div>
      {qty === 0 ? (
        <button
          onClick={() => onAdd(it)}
          className="text-sm font-semibold px-4 py-2 rounded-lg border-2 transition flex-shrink-0 hover:bg-slate-50"
          style={{ color: "rgb(var(--brand))", borderColor: "rgb(var(--brand) / 0.4)" }}
        >
          Add
        </button>
      ) : (
        <div
          className="flex items-center border-2 rounded-lg overflow-hidden flex-shrink-0"
          style={{ borderColor: "rgb(var(--brand))" }}
        >
          <button onClick={() => onRemove(it)} className="px-3 py-2 hover:bg-slate-50" style={{ color: "rgb(var(--brand))" }}>
            <Minus size={14} />
          </button>
          <span className="text-sm font-semibold w-6 text-center">{qty}</span>
          <button onClick={() => onAdd(it)} className="px-3 py-2 hover:bg-slate-50" style={{ color: "rgb(var(--brand))" }}>
            <Plus size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="whitespace-nowrap px-3.5 py-1.5 rounded-full text-sm font-medium transition"
      style={
        active
          ? { background: "rgb(var(--brand))", color: "#fff" }
          : { background: "#f1f5f9", color: "#334155" }
      }
    >
      {children}
    </button>
  );
}
