"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit2, Trash2, X, UtensilsCrossed, BookOpen } from "lucide-react";

export interface RestaurantRow {
  _id: string;
  name: string;
  description?: string;
  email?: string;
  phone?: string;
  cuisine?: string[];
  features?: string[];
  isActive: boolean;
  settings?: { taxRate?: number; serviceCharge?: number };
}

const FEATURE_OPTIONS = ["dine_in", "takeaway", "delivery", "room_service"] as const;

export function RestaurantsManager({
  hotelName,
  restaurants,
}: {
  hotelName: string;
  restaurants: RestaurantRow[];
}) {
  const router = useRouter();
  const [openForm, setOpenForm] = useState<null | { mode: "create" } | { mode: "edit"; r: RestaurantRow }>(null);
  const [busy, setBusy] = useState(false);

  async function remove(r: RestaurantRow) {
    if (!confirm(`Delete restaurant "${r.name}"? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/restaurants/${r._id}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Delete failed");
      router.refresh();
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Restaurants</h1>
          <p className="page-subtitle">{restaurants.length} restaurants at {hotelName}</p>
        </div>
        <button onClick={() => setOpenForm({ mode: "create" })} className="btn-primary">
          <Plus size={16} className="inline mr-1" /> Add restaurant
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {restaurants.map((r) => (
          <div key={r._id} className="card">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-start gap-3 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
                  <UtensilsCrossed size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900 truncate">{r.name}</h3>
                  {r.cuisine && r.cuisine.length > 0 && (
                    <p className="text-xs text-slate-500 truncate">{r.cuisine.join(" · ")}</p>
                  )}
                </div>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${r.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-50 text-slate-600 border-slate-200"}`}>
                {r.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            {r.description && <p className="text-sm text-slate-600 line-clamp-2 mb-3">{r.description}</p>}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {r.features?.map((f) => (
                <span key={f} className="text-[10px] uppercase tracking-wide bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  {f.replace(/_/g, " ")}
                </span>
              ))}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                {r.phone && <span>{r.phone}</span>}
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={`/admin/restaurants/${r._id}/menu`}
                  className="text-slate-500 hover:text-brand-600 p-1.5 flex items-center gap-1 text-xs font-medium"
                  title="Manage menu"
                >
                  <BookOpen size={14} /> Menu
                </a>
                <button onClick={() => setOpenForm({ mode: "edit", r })} className="text-slate-500 hover:text-slate-900 p-1.5" title="Edit">
                  <Edit2 size={14} />
                </button>
                <button onClick={() => remove(r)} disabled={busy} className="text-slate-500 hover:text-rose-600 p-1.5" title="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {restaurants.length === 0 && (
          <div className="col-span-full card text-center py-16">
            <UtensilsCrossed size={28} className="mx-auto text-slate-300 mb-3" />
            <p className="text-sm text-slate-500">No restaurants yet. Click <strong>Add restaurant</strong> to create one.</p>
          </div>
        )}
      </div>

      {openForm && (
        <RestaurantFormDialog
          initial={openForm.mode === "edit" ? openForm.r : null}
          onClose={() => setOpenForm(null)}
          onSaved={() => {
            setOpenForm(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function RestaurantFormDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial: RestaurantRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = !!initial;
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    cuisine: (initial?.cuisine ?? []).join(", "),
    features: new Set<string>(initial?.features ?? ["dine_in"]),
    taxRate: String(initial?.settings?.taxRate ?? 18),
    serviceCharge: String(initial?.settings?.serviceCharge ?? 10),
    isActive: initial?.isActive ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleFeature(f: string) {
    setForm((s) => {
      const next = new Set(s.features);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      return { ...s, features: next };
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!form.name.trim()) throw new Error("Name is required");

      const payload = {
        name: form.name.trim(),
        description: form.description || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        cuisine: form.cuisine ? form.cuisine.split(",").map((s) => s.trim()).filter(Boolean) : [],
        features: Array.from(form.features),
        isActive: form.isActive,
        settings: {
          taxRate: Number(form.taxRate) || 0,
          serviceCharge: Number(form.serviceCharge) || 0,
        },
      };

      const url = editing ? `/api/restaurants/${initial!._id}` : "/api/restaurants";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Save failed");
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <form onSubmit={save} className="bg-white sm:rounded-2xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <h2 className="font-semibold text-lg">{editing ? `Edit ${initial?.name}` : "Add restaurant"}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block">
            <span className="label">Name *</span>
            <input className="input" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} placeholder="The Banyan Tree" />
          </label>
          <label className="block">
            <span className="label">Description</span>
            <textarea className="input min-h-[70px]" value={form.description} onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))} />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Email</span>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Phone</span>
              <input className="input" value={form.phone} onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))} />
            </label>
          </div>

          <label className="block">
            <span className="label">Cuisine</span>
            <input className="input" value={form.cuisine} onChange={(e) => setForm((s) => ({ ...s, cuisine: e.target.value }))} placeholder="North Indian, Continental, Chinese (comma separated)" />
          </label>

          <div>
            <span className="label">Features</span>
            <div className="flex flex-wrap gap-2">
              {FEATURE_OPTIONS.map((f) => (
                <button
                  type="button"
                  key={f}
                  onClick={() => toggleFeature(f)}
                  className={`px-3 py-1.5 rounded-lg border-2 text-sm capitalize ${
                    form.features.has(f)
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-slate-200 text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {f.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Tax rate (%)</span>
              <input className="input" type="number" min={0} step="any" value={form.taxRate} onChange={(e) => setForm((s) => ({ ...s, taxRate: e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Service charge (%)</span>
              <input className="input" type="number" min={0} step="any" value={form.serviceCharge} onChange={(e) => setForm((s) => ({ ...s, serviceCharge: e.target.value }))} />
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((s) => ({ ...s, isActive: e.target.checked }))} />
            <span>Active (visible to guests)</span>
          </label>

          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</div>}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 flex gap-2 sticky bottom-0 bg-white">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary flex-1">
            {busy ? "Saving…" : editing ? "Save changes" : "Create restaurant"}
          </button>
        </div>
      </form>
    </div>
  );
}
