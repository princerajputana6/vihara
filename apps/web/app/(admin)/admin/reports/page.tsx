import { connectDb, Order, Booking, Payment } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";

interface OrderRow { _id: string; orderNumber: string; status: string; pricing?: { total?: number }; timeline?: { placedAt?: string }; orderType?: string }

export default async function ReportsPage() {
  const hotel = await getActiveHotel();
  await connectDb();

  if (!hotel) {
    return <div className="card">No hotel context.</div>;
  }

  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [orders, bookings, payments] = await Promise.all([
    Order.find({ hotelId: hotel._id, "timeline.placedAt": { $gte: since } })
      .select("orderNumber status pricing timeline orderType")
      .lean<OrderRow[]>()
      .exec(),
    Booking.countDocuments({ hotel: hotel._id, createdAt: { $gte: since } }),
    Payment.aggregate<{ _id: null; total: number; count: number }>([
      { $match: { hotel: hotel._id, status: "paid", createdAt: { $gte: since } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]).exec(),
  ]);

  const totalRevenue = orders.reduce((s, o) => s + (o.pricing?.total ?? 0), 0);
  const completed = orders.filter((o) => ["delivered", "served"].includes(o.status)).length;
  const cancelled = orders.filter((o) => o.status === "cancelled").length;

  const byType = orders.reduce<Record<string, number>>((a, o) => {
    a[o.orderType ?? "?"] = (a[o.orderType ?? "?"] ?? 0) + (o.pricing?.total ?? 0);
    return a;
  }, {});

  // Daily revenue last 7 days
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i)); d.setHours(0, 0, 0, 0);
    return d;
  });
  const daily = last7.map((d) => {
    const next = new Date(d.getTime() + 86400000);
    const dayOrders = orders.filter((o) => {
      const t = o.timeline?.placedAt ? new Date(o.timeline.placedAt) : null;
      return t && t >= d && t < next;
    });
    return {
      date: d,
      revenue: dayOrders.reduce((s, o) => s + (o.pricing?.total ?? 0), 0),
      count: dayOrders.length,
    };
  });
  const maxDaily = Math.max(1, ...daily.map((d) => d.revenue));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Last 30 days · {hotel.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="stat"><div><p className="stat-label">Order Revenue</p><p className="stat-value">₹{totalRevenue.toLocaleString("en-IN")}</p></div></div>
        <div className="stat"><div><p className="stat-label">Total Orders</p><p className="stat-value">{orders.length}</p></div></div>
        <div className="stat"><div><p className="stat-label">Completed</p><p className="stat-value">{completed}</p></div></div>
        <div className="stat"><div><p className="stat-label">Cancelled</p><p className="stat-value">{cancelled}</p></div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <div className="lg:col-span-2 card">
          <h2 className="text-base font-semibold mb-4">Daily revenue (7 days)</h2>
          <div className="flex items-end gap-2 h-40">
            {daily.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full bg-brand-100 rounded-t hover:bg-brand-200 transition" style={{ height: `${(d.revenue / maxDaily) * 100 || 2}%`, minHeight: 4 }} title={`₹${d.revenue}`} />
                <span className="text-[10px] text-slate-500">{d.date.toLocaleDateString("en-IN", { weekday: "short" })}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-base font-semibold mb-4">By order type</h2>
          <div className="space-y-3">
            {Object.entries(byType).map(([k, v]) => (
              <div key={k}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="capitalize">{k.replace(/_/g, " ")}</span>
                  <span className="font-semibold">₹{v.toLocaleString("en-IN")}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gold-500 rounded-full" style={{ width: `${(v / Math.max(1, ...Object.values(byType))) * 100}%` }} />
                </div>
              </div>
            ))}
            {Object.keys(byType).length === 0 && <p className="text-sm text-slate-500">No orders yet.</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <p className="stat-label">Bookings (30d)</p>
          <p className="stat-value">{bookings}</p>
        </div>
        <div className="card">
          <p className="stat-label">Payments collected (30d)</p>
          <p className="stat-value">₹{(payments[0]?.total ?? 0).toLocaleString("en-IN")}</p>
          <p className="text-xs text-slate-500 mt-1">{payments[0]?.count ?? 0} transactions</p>
        </div>
        <div className="card">
          <p className="stat-label">Avg. order value</p>
          <p className="stat-value">₹{orders.length ? Math.round(totalRevenue / orders.length).toLocaleString("en-IN") : 0}</p>
        </div>
      </div>
    </div>
  );
}
