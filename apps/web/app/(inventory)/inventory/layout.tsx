import { Package, AlertTriangle, ShoppingCart } from "lucide-react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/session";

const nav = [
  { label: "Stock", href: "/inventory", icon: <Package size={16} /> },
  { label: "Low Stock Alerts", href: "/inventory/alerts", icon: <AlertTriangle size={16} /> },
  { label: "Purchase Orders", href: "/inventory/purchase", icon: <ShoppingCart size={16} /> },
];

export default async function InventoryLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !["admin", "manager", "inventory_staff"].includes(session.role)) {
    redirect("/auth/login");
  }
  return (
    <PortalShell title="Inventory" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
