import Link from "next/link";
import { Building2, Activity, IndianRupee, TrendingUp, Plus } from "lucide-react";
import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";

interface Tenant {
  _id: string;
  name: string;
  slug: string;
  status: string;
  type?: string;
  contact?: { email?: string };
  subscription?: { plan: string; isActive: boolean };
  createdAt: string;
}

const PLAN_PRICE: Record<string, number> = { basic: 2999, pro: 7999, enterprise: 19999 };

export default async function DashboardPage() {
  const token = await getAccessToken();
  const tenants = await callService<Tenant[]>("auth", "/api/tenants", { token }).catch(() => []);

  const active = tenants.filter((t) => t.status === "active").length;
  const proPlus = tenants.filter((t) =>
    ["pro", "enterprise"].includes(t.subscription?.plan ?? "basic"),
  ).length;
  const mrr = tenants.reduce(
    (s, t) => (t.subscription?.isActive ? s + (PLAN_PRICE[t.subscription?.plan ?? "basic"] ?? 0) : s),
    0,
  );

  const stats = [
    { label: "Total Tenants", value: tenants.length, icon: <Building2 size={18} />, accent: "text-brand-600 bg-brand-50" },
    { label: "Active", value: active, icon: <Activity size={18} />, accent: "text-emerald-600 bg-emerald-50" },
    { label: "Pro+ Subscribers", value: proPlus, icon: <TrendingUp size={18} />, accent: "text-gold-600 bg-gold-50" },
    { label: "MRR", value: `₹${mrr.toLocaleString("en-IN")}`, icon: <IndianRupee size={18} />, accent: "text-slate-700 bg-slate-100" },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Dashboard</h1>
          <p className="page-subtitle">Real-time view of every tenant on Atithira</p>
        </div>
        <Link href="/superadmin/tenants/new" className="btn-primary">
          <Plus size={16} /> New Tenant
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="stat">
            <div>
              <p className="stat-label">{s.label}</p>
              <p className="stat-value">{s.value}</p>
            </div>
            <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${s.accent}`}>
              {s.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Tenants</h2>
          <Link href="/superadmin/tenants" className="text-sm text-brand-600 hover:text-brand-700">View all →</Link>
        </div>
        {tenants.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No tenants yet. <Link href="/superadmin/tenants/new" className="text-brand-600 font-medium">Create the first one →</Link>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Name</th>
                <th>Subdomain</th>
                <th>Type</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tenants.slice(0, 8).map((t) => (
                <tr key={t._id}>
                  <td className="font-medium text-slate-900">{t.name}</td>
                  <td className="text-slate-500">{t.slug}.atithira.com</td>
                  <td className="capitalize text-slate-600">{t.type ?? "—"}</td>
                  <td><span className="tag-brand capitalize">{t.subscription?.plan ?? "basic"}</span></td>
                  <td>
                    <span className={t.status === "active" ? "tag-emerald" : "tag-amber"}>
                      {t.status}
                    </span>
                  </td>
                  <td className="text-slate-500 text-xs">{new Date(t.createdAt).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
