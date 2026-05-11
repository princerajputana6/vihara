import Link from "next/link";

/**
 * Stub: the auth-service exposes /api/auth/forgot-password and
 * /api/auth/reset-password (OTP-based). A full UI is not built yet —
 * partners should contact their workspace admin for password resets.
 */
export default function ForgotPasswordPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Forgot password</h1>
        <p className="text-sm text-slate-500 mt-1">
          Self-serve reset is coming soon.
        </p>
      </div>
      <div className="card text-sm text-slate-600 space-y-3">
        <p>
          For now, please contact your <strong>workspace admin</strong> or
          email <a className="text-brand-700 hover:underline" href="mailto:support@atithira.com">support@atithira.com</a>{" "}
          to reset your password.
        </p>
        <p className="text-xs text-slate-500">
          (Partner admins: SuperAdmin can re-issue a temporary password from
          the Applications dashboard.)
        </p>
      </div>
      <p className="text-sm text-center mt-6">
        <Link href="/auth/login" className="text-brand-700 hover:underline">← Back to sign in</Link>
      </p>
    </div>
  );
}
