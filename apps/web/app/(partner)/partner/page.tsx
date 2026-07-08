"use client";
import Link from "next/link";
import { useState } from "react";
import {
  motion,
  useScroll,
  useMotionValueEvent,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  QrCode,
  ChefHat,
  BedDouble,
  Boxes,
  BarChart3,
  CreditCard,
  ShieldCheck,
  Clock,
  Sparkles,
  Check,
  Star,
} from "lucide-react";
import { Reveal, Stagger, StaggerItem, HoverCard, Counter } from "@/components/motion";
import { PartnerForm } from "@/components/PartnerForm";

const CUISINES = [
  "Fine Dining",
  "Cafés",
  "Cloud Kitchens",
  "Boutique Hotels",
  "QSR",
  "Resorts",
  "Bakeries",
  "Bars & Lounges",
  "Banquets",
  "Food Courts",
];

const FEATURES = [
  { icon: QrCode, title: "QR contactless ordering", desc: "Guests scan, browse a live menu, and pay in seconds — no app, no waiting." },
  { icon: ChefHat, title: "Live kitchen display", desc: "Orders flow straight to the KDS with real-time status and prep timers." },
  { icon: BedDouble, title: "Rooms & room service", desc: "Run property bookings and in-room dining from a single dashboard." },
  { icon: Boxes, title: "Smart inventory", desc: "Track stock, get low-stock alerts, and cut wastage automatically." },
  { icon: CreditCard, title: "Razorpay payments", desc: "UPI, cards and netbanking settled directly to your account." },
  { icon: BarChart3, title: "Analytics that matter", desc: "Revenue, best-sellers and peak hours — decisions backed by data." },
];

const STEPS = [
  { n: "01", title: "Apply", desc: "Tell us about your business in a 2-minute form." },
  { n: "02", title: "Get approved", desc: "Our team reviews and onboards you within 24 hours." },
  { n: "03", title: "Go live", desc: "Your branded storefront and dashboards are ready to serve." },
];

