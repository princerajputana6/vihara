"use client";
import { useState } from "react";
import {
  Save,
  Eye,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Plus,
  Trash2,
  Check,
  Smartphone,
  Monitor,
} from "lucide-react";
import { StorefrontLanding, type StorefrontHotel } from "@/components/storefront/StorefrontLanding";
import type { MenuItemLike } from "@/components/storefront/useCart";
import type { LandingConfig, SectionKey } from "@/lib/landing";

interface ItemRow extends MenuItemLike {}
interface Category {
  _id: string;
  name: string;
  sortOrder?: number;
}

const SECTION_LABELS: Record<SectionKey, string> = {
  hero: "Hero banner",
  featured: "Featured items",
  menu: "Full menu",
  about: "About",
  gallery: "Gallery",
  hours: "Opening hours",
  contact: "Contact & social",
};
// Sections that can be toggled on/off (menu/hero always render).
const TOGGLEABLE: SectionKey[] = ["featured", "about", "gallery", "hours", "contact"];

export function LandingCustomizer({
  hotel,
  initialLanding,
  items,
  categories,
}: {
  hotel: StorefrontHotel & { subdomain?: string };
  initialLanding: LandingConfig;
  items: ItemRow[];
  categories: Category[];
}) {
  const [cfg, setCfg] = useState<LandingConfig>(initialLanding);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<"edit" | "preview">("edit");

  // Typed deep setters keep the form terse.
  function set<K extends keyof LandingConfig>(key: K, value: LandingConfig[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
    setSaved(false);
  }
  function setIn<K extends keyof LandingConfig>(key: K, patch: Partial<LandingConfig[K]>) {
    setCfg((c) => ({ ...c, [key]: { ...(c[key] as object), ...patch } }));
    setSaved(false);
  }

  function moveSection(idx: number, dir: -1 | 1) {
    setCfg((c) => {
      const next = [...c.sections];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return c;
      [next[idx], next[j]] = [next[j], next[idx]];
      return { ...c, sections: next };
    });
    setSaved(false);
  }
  function toggleSection(key: SectionKey, on: boolean) {
    // Visibility is driven by each section's `enabled` flag where supported.
    if (key === "featured") setIn("featured", { enabled: on });
    else if (key === "about") setIn("about", { enabled: on });
    else if (key === "gallery") setIn("gallery", { enabled: on });
    else if (key === "hours") setIn("hours", { enabled: on });
    else if (key === "contact") setIn("contact", { enabled: on });
  }
  function sectionEnabled(key: SectionKey): boolean {
    if (key === "featured") return cfg.featured.enabled;
    if (key === "about") return cfg.about.enabled;
    if (key === "gallery") return cfg.gallery.enabled;
    if (key === "hours") return cfg.hours.enabled;
    if (key === "contact") return cfg.contact.enabled;
    return true;
  }

  function toggleFeatured(id: string) {
    const cur = new Set(cfg.featured.itemIds);
    if (cur.has(id)) cur.delete(id);
    else cur.add(id);
    setIn("featured", { itemIds: [...cur] });
  }

  async function save() {
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch("/api/menu/landing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cfg),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Save failed");
      setSaved(true);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Appearance</h1>
          <p className="page-subtitle">Customize your public landing page</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`http://${hotel.slug}.atithira.local:3000`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
          >
            <ExternalLink size={16} /> View live
          </a>
          <button onClick={save} disabled={saving} className="btn-primary">
            {saved ? <Check size={16} /> : <Save size={16} />}
            {saving ? "Saving…" : saved ? "Saved" : "Save changes"}
          </button>
        </div>
      </div>

      {err && (
        <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">{err}</div>
      )}

      {/* Mobile tab switch */}
      <div className="lg:hidden flex gap-2 mb-4">
        <button onClick={() => setTab("edit")} className={tabCls(tab === "edit")}>Edit</button>
        <button onClick={() => setTab("preview")} className={tabCls(tab === "preview")}>
          <Eye size={14} className="inline mr-1" /> Preview
        </button>
      </div>

      <div className="grid lg:grid-cols-[420px_1fr] gap-6 items-start">
        {/* ---------------- Editor ---------------- */}
        <div className={`space-y-4 ${tab === "preview" ? "hidden lg:block" : ""}`}>
          {/* Publish */}
          <div className="card flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-900">Published</p>
              <p className="text-xs text-slate-500">When off, visitors see the QR scanner instead.</p>
            </div>
            <Toggle checked={cfg.published} onChange={(v) => set("published", v)} />
          </div>

          {/* Theme */}
          <Section title="Theme">
            <Field label="Primary color">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={cfg.theme.primaryColor}
                  onChange={(e) => setIn("theme", { primaryColor: e.target.value })}
                  className="h-9 w-12 rounded border border-slate-300 cursor-pointer"
                />
                <input
                  className="input"
                  value={cfg.theme.primaryColor}
                  onChange={(e) => setIn("theme", { primaryColor: e.target.value })}
                />
              </div>
            </Field>
          </Section>

          {/* Hero */}
          <Section title="Hero banner">
            <Field label="Headline">
              <input className="input" value={cfg.hero.headline} onChange={(e) => setIn("hero", { headline: e.target.value })} />
            </Field>
            <Field label="Subtext">
              <textarea className="input min-h-[60px]" value={cfg.hero.subtext} onChange={(e) => setIn("hero", { subtext: e.target.value })} />
            </Field>
            <Field label="Banner image URL">
              <input className="input" placeholder="https://…" value={cfg.hero.bannerImage} onChange={(e) => setIn("hero", { bannerImage: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Button label">
                <input className="input" value={cfg.hero.ctaLabel} onChange={(e) => setIn("hero", { ctaLabel: e.target.value })} />
              </Field>
              <Field label={`Overlay ${Math.round(cfg.hero.overlayOpacity * 100)}%`}>
                <input type="range" min={0} max={1} step={0.05} value={cfg.hero.overlayOpacity} onChange={(e) => setIn("hero", { overlayOpacity: Number(e.target.value) })} className="w-full mt-2" />
              </Field>
            </div>
          </Section>

          {/* Sections order + visibility */}
          <Section title="Sections" subtitle="Reorder and show/hide page sections">
            <div className="space-y-2">
              {cfg.sections.map((s, i) => (
                <div key={s} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                  <div className="flex flex-col">
                    <button onClick={() => moveSection(i, -1)} disabled={i === 0} className="text-slate-400 hover:text-slate-700 disabled:opacity-30">
                      <ChevronUp size={14} />
                    </button>
                    <button onClick={() => moveSection(i, 1)} disabled={i === cfg.sections.length - 1} className="text-slate-400 hover:text-slate-700 disabled:opacity-30">
                      <ChevronDown size={14} />
                    </button>
                  </div>
                  <span className="flex-1 text-sm font-medium text-slate-700">{SECTION_LABELS[s]}</span>
                  {TOGGLEABLE.includes(s) ? (
                    <Toggle checked={sectionEnabled(s)} onChange={(v) => toggleSection(s, v)} />
                  ) : (
                    <span className="text-[10px] uppercase tracking-wide text-slate-400">Always on</span>
                  )}
                </div>
              ))}
            </div>
          </Section>

          {/* Featured */}
          <Section title="Featured items" subtitle="Hand-pick dishes to highlight">
            <Field label="Section title">
              <input className="input" value={cfg.featured.title} onChange={(e) => setIn("featured", { title: e.target.value })} />
            </Field>
            <div className="max-h-56 overflow-y-auto space-y-1.5 mt-1 pr-1">
              {items.length === 0 && <p className="text-sm text-slate-500">No menu items yet. Add items first.</p>}
              {items.map((it) => {
                const on = cfg.featured.itemIds.includes(String(it._id));
                return (
                  <button
                    key={it._id}
                    onClick={() => toggleFeatured(String(it._id))}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                      on ? "border-brand-400 bg-brand-50" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="truncate text-slate-700">{it.name}</span>
                    <span className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-slate-400">₹{it.discountedPrice ?? it.price}</span>
                      {on && <Check size={15} className="text-brand-600" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </Section>

          {/* About */}
          <Section title="About">
            <Field label="Title">
              <input className="input" value={cfg.about.title} onChange={(e) => setIn("about", { title: e.target.value })} />
            </Field>
            <Field label="Body">
              <textarea className="input min-h-[90px]" value={cfg.about.body} onChange={(e) => setIn("about", { body: e.target.value })} />
            </Field>
            <Field label="Image URL">
              <input className="input" placeholder="https://…" value={cfg.about.image} onChange={(e) => setIn("about", { image: e.target.value })} />
            </Field>
          </Section>

          {/* Gallery */}
          <Section title="Gallery">
            <UrlList
              urls={cfg.gallery.images}
              onChange={(images) => setIn("gallery", { images })}
              placeholder="Image URL"
            />
          </Section>

          {/* Contact & social */}
          <Section title="Contact & social">
            <Field label="Instagram URL">
              <input className="input" value={cfg.social.instagram} onChange={(e) => setIn("social", { instagram: e.target.value })} />
            </Field>
            <Field label="Facebook URL">
              <input className="input" value={cfg.social.facebook} onChange={(e) => setIn("social", { facebook: e.target.value })} />
            </Field>
            <Field label="Website URL">
              <input className="input" value={cfg.social.website} onChange={(e) => setIn("social", { website: e.target.value })} />
            </Field>
            <Field label="WhatsApp number">
              <input className="input" value={cfg.social.whatsapp} onChange={(e) => setIn("social", { whatsapp: e.target.value })} />
            </Field>
          </Section>

          {/* Ordering */}
          <Section title="Ordering options">
            <ToggleRow label="Dine-in" checked={cfg.ordering.dineIn} onChange={(v) => setIn("ordering", { dineIn: v })} />
            <ToggleRow label="Takeaway" checked={cfg.ordering.takeaway} onChange={(v) => setIn("ordering", { takeaway: v })} />
            <ToggleRow label="Delivery" checked={cfg.ordering.delivery} onChange={(v) => setIn("ordering", { delivery: v })} />
            <ToggleRow label="Show 'Scan your table' button" checked={cfg.ordering.showScanCta} onChange={(v) => setIn("ordering", { showScanCta: v })} />
          </Section>
        </div>

        {/* ---------------- Live preview ---------------- */}
        <div className={`${tab === "edit" ? "hidden lg:block" : ""} lg:sticky lg:top-4`}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Live preview</p>
            <div className="flex gap-1">
              <button onClick={() => setDevice("desktop")} className={iconCls(device === "desktop")}><Monitor size={15} /></button>
              <button onClick={() => setDevice("mobile")} className={iconCls(device === "mobile")}><Smartphone size={15} /></button>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shadow-soft">
            <div
              className={`mx-auto bg-white overflow-y-auto transition-all ${device === "mobile" ? "max-w-[390px]" : "w-full"}`}
              style={{ height: "calc(100vh - 200px)" }}
            >
              <StorefrontLanding
                hotel={hotel}
                landing={cfg}
                categories={categories}
                items={items}
                preview
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- small building blocks ----------
function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition flex-shrink-0 ${checked ? "bg-brand-600" : "bg-slate-300"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-700">{label}</span>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}
function UrlList({ urls, onChange, placeholder }: { urls: string[]; onChange: (u: string[]) => void; placeholder: string }) {
  const [draft, setDraft] = useState("");
  return (
    <div className="space-y-2">
      {urls.map((u, i) => (
        <div key={i} className="flex items-center gap-2">
          <input className="input" value={u} onChange={(e) => onChange(urls.map((x, j) => (j === i ? e.target.value : x)))} />
          <button onClick={() => onChange(urls.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600 p-1.5">
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2">
        <input className="input" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button
          onClick={() => {
            if (draft.trim()) {
              onChange([...urls, draft.trim()]);
              setDraft("");
            }
          }}
          className="btn-secondary !px-3"
        >
          <Plus size={15} />
        </button>
      </div>
    </div>
  );
}

function tabCls(active: boolean) {
  return `flex-1 rounded-lg py-2 text-sm font-medium transition ${active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`;
}
function iconCls(active: boolean) {
  return `p-1.5 rounded-md transition ${active ? "bg-slate-900 text-white" : "bg-white text-slate-500 border border-slate-200"}`;
}
