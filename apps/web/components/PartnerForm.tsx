"use client";
import { useState } from "react";
import { Building2, UtensilsCrossed, Hotel as HotelIcon, Check } from "lucide-react";

type BusinessType = "hotel" | "restaurant" | "both";

export function PartnerForm() {
  const [submitted, setSubmitted] = useState<null | { id: string }>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [businessType, setBusinessType] = useState<BusinessType>("hotel");
  const [form, setForm] = useState({
    businessName: "",
    legalName: "",
    proposedSlug: "",
    firstName: "",
    lastName: "",
    designation: "",
    email: "",
    phone: "",
    street: "",
    city: "",
    state: "",
    country: "India",
    zipCode: "",
    gstNumber: "",
    panNumber: "",
    registrationNumber: "",
    website: "",
    yearsInBusiness: "",
    totalRooms: "",
    starRating: "",
    amenities: "",
    seatingCapacity: "",
    cuisineTypes: "",
    operatingStart: "09:00",
    operatingEnd: "23:00",
    plan: "basic" as "basic" | "pro" | "enterprise",
    notes: "",
  });

  function set<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload = {
        businessType,
        businessName: form.businessName,
        legalName: form.legalName || undefined,
        proposedSlug: form.proposedSlug.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        contactPerson: {
          firstName: form.firstName,
          lastName: form.lastName || undefined,
          designation: form.designation || undefined,
          email: form.email,
          phone: form.phone,
        },
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          country: form.country,
          zipCode: form.zipCode,
        },
        business: {
          gstNumber: form.gstNumber || undefined,
          panNumber: form.panNumber || undefined,
          registrationNumber: form.registrationNumber || undefined,
          website: form.website || undefined,
          yearsInBusiness: form.yearsInBusiness ? Number(form.yearsInBusiness) : undefined,
        },
        hotelDetails:
          businessType !== "restaurant"
            ? {
                totalRooms: form.totalRooms ? Number(form.totalRooms) : undefined,
                starRating: form.starRating ? Number(form.starRating) : undefined,
                amenities: form.amenities ? form.amenities.split(",").map((s) => s.trim()).filter(Boolean) : [],
              }
            : undefined,
        restaurantDetails:
          businessType !== "hotel"
            ? {
                seatingCapacity: form.seatingCapacity ? Number(form.seatingCapacity) : undefined,
                cuisineTypes: form.cuisineTypes ? form.cuisineTypes.split(",").map((s) => s.trim()).filter(Boolean) : [],
                hasOnlineOrdering: true,
                operatingHours: { start: form.operatingStart, end: form.operatingEnd },
              }
            : undefined,
        subscription: { plan: form.plan },
        notes: form.notes || undefined,
      };

      const res = await fetch("/api/partner/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message ?? "Submission failed");
      setSubmitted({ id: json.data.id });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="card text-center">
        <div className="h-14 w-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto mb-4 flex items-center justify-center">
          <Check size={28} />
        </div>
        <h3 className="font-display text-2xl text-slate-900 mb-1">Application received</h3>
        <p className="text-slate-500">Reference: <span className="font-mono">{submitted.id}</span></p>
        <p className="text-sm text-slate-600 mt-4 max-w-sm mx-auto">
          We'll review and email you at <strong>{form.email}</strong> within 24 hours.
          Once approved, you'll receive temporary admin credentials to sign in.
        </p>
        <a href="/auth/login" className="btn-primary mt-6 inline-block">Go to sign in</a>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-8">
      {/* Business type */}
      <div>
        <h3 className="font-semibold text-slate-900 mb-3">What are you onboarding?</h3>
        <div className="grid grid-cols-3 gap-2">
          <TypeCard active={businessType === "hotel"} onClick={() => setBusinessType("hotel")} icon={HotelIcon} label="Hotel" />
          <TypeCard active={businessType === "restaurant"} onClick={() => setBusinessType("restaurant")} icon={UtensilsCrossed} label="Restaurant" />
          <TypeCard active={businessType === "both"} onClick={() => setBusinessType("both")} icon={Building2} label="Both" />
        </div>
      </div>

      {/* Business info */}
      <Section title="Business details">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Business name *" value={form.businessName} onChange={(v) => set("businessName", v)} required />
          <Field label="Legal entity name" value={form.legalName} onChange={(v) => set("legalName", v)} />
          <Field label="Proposed subdomain *" hint="Will become <slug>.atithira.com" value={form.proposedSlug} onChange={(v) => set("proposedSlug", v)} required />
          <Field label="Website" value={form.website} onChange={(v) => set("website", v)} placeholder="https://" />
          <Field label="GST number" value={form.gstNumber} onChange={(v) => set("gstNumber", v)} />
          <Field label="PAN" value={form.panNumber} onChange={(v) => set("panNumber", v)} />
          <Field label="Business registration #" value={form.registrationNumber} onChange={(v) => set("registrationNumber", v)} />
          <Field label="Years in business" type="number" value={form.yearsInBusiness} onChange={(v) => set("yearsInBusiness", v)} />
        </div>
      </Section>

      {/* Contact */}
      <Section title="Primary contact">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="First name *" value={form.firstName} onChange={(v) => set("firstName", v)} required />
          <Field label="Last name" value={form.lastName} onChange={(v) => set("lastName", v)} />
          <Field label="Designation" value={form.designation} onChange={(v) => set("designation", v)} />
          <Field label="Email *" type="email" value={form.email} onChange={(v) => set("email", v)} required />
          <Field label="Phone *" value={form.phone} onChange={(v) => set("phone", v)} required />
        </div>
      </Section>

      {/* Address */}
      <Section title="Address">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Street *" value={form.street} onChange={(v) => set("street", v)} required wide />
          <Field label="City *" value={form.city} onChange={(v) => set("city", v)} required />
          <Field label="State *" value={form.state} onChange={(v) => set("state", v)} required />
          <Field label="Country" value={form.country} onChange={(v) => set("country", v)} />
          <Field label="ZIP / Postal code *" value={form.zipCode} onChange={(v) => set("zipCode", v)} required />
        </div>
      </Section>

      {/* Hotel-specific */}
      {businessType !== "restaurant" && (
        <Section title="Hotel details">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Total rooms" type="number" value={form.totalRooms} onChange={(v) => set("totalRooms", v)} />
            <Field label="Star rating (1-5)" type="number" value={form.starRating} onChange={(v) => set("starRating", v)} />
            <Field
              label="Amenities (comma-separated)"
              wide
              value={form.amenities}
              onChange={(v) => set("amenities", v)}
              placeholder="WiFi, Pool, Gym, Spa…"
            />
          </div>
        </Section>
      )}

      {/* Restaurant-specific */}
      {businessType !== "hotel" && (
        <Section title="Restaurant details">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Seating capacity" type="number" value={form.seatingCapacity} onChange={(v) => set("seatingCapacity", v)} />
            <Field
              label="Cuisine types (comma-separated)"
              value={form.cuisineTypes}
              onChange={(v) => set("cuisineTypes", v)}
              placeholder="North Indian, Chinese, Continental"
            />
            <Field label="Opening time" type="time" value={form.operatingStart} onChange={(v) => set("operatingStart", v)} />
            <Field label="Closing time" type="time" value={form.operatingEnd} onChange={(v) => set("operatingEnd", v)} />
          </div>
        </Section>
      )}

      {/* Subscription */}
      <Section title="Subscription preference">
        <div className="grid grid-cols-3 gap-2">
          {(["basic", "pro", "enterprise"] as const).map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => set("plan", p)}
              className={`px-3 py-2 rounded-lg border-2 text-sm capitalize ${form.plan === p ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-700 hover:border-slate-300"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </Section>

      <div>
        <label className="label">Anything else we should know?</label>
        <textarea
          className="input min-h-[90px]"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Number of staff, special integrations, target launch date…"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? "Submitting…" : "Submit application"}
      </button>
      <p className="text-[11px] text-slate-400 text-center">
        By submitting you agree to be contacted by our onboarding team. No charges until you go live.
      </p>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="font-semibold text-slate-900 mb-3">{title}</h3>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  hint,
  placeholder,
  wide,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  wide?: boolean;
}) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="label">{label}</span>
      <input
        className="input"
        value={value}
        type={type}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <span className="text-[11px] text-slate-400 mt-1 block">{hint}</span>}
    </label>
  );
}

function TypeCard({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition ${
        active ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:border-slate-300"
      }`}
    >
      <Icon size={22} />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}
