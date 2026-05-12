"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit2, Trash2, X, Layers, QrCode } from "lucide-react";
import { useGenerateQr, QrIconButton, BulkQrDialog } from "./QrActions";

export interface TableRow {
  _id: string;
  tableNumber: string;
  restaurantId?: string;
  restaurantName?: string;
  floor?: string;
  section: string;
  capacity: number;
  status: string;
  qrCodeId?: string | null;     // present means QR exists
  qrImageUrl?: string | null;   // base64/URL of the QR image
}

export interface RestaurantOption {
  _id: string;
  name: string;
}

const STATUS = ["available", "occupied", "reserved", "cleaning", "out_of_service"] as const;

const STATUS_TAG: Record<string, string> = {
  available: "tag-emerald",
  occupied: "tag-blue",
  reserved: "tag-amber",
  cleaning: "tag-amber",
  out_of_service: "tag-rose",
};

const COMMON_SECTIONS = [
  "indoor", "outdoor", "terrace", "open", "in-house",
  "garden", "rooftop", "poolside", "private", "bar",
];

export function TablesManager({
  hotelName,
  tables,
  restaurants,
}: {
  hotelName: string;
  tables: TableRow[];
  restaurants: RestaurantOption[];
}) {
  const router = useRouter();
  const [openForm, setOpenForm] = useState<null | { mode: "create" } | { mode: "edit"; t: TableRow }>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkQrOpen, setBulkQrOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const { generate: generateQr, loadingId: qrLoadingId, error: qrError, clearError: clearQrError } = useGenerateQr("table");

  const sectionSuggestions = useMemo(() => {
    const set = new Set<string>(COMMON_SECTIONS);
    tables.forEach((t) => t.section && set.add(t.section));
    return Array.from(set);
  }, [tables]);

  const tablesWithoutQr = tables.filter((t) => !t.qrCodeId).length;

  async function remove(t: TableRow) {
    if (!confirm(`Delete table ${t.tableNumber}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/tables/${t._id}`, { method: "DELETE" });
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
          <h1 className="page-title">Tables</h1>
          <p className="page-subtitle">{tables.length} tables at {hotelName}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {tablesWithoutQr > 0 && (
            <button onClick={() => setBulkQrOpen(true)} className="btn-secondary">
              <QrCode size={16} className="inline mr-1" />
              Generate QR ({tablesWithoutQr})
            </button>
          )}
          <button onClick={() => setBulkOpen(true)} className="btn-secondary">
            <Layers size={16} className="inline mr-1" /> Bulk add
          </button>
          <button onClick={() => setOpenForm({ mode: "create" })} className="btn-primary">
            <Plus size={16} className="inline mr-1" /> Add table
          </button>
        </div>
      </div>

      {qrError && (
        <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 flex items-center justify-between">
          <span>{qrError}</span>
          <button onClick={clearQrError} className="ml-2 text-rose-500 hover:text-rose-700"><X size={14} /></button>
        </div>
      )}

      <div className="card !p-0 overflow-hidden">
        <table className="tbl">
          <thead>
            <tr>
              <th>Table</th>
              <th>Restaurant</th>
              <th>Section</th>
              <th>Floor</th>
              <th>Capacity</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tables.map((t) => (
              <tr key={t._id}>
                <td className="font-medium">{t.tableNumber}</td>
                <td className="text-slate-700">{t.restaurantName ?? "—"}</td>
                <td className="capitalize">{t.section}</td>
                <td className="text-slate-500">{t.floor ?? "—"}</td>
                <td>{t.capacity} seats</td>
                <td><span className={STATUS_TAG[t.status] ?? "tag"}>{t.status.replace(/_/g, " ")}</span></td>
                <td className="text-right">
                  <QrIconButton
                    hasQr={!!t.qrCodeId}
                    qrImageUrl={t.qrImageUrl}
                    label={`Table ${t.tableNumber}`}
                    id={t._id}
                    entityType="table"
                    onGenerate={generateQr}
                    loading={qrLoadingId === t._id}
                  />
                  <button onClick={() => setOpenForm({ mode: "edit", t })} className="text-slate-500 hover:text-slate-900 p-1.5" title="Edit">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => remove(t)} disabled={busy} className="text-slate-500 hover:text-rose-600 p-1.5 ml-1" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {tables.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                  No tables yet. Use <strong>Bulk add</strong> for a section, or <strong>Add table</strong> for one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {openForm && (
        <TableFormDialog
          initial={openForm.mode === "edit" ? openForm.t : null}
          restaurants={restaurants}
          sectionSuggestions={sectionSuggestions}
          onClose={() => setOpenForm(null)}
          onSaved={() => {
            setOpenForm(null);
            router.refresh();
          }}
        />
      )}

      {bulkOpen && (
        <BulkTablesDialog
          restaurants={restaurants}
          sectionSuggestions={sectionSuggestions}
          onClose={() => setBulkOpen(false)}
          onSaved={() => {
            setBulkOpen(false);
            router.refresh();
          }}
        />
      )}

      {bulkQrOpen && (
        <BulkQrDialog
          entityType="table"
          countWithoutQr={tablesWithoutQr}
          onClose={() => setBulkQrOpen(false)}
          onDone={() => {
            setBulkQrOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Single ───────────────────────── */

function TableFormDialog({
  initial,
  restaurants,
  sectionSuggestions,
  onClose,
  onSaved,
}: {
  initial: TableRow | null;
  restaurants: RestaurantOption[];
  sectionSuggestions: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = !!initial;
  const [form, setForm] = useState({
    tableNumber: initial?.tableNumber ?? "",
    restaurantId: initial?.restaurantId ?? "",
    floor: initial?.floor ?? "",
    section: initial?.section ?? "indoor",
    capacity: String(initial?.capacity ?? 4),
    status: (initial?.status ?? "available") as (typeof STATUS)[number],
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!form.tableNumber.trim()) throw new Error("Table number is required");

      const payload = {
        tableNumber: form.tableNumber.trim(),
        restaurantId: form.restaurantId || (editing ? null : undefined),
        floor: form.floor || undefined,
        section: form.section.trim().toLowerCase() || "indoor",
        capacity: Number(form.capacity) || 1,
        status: form.status,
      };

      const url = editing ? `/api/tables/${initial!._id}` : "/api/tables";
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
      <form onSubmit={save} className="bg-white sm:rounded-2xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <h2 className="font-semibold text-lg">{editing ? `Edit table ${initial?.tableNumber}` : "Add table"}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4">
          <label className="block">
            <span className="label">Table number *</span>
            <input className="input" value={form.tableNumber} onChange={(e) => setForm((s) => ({ ...s, tableNumber: e.target.value }))} placeholder="T-01" />
          </label>

          <label className="block">
            <span className="label">Restaurant</span>
            <select className="input" value={form.restaurantId} onChange={(e) => setForm((s) => ({ ...s, restaurantId: e.target.value }))}>
              <option value="">— None / Hotel-wide —</option>
              {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Section</span>
              <input
                className="input"
                list="section-suggestions"
                value={form.section}
                onChange={(e) => setForm((s) => ({ ...s, section: e.target.value }))}
                placeholder="terrace, in-house, …"
              />
              <datalist id="section-suggestions">
                {sectionSuggestions.map((s) => <option key={s} value={s} />)}
              </datalist>
            </label>
            <label className="block">
              <span className="label">Floor</span>
              <input className="input" value={form.floor} onChange={(e) => setForm((s) => ({ ...s, floor: e.target.value }))} placeholder="Ground, 1, …" />
            </label>
            <label className="block">
              <span className="label">Seats *</span>
              <input className="input" type="number" min={1} value={form.capacity} onChange={(e) => setForm((s) => ({ ...s, capacity: e.target.value }))} />
            </label>
            <label className="block">
              <span className="label">Status</span>
              <select className="input capitalize" value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as (typeof STATUS)[number] }))}>
                {STATUS.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
              </select>
            </label>
          </div>

          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</div>}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 flex gap-2 sticky bottom-0 bg-white">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary flex-1">
            {busy ? "Saving…" : editing ? "Save changes" : "Register table"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ───────────────────────── Bulk ───────────────────────── */

interface BulkGroup {
  restaurantId: string;
  section: string;
  count: string;
  capacity: string;
  prefix: string;
  startAt: string;
  pad: string;
  floor: string;
}

function makeGroup(extra?: Partial<BulkGroup>): BulkGroup {
  return {
    restaurantId: "",
    section: "indoor",
    count: "6",
    capacity: "4",
    prefix: "T-",
    startAt: "1",
    pad: "2",
    floor: "",
    ...extra,
  };
}

function previewTables(g: BulkGroup): string[] {
  const count = Math.max(0, Math.min(20, Number(g.count) || 0));
  const start = Number(g.startAt) || 1;
  const pad = Math.max(0, Math.min(6, Number(g.pad) || 0));
  const prefix = g.prefix ?? "T-";
  const out: string[] = [];
  const limit = Math.min(count, 6);
  for (let i = 0; i < limit; i++) {
    out.push(`${prefix}${String(start + i).padStart(pad, "0")}`);
  }
  if (count > limit) out.push(`… +${count - limit} more`);
  return out;
}

function BulkTablesDialog({
  restaurants,
  sectionSuggestions,
  onClose,
  onSaved,
}: {
  restaurants: RestaurantOption[];
  sectionSuggestions: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [groups, setGroups] = useState<BulkGroup[]>([makeGroup({ section: "indoor", count: "10", prefix: "T-" })]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ created: number; skipped: number; skippedNumbers: string[]; qrGenerated?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  function update(i: number, patch: Partial<BulkGroup>) {
    setGroups((gs) => gs.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  }
  function removeGroup(i: number) {
    setGroups((gs) => gs.filter((_, idx) => idx !== i));
  }
  function add() {
    setGroups((gs) => [...gs, makeGroup()]);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const payload = {
        groups: groups
          .filter((g) => Number(g.count) > 0)
          .map((g) => ({
            restaurantId: g.restaurantId || undefined,
            section: g.section.trim().toLowerCase() || "indoor",
            count: Number(g.count),
            capacity: Number(g.capacity) || 4,
            prefix: g.prefix,
            startAt: Number(g.startAt),
            pad: Number(g.pad),
            floor: g.floor || undefined,
          })),
      };
      if (payload.groups.length === 0) throw new Error("Add at least one group.");
      const res = await fetch("/api/tables/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Bulk create failed");
      setResult(json.data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const totalRequested = groups.reduce((s, g) => s + (Number(g.count) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white sm:rounded-2xl w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="font-semibold text-lg">Bulk register tables</h2>
            <p className="text-xs text-slate-500">Add a row per section — we generate the table numbers and QR codes.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>

        {result ? (
          <div className="p-6 text-center">
            <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto mb-4 flex items-center justify-center text-2xl">✓</div>
            <h3 className="font-display text-2xl text-slate-900 mb-1">Done</h3>
            <p className="text-slate-600">
              Created <strong>{result.created}</strong> tables
              {result.skipped > 0 && <> · skipped {result.skipped} duplicate{result.skipped > 1 ? "s" : ""}</>}
              {result.qrGenerated != null && result.qrGenerated > 0 && (
                <> · <span className="text-emerald-700">{result.qrGenerated} QR{result.qrGenerated > 1 ? "s" : ""} generated</span></>
              )}
            </p>
            {result.skippedNumbers.length > 0 && (
              <p className="text-xs text-slate-500 mt-2 break-words">Skipped: {result.skippedNumbers.join(", ")}</p>
            )}
            <button onClick={onSaved} className="btn-primary mt-6 w-full">Close</button>
          </div>
        ) : (
          <>
            <div className="p-5 space-y-3">
              {groups.map((g, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-slate-700">Group #{i + 1}</p>
                    {groups.length > 1 && (
                      <button onClick={() => removeGroup(i)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="block sm:col-span-2">
                      <span className="label">Restaurant</span>
                      <select className="input" value={g.restaurantId} onChange={(e) => update(i, { restaurantId: e.target.value })}>
                        <option value="">— None / Hotel-wide —</option>
                        {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="label">Section</span>
                      <input
                        className="input"
                        list="bulk-section-suggestions"
                        value={g.section}
                        onChange={(e) => update(i, { section: e.target.value })}
                        placeholder="terrace, open, in-house…"
                      />
                    </label>
                    <label className="block">
                      <span className="label">Tables *</span>
                      <input className="input" type="number" min={1} value={g.count} onChange={(e) => update(i, { count: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className="label">Seats / table</span>
                      <input className="input" type="number" min={1} value={g.capacity} onChange={(e) => update(i, { capacity: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className="label">Floor</span>
                      <input className="input" value={g.floor} onChange={(e) => update(i, { floor: e.target.value })} placeholder="Ground, 1, …" />
                    </label>
                    <label className="block">
                      <span className="label">Prefix</span>
                      <input className="input font-mono" value={g.prefix} onChange={(e) => update(i, { prefix: e.target.value })} placeholder="T-, TR-, B-, …" />
                    </label>
                    <label className="block">
                      <span className="label">Start at</span>
                      <input className="input" type="number" value={g.startAt} onChange={(e) => update(i, { startAt: e.target.value })} />
                    </label>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">Preview:</span>
                    {previewTables(g).map((n, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded">{n}</span>
                    ))}
                  </div>
                </div>
              ))}

              <button onClick={add} className="btn-secondary w-full">
                <Plus size={14} className="inline mr-1" /> Add another section
              </button>

              <datalist id="bulk-section-suggestions">
                {sectionSuggestions.map((s) => <option key={s} value={s} />)}
              </datalist>

              {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</div>}
            </div>

            <div className="px-5 py-4 border-t border-slate-200 flex items-center gap-3 sticky bottom-0 bg-white">
              <p className="text-sm text-slate-600 flex-1">{totalRequested} tables total</p>
              <button onClick={onClose} className="btn-secondary">Cancel</button>
              <button onClick={save} disabled={busy || totalRequested === 0} className="btn-primary">
                {busy ? "Creating…" : `Register ${totalRequested} tables`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
