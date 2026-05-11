import { ClipboardList, Bell, Users } from "lucide-react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/session";
import { headers } from "next/headers";

const nav = [
  { label: "Order Board", href: "/manager", icon: <ClipboardList size={16} /> },
  { label: "Requests", href: "/manager/requests", icon: <Bell size={16} /> },
  { label: "Staff", href: "/manager/staff", icon: <Users size={16} /> },
];

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !["admin", "manager"].includes(session.role)) redirect("/auth/login");
  const h = await headers();
  return (
    <PortalShell title="Manager" subtitle={h.get("x-hotel-slug") ?? ""} nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
