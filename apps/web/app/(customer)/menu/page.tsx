import { redirect } from "next/navigation";
import { callService } from "@/lib/api";
import { CustomerMenu } from "@/components/CustomerMenu";

interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  discountedPrice?: number;
  images?: string[];
  tags?: string[];
  isVegetarian?: boolean;
  category: string;
  isAvailable: boolean;
}
interface Category { _id: string; name: string; sortOrder: number }
interface Hotel { _id: string; name: string; slug: string; logo?: string | null; primaryColor?: string }
interface QrResolved {
  _id: string;
  code: string;
  type: "table" | "room" | "menu" | "custom";
  hotelId: string;
  referenceType?: "Table" | "Room" | null;
  referenceId?: string | null;
  label?: string;
  hotel?: { _id: string; name: string; slug: string; subdomain: string; primaryColor?: string; logo?: string };
}

/**
 * Menu lives behind a scan. Resolves the QR → fetches the hotel's menu.
 * Without ?qr= we bounce to the scanner.
 */
export default async function MenuPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const qr = sp.qr;
  if (!qr) redirect("/scan");

  let qrData: QrResolved | null = null;
  try {
    qrData = await callService<QrResolved>("qr", `/api/qr/resolve/${encodeURIComponent(qr)}`);
  } catch {
    redirect("/scan?invalid=1");
  }

  const slug = qrData!.hotel?.slug ?? qrData!.hotel?.subdomain;
  let menu: { hotel: Hotel; categories: Category[]; items: MenuItem[] } | null = null;
  if (slug) {
    try {
      menu = await callService("menu", `/api/menu/by-slug/${encodeURIComponent(slug)}`);
    } catch {
      /* fall through */
    }
  }

  if (!menu) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-amber-50/40 to-white p-6">
        <div className="card text-center max-w-md">
          <h1 className="font-display text-3xl text-slate-900 mb-2">Atithira</h1>
          <p className="text-slate-600">We couldn't load this menu. Please ask staff for help.</p>
        </div>
      </div>
    );
  }

  return (
    <CustomerMenu
      hotel={menu.hotel}
      categories={menu.categories}
      items={menu.items}
      qrCode={qr}
      qrInfo={{ type: qrData!.type, label: qrData!.label }}
    />
  );
}
