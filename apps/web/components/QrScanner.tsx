"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { motion } from "@/components/motion";

/**
 * Wraps html5-qrcode in a friendly scanner UI. Accepts:
 *   - bare codes: "a1b2c3d4"
 *   - full URLs:  "http://<slug>.atithira.local:3000/?qr=a1b2c3d4"
 *   - JSON:       '{"slug":"taj","qr":"a1b2c3d4"}'
 *
 * On a successful scan, resolves the QR via /api/qr/resolve, then redirects
 * to /menu?qr=<code>.
 */
export function QrScanner() {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [permission, setPermission] = useState<"idle" | "starting" | "running" | "denied" | "unsupported">("idle");
  const [manual, setManual] = useState("");
  const [resolving, setResolving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let scanner: { stop?: () => Promise<unknown>; clear?: () => unknown } | null = null;
    let stopped = false;
    setPermission("starting");
    setErr(null);

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!wrapRef.current) return;
        const id = "qr-reader-region";
        wrapRef.current.innerHTML = `<div id="${id}" class="w-full"></div>`;
        const instance = new Html5Qrcode(id, { verbose: false });
        scanner = instance;

        const devices = await Html5Qrcode.getCameras().catch(() => []);
        if (!devices?.length) {
          setPermission("unsupported");
          return;
        }
        const cam =
          devices.find((d) => /back|rear|environment/i.test(d.label))?.id ?? devices[0].id;

        await instance.start(
          cam,
          { fps: 10, qrbox: { width: 260, height: 260 } },
          (decoded) => {
            if (stopped) return;
            stopped = true;
            instance.stop().then(() => instance.clear()).catch(() => {});
            void resolve(decoded);
          },
          () => { /* ignore per-frame decode failures */ },
        );
        setPermission("running");
      } catch (e) {
        const msg = (e as Error).message ?? "Camera unavailable";
        if (/permission|denied|notallowed/i.test(msg)) setPermission("denied");
        else setPermission("unsupported");
      }
    })();

    return () => {
      stopped = true;
      try { void scanner?.stop?.(); } catch { /* ignore */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function resolve(raw: string) {
    setResolving(true);
    setErr(null);
    try {
      const code = parseScannedValue(raw);
      if (!code) throw new Error("That doesn't look like a Atithira QR code.");
      const res = await fetch(`/api/qr/resolve/${encodeURIComponent(code)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "QR code not found");
      router.push(`/menu?qr=${encodeURIComponent(code)}`);
    } catch (e) {
      setErr((e as Error).message);
      setResolving(false);
    }
  }

  function onManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manual.trim()) return;
    void resolve(manual.trim());
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-amber-50/30 flex flex-col">
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="pt-10 pb-4 px-6 text-center"
      >
        <p className="font-display text-4xl text-slate-900 tracking-tight">
          <span className="text-brand-600">Ati</span>thira
        </p>
        <p className="text-sm text-slate-500 mt-1">Scan to view menu &amp; order</p>
      </motion.header>

      <main className="flex-1 max-w-md w-full mx-auto px-5 pb-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl border border-slate-200 bg-white shadow-elevated overflow-hidden"
        >
          <div className="aspect-square bg-slate-900 relative">
            <div ref={wrapRef} className="absolute inset-0" />
            {permission === "running" && (
              <motion.div
                aria-hidden
                className="pointer-events-none absolute left-8 right-8 h-0.5 bg-brand-400/80 shadow-[0_0_12px_2px_rgba(212,162,76,0.6)]"
                initial={{ top: "2rem" }}
                animate={{ top: ["2rem", "calc(100% - 2rem)", "2rem"] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
            {permission !== "running" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white/80 gap-3 px-6 text-center">
                {permission === "starting" && (
                  <>
                    <Loader2 size={32} className="animate-spin" />
                    <p className="text-sm">Starting camera…</p>
                  </>
                )}
                {permission === "denied" && (
                  <>
                    <Camera size={36} />
                    <p className="text-sm">Camera permission denied.</p>
                    <p className="text-xs text-white/60">Enter the code below instead.</p>
                  </>
                )}
                {permission === "unsupported" && (
                  <>
                    <AlertCircle size={36} />
                    <p className="text-sm">Camera not available on this device.</p>
                    <p className="text-xs text-white/60">Enter the code from the QR card.</p>
                  </>
                )}
              </div>
            )}
            {/* viewfinder corners */}
            <div className="pointer-events-none absolute inset-8 border-2 border-white/40 rounded-xl" />
          </div>
          <div className="p-4 text-center text-xs text-slate-500 border-t border-slate-100">
            Point your camera at the QR code on your table or in your room.
          </div>
        </motion.div>

        <div className="mt-6">
          <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold mb-2 text-center">
            Or enter code manually
          </p>
          <form onSubmit={onManualSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="e.g. a1b2c3d4"
                className="input pl-9"
              />
            </div>
            <button type="submit" className="btn-primary px-5" disabled={resolving}>
              {resolving ? "…" : "Go"}
            </button>
          </form>
          {err && (
            <p className="mt-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {err}
            </p>
          )}
        </div>

        <div className="text-center mt-10 text-xs text-slate-400">
          List your business on Atithira?{" "}
          <a href="/partner" className="text-brand-600 hover:text-brand-700 font-medium">
            Become a partner
          </a>
        </div>
      </main>
    </div>
  );
}

function parseScannedValue(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // JSON payload
  if (trimmed.startsWith("{")) {
    try {
      const j = JSON.parse(trimmed) as { qr?: string; code?: string };
      return j.qr ?? j.code ?? null;
    } catch { /* fall through */ }
  }
  // URL with ?qr=
  try {
    const u = new URL(trimmed);
    const q = u.searchParams.get("qr");
    if (q) return q;
  } catch { /* not a URL */ }
  // Bare hex-ish code
  if (/^[a-zA-Z0-9_-]{4,64}$/.test(trimmed)) return trimmed;
  return null;
}
