import { connectDb, Hotel } from "@atithira/database";
import { getActiveHotel } from "@/lib/hotel";

export default async function AdminSettingsPage() {
  const active = await getActiveHotel();
  await connectDb();
  const hotel = active ? await Hotel.findById(active._id).lean<{
    _id: unknown; name: string; slug: string; subdomain: string; type: string; logo?: string | null;
    contact?: { phone?: string; email?: string }; address?: Record<string, string>;
    settings?: Record<string, unknown>; subscription?: { plan: string; isActive: boolean; endDate?: Date };
  }>().exec() : null;

  if (!hotel) return <div className="card">No hotel context.</div>;

  return (
    <div className="max-w-4xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configuration for {hotel.name}</p>
        </div>
      </div>

      <div className="space-y-5">
        <div className="card">
          <div className="card-header"><h2 className="text-base font-semibold">Property</h2></div>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><dt className="label">Name</dt><dd className="text-slate-900">{hotel.name}</dd></div>
            <div><dt className="label">Slug</dt><dd className="font-mono text-slate-700">{hotel.slug}</dd></div>
            <div><dt className="label">Subdomain</dt><dd className="text-slate-700">{hotel.subdomain}.atithira.com</dd></div>
            <div><dt className="label">Type</dt><dd className="capitalize text-slate-700">{hotel.type}</dd></div>
          </dl>
        </div>

        <div className="card">
          <div className="card-header"><h2 className="text-base font-semibold">Contact</h2></div>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><dt className="label">Email</dt><dd>{hotel.contact?.email ?? "—"}</dd></div>
            <div><dt className="label">Phone</dt><dd>{hotel.contact?.phone ?? "—"}</dd></div>
            <div className="md:col-span-2">
              <dt className="label">Address</dt>
              <dd>{[hotel.address?.street, hotel.address?.city, hotel.address?.state, hotel.address?.zipCode].filter(Boolean).join(", ") || "—"}</dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <div className="card-header"><h2 className="text-base font-semibold">Operating settings</h2></div>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><dt className="label">Currency</dt><dd>{(hotel.settings?.currency as string) ?? "INR"}</dd></div>
            <div><dt className="label">Timezone</dt><dd>{(hotel.settings?.timezone as string) ?? "Asia/Kolkata"}</dd></div>
            <div><dt className="label">Tax rate</dt><dd>{(hotel.settings?.taxRate as number) ?? 18}%</dd></div>
            <div><dt className="label">Service charge</dt><dd>{(hotel.settings?.serviceCharge as number) ?? 10}%</dd></div>
          </dl>
        </div>

        <div className="card">
          <div className="card-header"><h2 className="text-base font-semibold">Subscription</h2></div>
          <div className="flex items-center gap-3">
            <span className="tag-brand capitalize">{hotel.subscription?.plan ?? "basic"}</span>
            <span className={hotel.subscription?.isActive ? "tag-emerald" : "tag-rose"}>
              {hotel.subscription?.isActive ? "active" : "inactive"}
            </span>
            {hotel.subscription?.endDate && (
              <span className="text-sm text-slate-500">renews {new Date(hotel.subscription.endDate).toLocaleDateString("en-IN")}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
