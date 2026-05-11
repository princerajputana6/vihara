import { Truck, ClipboardList } from "lucide-react";
import { redirect } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession } from "@/lib/session";

const nav = [
  { label: "My Deliveries", href: "/service", icon: <Truck size={16} /> },
  { label: "History", href: "/service/history", icon: <ClipboardList size={16} /> },
];

export default async function ServiceLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || !["admin", "manager", "serviceboy"].includes(session.role)) {
    redirect("/auth/login");
  }
  return (
    <PortalShell title="Service" nav={nav} session={session}>
      {children}
    </PortalShell>
  );
}
