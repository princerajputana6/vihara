import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";
import { TenantActions } from "./TenantActions";

interface Tenant {
  _id: string;
  name: string;
  slug: string;
  subdomain: string;
  status: string;
  type: string;
  contact?: { email?: string; phone?: string };
  subscription?: { plan: string; isActive: boolean };
  createdAt: string;
}

export default async function TenantsPage() {
  const token = await getAccessToken();
  const tenants = await callService<Tenant[]>("auth", "/api/tenants", { token }).catch(() => []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tenants</h1>
          <p className="page-subtitle">{tenants.length} hotels & restaurants on the platform</p>
        </div>
        <Link href="/superadmin/tenants/new" className="btn-primary">
          <Plus size={16} /> New Tenant
        </Link>
      </div>

      {tenants.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-slate-500 mb-4">No tenants yet.</p>
          <Link href="/superadmin/tenants/new" className="btn-primary inline-flex">
            <Plus size={16} /> Create your first tenant
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {tenants.map((t) => (
            <div key={t._id} className="card flex items-center justify-between hover:shadow-elevated transition">
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-semibold text-lg flex-shrink-0">
                  {t.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{t.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {t.subdomain}.atithira.com · {t.type} · {t.contact?.email ?? "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="tag-brand capitalize">{t.subscription?.plan ?? "basic"}</span>
                <span className={t.status === "active" ? "tag-emerald" : "tag-amber"}>
                  {t.status}
                </span>
                <a
                  href={`http://${t.subdomain}.atithira.local:3000`}
                  className="btn-ghost text-xs"
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} /> Visit
                </a>
                <TenantActions id={t._id} status={t.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
