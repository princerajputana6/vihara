import Link from "next/link";
import { LogOut, Bell } from "lucide-react";
import type { JwtAccessPayload } from "@atithira/shared-types";
import { NavLink } from "./NavLink";
import { MotionPage } from "./motion";

export interface PortalNavItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

interface Props {
  title: string;
  subtitle?: string;
  nav: PortalNavItem[];
  session: JwtAccessPayload | null;
  children: React.ReactNode;
}

export function PortalShell({ title, subtitle, nav, session, children }: Props) {
  const name = session?.email?.split("@")[0] ?? "User";
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-5 py-5 border-b border-slate-200">
          <Link href="/" className="block">
            <p className="font-display text-2xl text-slate-900 tracking-tight">
              <span className="text-brand-600">Ati</span>thira
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{title}</p>
            {subtitle && <p className="text-[11px] text-slate-400 mt-0.5 truncate">{subtitle}</p>}
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {nav.map((n) => (
            <NavLink key={n.href} href={n.href} className="nav-item">
              {n.icon}
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="h-9 w-9 rounded-full bg-brand-600 text-white flex items-center justify-center text-sm font-semibold">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{name}</p>
              <p className="text-xs text-slate-500 capitalize">{session?.role.replace(/_/g, " ")}</p>
            </div>
          </div>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="btn-ghost w-full text-xs">
              <LogOut size={14} /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="font-medium text-slate-700">{title}</span>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn-ghost !p-2" aria-label="Notifications">
              <Bell size={16} />
            </button>
          </div>
        </header>
        <MotionPage className="p-6 lg:p-8 max-w-[1400px]">{children}</MotionPage>
      </main>
    </div>
  );
}