export default function PartnerLanding() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  // Parallax on the hero gradient.
  const blobY = useTransform(scrollY, [0, 600], [0, 120]);

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* ---------------- Nav ---------------- */}
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={`fixed inset-x-0 top-0 z-50 transition-all ${
          scrolled ? "bg-white/85 backdrop-blur-md border-b border-slate-200 shadow-sm" : "bg-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="font-display text-2xl text-slate-900">
            <span className="text-brand-600">Ati</span>thira
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/auth/login" className="text-sm text-slate-600 hover:text-slate-900 px-3 py-1.5">
              Sign in
            </Link>
            <motion.a
              href="#apply"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              className="btn-primary text-sm py-1.5"
            >
              Apply now
            </motion.a>
          </div>
        </div>
      </motion.nav>

      {/* ---------------- Hero ---------------- */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Animated gradient mesh */}
        <motion.div style={{ y: blobY }} className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand-300/40 blur-3xl animate-floaty" />
          <div className="absolute top-10 right-0 h-80 w-80 rounded-full bg-amber-300/40 blur-3xl animate-floaty" style={{ animationDelay: "1.5s" }} />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl animate-floaty" style={{ animationDelay: "3s" }} />
        </motion.div>

        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/70 backdrop-blur text-brand-700 text-xs font-semibold border border-brand-100 shadow-sm"
            >
              <Sparkles size={13} /> Partner with Atithira
            </motion.span>

            <h1 className="font-display text-4xl md:text-6xl text-slate-900 mt-5 leading-[1.05]">
              {"Grow your hotel or restaurant".split(" ").map((w, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.1 + i * 0.06 }}
                  className="inline-block mr-[0.25em]"
                >
                  {w}
                </motion.span>
              ))}
              <motion.span
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="inline-block bg-gradient-to-r from-brand-600 to-amber-500 bg-clip-text text-transparent"
              >
                with one platform.
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 0.6 }}
              className="text-slate-600 mt-5 text-lg max-w-lg"
            >
              QR-driven contactless ordering, live kitchen displays, room service, inventory and
              multi-property management — all under one subscription.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75, duration: 0.5 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <motion.a href="#apply" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }} className="btn-primary !px-6 !py-3 text-base group">
                Submit application
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </motion.a>
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
                <Link href="/" className="btn-secondary !px-6 !py-3 text-base">See customer view</Link>
              </motion.div>
            </motion.div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {["Onboarding in 24h", "0% setup fee", "Dedicated subdomain"].map((t, i) => (
                <motion.span
                  key={t}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.9 + i * 0.1 }}
                  className="flex items-center gap-1.5"
                >
                  <Check size={15} className="text-emerald-600" /> {t}
                </motion.span>
              ))}
            </div>
          </div>

          {/* Floating stats / preview card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative"
          >
            <div className="absolute -inset-6 bg-gradient-to-tr from-brand-200 to-amber-200 blur-3xl opacity-40 rounded-[2rem]" />
            <div className="relative grid grid-cols-2 gap-4">
              <StatCard value={24} suffix="h" label="Avg. setup time" prefix="<" />
              <StatCard value={40} suffix="+" label="Live in cities" />
              <StatCard value={200} suffix="+" label="Active partners" />
              <StatCard value={4.8} decimals={1} suffix="/5" label="Guest rating" icon />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------------- Cuisine marquee ---------------- */}
      <section className="py-8 border-y border-slate-100 bg-slate-50/60">
        <p className="text-center text-xs uppercase tracking-widest text-slate-400 mb-5">
          Trusted across hospitality
        </p>
        <div className="marquee-mask overflow-hidden">
          <div className="flex w-max animate-marquee gap-4">
            {[...CUISINES, ...CUISINES].map((c, i) => (
              <span
                key={i}
                className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-600 shadow-sm"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Features ---------------- */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <Reveal className="text-center max-w-2xl mx-auto">
          <h2 className="font-display text-3xl md:text-4xl text-slate-900">Everything you need to run service</h2>
          <p className="text-slate-500 mt-3">One subscription replaces a stack of disconnected tools.</p>
        </Reveal>

        <Stagger className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-12" amount={0.1}>
          {FEATURES.map((f) => (
            <StaggerItem key={f.title}>
              <HoverCard className="card h-full">
                <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                  <f.icon size={20} />
                </div>
                <h3 className="font-semibold text-slate-900">{f.title}</h3>
                <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{f.desc}</p>
              </HoverCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="bg-slate-900 text-white py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(circle at 30% 20%, white 0, transparent 35%), radial-gradient(circle at 75% 80%, white 0, transparent 35%)" }} />
        <div className="max-w-6xl mx-auto px-6 relative">
          <Reveal className="text-center">
            <h2 className="font-display text-3xl md:text-4xl">Live in three steps</h2>
            <p className="text-white/60 mt-3">From application to your first order in a day.</p>
          </Reveal>
          <Stagger className="grid md:grid-cols-3 gap-6 mt-12">
            {STEPS.map((s) => (
              <StaggerItem key={s.n}>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-7 h-full backdrop-blur">
                  <p className="font-display text-5xl text-brand-400">{s.n}</p>
                  <h3 className="text-xl font-semibold mt-3">{s.title}</h3>
                  <p className="text-white/60 mt-2 text-sm">{s.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ---------------- Plans ---------------- */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <Reveal className="text-center">
          <h2 className="font-display text-3xl md:text-4xl text-slate-900">Pick a plan that fits</h2>
          <p className="text-slate-500 mt-3">All plans include hosting, security and 24×7 support.</p>
        </Reveal>
        <Stagger className="grid md:grid-cols-3 gap-5 mt-12 items-stretch">
          <Plan name="Basic" price="₹2,499" features={["QR menu & orders", "Single property", "Email support"]} />
          <Plan name="Pro" featured price="₹6,999" features={["Everything in Basic", "Multi-property", "Kitchen + service apps", "Priority support"]} />
          <Plan name="Enterprise" price="Custom" features={["Everything in Pro", "Dedicated manager", "Custom integrations", "SLA-backed uptime"]} />
        </Stagger>

        <Reveal className="flex flex-wrap justify-center gap-6 mt-12 text-sm text-slate-500">
          <span className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-600" /> PCI-compliant payments</span>
          <span className="flex items-center gap-2"><Clock size={16} className="text-brand-600" /> 99.9% uptime</span>
          <span className="flex items-center gap-2"><CreditCard size={16} className="text-amber-600" /> No charges until you go live</span>
        </Reveal>
      </section>

      {/* ---------------- Apply ---------------- */}
      <section id="apply" className="bg-gradient-to-b from-slate-50 to-white border-t border-slate-200 scroll-mt-16">
        <div className="max-w-3xl mx-auto px-6 py-20">
          <Reveal className="text-center mb-10">
            <h2 className="font-display text-3xl md:text-4xl text-slate-900">Apply to onboard</h2>
            <p className="text-slate-500 mt-3">
              Tell us about your business. Our team reviews each application and approves within 24 hours.
            </p>
          </Reveal>
          <Reveal direction="up" delay={0.05}>
            <PartnerForm />
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Atithira · Built for hospitality, end to end.
      </footer>
    </div>
  );
}

function StatCard({
  value,
  label,
  suffix,
  prefix,
  decimals,
  icon,
}: {
  value: number;
  label: string;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  icon?: boolean;
}) {
  return (
    <HoverCard lift={4} className="rounded-2xl bg-white shadow-elevated border border-slate-100 p-5">
      <p className="font-display text-3xl md:text-4xl text-slate-900 flex items-center gap-1">
        <Counter value={value} prefix={prefix} suffix={suffix} decimals={decimals} />
        {icon && <Star size={20} className="text-amber-400 fill-amber-400" />}
      </p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </HoverCard>
  );
}

function Plan({
  name,
  price,
  features,
  featured,
}: {
  name: string;
  price: string;
  features: string[];
  featured?: boolean;
}) {
  return (
    <StaggerItem className="h-full">
      <motion.div
        whileHover={{ y: -8 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className={`relative rounded-2xl p-7 border-2 h-full flex flex-col ${
          featured ? "border-brand-500 bg-white shadow-elevated lg:scale-[1.03]" : "border-slate-200 bg-white"
        }`}
      >
        {featured && (
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-500 text-white text-[10px] uppercase tracking-wide px-3 py-1 rounded-full shadow">
            Most popular
          </span>
        )}
        <h3 className="font-display text-2xl text-slate-900">{name}</h3>
        <p className="text-3xl font-semibold text-slate-900 mt-2">
          {price}
          {price.startsWith("₹") && <span className="text-sm text-slate-500 font-normal"> /mo</span>}
        </p>
        <ul className="mt-5 space-y-2.5 text-sm text-slate-600 flex-1">
          {features.map((f) => (
            <li key={f} className="flex gap-2">
              <Check size={16} className="text-brand-600 mt-0.5 flex-shrink-0" /> {f}
            </li>
          ))}
        </ul>
        <a
          href="#apply"
          className={`mt-6 text-center w-full ${featured ? "btn-primary" : "btn-secondary"}`}
        >
          Get started
        </a>
      </motion.div>
    </StaggerItem>
  );
}
