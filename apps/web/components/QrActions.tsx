"use client";
/**
 * QrActions — shared QR generation UI used by both RoomsManager and TablesManager.
 *
 * Provides:
 *  - generateOne(referenceId, label, type)  → single QR via /api/qr/generate
 *  - BulkQrDialog                           → bulk generate for all items without a QR
 *  - QrIcon                                 → small inline icon for table/room rows
 *  - QrViewDialog                           → shows the QR image in a modal
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { QrCode, CheckCircle2, X, Loader2, Download } from "lucide-react";

export type QrEntityType = "room" | "table";

/* ─── single generate ─── */

export function useGenerateQr(entityType: QrEntityType) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate(referenceId: string, label: string) {
    setLoadingId(referenceId);
    setError(null);
    try {
      const res = await fetch("/api/qr/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: entityType,
          referenceType: entityType === "room" ? "Room" : "Table",
          referenceId,
          label,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "QR generation failed");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingId(null);
    }
  }

  return { generate, loadingId, error, clearError: () => setError(null) };
}

/* ─── inline QR icon button ─── */

export function QrIconButton({
  hasQr,
  qrImageUrl,
  label,
  id,
  entityType,
  onGenerate,
  loading,
}: {
  hasQr: boolean;
  qrImageUrl?: string | null;
  label: string;
  id: string;
  entityType: QrEntityType;
  onGenerate: (id: string, label: string) => void;
  loading: boolean;
}) {
  const [viewOpen, setViewOpen] = useState(false);

  if (hasQr && qrImageUrl) {
    return (
      <>
        <button
          onClick={() => setViewOpen(true)}
          className="text-brand-600 hover:text-brand-800 p-1.5"
          title="View QR code"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <QrCode size={14} />}
        </button>
        {viewOpen && (
          <QrViewDialog
            label={label}
            qrImageUrl={qrImageUrl}
            onClose={() => setViewOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <button
      onClick={() => onGenerate(id, label)}
      disabled={loading}
      className="text-slate-400 hover:text-brand-600 p-1.5 transition-colors"
      title={`Generate QR for ${entityType} ${label}`}
    >
      {loading ? <Loader2 size={14} className="animate-spin" /> : <QrCode size={14} />}
    </button>
  );
}

/* ─── QR view modal ─── */

function QrViewDialog({
  label,
  qrImageUrl,
  onClose,
}: {
  label: string;
  qrImageUrl: string;
  onClose: () => void;
}) {
  function download() {
    const a = document.createElement("a");
    a.href = qrImageUrl;
    a.download = `qr-${label.replace(/\s+/g, "-").toLowerCase()}.png`;
    a.click();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-elevated p-6 w-full max-w-xs text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <p className="font-semibold text-slate-900">{label}</p>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrImageUrl} alt={label} className="w-full rounded-lg border border-slate-100" />
        <button
          onClick={download}
          className="btn-secondary w-full mt-4 flex items-center justify-center gap-2"
        >
          <Download size={14} /> Download PNG
        </button>
      </div>
    </div>
  );
}

/* ─── bulk QR dialog ─── */

export function BulkQrDialog({
  entityType,
  countWithoutQr,
  onClose,
  onDone,
}: {
  entityType: QrEntityType;
  countWithoutQr: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ generated: number; failed: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const endpoint = entityType === "room" ? "/api/qr/bulk-rooms" : "/api/qr/bulk-tables";
  const noun = entityType === "room" ? "room" : "table";

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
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
            <h2 className="font-semibold">Bulk Generate QR Codes</h2>
            <p className="text-xs text-slate-500">
              {countWithoutQr} {noun}{countWithoutQr !== 1 ? "s" : ""} without a QR code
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
                This will generate a QR code for every {noun} that doesn&apos;t have one yet.
                Each QR will be labelled with the {noun} number and linked to it.
              </p>
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700 mb-4">
                <span className="font-medium">{countWithoutQr}</span> {noun}{countWithoutQr !== 1 ? "s" : ""} will get a QR code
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
                  {loading
                    ? "Generating…"
                    : `Generate ${countWithoutQr} QR${countWithoutQr !== 1 ? "s" : ""}`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
