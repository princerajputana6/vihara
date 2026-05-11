import { LayoutDashboard, Building2, CreditCard, Settings, BarChart3, Inbox } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";

const nav = [
  { label: "Dashboard", href: "/superadmin/dashboard", icon: <LayoutDashboard size={16} /> },
  { label: "Tenants", href: "/superadmin/tenants", icon: <Building2 size={16} /> },
  { label: "Applications", href: "/superadmin/applications", icon: <Inbox size={16} /> },
  { label: "Billing", href: "/superadmin/billing", icon: <CreditCard size={16} /> },
  { label: "Analytics", href: "/superadmin/analytics", icon: <BarChart3 size={16} /> },
  { label: "Settings", href: "/superadmin/settings", icon: <Settings size={16} /> },
];

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["superadmin"]);
  return (
    <PortalShell title="Super Admin" subtitle="Platform Console" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
