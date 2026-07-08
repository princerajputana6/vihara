// =============================================================================
// Shared storefront / landing-page types + defaults.
// The Hotel.landing sub-doc is optional in the DB, so the public page and the
// customizer both run user config through `withLandingDefaults` to fill gaps.
// =============================================================================

export type SectionKey = "hero" | "featured" | "menu" | "about" | "gallery" | "hours" | "contact";

export interface LandingConfig {
  published: boolean;
  sections: SectionKey[];
  theme: { primaryColor: string; accentColor: string; mode: "light" | "dark"; font: string };
  hero: {
    headline: string;
    subtext: string;
    bannerImage: string;
    ctaLabel: string;
    overlayOpacity: number;
  };
  about: { enabled: boolean; title: string; body: string; image: string };
  gallery: { enabled: boolean; images: string[] };
  featured: { enabled: boolean; title: string; itemIds: string[] };
  hours: { enabled: boolean };
  social: { instagram: string; facebook: string; whatsapp: string; website: string };
  contact: { enabled: boolean; showMap: boolean };
  ordering: { dineIn: boolean; takeaway: boolean; delivery: boolean; showScanCta: boolean };
}

export const DEFAULT_SECTIONS: SectionKey[] = [
  "hero",
  "featured",
  "menu",
  "about",
  "gallery",
  "hours",
  "contact",
];

export function withLandingDefaults(
  partial: Partial<LandingConfig> | null | undefined,
  hotelName = "",
  primaryColor = "#D4A24C",
): LandingConfig {
  const p = partial ?? {};
  const sections =
    Array.isArray(p.sections) && p.sections.length
      ? (p.sections.filter((s) => DEFAULT_SECTIONS.includes(s as SectionKey)) as SectionKey[])
      : DEFAULT_SECTIONS;
  // Ensure "menu" always exists — it's the heart of the page.
  if (!sections.includes("menu")) sections.push("menu");
  return {
    published: p.published ?? true,
    sections,
    theme: {
      primaryColor: p.theme?.primaryColor || primaryColor || "#D4A24C",
      accentColor: p.theme?.accentColor || "#0F172A",
      mode: p.theme?.mode || "light",
      font: p.theme?.font || "Inter",
    },
    hero: {
      headline: p.hero?.headline || hotelName || "Welcome",
      subtext: p.hero?.subtext || "Browse our menu and order in seconds.",
      bannerImage: p.hero?.bannerImage || "",
      ctaLabel: p.hero?.ctaLabel || "Order now",
      overlayOpacity: typeof p.hero?.overlayOpacity === "number" ? p.hero!.overlayOpacity : 0.45,
    },
    about: {
      enabled: p.about?.enabled ?? false,
      title: p.about?.title || "About us",
      body: p.about?.body || "",
      image: p.about?.image || "",
    },
    gallery: {
      enabled: p.gallery?.enabled ?? false,
      images: p.gallery?.images ?? [],
    },
    featured: {
      enabled: p.featured?.enabled ?? true,
      title: p.featured?.title || "Chef's picks",
      itemIds: (p.featured?.itemIds ?? []).map(String),
    },
    hours: { enabled: p.hours?.enabled ?? true },
    social: {
      instagram: p.social?.instagram || "",
      facebook: p.social?.facebook || "",
      whatsapp: p.social?.whatsapp || "",
      website: p.social?.website || "",
    },
    contact: { enabled: p.contact?.enabled ?? true, showMap: p.contact?.showMap ?? false },
    ordering: {
      dineIn: p.ordering?.dineIn ?? true,
      takeaway: p.ordering?.takeaway ?? true,
      delivery: p.ordering?.delivery ?? false,
      showScanCta: p.ordering?.showScanCta ?? true,
    },
  };
}

/** Hex → "r g b" string for CSS custom properties / rgba(). */
export function hexToRgb(hex: string): string {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return "212 162 76"; // brand-500 fallback
  return `${parseInt(m[1], 16)} ${parseInt(m[2], 16)} ${parseInt(m[3], 16)}`;
}
