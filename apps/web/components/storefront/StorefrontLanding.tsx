"use client";
import { useMemo, useState } from "react";
import {
  ScanLine,
  MapPin,
  Clock,
  Instagram,
  Facebook,
  Globe,
  Phone,
  Mail,
  Star,
} from "lucide-react";
import { useCart, type MenuItemLike } from "./useCart";
import { CartSheet } from "./CartSheet";
import { MenuList, ItemCard } from "./MenuList";
import { Reveal } from "@/components/motion";
import { hexToRgb, type LandingConfig, type SectionKey } from "@/lib/landing";

export interface StorefrontHotel {
  _id: string;
  name: string;
  slug: string;
  logo?: string | null;
  type?: string;
  contact?: { phone?: string; email?: string; website?: string };
  address?: { street?: string; city?: string; state?: string; zipCode?: string };
  settings?: { restaurantHours?: { start?: string; end?: string } };
}
interface Category {
  _id: string;
  name: string;
  sortOrder?: number;
}

/**
 * The public, fully-dynamic storefront. Renders only the sections the admin
 * enabled, in the admin-defined order, themed by the tenant's colors.
 * `preview` disables real checkout (used inside the admin customizer).
 */
export function StorefrontLanding({
  hotel,
  landing,
  categories,
  items,
  preview = false,
}: {
  hotel: StorefrontHotel;
  landing: LandingConfig;
  categories: Category[];
  items: MenuItemLike[];
  preview?: boolean;
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const cart = useCart({
    hotel: { name: hotel.name, slug: hotel.slug, primaryColor: landing.theme.primaryColor },
    defaultOrderType: landing.ordering.delivery && !landing.ordering.takeaway ? "delivery" : "takeaway",
  });

  const qtyOf = (id: string) => cart.cart[id]?.qty ?? 0;
  const add = preview ? () => {} : cart.add;
  const remove = preview ? () => {} : cart.remove;

  const featuredItems = useMemo(() => {
    if (!landing.featured.enabled) return [];
    const ids = new Set(landing.featured.itemIds.map(String));
    return items.filter((i) => ids.has(String(i._id)));
  }, [items, landing.featured]);

  const themeStyle = {
    ["--brand" as string]: hexToRgb(landing.theme.primaryColor),
  } as React.CSSProperties;

  const addr = [hotel.address?.street, hotel.address?.city, hotel.address?.state, hotel.address?.zipCode]
    .filter(Boolean)
    .join(", ");

  function scrollToMenu() {
    document.getElementById("menu-section")?.scrollIntoView({ behavior: "smooth" });
  }

  const sectionRenderers: Record<SectionKey, () => React.ReactNode> = {
    hero: () => (
      <section key="hero" className="relative">
        <div
          className="relative min-h-[60vh] flex items-center justify-center text-center px-6 py-20 bg-slate-900 bg-cover bg-center"
          style={landing.hero.bannerImage ? { backgroundImage: `url(${landing.hero.bannerImage})` } : undefined}
        >
          <div
            className="absolute inset-0"
            style={{
              background: landing.hero.bannerImage
                ? `rgba(15,23,42,${landing.hero.overlayOpacity})`
                : "linear-gradient(135deg, rgb(var(--brand)) 0%, #0f172a 100%)",
            }}
          />
          <div className="relative max-w-2xl text-white">
            {hotel.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hotel.logo} alt={hotel.name} className="h-16 mx-auto mb-5 object-contain" />
            )}
            <h1 className="font-display text-4xl md:text-6xl tracking-tight">{landing.hero.headline}</h1>
            <p className="mt-4 text-base md:text-lg text-white/85 max-w-xl mx-auto">{landing.hero.subtext}</p>
            <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
              <button
                onClick={scrollToMenu}
                className="rounded-lg px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:opacity-90"
                style={{ background: "rgb(var(--brand))" }}
              >
                {landing.hero.ctaLabel}
              </button>
              {landing.ordering.showScanCta && (
                <a
                  href="/scan"
                  className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold bg-white/15 text-white border border-white/30 hover:bg-white/25 transition"
                >
                  <ScanLine size={16} /> Scan your table
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    ),

    featured: () =>
      featuredItems.length === 0 ? null : (
        <section key="featured" className="max-w-5xl mx-auto px-4 py-12">
          <div className="flex items-center gap-2 mb-5">
            <Star size={18} style={{ color: "rgb(var(--brand))" }} />
            <h2 className="font-display text-2xl text-slate-900">{landing.featured.title}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {featuredItems.map((it) => (
              <ItemCard key={it._id} item={it} qty={qtyOf(it._id)} onAdd={add} onRemove={remove} />
            ))}
          </div>
        </section>
      ),

    menu: () => (
      <section key="menu" id="menu-section" className="max-w-5xl mx-auto px-4 py-12 scroll-mt-4">
        <h2 className="font-display text-2xl text-slate-900 mb-5">Our menu</h2>
        {items.length === 0 ? (
          <div className="card text-center text-slate-500">Menu coming soon.</div>
        ) : (
          <MenuList items={items} categories={categories} qty={qtyOf} onAdd={add} onRemove={remove} />
        )}
      </section>
    ),

    about: () =>
      !landing.about.enabled || !landing.about.body ? null : (
        <section key="about" className="bg-white border-y border-slate-200">
          <div className="max-w-5xl mx-auto px-4 py-14 grid md:grid-cols-2 gap-8 items-center">
            {landing.about.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={landing.about.image} alt="" className="rounded-2xl object-cover w-full h-64 md:h-80 bg-slate-100" />
            )}
            <div className={landing.about.image ? "" : "md:col-span-2 max-w-2xl"}>
              <h2 className="font-display text-3xl text-slate-900 mb-3">{landing.about.title}</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">{landing.about.body}</p>
            </div>
          </div>
        </section>
      ),

    gallery: () =>
      !landing.gallery.enabled || landing.gallery.images.length === 0 ? null : (
        <section key="gallery" className="max-w-5xl mx-auto px-4 py-12">
          <h2 className="font-display text-2xl text-slate-900 mb-5">Gallery</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {landing.gallery.images.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="" className="rounded-xl object-cover w-full h-40 md:h-56 bg-slate-100" />
            ))}
          </div>
        </section>
      ),

    hours: () =>
      !landing.hours.enabled ? null : (
        <section key="hours" className="max-w-5xl mx-auto px-4 py-8">
          <div className="card flex items-center gap-3">
            <Clock size={20} style={{ color: "rgb(var(--brand))" }} />
            <div>
              <p className="text-sm font-semibold text-slate-900">Opening hours</p>
              <p className="text-sm text-slate-600">
                {hotel.settings?.restaurantHours?.start ?? "09:00"} – {hotel.settings?.restaurantHours?.end ?? "23:00"} daily
              </p>
            </div>
          </div>
        </section>
      ),

    contact: () =>
      !landing.contact.enabled ? null : (
        <section key="contact" className="bg-slate-900 text-white">
          <div className="max-w-5xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8">
            <div>
              <h2 className="font-display text-2xl mb-4">{hotel.name}</h2>
              <div className="space-y-2 text-sm text-white/80">
                {addr && (
                  <p className="flex items-start gap-2">
                    <MapPin size={15} className="mt-0.5 flex-shrink-0" /> {addr}
                  </p>
                )}
                {hotel.contact?.phone && (
                  <p className="flex items-center gap-2">
                    <Phone size={15} /> {hotel.contact.phone}
                  </p>
                )}
                {hotel.contact?.email && (
                  <p className="flex items-center gap-2">
                    <Mail size={15} /> {hotel.contact.email}
                  </p>
                )}
              </div>
            </div>
            <div className="flex md:justify-end items-start gap-3">
              {landing.social.instagram && <Social href={landing.social.instagram}><Instagram size={18} /></Social>}
              {landing.social.facebook && <Social href={landing.social.facebook}><Facebook size={18} /></Social>}
              {landing.social.website && <Social href={landing.social.website}><Globe size={18} /></Social>}
            </div>
          </div>
        </section>
      ),
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28" style={themeStyle}>
      {/* Sticky brand bar */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {hotel.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hotel.logo} alt="" className="h-7 w-7 rounded object-contain" />
            )}
            <span className="font-display text-lg text-slate-900 truncate">{hotel.name}</span>
          </div>
          <a href="/scan" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
            <ScanLine size={16} /> <span className="hidden sm:inline">Scan table</span>
          </a>
        </div>
      </header>

      {landing.sections.map((s) => {
        const node = sectionRenderers[s]?.();
        if (!node) return null;
        // Scroll-reveal on the live page; in the customizer preview (own scroll
        // container) render statically so nothing stays hidden below the fold.
        return preview ? (
          <div key={s}>{node}</div>
        ) : (
          <Reveal key={s} amount={0.12}>
            {node}
          </Reveal>
        );
      })}

      <footer className="text-center text-xs text-slate-400 py-8">
        Powered by Atithira
      </footer>

      {!preview && <CartSheet cart={cart} open={cartOpen} setOpen={setCartOpen} />}
    </div>
  );
}

function Social({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
    >
      {children}
    </a>
  );
}
