"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Search, Trash2 } from "lucide-react";

interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  isVegetarian?: boolean;
  isAvailable: boolean;
  tags?: string[];
  category: string;
  preparationTime?: number;
  spiceLevel?: number;
}
interface Category { _id: string; name: string }

export function MenuManager({
  initialItems,
  categories,
}: {
  initialItems: MenuItem[];
  categories: Category[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");

  const filtered = useMemo(() => {
    return items.filter((i) =>
      (activeCat === "all" || i.category === activeCat) &&
      (filter === "" || i.name.toLowerCase().includes(filter.toLowerCase()))
    );
  }, [items, filter, activeCat]);

  async function toggleAvailability(id: string, isAvailable: boolean) {
    const r = await fetch(`/api/menu/items/${id}/availability`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !isAvailable }),
    });
    if (r.ok) {
      setItems((prev) => prev.map((i) => (i._id === id ? { ...i, isAvailable: !isAvailable } : i)));
    }
  }

  async function deleteItem(id: string) {
    if (!confirm("Delete this item?")) return;
    const r = await fetch(`/api/menu/items/${id}`, { method: "DELETE" });
    if (r.ok) setItems((prev) => prev.filter((i) => i._id !== id));
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Menu</h1>
          <p className="page-subtitle">{items.length} items in {categories.length} categories</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus size={16} /> Add Item
        </button>
      </div>

      <div className="flex flex-wrap gap-3 items-center mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search menu…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <div className="flex gap-1 flex-wrap">
          <button onClick={() => setActiveCat("all")} className={`tag ${activeCat === "all" ? "!bg-brand-600 !text-white" : ""}`}>All</button>
          {categories.map((c) => (
            <button key={c._id} onClick={() => setActiveCat(c._id)} className={`tag ${activeCat === c._id ? "!bg-brand-600 !text-white" : ""}`}>{c.name}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((it) => (
          <div key={it._id} className="card hover:shadow-elevated transition">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs ${it.isVegetarian ? "text-emerald-600" : "text-rose-600"}`}>●</span>
                  <p className="font-semibold truncate">{it.name}</p>
                </div>
                {it.description && <p className="text-xs text-slate-500 line-clamp-2 mb-2">{it.description}</p>}
                <p className="text-lg font-semibold text-slate-900">₹{it.price}</p>
              </div>
              <button
                onClick={() => toggleAvailability(it._id, it.isAvailable)}
                className={it.isAvailable ? "tag-emerald" : "tag-rose"}
                title="Click to toggle"
              >
                {it.isAvailable ? "available" : "off"}
              </button>
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
              <div className="flex flex-wrap gap-1">
                {it.tags?.map((t) => <span key={t} className="tag">{t}</span>)}
              </div>
              <button onClick={() => deleteItem(it._id)} className="btn-ghost text-rose-600 !p-1.5" aria-label="Delete">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full card text-center py-12">
            <p className="text-sm text-slate-500">No items match the filter.</p>
          </div>
        )}
      </div>

      {open && (
        <AddItemModal
          categories={categories}
          onClose={() => setOpen(false)}
          onCreated={(item) => {
            setItems((prev) => [item, ...prev]);
            setOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function AddItemModal({
  categories,
  onClose,
  onCreated,
}: {
  categories: Category[];
  onClose: () => void;
  onCreated: (item: MenuItem) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: categories[0]?._id ?? "",
    price: "",
    isVegetarian: false,
    spiceLevel: 1,
    preparationTime: 15,
    tags: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/menu/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description || undefined,
          category: form.category,
          price: Number(form.price),
          isVegetarian: form.isVegetarian,
          spiceLevel: form.spiceLevel,
          preparationTime: form.preparationTime,
          tags: form.tags ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
        }),
      });
      const json = await r.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      onCreated(json.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-elevated">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold">Add Menu Item</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5" aria-label="Close"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="label">Name *</label>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category *</label>
              <select className="input" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Price (₹) *</label>
              <input className="input" type="number" min="0" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">Spice level (0-5)</label>
              <input className="input" type="number" min="0" max="5" value={form.spiceLevel} onChange={(e) => setForm({ ...form, spiceLevel: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Prep time (min)</label>
              <input className="input" type="number" min="1" value={form.preparationTime} onChange={(e) => setForm({ ...form, preparationTime: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <label className="label">Tags (comma-separated)</label>
            <input className="input" placeholder="bestseller, spicy, signature" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.isVegetarian} onChange={(e) => setForm({ ...form, isVegetarian: e.target.checked })} />
            Vegetarian
          </label>

          {error && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">{loading ? "Adding…" : "Add item"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
