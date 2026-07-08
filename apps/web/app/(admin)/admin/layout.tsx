import { LayoutDashboard, UtensilsCrossed, Users, Bed, QrCode, BarChart3, Settings, Store, Grid3x3, Palette } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";
import { headers } from "next/headers";

const nav = [
  { label: "Dashboard", href: "/admin", icon: <LayoutDashboard size={16} /> },
  { label: "Restaurants", href: "/admin/restaurants", icon: <Store size={16} /> },
  { label: "Tables", href: "/admin/tables", icon: <Grid3x3 size={16} /> },
  { label: "Rooms", href: "/admin/rooms", icon: <Bed size={16} /> },
  { label: "Staff", href: "/admin/staff", icon: <Users size={16} /> },
  { label: "QR Codes", href: "/admin/qr", icon: <QrCode size={16} /> },
  { label: "Appearance", href: "/admin/appearance", icon: <Palette size={16} /> },
  { label: "Reports", href: "/admin/reports", icon: <BarChart3 size={16} /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings size={16} /> },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin"]);
  const h = await headers();
  const slug = h.get("x-hotel-slug") ?? "";
  return (
    <PortalShell title="Hotel Admin" subtitle={slug} nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
