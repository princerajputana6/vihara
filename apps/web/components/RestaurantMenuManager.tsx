"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Search, Trash2, ArrowLeft, Tag, ChevronDown } from "lucide-react";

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
interface Category { _id: string; name: string; sortOrder?: number }

export function RestaurantMenuManager({
  restaurantId,
  restaurantName,
  initialItems,
  categories: initialCategories,
}: {
  restaurantId: string;
  restaurantName: string;
  initialItems: MenuItem[];
  categories: Category[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [categories, setCategories] = useState(initialCategories);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");

  const filtered = useMemo(() => {
    return items.filter(
      (i) =>
        (activeCat === "all" || i.category === activeCat) &&
        (filter === "" || i.name.toLowerCase().includes(filter.toLowerCase())),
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

  async function deleteCategory(id: string, name: string) {
    if (!confirm(`Delete category "${name}"? All items in it must be removed first.`)) return;
    const r = await fetch(`/api/menu/categories/${id}`, { method: "DELETE" });
    const json = await r.json();
    if (!json.success) {
      alert(json.error?.message ?? "Delete failed");
      return;
    }
    setCategories((prev) => prev.filter((c) => c._id !== id));
    if (activeCat === id) setActiveCat("all");
  }

  const catName = (id: string) => categories.find((c) => c._id === id)?.name ?? "—";

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/admin/restaurants")}
            className="text-slate-500 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100"
            title="Back to restaurants"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">{restaurantName} — Menu</h1>
            <p className="page-subtitle">
              {items.length} item{items.length !== 1 ? "s" : ""} in {categories.length} categor{categories.length !== 1 ? "ies" : "y"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAddCatOpen(true)} className="btn-secondary">
            <Tag size={15} className="inline mr-1" /> Add category
          </button>
          <button
            onClick={() => setAddItemOpen(true)}
            disabled={categories.length === 0}
            className="btn-primary"
            title={categories.length === 0 ? "Add a category first" : undefined}
          >
            <Plus size={16} className="inline mr-1" /> Add item
          </button>
        </div>
      </div>

      {categories.length === 0 && (
        <div className="card text-center py-12 mb-6">
          <Tag size={28} className="mx-auto text-slate-300 mb-3" />
          <p className="text-sm text-slate-500 mb-3">No categories yet. Add a category first, then add menu items.</p>
          <button onClick={() => setAddCatOpen(true)} className="btn-primary">
            <Plus size={14} className="inline mr-1" /> Add first category
          </button>
        </div>
      )}

      {categories.length > 0 && (
        <>
          <div className="flex flex-wrap gap-3 items-center mb-5">
            <div className="relative flex-1 max-w-sm">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-9"
                placeholder="Search menu…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              <button
                onClick={() => setActiveCat("all")}
                className={`tag ${activeCat === "all" ? "!bg-brand-600 !text-white" : ""}`}
              >
                All
              </button>
              {categories.map((c) => (
                <div key={c._id} className="flex items-center gap-0.5">
                  <button
                    onClick={() => setActiveCat(c._id)}
                    className={`tag ${activeCat === c._id ? "!bg-brand-600 !text-white" : ""}`}
                  >
                    {c.name}
                  </button>
                  <button
                    onClick={() => deleteCategory(c._id, c.name)}
                    className="text-slate-400 hover:text-rose-600 p-0.5 rounded"
                    title={`Delete category ${c.name}`}
                  >
                    <X size={11} />
                  </button>
                </div>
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
                    {it.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 mb-2">{it.description}</p>
                    )}
                    <p className="text-lg font-semibold text-slate-900">₹{it.price}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{catName(it.category)}</p>
                  </div>
                  <button
                    onClick={() => toggleAvailability(it._id, it.isAvailable)}
                    className={it.isAvailable ? "tag-emerald" : "tag-rose"}
                    title="Click to toggle availability"
                  >
                    {it.isAvailable ? "available" : "off"}
                  </button>
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1">
                    {it.tags?.map((t) => (
                      <span key={t} className="tag">{t}</span>
                    ))}
                  </div>
                  <button
                    onClick={() => deleteItem(it._id)}
                    className="btn-ghost text-rose-600 !p-1.5"
                    aria-label="Delete"
                  >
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
        </>
      )}

      {addCatOpen && (
        <AddCategoryModal
          restaurantId={restaurantId}
          onClose={() => setAddCatOpen(false)}
          onCreated={(cat) => {
            setCategories((prev) => [...prev, cat]);
            setAddCatOpen(false);
          }}
        />
      )}

      {addItemOpen && (
        <AddItemModal
          restaurantId={restaurantId}
          categories={categories}
          onClose={() => setAddItemOpen(false)}
          onCreated={(item) => {
            setItems((prev) => [item, ...prev]);
            setAddItemOpen(false);
          }}
        />
      )}
    </div>
  );
}

/* ─── Add Category Modal ─── */

function AddCategoryModal({
  restaurantId,
  onClose,
  onCreated,
}: {
  restaurantId: string;
  onClose: () => void;
  onCreated: (cat: Category) => void;
}) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/menu/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId, name: name.trim() }),
      });
      const json = await r.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      onCreated({ _id: String(json.data._id), name: json.data.name, sortOrder: json.data.sortOrder });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-elevated">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold">Add Category</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="label">Category name *</label>
            <input
              className="input"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Starters, Main Course, Desserts…"
            />
          </div>
          {error && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? "Adding…" : "Add category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Add Item Modal ─── */

function AddItemModal({
  restaurantId,
  categories,
  onClose,
  onCreated,
}: {
  restaurantId: string;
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
    spiceLevel: 0,
    preparationTime: 15,
    tags: "",
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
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
          restaurantId,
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
      onCreated({
        _id: String(json.data._id),
        name: json.data.name,
        description: json.data.description,
        price: json.data.price,
        isVegetarian: json.data.isVegetarian,
        isAvailable: json.data.isAvailable,
        tags: json.data.tags,
        category: String(json.data.category),
        preparationTime: json.data.preparationTime,
        spiceLevel: json.data.spiceLevel,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-elevated max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <h2 className="font-semibold">Add Menu Item</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="label">Name *</label>
            <input className="input" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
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
              <input className="input" type="number" min="0" step="any" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.isVegetarian} onChange={(e) => setForm({ ...form, isVegetarian: e.target.checked })} />
            Vegetarian
          </label>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 font-medium"
          >
            <ChevronDown size={14} className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
            {showAdvanced ? "Hide" : "Show"} advanced options
          </button>

          {showAdvanced && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Spice level (0–5)</label>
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
            </div>
          )}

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
