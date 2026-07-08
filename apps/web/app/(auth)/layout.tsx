import { MotionPage, Reveal } from "@/components/motion";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20 animate-floaty"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, white 0%, transparent 40%), radial-gradient(circle at 80% 70%, white 0%, transparent 40%)",
          }}
        />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <Reveal direction="down">
            <p className="font-display text-4xl tracking-tight">
              <span className="text-gold-300">Ati</span>thira
            </p>
            <p className="text-sm text-white/70 mt-1">Hotel &amp; Restaurant ERP</p>
          </Reveal>
          <div className="space-y-6">
            <Reveal direction="up" delay={0.1}>
              <h2 className="font-display text-4xl xl:text-5xl leading-tight">
                The complete operating system for modern hospitality.
              </h2>
            </Reveal>
            <Reveal direction="up" delay={0.2}>
              <p className="text-white/80 text-base max-w-md">
                Multi-tenant property management, restaurant POS, kitchen display, live order
                tracking, inventory, and analytics — all in one platform.
              </p>
            </Reveal>
            <Reveal direction="up" delay={0.3}>
              <ul className="space-y-2 text-sm text-white/70">
                <li>✓ QR-driven contactless ordering</li>
                <li>✓ Real-time kitchen &amp; service coordination</li>
                <li>✓ Multi-property &amp; multi-restaurant support</li>
              </ul>
            </Reveal>
          </div>
          <p className="text-xs text-white/50">© Atithira · Built for hospitality, end to end.</p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <MotionPage className="w-full max-w-md">
          <div className="lg:hidden mb-8 text-center">
            <p className="font-display text-3xl text-slate-900">
              <span className="text-brand-600">Ati</span>thira
            </p>
            <p className="text-sm text-slate-500 mt-1">Hotel &amp; Restaurant ERP</p>
          </div>
          {children}
        </MotionPage>
      </div>
    </div>
  );
}
