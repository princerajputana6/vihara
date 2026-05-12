"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/**
 * Decide whether to redirect via role-subdomain (admin.example.com) or
 * via path (/admin). Subdomain mode is used when:
 *   - We're on localhost (browsers route *.localhost natively)
 *   - NEXT_PUBLIC_PORTAL_MODE=subdomain (custom domain with wildcard DNS)
 * Otherwise we fall back to paths — Vercel preview URLs don't have
 * wildcard subdomain support.
 */
function decideSubdomainMode(hostname: string): boolean {
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return true;
  if (hostname.endsWith(".vercel.app")) return false;
  return process.env.NEXT_PUBLIC_PORTAL_MODE === "subdomain";
}

const ROLE_LANDING: Record<string, string> = {
  superadmin: "superadmin",
  admin: "admin",
  manager: "manager",
  kitchen_manager: "kitchen",
  serviceboy: "service",
  inventory_staff: "inventory",
  housekeeping: "housekeeping",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-center py-10 text-sm text-slate-500">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next");

  const superadminEmail = process.env.NEXT_PUBLIC_SUPERADMIN_EMAIL ?? "";
  const superadminPassword = process.env.NEXT_PUBLIC_SUPERADMIN_PASSWORD ?? "";
  const demoAdminEmail = process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL ?? "";
  const demoAdminPassword = process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Login failed");
      const role = json.data.user.role as string;
      if (next) {
        router.push(next);
        router.refresh();
        return;
      }
      const sub = ROLE_LANDING[role];
      if (sub && typeof window !== "undefined") {
        const { hostname, port, protocol } = window.location;
        const portSuffix = port ? `:${port}` : "";
        const useSubdomains = decideSubdomainMode(hostname);
        if (useSubdomains) {
          const isLocal = hostname === "localhost" || hostname.endsWith(".localhost");
          const root = isLocal ? "localhost" : hostname.split(".").slice(-2).join(".");
          window.location.href = `${protocol}//${sub}.${root}${portSuffix}`;
        } else {
          // Path-based: works on Vercel previews and any host without
          // wildcard-subdomain DNS.
          window.location.href = `/${sub}`;
        }
        return;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function fillCreds(e: string, p: string) {
    setEmail(e);
    setPassword(p);
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-500 mt-1">Sign in to access your portal</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            required
            autoComplete="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label !mb-0">Password</label>
            <a href="/auth/forgot-password" className="text-xs text-brand-600 hover:text-brand-700">Forgot?</a>
          </div>
          <input
            type="password"
            required
            autoComplete="current-password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      {(superadminEmail || demoAdminEmail) && (
      <div className="mt-8 pt-6 border-t border-slate-200">
        <p className="text-xs font-semibold text-slate-600 mb-2">Demo credentials</p>
        <div className="grid grid-cols-1 gap-2">
          {superadminEmail && superadminPassword && (
          <button
            type="button"
            onClick={() => fillCreds(superadminEmail, superadminPassword)}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 hover:border-brand-300 hover:bg-brand-50/30 transition"
          >
            <span><span className="font-medium text-slate-900">SuperAdmin</span> · {superadminEmail}</span>
            <span className="text-brand-600 font-medium">Use →</span>
          </button>
          )}
          {demoAdminEmail && demoAdminPassword && (
          <button
            type="button"
            onClick={() => fillCreds(demoAdminEmail, demoAdminPassword)}
            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 hover:border-brand-300 hover:bg-brand-50/30 transition"
          >
            <span><span className="font-medium text-slate-900">Hotel Admin</span> · {demoAdminEmail}</span>
            <span className="text-brand-600 font-medium">Use →</span>
          </button>
          )}
        </div>
      </div>
      )}

      <p className="text-xs text-slate-500 text-center mt-6">
        Want to list your hotel or restaurant?{" "}
        <a href="/partner" className="text-brand-600 hover:text-brand-700 font-medium">Apply as partner →</a>
      </p>
    </div>
  );
}
