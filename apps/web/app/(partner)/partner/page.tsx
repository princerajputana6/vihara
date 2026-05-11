import Link from "next/link";
import { PartnerForm } from "@/components/PartnerForm";

export default function PartnerLanding() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl text-slate-900">
            <span className="text-brand-600">Ser</span>vio
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/auth/login" className="text-sm text-slate-600 hover:text-slate-900 px-3 py-1.5">
              Sign in
            </Link>
            <a href="#apply" className="btn-primary text-sm py-1.5">Apply now</a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-50/40 via-white to-amber-50/30">
        <div className="max-w-6xl mx-auto px-6 pt-16 pb-12 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-medium border border-brand-100">
              Partner with Atithira
            </span>
            <h1 className="font-display text-4xl md:text-5xl text-slate-900 mt-4 leading-tight">
              Grow your hotel or restaurant with the complete hospitality OS.
            </h1>
            <p className="text-slate-600 mt-4 text-lg max-w-lg">
              QR-driven contactless ordering, live kitchen displays, room service,
              inventory, multi-property management — all under one subscription.
            </p>
            <ul className="mt-6 space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <span className="text-emerald-600">✓</span> Onboarding in under 24 hours after approval
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-600">✓</span> Razorpay-powered guest payments (UPI, card, netbanking)
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-600">✓</span> Dedicated subdomain on atithira.com
              </li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#apply" className="btn-primary">Submit application →</a>
              <Link href="/" className="btn-secondary">See customer view</Link>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-brand-200 to-amber-200 blur-3xl opacity-30 rounded-3xl" />
            <div className="relative grid grid-cols-2 gap-4">
              <Stat label="Avg setup time" value="< 24h" />
              <Stat label="Live in cities" value="40+" />
              <Stat label="Active partners" value="200+" />
              <Stat label="Guest CSAT" value="4.8/5" />
            </div>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="font-display text-3xl text-slate-900 text-center">Pick a plan that fits</h2>
        <p className="text-slate-500 text-center mt-2">All plans include hosting, security, and 24×7 support.</p>
        <div className="grid md:grid-cols-3 gap-5 mt-10">
          <Plan name="Basic" price="₹2,499" features={["QR menu & orders", "Single property", "Email support"]} />
          <Plan name="Pro" featured price="₹6,999" features={["Everything in Basic", "Multi-property", "Kitchen + service apps", "Live priority support"]} />
          <Plan name="Enterprise" price="Custom" features={["Everything in Pro", "Dedicated account manager", "Custom integrations", "SLA-backed uptime"]} />
        </div>
      </section>

      {/* Form */}
      <section id="apply" className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-3xl mx-auto px-6 py-16">
          <div className="text-center mb-8">
            <h2 className="font-display text-3xl text-slate-900">Apply to onboard</h2>
            <p className="text-slate-500 mt-2">
              Tell us about your business. Our team reviews each application and approves within 24 hours.
            </p>
          </div>
          <PartnerForm />
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        © Atithira · Built for hospitality, end to end.
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white shadow-elevated border border-slate-100 p-5">
      <p className="font-display text-3xl text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
  );
}

function Plan({ name, price, features, featured }: { name: string; price: string; features: string[]; featured?: boolean }) {
  return (
    <div className={`rounded-2xl p-6 border-2 ${featured ? "border-brand-500 bg-white shadow-elevated" : "border-slate-200 bg-white"}`}>
      {featured && <p className="inline-block bg-brand-500 text-white text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full mb-2">Most popular</p>}
      <h3 className="font-display text-2xl text-slate-900">{name}</h3>
      <p className="text-3xl font-semibold text-slate-900 mt-2">
        {price}
        {price.startsWith("₹") && <span className="text-sm text-slate-500 font-normal"> /mo</span>}
      </p>
      <ul className="mt-4 space-y-2 text-sm text-slate-600">
        {features.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="text-brand-600">✓</span> {f}
          </li>
        ))}
      </ul>
    </div>
  );
}
