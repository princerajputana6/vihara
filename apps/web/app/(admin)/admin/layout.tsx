import { LayoutDashboard, UtensilsCrossed, Users, Bed, QrCode, BarChart3, Settings, Store, Grid3x3 } from "lucide-react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/session";
import { headers } from "next/headers";

const nav = [
  { label: "Dashboard", href: "/admin", icon: <LayoutDashboard size={16} /> },
  { label: "Menu", href: "/admin/menu", icon: <UtensilsCrossed size={16} /> },
  { label: "Restaurants", href: "/admin/restaurants", icon: <Store size={16} /> },
  { label: "Tables", href: "/admin/tables", icon: <Grid3x3 size={16} /> },
  { label: "Rooms", href: "/admin/rooms", icon: <Bed size={16} /> },
  { label: "Staff", href: "/admin/staff", icon: <Users size={16} /> },
  { label: "QR Codes", href: "/admin/qr", icon: <QrCode size={16} /> },
  { label: "Reports", href: "/admin/reports", icon: <BarChart3 size={16} /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings size={16} /> },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !["admin"].includes(session.role)) redirect("/auth/login");
  const h = await headers();
  const slug = h.get("x-hotel-slug") ?? "";
  return (
    <PortalShell title="Hotel Admin" subtitle={slug} nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
