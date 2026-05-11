"use client";
import { useState } from "react";
import { Check, X, Mail, Phone, MapPin, Loader2 } from "lucide-react";

interface Row {
  _id: string;
  businessType: "hotel" | "restaurant" | "both";
  businessName: string;
  proposedSlug: string;
  status: "pending" | "approved" | "rejected" | "info_requested";
  contactPerson: { firstName: string; lastName?: string; email: string; phone: string };
  address: { city: string; state: string };
  createdAt: string;
  rejectionReason?: string;
  hotelDetails?: { totalRooms?: number; starRating?: number };
  restaurantDetails?: { seatingCapacity?: number };
  subscription?: { plan?: string };
  notes?: string;
}

export function ApplicationsClient({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState<Row[]>(initial);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [open, setOpen] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<{ email: string; password: string; slug: string } | null>(null);

  const filtered = rows.filter((r) => (filter === "all" ? true : r.status === filter));

  async function decide(action: "approve" | "reject", reason?: string) {
    if (!open) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/partner/applications/${open._id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Decision failed");
      setRows((rs) =>
        rs.map((r) =>
          r._id === open._id
            ? { ...r, status: action === "approve" ? "approved" : "rejected", rejectionReason: reason }
            : r,
        ),
      );
      if (action === "approve" && json.data?.tempPassword) {
        setCredentials({
          email: json.data.adminEmail,
          password: json.data.tempPassword,
          slug: json.data.slug,
        });
      }
      setOpen(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Partner applications</h1>
        <p className="text-sm text-slate-500 mt-1">Review and approve hotel & restaurant onboarding requests.</p>
      </div>

      <div className="flex gap-2">
        {(["pending", "approved", "rejected", "all"] as const).map((s) => {
          const n = rows.filter((r) => (s === "all" ? true : r.status === s)).length;
          return (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 text-sm rounded-md border capitalize ${
                filter === s ? "bg-slate-900 text-white border-slate-900" : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              {s} <span className="opacity-70">({n})</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left py-3 px-4">Business</th>
              <th className="text-left py-3 px-4">Contact</th>
              <th className="text-left py-3 px-4">Location</th>
              <th className="text-left py-3 px-4">Status</th>
              <th className="text-right py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="text-center py-10 text-slate-400">No applications.</td></tr>
            )}
            {filtered.map((r) => (
              <tr key={r._id} className="border-t border-slate-100">
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-900">{r.businessName}</div>
                  <div className="text-xs text-slate-500 font-mono">{r.proposedSlug}.atithira.com</div>
                  <div className="text-[10px] uppercase tracking-wide text-slate-400 mt-0.5">{r.businessType}</div>
                </td>
                <td className="py-3 px-4">
                  <div>{r.contactPerson.firstName} {r.contactPerson.lastName ?? ""}</div>
                  <div className="text-xs text-slate-500">{r.contactPerson.email}</div>
                </td>
                <td className="py-3 px-4 text-slate-700">{r.address.city}, {r.address.state}</td>
                <td className="py-3 px-4"><StatusPill status={r.status} /></td>
                <td className="py-3 px-4 text-right">
                  <button onClick={() => setOpen(r)} className="text-sm text-brand-700 hover:text-brand-800 font-medium">
                    Review →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {credentials && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4" onClick={() => setCredentials(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <Check size={24} />
            </div>
            <h3 className="font-display text-xl text-slate-900">Partner approved</h3>
            <p className="text-sm text-slate-500 mt-1">
              Share these credentials securely with the partner. The temporary password is shown once.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between border-b border-slate-100 py-2">
                <dt className="text-slate-500">Login URL</dt>
                <dd className="font-mono text-slate-900">{credentials.slug}.atithira.com/auth/login</dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 py-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-mono text-slate-900">{credentials.email}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Temp password</dt>
                <dd className="font-mono text-slate-900">{credentials.password}</dd>
              </div>
            </dl>
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(
                  `URL: https://${credentials.slug}.atithira.com/auth/login\nEmail: ${credentials.email}\nPassword: ${credentials.password}`,
                );
              }}
              className="btn-secondary w-full mt-3"
            >
              Copy to clipboard
            </button>
            <button onClick={() => setCredentials(null)} className="btn-primary w-full mt-2">
              Done
            </button>
          </div>
        </div>
      )}

      {open && (
        <ReviewDialog
          row={open}
          onClose={() => setOpen(null)}
          busy={busy}
          error={error}
          onApprove={() => decide("approve")}
          onReject={(reason) => decide("reject", reason)}
        />
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-rose-50 text-rose-700 border-rose-200",
    info_requested: "bg-sky-50 text-sky-700 border-sky-200",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] rounded-full border capitalize ${map[status] ?? "bg-slate-50 text-slate-700 border-slate-200"}`}>
      {status}
    </span>
  );
}

function ReviewDialog({
  row,
  onClose,
  onApprove,
  onReject,
  busy,
  error,
}: {
  row: Row;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
  busy: boolean;
  error: string | null;
}) {
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"view" | "rejecting">("view");
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div className="bg-white sm:rounded-2xl w-full sm:max-w-lg max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white">
          <div>
            <h2 className="font-semibold text-lg">{row.businessName}</h2>
            <p className="text-xs text-slate-500 font-mono">{row.proposedSlug}.atithira.com</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <Info icon={<Mail size={14} />} label="Email" value={row.contactPerson.email} />
            <Info icon={<Phone size={14} />} label="Phone" value={row.contactPerson.phone} />
            <Info icon={<MapPin size={14} />} label="Location" value={`${row.address.city}, ${row.address.state}`} />
            <Info label="Type" value={row.businessType} />
            <Info label="Plan" value={row.subscription?.plan ?? "basic"} />
            {row.hotelDetails?.totalRooms ? (
              <Info label="Rooms" value={String(row.hotelDetails.totalRooms)} />
            ) : null}
            {row.hotelDetails?.starRating ? (
              <Info label="Star rating" value={`${row.hotelDetails.starRating}★`} />
            ) : null}
            {row.restaurantDetails?.seatingCapacity ? (
              <Info label="Seating" value={String(row.restaurantDetails.seatingCapacity)} />
            ) : null}
          </div>
          {row.notes && (
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">Notes</p>
              <p className="text-slate-700 whitespace-pre-wrap">{row.notes}</p>
            </div>
          )}
          {row.status !== "pending" && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-slate-600">
              <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">Decision</p>
              <StatusPill status={row.status} />
              {row.rejectionReason && <p className="mt-2">{row.rejectionReason}</p>}
            </div>
          )}

          {row.status === "pending" && mode === "view" && (
            <div className="flex gap-2 pt-2">
              <button onClick={() => setMode("rejecting")} disabled={busy} className="btn-secondary flex-1">
                <X size={14} className="inline mr-1" /> Reject
              </button>
              <button onClick={onApprove} disabled={busy} className="btn-primary flex-1">
                {busy ? <Loader2 size={14} className="animate-spin inline mr-1" /> : <Check size={14} className="inline mr-1" />}
                Approve & provision
              </button>
            </div>
          )}

          {row.status === "pending" && mode === "rejecting" && (
            <div className="pt-2 space-y-2">
              <label className="label">Rejection reason (sent to applicant)</label>
              <textarea className="input min-h-[80px]" value={reason} onChange={(e) => setReason(e.target.value)} />
              <div className="flex gap-2">
                <button onClick={() => setMode("view")} className="btn-secondary flex-1">Back</button>
                <button
                  onClick={() => onReject(reason)}
                  disabled={busy || !reason.trim()}
                  className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg font-medium flex-1 disabled:opacity-50"
                >
                  {busy ? "Rejecting…" : "Confirm rejection"}
                </button>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function Info({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-slate-400 mb-1 flex items-center gap-1">
        {icon} {label}
      </p>
      <p className="text-slate-700">{value}</p>
    </div>
  );
}
