"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { saveAudit } from "@/components/storage";
import { formatPrice } from "@/lib/pricing";
import type { PublicAudit } from "@/lib/types";

export type SampleCard = {
  id: string;
  name: string;
  city: string;
  category: string;
  website: string;
  googleBusinessUrl: string;
  yelpUrl: string;
  blurb: string;
};

type Fields = {
  name: string;
  city: string;
  category: string;
  website: string;
  email: string;
  googleBusinessUrl: string;
  yelpUrl: string;
  fixtureId?: string;
};

const empty: Fields = {
  name: "",
  city: "",
  category: "",
  website: "",
  email: "",
  googleBusinessUrl: "",
  yelpUrl: "",
};

export function AuditForm({ samples }: { samples: SampleCard[] }) {
  const router = useRouter();
  const [fields, setFields] = useState<Fields>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [price, setPrice] = useState<number | null>(null);
  const [variant, setVariant] = useState<"a" | "b" | null>(null);
  const [mode, setMode] = useState<"demo" | "live">("demo");
  const utmRef = useRef({ utmSource: "", utmMedium: "", utmCampaign: "" });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const stored = sessionStorage.getItem("ava-utm");
    const fromUrl = {
      utmSource: params.get("utm_source") ?? "",
      utmMedium: params.get("utm_medium") ?? "",
      utmCampaign: params.get("utm_campaign") ?? "",
    };
    const next = fromUrl.utmSource || fromUrl.utmMedium || fromUrl.utmCampaign
      ? fromUrl
      : stored
        ? (JSON.parse(stored) as typeof fromUrl)
        : fromUrl;
    if (fromUrl.utmSource || fromUrl.utmMedium || fromUrl.utmCampaign) {
      sessionStorage.setItem("ava-utm", JSON.stringify(fromUrl));
    }
    utmRef.current = next;

    const variantQuery = params.get("variant");
    const pricingUrl = variantQuery === "a" || variantQuery === "b" ? `/api/pricing?variant=${variantQuery}` : "/api/pricing";
    void fetch(pricingUrl)
      .then((response) => response.json())
      .then((data: { variant?: "a" | "b"; priceCents?: number }) => {
        if (data.variant) setVariant(data.variant);
        if (typeof data.priceCents === "number") setPrice(data.priceCents);
      })
      .catch(() => undefined);
    void fetch("/api/status")
      .then((response) => response.json())
      .then((data: { mode?: "demo" | "live" }) => {
        if (data.mode) setMode(data.mode);
      })
      .catch(() => undefined);
    if (!sessionStorage.getItem("ava-page-view")) {
      sessionStorage.setItem("ava-page-view", "1");
      void fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "page_view",
          utmSource: next.utmSource || undefined,
          utmMedium: next.utmMedium || undefined,
          utmCampaign: next.utmCampaign || undefined,
        }),
      }).catch(() => undefined);
    }
  }, []);

  function update(key: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [key]: value, fixtureId: key === "name" ? undefined : current.fixtureId }));
  }

  async function run(next: Fields) {
    setPending(true);
    setFormError(null);
    setErrors({});
    try {
      const response = await fetch("/api/audits", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...next,
          variant: variant ?? undefined,
          utmSource: utmRef.current.utmSource || undefined,
          utmMedium: utmRef.current.utmMedium || undefined,
          utmCampaign: utmRef.current.utmCampaign || undefined,
        }),
      });
      const data = (await response.json()) as { audit?: PublicAudit; error?: string; fields?: Record<string, string> };
      if (!response.ok || !data.audit) {
        setErrors(data.fields ?? {});
        setFormError(data.error ?? "The audit did not run.");
        setPending(false);
        return;
      }
      saveAudit(data.audit);
      router.push(`/audit/${data.audit.id}`);
    } catch {
      setFormError("The audit did not run. Check the connection and try again.");
      setPending(false);
    }
  }

  return (
    <div className="card p-5 sm:p-6">
      <h2 className="display text-2xl text-teal-deep">Free visibility score</h2>
      <p className="mt-2 text-sm text-muted">
        No account. The email is only for the full report.
        {price != null ? ` The full PDF for this browser is ${formatPrice(price)}.` : ""}
      </p>
      <form
        className="mt-5 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void run(fields);
        }}
      >
        <Field label="Business name" name="name" value={fields.name} error={errors.name} onChange={update} autoComplete="organization" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City or area" name="city" value={fields.city} error={errors.city} onChange={update} autoComplete="address-level2" />
          <Field label="Category" name="category" value={fields.category} error={errors.category} onChange={update} list="categories" />
        </div>
        <datalist id="categories">
          <option value="HVAC" />
          <option value="plumber" />
          <option value="dentist" />
          <option value="roofer" />
          <option value="electrician" />
        </datalist>
        <Field label="Website" name="website" value={fields.website} error={errors.website} onChange={update} type="url" autoComplete="url" />
        <Field label="Email for the report" name="email" value={fields.email} error={errors.email} onChange={update} type="email" autoComplete="email" />
        <Field label="Google Business URL (optional)" name="googleBusinessUrl" value={fields.googleBusinessUrl} error={errors.googleBusinessUrl} onChange={update} type="url" />
        <Field label="Yelp URL (optional)" name="yelpUrl" value={fields.yelpUrl} error={errors.yelpUrl} onChange={update} type="url" />
        {formError ? <p className="text-sm text-orange-deep">{formError}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-teal px-5 py-3 text-sm font-semibold text-cream disabled:opacity-60"
        >
          {pending ? "Running the audit…" : "Run the free audit"}
        </button>
        <p className="text-xs text-muted">
          {mode === "live"
            ? "Live mode is on. Only adapters with keys are called."
            : "Demo mode uses fictional sample results, including for a name that is not one of the samples."}
        </p>
      </form>
      <div className="mt-6 border-t border-line pt-4">
        <p className="text-sm font-medium">Try a fictional business</p>
        <ul className="mt-3 grid gap-2">
          {samples.map((sample) => (
            <li key={sample.id}>
              <button
                type="button"
                disabled={pending}
                className="w-full rounded-xl border border-line px-3 py-3 text-left hover:border-teal disabled:opacity-60"
                onClick={() => {
                  const next: Fields = {
                    name: sample.name,
                    city: sample.city,
                    category: sample.category,
                    website: sample.website,
                    email: fields.email || "demo@example.com",
                    googleBusinessUrl: sample.googleBusinessUrl,
                    yelpUrl: sample.yelpUrl,
                    fixtureId: sample.id,
                  };
                  setFields(next);
                  void run(next);
                }}
              >
                <span className="block font-medium">{sample.name}</span>
                <span className="mt-1 block text-sm text-muted">
                  {sample.category} · {sample.city}. {sample.blurb}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  value,
  error,
  onChange,
  type = "text",
  autoComplete,
  list,
}: {
  label: string;
  name: keyof Fields;
  value: string;
  error?: string;
  onChange: (key: keyof Fields, value: string) => void;
  type?: string;
  autoComplete?: string;
  list?: string;
}) {
  const id = `field-${name}`;
  return (
    <label className="grid gap-1 text-sm" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        list={list}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(name, event.target.value)}
        className="w-full min-w-0 rounded-xl border border-line bg-white px-3 py-2 text-base text-ink"
      />
      {error ? (
        <span id={`${id}-error`} className="text-orange-deep">
          {error}
        </span>
      ) : null}
    </label>
  );
}
