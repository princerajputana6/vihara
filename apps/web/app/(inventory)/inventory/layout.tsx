import { Package, AlertTriangle, ShoppingCart } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";

const nav = [
  { label: "Stock", href: "/inventory", icon: <Package size={16} /> },
  { label: "Low Stock Alerts", href: "/inventory/alerts", icon: <AlertTriangle size={16} /> },
  { label: "Purchase Orders", href: "/inventory/purchase", icon: <ShoppingCart size={16} /> },
];

export default async function InventoryLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin", "manager", "inventory_staff"]);
  return (
    <PortalShell title="Inventory" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
