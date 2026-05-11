"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function NewTenantForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    type: "both" as "hotel" | "restaurant" | "both",
    contactEmail: "",
    contactPhone: "",
    plan: "basic" as "basic" | "pro" | "enterprise",
    address: { street: "", city: "", state: "", country: "India", zipCode: "" },
    admin: { name: "", email: "", phone: "", password: "" },
    createAdmin: true,
  });

  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        type: form.type,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone || undefined,
        plan: form.plan,
        address: form.address,
        admin: form.createAdmin ? form.admin : undefined,
      };
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Create failed");
      router.push("/superadmin/tenants");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function autoSlug(name: string) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    update("name", name);
    if (!form.slug || form.slug === form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")) {
      update("slug", slug);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Tenant basics */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-base font-semibold text-slate-900">Tenant basics</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Hotel / Restaurant Name *</label>
            <input className="input" required value={form.name} onChange={(e) => autoSlug(e.target.value)} placeholder="Grand Palace Hotel" />
          </div>
          <div>
            <label className="label">Subdomain (slug) *</label>
            <div className="flex">
              <input className="input rounded-r-none" required value={form.slug} onChange={(e) => update("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} placeholder="grandpalace" />
              <span className="inline-flex items-center px-3 rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 text-sm text-slate-500">.atithira.com</span>
            </div>
            <p className="help">Lowercase letters, numbers, hyphens. Must be unique.</p>
          </div>

          <div>
            <label className="label">Type *</label>
            <select className="input" value={form.type} onChange={(e) => update("type", e.target.value as typeof form.type)}>
              <option value="both">Hotel + Restaurant</option>
              <option value="hotel">Hotel only</option>
              <option value="restaurant">Restaurant only</option>
            </select>
          </div>
          <div>
            <label className="label">Plan *</label>
            <select className="input" value={form.plan} onChange={(e) => update("plan", e.target.value as typeof form.plan)}>
              <option value="basic">Basic — ₹2,999/mo</option>
              <option value="pro">Pro — ₹7,999/mo</option>
              <option value="enterprise">Enterprise — Custom</option>
            </select>
          </div>

          <div>
            <label className="label">Contact Email *</label>
            <input className="input" type="email" required value={form.contactEmail} onChange={(e) => update("contactEmail", e.target.value)} placeholder="contact@hotel.com" />
          </div>
          <div>
            <label className="label">Contact Phone</label>
            <input className="input" value={form.contactPhone} onChange={(e) => update("contactPhone", e.target.value)} placeholder="+91 98765 43210" />
          </div>
        </div>
      </div>

      {/* Address */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-base font-semibold text-slate-900">Address</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-6">
            <label className="label">Street</label>
            <input className="input" value={form.address.street} onChange={(e) => update("address", { ...form.address, street: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="label">City</label>
            <input className="input" value={form.address.city} onChange={(e) => update("address", { ...form.address, city: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="label">State</label>
            <input className="input" value={form.address.state} onChange={(e) => update("address", { ...form.address, state: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className="label">PIN / Zip</label>
            <input className="input" value={form.address.zipCode} onChange={(e) => update("address", { ...form.address, zipCode: e.target.value })} />
          </div>
        </div>
      </div>

      {/* Admin user */}
      <div className="card">
        <div className="card-header">
          <h2 className="text-base font-semibold text-slate-900">Initial Admin</h2>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={form.createAdmin} onChange={(e) => update("createAdmin", e.target.checked)} />
            Create admin user now
          </label>
        </div>
        {form.createAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Admin Name *</label>
              <input className="input" required={form.createAdmin} value={form.admin.name} onChange={(e) => update("admin", { ...form.admin, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Admin Email *</label>
              <input type="email" className="input" required={form.createAdmin} value={form.admin.email} onChange={(e) => update("admin", { ...form.admin, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Admin Phone</label>
              <input className="input" value={form.admin.phone} onChange={(e) => update("admin", { ...form.admin, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">Temporary Password *</label>
              <input className="input" type="text" required={form.createAdmin} minLength={8} value={form.admin.password} onChange={(e) => update("admin", { ...form.admin, password: e.target.value })} placeholder="Min 8 characters" />
              <p className="help">They'll be asked to change it on first login.</p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="flex gap-3 justify-end">
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "Creating…" : "Create tenant"}
        </button>
      </div>
    </form>
  );
}
