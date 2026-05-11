import { getSession } from "@/lib/session";

export default async function SettingsPage() {
  const session = await getSession();

  return (
    <div className="max-w-4xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Settings</h1>
          <p className="page-subtitle">Configure your Atithira installation</p>
        </div>
      </div>

      <div className="space-y-5">
        <div className="card">
          <div className="card-header">
            <h2 className="text-base font-semibold">Your account</h2>
          </div>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="label">Email</dt>
              <dd className="text-slate-900">{session?.email}</dd>
            </div>
            <div>
              <dt className="label">Role</dt>
              <dd className="text-slate-900 capitalize">{session?.role}</dd>
            </div>
            <div>
              <dt className="label">User ID</dt>
              <dd className="text-slate-500 font-mono text-xs">{session?.sub}</dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-base font-semibold">Branding</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Platform Name</label>
              <input className="input" defaultValue="Atithira" disabled />
            </div>
            <div>
              <label className="label">Root Domain</label>
              <input className="input" defaultValue="atithira.com" disabled />
              <p className="help">Tenant subdomains are issued under this root.</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-base font-semibold">Integrations</h2>
          </div>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
              <div>
                <p className="font-medium text-slate-900">Twilio (SMS / OTP)</p>
                <p className="text-xs text-slate-500">Configured via env vars: TWILIO_ACCOUNT_SID</p>
              </div>
              <span className={process.env.TWILIO_ACCOUNT_SID ? "tag-emerald" : "tag-amber"}>
                {process.env.TWILIO_ACCOUNT_SID ? "active" : "not configured"}
              </span>
            </li>
            <li className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
              <div>
                <p className="font-medium text-slate-900">SMTP (Email)</p>
                <p className="text-xs text-slate-500">Configured via env vars: SMTP_HOST</p>
              </div>
              <span className={process.env.SMTP_HOST ? "tag-emerald" : "tag-amber"}>
                {process.env.SMTP_HOST ? "active" : "not configured"}
              </span>
            </li>
            <li className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
              <div>
                <p className="font-medium text-slate-900">Cloudinary (Images)</p>
                <p className="text-xs text-slate-500">Configured via env vars: CLOUDINARY_CLOUD_NAME</p>
              </div>
              <span className={process.env.CLOUDINARY_CLOUD_NAME ? "tag-emerald" : "tag-amber"}>
                {process.env.CLOUDINARY_CLOUD_NAME ? "active" : "not configured"}
              </span>
            </li>
            <li className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-slate-900">MongoDB Atlas</p>
                <p className="text-xs text-slate-500">Database connection</p>
              </div>
              <span className="tag-emerald">connected</span>
            </li>
          </ul>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="text-base font-semibold text-rose-700">Danger zone</h2>
          </div>
          <p className="text-sm text-slate-600 mb-3">Irreversible actions affecting platform-wide data.</p>
          <button className="btn-danger" disabled>Reset platform (disabled)</button>
        </div>
      </div>
    </div>
  );
}
