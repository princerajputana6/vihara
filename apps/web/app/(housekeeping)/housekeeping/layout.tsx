import { Brush, ListChecks } from "lucide-react";
import { PortalShell } from "@/components/PortalShell";
import { requireRole } from "@/lib/role-guard";

const nav = [
  { label: "Tasks", href: "/housekeeping", icon: <Brush size={16} /> },
  { label: "Completed", href: "/housekeeping/completed", icon: <ListChecks size={16} /> },
];

export default async function HousekeepingLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin", "manager", "housekeeping"]);
  return (
    <PortalShell title="Housekeeping" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
