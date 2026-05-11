"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Hash, Bed, UtensilsCrossed, BookOpen, Sparkles } from "lucide-react";

export interface QrOption { id: string; label: string }

type Target = "table" | "room" | "restaurant" | "menu" | "custom";

export function GenerateQrButton({
  tables,
  rooms,
  restaurants,
}: {
  tables: QrOption[];
  rooms: QrOption[];
  restaurants: QrOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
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
      <button
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="btn-primary"
      >
        <Plus size={16} className="inline mr-1" /> Generate QR
      </button>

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
