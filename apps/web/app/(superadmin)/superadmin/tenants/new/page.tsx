import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NewTenantForm } from "./NewTenantForm";

export default function NewTenantPage() {
  return (
    <div className="max-w-3xl">
      <Link href="/superadmin/tenants" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 mb-4">
        <ArrowLeft size={14} /> Back to tenants
      </Link>
      <div className="page-header">
        <div>
          <h1 className="page-title">Create new tenant</h1>
          <p className="page-subtitle">Provision a hotel or restaurant on Atithira</p>
        </div>
      </div>
      <NewTenantForm />
    </div>
  );
}
