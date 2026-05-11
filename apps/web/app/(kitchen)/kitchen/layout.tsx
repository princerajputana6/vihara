import { ChefHat, ListChecks, Package } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";

const nav = [
  { label: "KDS", href: "/kitchen", icon: <ChefHat size={16} /> },
  { label: "Queue", href: "/kitchen/queue", icon: <ListChecks size={16} /> },
  { label: "Inventory", href: "/kitchen/inventory", icon: <Package size={16} /> },
];

export default async function KitchenLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin", "manager", "kitchen_manager"]);
  return (
    <PortalShell title="Kitchen" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
