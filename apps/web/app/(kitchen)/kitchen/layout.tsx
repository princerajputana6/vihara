import { ChefHat, ListChecks, Package } from "lucide-react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/session";

const nav = [
  { label: "KDS", href: "/kitchen", icon: <ChefHat size={16} /> },
  { label: "Queue", href: "/kitchen/queue", icon: <ListChecks size={16} /> },
  { label: "Inventory", href: "/kitchen/inventory", icon: <Package size={16} /> },
];

export default async function KitchenLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !["admin", "manager", "kitchen_manager"].includes(session.role)) {
    redirect("/auth/login");
  }
  return (
    <PortalShell title="Kitchen" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
