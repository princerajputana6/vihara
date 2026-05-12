"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit2, Trash2, X, Layers, ChevronDown, QrCode } from "lucide-react";
import { useGenerateQr, QrIconButton, BulkQrDialog } from "./QrActions";

export interface RoomRow {
  _id: string;
  roomNumber: string;
  roomType: string;
  floor?: number;
  status: string;
  pricing?: { basePrice?: number; extraPersonCharge?: number };
  capacity?: { adults?: number; children?: number };
  amenities?: string[];
  qrCode?: string | null;       // short code — present means QR exists
  qrImageUrl?: string | null;   // base64/URL of the QR image
}

const STATUS_TAG: Record<string, string> = {
  available: "tag-emerald",
  occupied: "tag-blue",
  reserved: "tag-amber",
  cleaning: "tag-amber",
  maintenance: "tag-rose",
  checkout: "tag",
};

const ROOM_TYPES = ["single", "double", "deluxe", "suite", "penthouse", "family"] as const;
const ROOM_STATUS = ["available", "occupied", "reserved", "checkout", "maintenance", "cleaning"] as const;

export function RoomsManager({
  hotelName,
  rooms,
}: {
  hotelName: string;
  rooms: RoomRow[];
}) {
  const router = useRouter();
  const [openForm, setOpenForm] = useState<null | { mode: "create" } | { mode: "edit"; room: RoomRow }>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkQrOpen, setBulkQrOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const { generate: generateQr, loadingId: qrLoadingId, error: qrError, clearError: clearQrError } = useGenerateQr("room");

  const counts = rooms.reduce<Record<string, number>>((a, r) => {
    a[r.status] = (a[r.status] ?? 0) + 1;
    return a;
  }, {});

  const roomsWithoutQr = rooms.filter((r) => !r.qrCode).length;

  async function remove(room: RoomRow) {
    if (!confirm(`Delete room ${room.roomNumber}? This cannot be undone.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/rooms/${room._id}`, { method: "DELETE" });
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
          <h1 className="page-title">Rooms</h1>
          <p className="page-subtitle">{rooms.length} rooms at {hotelName}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {roomsWithoutQr > 0 && (
            <button onClick={() => setBulkQrOpen(true)} className="btn-secondary">
              <QrCode size={16} className="inline mr-1" />
              Generate QR ({roomsWithoutQr})
            </button>
          )}
          <button onClick={() => setBulkOpen(true)} className="btn-secondary">
            <Layers size={16} className="inline mr-1" /> Bulk add
          </button>
          <button onClick={() => setOpenForm({ mode: "create" })} className="btn-primary">
            <Plus size={16} className="inline mr-1" /> Add room
          </button>
        </div>
      </div>

      {qrError && (
        <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700 flex items-center justify-between">
          <span>{qrError}</span>
          <button onClick={clearQrError} className="ml-2 text-rose-500 hover:text-rose-700"><X size={14} /></button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        {["available", "occupied", "reserved", "cleaning", "maintenance"].map((s) => (
          <div key={s} className="card !p-4">
            <p className="stat-label capitalize">{s}</p>
            <p className="text-2xl font-semibold mt-1">{counts[s] ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="card !p-0 overflow-hidden">
        <table className="tbl">
          <thead>
            <tr>
              <th>Room</th>
              <th>Type</th>
              <th>Floor</th>
              <th>Capacity</th>
              <th>Price/night</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r._id}>
                <td className="font-medium">{r.roomNumber}</td>
                <td className="capitalize">{r.roomType}</td>
                <td className="text-slate-500">{r.floor ?? "—"}</td>
                <td className="text-slate-500">{r.capacity?.adults ?? 0} adults · {r.capacity?.children ?? 0} kids</td>
                <td>{r.pricing?.basePrice ? `₹${r.pricing.basePrice.toLocaleString("en-IN")}` : <span className="text-slate-400">not set</span>}</td>
                <td><span className={STATUS_TAG[r.status] ?? "tag"}>{r.status}</span></td>
                <td className="text-right">
                  <QrIconButton
                    hasQr={!!r.qrCode}
                    qrImageUrl={r.qrImageUrl}
                    label={`Room ${r.roomNumber}`}
                    id={r._id}
                    entityType="room"
                    onGenerate={generateQr}
                    loading={qrLoadingId === r._id}
                  />
                  <button onClick={() => setOpenForm({ mode: "edit", room: r })} className="text-slate-500 hover:text-slate-900 p-1.5" title="Edit">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => remove(r)} disabled={busy} className="text-slate-500 hover:text-rose-600 p-1.5 ml-1" title="Delete">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {rooms.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                  No rooms yet. Use <strong>Bulk add</strong> for a whole floor, or <strong>Add room</strong> for one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {openForm && (
        <RoomFormDialog
          initial={openForm.mode === "edit" ? openForm.room : null}
          onClose={() => setOpenForm(null)}
          onSaved={() => {
            setOpenForm(null);
            router.refresh();
          }}
        />
      )}

      {bulkOpen && (
        <BulkRoomsDialog
          onClose={() => setBulkOpen(false)}
          onSaved={() => {
            setBulkOpen(false);
            router.refresh();
          }}
        />
      )}

      {bulkQrOpen && (
        <BulkQrDialog
          entityType="room"
          countWithoutQr={roomsWithoutQr}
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

/* ───────────────────────── Single room dialog ───────────────────────── */

function RoomFormDialog({
  initial,
  onClose,
  onSaved,
}: {
  initial: RoomRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = !!initial;
  const [form, setForm] = useState({
    roomNumber: initial?.roomNumber ?? "",
    roomType: (initial?.roomType ?? "double") as (typeof ROOM_TYPES)[number],
    floor: initial?.floor != null ? String(initial.floor) : "",
    status: (initial?.status ?? "available") as (typeof ROOM_STATUS)[number],
    adults: String(initial?.capacity?.adults ?? 2),
    children: String(initial?.capacity?.children ?? 0),
    basePrice: initial?.pricing?.basePrice != null ? String(initial.pricing.basePrice) : "",
    extraPersonCharge: String(initial?.pricing?.extraPersonCharge ?? 0),
    amenities: (initial?.amenities ?? []).join(", "),
  });
  const [showAdvanced, setShowAdvanced] = useState(!!initial?.pricing?.basePrice);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (!form.roomNumber.trim()) throw new Error("Room number is required");

      const payload: Record<string, unknown> = {
        roomNumber: form.roomNumber.trim(),
        roomType: form.roomType,
        floor: form.floor ? Number(form.floor) : undefined,
        status: form.status,
      };
      if (showAdvanced) {
        payload.capacity = { adults: Number(form.adults) || 1, children: Number(form.children) || 0 };
        payload.basePrice = form.basePrice ? Number(form.basePrice) : undefined;
        payload.extraPersonCharge = form.extraPersonCharge ? Number(form.extraPersonCharge) : 0;
        payload.amenities = form.amenities
          ? form.amenities.split(",").map((s) => s.trim()).filter(Boolean)
          : [];
      }

      const url = editing ? `/api/rooms/${initial!._id}` : "/api/rooms";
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
          <h2 className="font-semibold text-lg">{editing ? `Edit room ${initial?.roomNumber}` : "Add room"}</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
            Just register the room. You can fill in pricing, capacity and amenities later from the row&apos;s edit action.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Room number *</span>
              <input className="input" value={form.roomNumber} onChange={(e) => set("roomNumber", e.target.value)} placeholder="101, A-12, …" />
            </label>
            <label className="block">
              <span className="label">Room type</span>
              <select className="input capitalize" value={form.roomType} onChange={(e) => set("roomType", e.target.value as (typeof ROOM_TYPES)[number])}>
                {ROOM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label">Floor</span>
              <input className="input" type="number" value={form.floor} onChange={(e) => set("floor", e.target.value)} placeholder="1, 2, …" />
            </label>
            <label className="block">
              <span className="label">Status</span>
              <select className="input capitalize" value={form.status} onChange={(e) => set("status", e.target.value as (typeof ROOM_STATUS)[number])}>
                {ROOM_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 font-medium"
          >
            <ChevronDown size={14} className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
            {showAdvanced ? "Hide" : "Show"} pricing & capacity (optional)
          </button>

          {showAdvanced && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="label">Adults</span>
                  <input className="input" type="number" min={1} value={form.adults} onChange={(e) => set("adults", e.target.value)} />
                </label>
                <label className="block">
                  <span className="label">Children</span>
                  <input className="input" type="number" min={0} value={form.children} onChange={(e) => set("children", e.target.value)} />
                </label>
                <label className="block">
                  <span className="label">Base price (₹)</span>
                  <input className="input" type="number" min={0} step="any" value={form.basePrice} onChange={(e) => set("basePrice", e.target.value)} placeholder="leave blank to set later" />
                </label>
                <label className="block">
                  <span className="label">Extra person (₹)</span>
                  <input className="input" type="number" min={0} step="any" value={form.extraPersonCharge} onChange={(e) => set("extraPersonCharge", e.target.value)} />
                </label>
              </div>
              <label className="block">
                <span className="label">Amenities</span>
                <input className="input" value={form.amenities} onChange={(e) => set("amenities", e.target.value)} placeholder="WiFi, TV, AC, Mini-bar (comma separated)" />
              </label>
            </div>
          )}

          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</div>}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 flex gap-2 sticky bottom-0 bg-white">
          <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary flex-1">
            {busy ? "Saving…" : editing ? "Save changes" : "Register room"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ───────────────────────── Bulk dialog ───────────────────────── */

interface BulkGroup {
  floorLabel: string;
  floor: string;
  count: string;
  startAt: string;
  pad: string;
  pattern: string;
  roomType: (typeof ROOM_TYPES)[number];
}

function makeGroup(extra?: Partial<BulkGroup>): BulkGroup {
  return {
    floorLabel: "",
    floor: "",
    count: "6",
    startAt: "1",
    pad: "2",
    pattern: "{floor}{seq}",
    roomType: "double",
    ...extra,
  };
}

function previewNumbers(g: BulkGroup): string[] {
  const count = Math.max(0, Math.min(20, Number(g.count) || 0));
  const start = Number(g.startAt) || 1;
  const pad = Math.max(0, Math.min(6, Number(g.pad) || 0));
  const floorToken = g.floorLabel || g.floor || "";
  const pattern = g.pattern || "{floor}{seq}";
  const out: string[] = [];
  const limit = Math.min(count, 6);
  for (let i = 0; i < limit; i++) {
    const seq = String(start + i).padStart(pad, "0");
    out.push(pattern.replace("{floor}", floorToken).replace("{seq}", seq));
  }
  if (count > limit) out.push(`… +${count - limit} more`);
  return out;
}

function BulkRoomsDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [groups, setGroups] = useState<BulkGroup[]>([
    makeGroup({ floorLabel: "G", floor: "0", count: "4" }),
    makeGroup({ floorLabel: "1", floor: "1", count: "6" }),
    makeGroup({ floorLabel: "2", floor: "2", count: "6" }),
  ]);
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
    setGroups((gs) => [...gs, makeGroup({ floorLabel: String(gs.length) })]);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const payload = {
        groups: groups
          .filter((g) => Number(g.count) > 0)
          .map((g) => ({
            count: Number(g.count),
            floor: g.floor ? Number(g.floor) : undefined,
            floorLabel: g.floorLabel || undefined,
            pattern: g.pattern,
            pad: Number(g.pad),
            startAt: Number(g.startAt),
            roomType: g.roomType,
          })),
      };
      if (payload.groups.length === 0) throw new Error("Add at least one floor with rooms.");
      const res = await fetch("/api/rooms/bulk", {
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
            <h2 className="font-semibold text-lg">Bulk register rooms</h2>
            <p className="text-xs text-slate-500">Add a row per floor — we generate the room numbers and QR codes.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>

        {result ? (
          <div className="p-6 text-center">
            <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto mb-4 flex items-center justify-center text-2xl">✓</div>
            <h3 className="font-display text-2xl text-slate-900 mb-1">Done</h3>
            <p className="text-slate-600">
              Created <strong>{result.created}</strong> rooms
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
                    <p className="text-sm font-semibold text-slate-700">Floor #{i + 1}</p>
                    {groups.length > 1 && (
                      <button onClick={() => removeGroup(i)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <label className="block">
                      <span className="label">Floor label</span>
                      <input className="input" value={g.floorLabel} onChange={(e) => update(i, { floorLabel: e.target.value })} placeholder="G, 1, 2…" />
                    </label>
                    <label className="block">
                      <span className="label">Floor #</span>
                      <input className="input" type="number" value={g.floor} onChange={(e) => update(i, { floor: e.target.value })} placeholder="0, 1, 2…" />
                    </label>
                    <label className="block">
                      <span className="label">Rooms on this floor *</span>
                      <input className="input" type="number" min={1} value={g.count} onChange={(e) => update(i, { count: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className="label">Default type</span>
                      <select className="input capitalize" value={g.roomType} onChange={(e) => update(i, { roomType: e.target.value as (typeof ROOM_TYPES)[number] })}>
                        {ROOM_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="label">Start at</span>
                      <input className="input" type="number" value={g.startAt} onChange={(e) => update(i, { startAt: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className="label">Pad digits</span>
                      <input className="input" type="number" min={0} max={4} value={g.pad} onChange={(e) => update(i, { pad: e.target.value })} />
                    </label>
                    <label className="block col-span-2">
                      <span className="label">Pattern <span className="text-slate-400 font-normal">(use {"{floor}"} and {"{seq}"})</span></span>
                      <input className="input font-mono text-xs" value={g.pattern} onChange={(e) => update(i, { pattern: e.target.value })} />
                    </label>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500">Preview:</span>
                    {previewNumbers(g).map((n, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-700 font-mono px-2 py-0.5 rounded">{n}</span>
                    ))}
                  </div>
                </div>
              ))}

              <button onClick={add} className="btn-secondary w-full">
                <Plus size={14} className="inline mr-1" /> Add another floor
              </button>

              {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">{error}</div>}
            </div>

            <div className="px-5 py-4 border-t border-slate-200 flex items-center gap-3 sticky bottom-0 bg-white">
              <p className="text-sm text-slate-600 flex-1">{totalRequested} rooms total</p>
              <button onClick={onClose} className="btn-secondary">Cancel</button>
              <button onClick={save} disabled={busy || totalRequested === 0} className="btn-primary">
                {busy ? "Creating…" : `Register ${totalRequested} rooms`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
