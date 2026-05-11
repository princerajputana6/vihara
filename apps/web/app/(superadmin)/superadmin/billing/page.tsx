import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";

interface Tenant {
  _id: string;
  name: string;
  slug: string;
  subscription?: { plan: string; isActive: boolean; startDate?: string; endDate?: string };
  status: string;
}

const PLANS = {
  basic:      { name: "Basic",      price: 2999,  features: ["20 tables / 20 rooms", "Up to 10 staff", "Core ordering", "Email support"] },
  pro:        { name: "Pro",        price: 7999,  features: ["100 tables / 100 rooms", "Up to 50 staff", "+ Analytics", "+ Inventory", "Priority support"] },
  enterprise: { name: "Enterprise", price: 19999, features: ["Unlimited", "+ White-label", "+ API access", "+ Dedicated CSM", "SLA"] },
} as const;

const PLAN_PRICE: Record<string, number> = { basic: 2999, pro: 7999, enterprise: 19999 };

export default async function BillingPage() {
  const token = await getAccessToken();
  const tenants = await callService<Tenant[]>("auth", "/api/tenants", { token }).catch(() => []);

  const mrr = tenants.reduce(
    (s, t) => (t.subscription?.isActive ? s + (PLAN_PRICE[t.subscription?.plan ?? "basic"] ?? 0) : s),
    0,
  );
  const arr = mrr * 12;
  const planCounts = tenants.reduce<Record<string, number>>((acc, t) => {
    const p = t.subscription?.plan ?? "basic";
    acc[p] = (acc[p] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Billing</h1>
          <p className="page-subtitle">Subscriptions, plans, and revenue</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="stat">
          <div>
            <p className="stat-label">MRR (Monthly Recurring)</p>
            <p className="stat-value">₹{mrr.toLocaleString("en-IN")}</p>
            <p className="stat-delta-up mt-1">From {tenants.filter((t) => t.subscription?.isActive).length} active subscriptions</p>
          </div>
        </div>
        <div className="stat">
          <div>
            <p className="stat-label">ARR (Annual Run-rate)</p>
            <p className="stat-value">₹{arr.toLocaleString("en-IN")}</p>
            <p className="text-xs text-slate-500 mt-1">12 × MRR</p>
          </div>
        </div>
        <div className="stat">
          <div>
            <p className="stat-label">Active Tenants</p>
            <p className="stat-value">{tenants.filter((t) => t.status === "active").length}</p>
            <p className="text-xs text-slate-500 mt-1">of {tenants.length} total</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        {Object.entries(PLANS).map(([key, plan]) => (
          <div key={key} className={`card ${key === "pro" ? "ring-2 ring-brand-500" : ""}`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-lg">{plan.name}</h3>
              <span className="tag">{planCounts[key] ?? 0} tenants</span>
            </div>
            <p className="text-3xl font-semibold text-slate-900 mb-1">
              ₹{plan.price.toLocaleString("en-IN")}<span className="text-sm font-normal text-slate-500">/mo</span>
            </p>
            <ul className="text-sm text-slate-600 space-y-1.5 mt-4">
              {plan.features.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
          </div>
        ))}
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">All subscriptions</h2>
        </div>
        <table className="tbl">
          <thead>
            <tr><th>Tenant</th><th>Plan</th><th>Price</th><th>Started</th><th>Renews</th><th>Status</th></tr>
          </thead>
          <tbody>
            {tenants.map((t) => (
              <tr key={t._id}>
                <td className="font-medium text-slate-900">{t.name}</td>
                <td><span className="tag-brand capitalize">{t.subscription?.plan ?? "basic"}</span></td>
                <td>₹{(PLAN_PRICE[t.subscription?.plan ?? "basic"] ?? 0).toLocaleString("en-IN")}</td>
                <td className="text-xs text-slate-500">{t.subscription?.startDate ? new Date(t.subscription.startDate).toLocaleDateString("en-IN") : "—"}</td>
                <td className="text-xs text-slate-500">{t.subscription?.endDate ? new Date(t.subscription.endDate).toLocaleDateString("en-IN") : "—"}</td>
                <td>
                  <span className={t.subscription?.isActive ? "tag-emerald" : "tag-rose"}>
                    {t.subscription?.isActive ? "active" : "inactive"}
                  </span>
                </td>
              </tr>
            ))}
            {tenants.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-sm text-slate-500">No subscriptions yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
