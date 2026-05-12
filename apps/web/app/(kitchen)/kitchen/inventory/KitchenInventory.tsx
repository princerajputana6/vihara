"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Search, AlertTriangle, RefreshCw, Minus, Package } from "lucide-react";

export interface InventoryItem {
  _id: string;
  itemCode: string;
  name: string;
  description?: string;
  category: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  maximumStock: number;
  reorderLevel: number;
  costPrice: number;
  status: string;
  supplier?: { name?: string; contact?: string };
  location?: string;
  lastRestockedAt?: string;
}

const STATUS_STYLE: Record<string, string> = {
  in_stock:     "bg-emerald-100 text-emerald-700",
  low_stock:    "bg-amber-100 text-amber-700",
  out_of_stock: "bg-rose-100 text-rose-700",
  discontinued: "bg-slate-100 text-slate-500",
};

export function KitchenInventory({ initial }: { initial: InventoryItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCat, setFilterCat] = useState<string>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [adjustId, setAdjustId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const s = new Set(items.map((i) => i.category));
    return Array.from(s).sort();
  }, [items]);

  const visible = useMemo(() => {
    return items.filter((i) => {
      const matchSearch = search === "" || i.name.toLowerCase().includes(search.toLowerCase()) || i.itemCode.toLowerCase().includes(search.toLowerCase());
      const matchStatus = filterStatus === "all" || i.status === filterStatus;
      const matchCat = filterCat === "all" || i.category === filterCat;
      return matchSearch && matchStatus && matchCat;
    });
  }, [items, search, filterStatus, filterCat]);

  const lowCount = items.filter((i) => i.status === "low_stock" || i.status === "out_of_stock").length;

  function onAdjusted(updated: InventoryItem) {
    setItems((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));
    setAdjustId(null);
  }

  function onAdded(item: InventoryItem) {
    setItems((prev) => [item, ...prev]);
    setAddOpen(false);
    router.refresh();
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header mb-6">
        <div className="flex items-center gap-3">
          <Package size={22} className="text-brand-600" />
          <div>
            <h1 className="page-title">Kitchen Inventory</h1>
            <p className="page-subtitle">
              {items.length} items
              {lowCount > 0 && (
                <span className="ml-2 text-amber-600 font-semibold flex items-center gap-1 inline-flex">
                  <AlertTriangle size={13} /> {lowCount} need attention
                </span>
              )}
            </p>
          </div>
        </div>
        <button onClick={() => setAddOpen(true)} className="btn-primary">
          <Plus size={16} className="inline mr-1" /> Add item
        </button>
      </div>

      {/* Alert banner */}
      {lowCount > 0 && (
        <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-3">
          <AlertTriangle size={18} className="text-amber-600 flex-shrink-0" />
          <div className="flex-1 text-sm text-amber-800">
            <strong>{lowCount} item{lowCount > 1 ? "s" : ""}</strong> {lowCount > 1 ? "are" : "is"} low or out of stock.
          </div>
          <button onClick={() => setFilterStatus("low_stock")} className="text-xs text-amber-700 font-medium underline">
            Show low stock
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center mb-5">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search items…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1 flex-wrap">
          {["all", "in_stock", "low_stock", "out_of_stock"].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`tag capitalize ${filterStatus === s ? "!bg-brand-600 !text-white" : ""}`}
            >
              {s.replace(/_/g, " ")}
            </button>
          ))}
        </div>
        {categories.length > 0 && (
          <select
            className="input !w-auto text-sm"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="card !p-0 overflow-hidden">
        <table className="tbl">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Stock</th>
              <th>Min</th>
              <th>Status</th>
              <th>Supplier</th>
              <th className="text-right">Adjust</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((i) => (
              <tr key={i._id} className={i.status === "out_of_stock" ? "bg-rose-50/40" : i.status === "low_stock" ? "bg-amber-50/40" : ""}>
                <td>
                  <p className="font-medium text-slate-900">{i.name}</p>
                  <p className="text-xs text-slate-400 font-mono">{i.itemCode}</p>
                </td>
                <td className="capitalize text-slate-600">{i.category}</td>
                <td>
                  <span className={`font-semibold ${i.status === "out_of_stock" ? "text-rose-600" : i.status === "low_stock" ? "text-amber-600" : "text-slate-900"}`}>
                    {i.currentStock}
                  </span>
                  <span className="text-slate-400 text-xs ml-1">{i.unit}</span>
                </td>
                <td className="text-slate-500 text-sm">{i.minimumStock} {i.unit}</td>
                <td>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_STYLE[i.status] ?? "bg-slate-100 text-slate-600"}`}>
                    {i.status.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="text-slate-500 text-sm">{i.supplier?.name ?? "—"}</td>
                <td className="text-right">
                  <button
                    onClick={() => setAdjustId(i._id)}
                    className="btn-secondary !py-1 !px-3 text-xs"
                  >
                    <RefreshCw size={12} className="inline mr-1" /> Adjust
                  </button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                  No items match the filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Adjust modal */}
      {adjustId && (
        <AdjustModal
          item={items.find((i) => i._id === adjustId)!}
          onClose={() => setAdjustId(null)}
          onAdjusted={onAdjusted}
        />
      )}

      {/* Add modal */}
      {addOpen && (
        <AddItemModal
          categories={categories}
          onClose={() => setAddOpen(false)}
          onAdded={onAdded}
        />
      )}
    </div>
  );
}

/* ─── Adjust Stock Modal ─── */

function AdjustModal({
  item,
  onClose,
  onAdjusted,
}: {
  item: InventoryItem;
  onClose: () => void;
  onAdjusted: (updated: InventoryItem) => void;
}) {
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numDelta = Number(delta) || 0;
  const preview = Math.max(0, item.currentStock + numDelta);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (numDelta === 0) return;
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/inventory/${item._id}/adjust`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta: numDelta, reason }),
      });
      const json = await r.json();
      if (!json.success) throw new Error(json.error?.message ?? "Adjust failed");
      onAdjusted({
        ...item,
        currentStock: json.data.currentStock,
        status: json.data.status,
        lastRestockedAt: json.data.lastRestockedAt,
      });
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
          <div>
            <h2 className="font-semibold">Adjust Stock</h2>
            <p className="text-xs text-slate-500">{item.name}</p>
          </div>
          <button onClick={onClose} className="btn-ghost !p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-3">
            <span className="text-sm text-slate-600">Current stock</span>
            <span className="font-semibold text-slate-900">{item.currentStock} {item.unit}</span>
          </div>

          <div>
            <label className="label">Adjustment (+ restock, − consume)</label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setDelta((v) => String((Number(v) || 0) - 1))} className="btn-secondary !p-2">
                <Minus size={14} />
              </button>
              <input
                className="input text-center font-mono"
                type="number"
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                placeholder="0"
              />
              <button type="button" onClick={() => setDelta((v) => String((Number(v) || 0) + 1))} className="btn-secondary !p-2">
                <Plus size={14} />
              </button>
            </div>
          </div>

          {numDelta !== 0 && (
            <div className="flex items-center justify-between bg-brand-50 rounded-lg px-4 py-2 text-sm">
              <span className="text-brand-700">New stock</span>
              <span className="font-bold text-brand-900">{preview} {item.unit}</span>
            </div>
          )}

          <div>
            <label className="label">Reason (optional)</label>
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Used for service, restocked, etc." />
          </div>

          {error && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading || numDelta === 0} className="btn-primary flex-1">
              {loading ? "Saving…" : "Apply"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Add Item Modal ─── */

function AddItemModal({
  categories,
  onClose,
  onAdded,
}: {
  categories: string[];
  onClose: () => void;
  onAdded: (item: InventoryItem) => void;
}) {
  const [form, setForm] = useState({
    name: "",
    category: categories[0] ?? "",
    newCategory: "",
    unit: "kg",
    currentStock: "",
    minimumStock: "",
    costPrice: "",
    supplierName: "",
    supplierContact: "",
    location: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const category = form.newCategory.trim() || form.category;
      if (!category) throw new Error("Category is required");
      const r = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          category,
          unit: form.unit.trim(),
          currentStock: form.currentStock ? Number(form.currentStock) : 0,
          minimumStock: form.minimumStock ? Number(form.minimumStock) : 0,
          costPrice: form.costPrice ? Number(form.costPrice) : 0,
          supplier: form.supplierName ? { name: form.supplierName, contact: form.supplierContact } : undefined,
          location: form.location || undefined,
        }),
      });
      const json = await r.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      onAdded({
        _id: String(json.data._id),
        itemCode: json.data.itemCode,
        name: json.data.name,
        category: json.data.category,
        unit: json.data.unit,
        currentStock: json.data.currentStock,
        minimumStock: json.data.minimumStock,
        maximumStock: json.data.maximumStock ?? 0,
        reorderLevel: json.data.reorderLevel ?? 0,
        costPrice: json.data.costPrice ?? 0,
        status: json.data.status,
        supplier: json.data.supplier,
        location: json.data.location,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-elevated max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <h2 className="font-semibold">Add Inventory Item</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className="label">Item name *</label>
            <input className="input" required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Tomatoes, Chicken, Olive Oil…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category *</label>
              {categories.length > 0 ? (
                <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  <option value="">+ New category</option>
                </select>
              ) : null}
              {(form.category === "" || categories.length === 0) && (
                <input className="input mt-1" value={form.newCategory} onChange={(e) => setForm({ ...form, newCategory: e.target.value })} placeholder="e.g. vegetables, dairy…" />
              )}
            </div>
            <div>
              <label className="label">Unit *</label>
              <input className="input" list="unit-list" required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="kg, litre, pcs…" />
              <datalist id="unit-list">
                {["kg", "g", "litre", "ml", "pcs", "dozen", "box", "bag"].map((u) => <option key={u} value={u} />)}
              </datalist>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Current stock</label>
              <input className="input" type="number" min="0" step="any" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} placeholder="0" />
            </div>
            <div>
              <label className="label">Minimum stock</label>
              <input className="input" type="number" min="0" step="any" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} placeholder="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Cost price (₹)</label>
              <input className="input" type="number" min="0" step="any" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Fridge A, Shelf 2…" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Supplier name</label>
              <input className="input" value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} />
            </div>
            <div>
              <label className="label">Supplier contact</label>
              <input className="input" value={form.supplierContact} onChange={(e) => setForm({ ...form, supplierContact: e.target.value })} />
            </div>
          </div>

          {error && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? "Adding…" : "Add item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
