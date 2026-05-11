import { ClipboardList, Bell, Users } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";
import { headers } from "next/headers";

const nav = [
  { label: "Order Board", href: "/manager", icon: <ClipboardList size={16} /> },
  { label: "Requests", href: "/manager/requests", icon: <Bell size={16} /> },
  { label: "Staff", href: "/manager/staff", icon: <Users size={16} /> },
];

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin", "manager"]);
  const h = await headers();
  return (
    <PortalShell title="Manager" subtitle={h.get("x-hotel-slug") ?? ""} nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
