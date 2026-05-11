import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";

interface Tenant {
  _id: string;
  name: string;
  type: string;
  status: string;
  subscription?: { plan: string };
  createdAt: string;
}

export default async function AnalyticsPage() {
  const token = await getAccessToken();
  const tenants = await callService<Tenant[]>("auth", "/api/tenants", { token }).catch(() => []);

  // Group by month
  const byMonth = tenants.reduce<Record<string, number>>((acc, t) => {
    const k = new Date(t.createdAt).toISOString().slice(0, 7);
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});
  const months = Object.keys(byMonth).sort();
  const maxMonth = Math.max(1, ...Object.values(byMonth));

  const byType = tenants.reduce<Record<string, number>>((acc, t) => {
    acc[t.type ?? "both"] = (acc[t.type ?? "both"] ?? 0) + 1;
    return acc;
  }, {});

  const byPlan = tenants.reduce<Record<string, number>>((acc, t) => {
    const p = t.subscription?.plan ?? "basic";
    acc[p] = (acc[p] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Analytics</h1>
          <p className="page-subtitle">Tenant growth, distribution, and engagement</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="card">
          <h2 className="text-base font-semibold mb-4">Tenant signups per month</h2>
          {months.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {months.map((m) => (
                <div key={m}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600 font-medium">{new Date(m + "-01").toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                    <span className="text-slate-900 font-semibold">{byMonth[m]}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${(byMonth[m] / maxMonth) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="text-base font-semibold mb-4">By tenant type</h2>
          <div className="space-y-3">
            {Object.entries(byType).map(([k, v]) => (
              <div key={k}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium capitalize">{k.replace(/_/g, " ")}</span>
                  <span className="text-slate-900 font-semibold">{v}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gold-500 rounded-full" style={{ width: `${(v / Math.max(1, ...Object.values(byType))) * 100}%` }} />
                </div>
              </div>
            ))}
            {Object.keys(byType).length === 0 && <p className="text-sm text-slate-500">No data.</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {Object.entries(byPlan).map(([plan, count]) => (
          <div key={plan} className="card">
            <p className="stat-label capitalize">{plan} plan</p>
            <p className="stat-value">{count}</p>
            <p className="text-xs text-slate-500 mt-1">
              {((count / Math.max(1, tenants.length)) * 100).toFixed(0)}% of total
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
