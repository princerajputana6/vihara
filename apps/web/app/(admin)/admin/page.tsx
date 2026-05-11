import Link from "next/link";
import { headers } from "next/headers";
import { UtensilsCrossed, ShoppingBag, IndianRupee, Bed, ArrowUpRight } from "lucide-react";
import { callService } from "@/lib/api";
import { getAccessToken } from "@/lib/session";

interface MenuItem { _id: string; isAvailable: boolean }
interface Order { _id: string; orderNumber: string; status: string; pricing: { total: number }; customer: { name?: string }; timeline: { placedAt: string }; items: { name: string; quantity: number }[] }

export default async function AdminDashboard() {
  const h = await headers();
  const slug = h.get("x-hotel-slug") ?? "";
  const token = await getAccessToken();

  const [menu, orders] = await Promise.all([
    callService<{ items: MenuItem[]; categories: unknown[] }>("menu", `/api/menu/by-slug/${slug}`).catch(() => ({ items: [], categories: [] })),
    callService<Order[]>("order", "/api/orders?limit=20", { token }).catch(() => []),
  ]);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todays = orders.filter((o) => new Date(o.timeline.placedAt) >= today);
  const todaysRevenue = todays.reduce((s, o) => s + (o.pricing.total ?? 0), 0);
  const activeOrders = orders.filter((o) => !["delivered", "served", "cancelled"].includes(o.status)).length;
  const availableItems = menu.items.filter((i) => i.isAvailable).length;

  const stats = [
    { label: "Today's Revenue", value: `₹${todaysRevenue.toLocaleString("en-IN")}`, icon: <IndianRupee size={18} />, accent: "text-emerald-600 bg-emerald-50" },
    { label: "Today's Orders", value: todays.length, icon: <ShoppingBag size={18} />, accent: "text-brand-600 bg-brand-50" },
    { label: "Active Orders", value: activeOrders, icon: <ArrowUpRight size={18} />, accent: "text-gold-600 bg-gold-50" },
    { label: "Menu Items", value: `${availableItems}/${menu.items.length}`, icon: <UtensilsCrossed size={18} />, accent: "text-slate-700 bg-slate-100" },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hotel Dashboard</h1>
          <p className="page-subtitle">Overview of <span className="font-medium text-slate-700">{slug}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="stat">
            <div>
              <p className="stat-label">{s.label}</p>
              <p className="stat-value">{s.value}</p>
            </div>
            <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${s.accent}`}>
              {s.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card !p-0 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent orders</h2>
            <Link href="/manager" className="text-sm text-brand-600 hover:text-brand-700">View board →</Link>
          </div>
          {orders.length === 0 ? (
            <p className="p-12 text-center text-sm text-slate-500">No orders yet.</p>
          ) : (
            <table className="tbl">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o._id}>
                    <td className="font-mono text-xs text-slate-500">{o.orderNumber}</td>
                    <td className="font-medium">{o.customer.name ?? "Guest"}</td>
                    <td className="text-slate-500">{o.items.reduce((s, i) => s + i.quantity, 0)} items</td>
                    <td>₹{o.pricing.total}</td>
                    <td><span className={statusTagClass(o.status)}>{o.status.replace(/_/g, " ")}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2 className="text-base font-semibold mb-4">Quick actions</h2>
          <div className="space-y-2">
            <Link href="/admin/menu" className="block p-3 rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition">
              <p className="font-medium text-sm">Manage Menu</p>
              <p className="text-xs text-slate-500">Add or edit dishes</p>
            </Link>
            <Link href="/admin/qr" className="block p-3 rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition">
              <p className="font-medium text-sm">QR Codes</p>
              <p className="text-xs text-slate-500">Generate table QRs</p>
            </Link>
            <Link href="/admin/staff" className="block p-3 rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition">
              <p className="font-medium text-sm">Add Staff</p>
              <p className="text-xs text-slate-500">Invite team members</p>
            </Link>
            <Link href="/admin/reports" className="block p-3 rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50/30 transition">
              <p className="font-medium text-sm">Reports</p>
              <p className="text-xs text-slate-500">Revenue & operations</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function statusTagClass(status: string): string {
  switch (status) {
    case "pending": return "tag-amber";
    case "confirmed":
    case "preparing": return "tag-blue";
    case "ready": return "tag-brand";
    case "delivered":
    case "served": return "tag-emerald";
    case "cancelled": return "tag-rose";
    default: return "tag";
  }
}
