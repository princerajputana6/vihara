import { Truck, ClipboardList } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";

const nav = [
  { label: "My Deliveries", href: "/service", icon: <Truck size={16} /> },
  { label: "History", href: "/service/history", icon: <ClipboardList size={16} /> },
];

export default async function ServiceLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin", "manager", "serviceboy"]);
  return (
    <PortalShell title="Service" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
