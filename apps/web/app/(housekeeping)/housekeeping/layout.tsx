import { Brush, ListChecks } from "lucide-react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/session";

const nav = [
  { label: "Tasks", href: "/housekeeping", icon: <Brush size={16} /> },
  { label: "Completed", href: "/housekeeping/completed", icon: <ListChecks size={16} /> },
];

export default async function HousekeepingLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !["admin", "manager", "housekeeping"].includes(session.role)) {
    redirect("/auth/login");
  }
  return (
    <PortalShell title="Housekeeping" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
