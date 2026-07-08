import { headers } from "next/headers";
import { callService } from "@/lib/api";
import { QrScanner } from "@/components/QrScanner";
import { StorefrontLanding, type StorefrontHotel } from "@/components/storefront/StorefrontLanding";
import { withLandingDefaults, type LandingConfig } from "@/lib/landing";
import type { MenuItemLike } from "@/components/storefront/useCart";

export const dynamic = "force-dynamic";

interface Category {
  _id: string;
  name: string;
  sortOrder?: number;
}
interface BySlugResponse {
  hotel: StorefrontHotel & { primaryColor?: string; landing?: Partial<LandingConfig> };
  categories: Category[];
  items: MenuItemLike[];
}

/**
 * Tenant landing page. On a tenant host (slug resolved by middleware) we render
 * the fully-dynamic storefront. With no tenant context (root domain) we fall
 * back to the QR scanner so a guest can still reach their table's menu.
 */
export default async function CustomerHome() {
  const h = await headers();
  const slug = h.get("x-hotel-slug") ?? "";

  if (slug) {
    try {
      const data = await callService<BySlugResponse>(
        "menu",
        `/api/menu/by-slug/${encodeURIComponent(slug)}`,
      );
      const landing = withLandingDefaults(
        data.hotel.landing,
        data.hotel.name,
        data.hotel.primaryColor,
      );
      if (landing.published) {
        return (
          <StorefrontLanding
            hotel={data.hotel}
            landing={landing}
            categories={data.categories}
            items={data.items}
          />
        );
      }
    } catch {
      /* no tenant / not found → fall through to scanner */
    }
  }

  return <QrScanner />;
}
