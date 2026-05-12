"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Hash, Bed, UtensilsCrossed, BookOpen, Sparkles, Layers, CheckCircle2 } from "lucide-react";

export interface QrOption { id: string; label: string }

type Target = "table" | "room" | "restaurant" | "menu" | "custom";

export function GenerateQrButton({
  tables,
  rooms,
  restaurants,
  roomsWithoutQr = 0,
}: {
  tables: QrOption[];
  rooms: QrOption[];
  restaurants: QrOption[];
  roomsWithoutQr?: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<Target>("table");
  const [referenceId, setReferenceId] = useState("");
  const [label, setLabel] = useState("");

  // Default selected reference whenever the target changes
  const options = useMemo(() => {
    if (target === "table") return tables;
    if (target === "room") return rooms;
    if (target === "restaurant") return restaurants;
    return [];
  }, [target, tables, rooms, restaurants]);

  function switchTarget(t: Target) {
    setTarget(t);
    if (t === "table") setReferenceId(tables[0]?.id ?? "");
    else if (t === "room") setReferenceId(rooms[0]?.id ?? "");
    else if (t === "restaurant") setReferenceId(restaurants[0]?.id ?? "");
    else setReferenceId("");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // Validate selection
      if ((target === "table" || target === "room" || target === "restaurant") && !referenceId) {
        throw new Error(`Please select a ${target}.`);
      }

      // Map UI target → qr-service inputs
      const payload: {
        type: "table" | "room" | "menu" | "custom";
        referenceType?: "Table" | "Room" | "Restaurant";
        referenceId?: string;
        label?: string;
      } = {
        type: target === "restaurant" ? "menu" : target,
        label: label || undefined,
      };
      if (target === "table") {
        payload.referenceType = "Table";
        payload.referenceId = referenceId;
      } else if (target === "room") {
        payload.referenceType = "Room";
        payload.referenceId = referenceId;
      } else if (target === "restaurant") {
        payload.referenceType = "Restaurant";
        payload.referenceId = referenceId;
      }

      const r = await fetch("/api/qr/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await r.json();
      if (!json.success) throw new Error(json.error?.message ?? "Failed");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setTarget("table");
    setReferenceId(tables[0]?.id ?? "");
    setLabel("");
    setError(null);
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {roomsWithoutQr > 0 && (
          <button
            onClick={() => setBulkOpen(true)}
            className="btn-secondary"
          >
            <Layers size={16} className="inline mr-1" />
            Generate QR for {roomsWithoutQr} room{roomsWithoutQr > 1 ? "s" : ""}
          </button>
        )}
        <button
          onClick={() => {
            reset();
            setOpen(true);
          }}
          className="btn-primary"
        >
          <Plus size={16} className="inline mr-1" /> Generate QR
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4" onClick={() => setOpen(false)}>
          <form
            onSubmit={submit}
            className="w-full sm:max-w-md bg-white sm:rounded-2xl shadow-elevated max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white">
              <div>
                <h2 className="font-semibold">Generate QR Code</h2>
                <p className="text-xs text-slate-500">Who is this QR for?</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Target picker */}
              <div className="grid grid-cols-3 gap-2">
                <TargetCard active={target === "table"} onClick={() => switchTarget("table")} icon={Hash} label="Table" hint={`${tables.length}`} />
                <TargetCard active={target === "room"} onClick={() => switchTarget("room")} icon={Bed} label="Room" hint={`${rooms.length}`} />
                <TargetCard active={target === "restaurant"} onClick={() => switchTarget("restaurant")} icon={UtensilsCrossed} label="Restaurant" hint={`${restaurants.length}`} />
                <TargetCard active={target === "menu"} onClick={() => switchTarget("menu")} icon={BookOpen} label="General menu" hint="hotel-wide" />
                <TargetCard active={target === "custom"} onClick={() => switchTarget("custom")} icon={Sparkles} label="Custom" hint="link" />
              </div>

              {/* Reference dropdown */}
              {(target === "table" || target === "room" || target === "restaurant") && (
                <div>
                  <label className="label">
                    Select {target} *
                  </label>
                  {options.length > 0 ? (
                    <select
                      className="input"
                      value={referenceId}
                      onChange={(e) => setReferenceId(e.target.value)}
                      required
                    >
                      {!referenceId && <option value="">— Pick a {target} —</option>}
                      {options.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800">
                      No {target}s yet. {target === "table" && <>Add tables in <a href="/admin/tables" className="font-medium underline">Tables</a>.</>}
                      {target === "room" && <>Add rooms in <a href="/admin/rooms" className="font-medium underline">Rooms</a>.</>}
                      {target === "restaurant" && <>Add restaurants in <a href="/admin/restaurants" className="font-medium underline">Restaurants</a>.</>}
                    </div>
                  )}
                </div>
              )}

              {target === "menu" && (
                <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  Generates a generic menu QR for the whole hotel — when a guest scans, they see the entire menu (no table or room context).
                </p>
              )}

              {target === "custom" && (
                <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  A free-form QR pointing to your hotel's customer URL. Useful for flyers and posters.
                </p>
              )}

              <div>
                <label className="label">Label (optional)</label>
                <input
                  className="input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Window seat, Suite 502, Rooftop bar"
                />
              </div>

              {error && (
                <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>
              )}
            </div>

            <div className="flex gap-2 px-5 py-4 border-t border-slate-200 sticky bottom-0 bg-white">
              <button type="button" onClick={() => setOpen(false)} className="btn-secondary flex-1">Cancel</button>
              <button type="submit" disabled={loading || options.length === 0 && (target === "table" || target === "room" || target === "restaurant")} className="btn-primary flex-1">
                {loading ? "Generating…" : "Generate QR"}
              </button>
            </div>
          </form>
        </div>
      )}

      {bulkOpen && (
        <BulkRoomQrDialog
          roomsWithoutQr={roomsWithoutQr}
          onClose={() => setBulkOpen(false)}
          onDone={() => {
            setBulkOpen(false);
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function TargetCard({
  active,
  onClick,
  icon: Icon,
  label,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition ${
        active ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:border-slate-300"
      }`}
    >
      <Icon size={18} />
      <span className="text-xs font-medium">{label}</span>
      <span className="text-[10px] text-slate-400">{hint}</span>
    </button>
  );
}

/* ─────────────────── Bulk room QR dialog ─────────────────── */

function BulkRoomQrDialog({
  roomsWithoutQr,
  onClose,
  onDone,
}: {
  roomsWithoutQr: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ generated: number; failed: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/qr/bulk-rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Bulk QR generation failed");
      setResult(json.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white sm:rounded-2xl shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="font-semibold">Bulk Generate Room QRs</h2>
            <p className="text-xs text-slate-500">
              {roomsWithoutQr} room{roomsWithoutQr > 1 ? "s" : ""} without a QR code
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          {result ? (
            <div className="text-center py-4">
              <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto mb-4 flex items-center justify-center">
                <CheckCircle2 size={28} />
              </div>
              <h3 className="font-semibold text-lg text-slate-900 mb-1">Done</h3>
              <p className="text-slate-600 text-sm">
                Generated <strong>{result.generated}</strong> QR code{result.generated !== 1 ? "s" : ""}
                {result.failed > 0 && (
                  <span className="text-rose-600"> · {result.failed} failed</span>
                )}
              </p>
              <button onClick={onDone} className="btn-primary mt-6 w-full">
                Close
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-600 mb-4">
                This will generate a QR code for every room that doesn&apos;t have one yet.
                Each QR will be labelled with the room number and linked to that room.
              </p>

              <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700 mb-4">
                <span className="font-medium">{roomsWithoutQr}</span> room{roomsWithoutQr > 1 ? "s" : ""} will get a QR code
              </div>

              {error && (
                <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg mb-4">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={generate}
                  disabled={loading}
                  className="btn-primary flex-1"
                >
                  {loading ? "Generating…" : `Generate ${roomsWithoutQr} QR${roomsWithoutQr > 1 ? "s" : ""}`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
