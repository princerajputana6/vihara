"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Minus, X, AlertTriangle } from "lucide-react";

export interface InventoryItem {
  _id: string;
  itemCode: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  status: string;
  costPrice: number;
}

const STATUS_TAG: Record<string, string> = {
  in_stock: "tag-emerald",
  low_stock: "tag-amber",
  out_of_stock: "tag-rose",
  discontinued: "tag",
};

export function InventoryTable({ initial }: { initial: InventoryItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [showAdd, setShowAdd] = useState(false);

  async function adjust(id: string, delta: number) {
    const r = await fetch(`/api/inventory/${id}/adjust`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta }),
    });
    if (r.ok) {
      const json = await r.json();
      setItems((prev) => prev.map((i) => (i._id === id ? { ...i, ...json.data } : i)));
      router.refresh();
    }
  }

  const lowCount = items.filter((i) => ["low_stock", "out_of_stock"].includes(i.status)).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="page-subtitle">{items.length} items{lowCount > 0 && <span className="text-rose-600 ml-2"><AlertTriangle size={12} className="inline" /> {lowCount} need attention</span>}</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus size={16} /> Add Item</button>
      </div>

      <div className="card !p-0 overflow-hidden">
        <table className="tbl">
          <thead><tr><th>Code</th><th>Name</th><th>Category</th><th>Stock</th><th>Cost</th><th>Status</th><th>Adjust</th></tr></thead>
          <tbody>
            {items.map((it) => (
              <tr key={it._id}>
                <td className="font-mono text-xs text-slate-500">{it.itemCode}</td>
                <td className="font-medium">{it.name}</td>
                <td className="capitalize text-slate-600">{it.category}</td>
                <td>{it.currentStock} {it.unit}</td>
                <td className="text-slate-600">₹{it.costPrice}</td>
                <td><span className={STATUS_TAG[it.status] ?? "tag"}>{it.status.replace(/_/g, " ")}</span></td>
                <td>
                  <div className="flex items-center gap-1">
                    <button onClick={() => adjust(it._id, -1)} className="btn-ghost !p-1.5" aria-label="Decrease"><Minus size={14} /></button>
                    <button onClick={() => adjust(it._id, 1)} className="btn-ghost !p-1.5" aria-label="Increase"><Plus size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={7} className="py-12 text-center text-sm text-slate-500">No inventory items.</td></tr>}
          </tbody>
        </table>
      </div>

      {showAdd && <AddInventoryModal onClose={() => setShowAdd(false)} onCreated={(item) => { setItems((p) => [item, ...p]); setShowAdd(false); router.refresh(); }} />}
    </div>
  );
}

function AddInventoryModal({ onClose, onCreated }: { onClose: () => void; onCreated: (item: InventoryItem) => void }) {
  const [form, setForm] = useState({ name: "", category: "food", unit: "pcs", currentStock: "0", minimumStock: "0", costPrice: "0" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          category: form.category,
          unit: form.unit,
          currentStock: Number(form.currentStock),
          minimumStock: Number(form.minimumStock),
          costPrice: Number(form.costPrice),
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
      <div className="w-full max-w-md bg-white rounded-xl shadow-elevated">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h2 className="font-semibold">Add Inventory Item</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5"><X size={16} /></button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          <div><label className="label">Name *</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Category *</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="food">Food</option><option value="beverage">Beverage</option>
                <option value="housekeeping">Housekeeping</option><option value="dry_goods">Dry goods</option>
                <option value="supplies">Supplies</option>
              </select>
            </div>
            <div><label className="label">Unit *</label>
              <select className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                <option value="pcs">pcs</option><option value="kg">kg</option><option value="litre">litre</option><option value="packet">packet</option>
              </select>
            </div>
            <div><label className="label">Current stock</label><input className="input" type="number" min="0" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} /></div>
            <div><label className="label">Minimum stock</label><input className="input" type="number" min="0" value={form.minimumStock} onChange={(e) => setForm({ ...form, minimumStock: e.target.value })} /></div>
            <div className="col-span-2"><label className="label">Cost price (₹)</label><input className="input" type="number" min="0" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} /></div>
          </div>
          {error && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary">{loading ? "Adding…" : "Add"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
