"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { SAMPLE_CHOICES, type SampleChoice } from "@/lib/demo/choices";
import {
  captureUtm,
  ensureVariant,
  saveOffer,
  saveResult,
  useUtm,
  useVariant,
  VARIANT_LOGGED_KEY,
} from "@/lib/client-storage";
import type { AuditOffer } from "@/lib/present";
import type { AuditInput } from "@/lib/types";

const empty: AuditInput = {
  businessName: "",
  city: "",
  category: "",
  websiteUrl: "",
  email: "",
  googleBusinessUrl: "",
  yelpUrl: "",
};

export function AuditForm({
  onDraftChange,
}: {
  onDraftChange?: (draft: { category: string; city: string }) => void;
}) {
  const router = useRouter();
  const [input, setInput] = useState<AuditInput>(empty);
  const variant = useVariant();
  const utm = useUtm();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const next = ensureVariant();
    const currentUtm = captureUtm();
    if (!window.localStorage.getItem(VARIANT_LOGGED_KEY)) {
      window.localStorage.setItem(VARIANT_LOGGED_KEY, "1");
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "variant_assigned", variant: next, utm: currentUtm }),
      });
    }
  }, []);

  function update(partial: Partial<AuditInput>) {
    const next = { ...input, ...partial };
    setInput(next);
    onDraftChange?.({ category: next.category, city: next.city });
  }

  function applySample(sample: SampleChoice) {
    setInput(sample.input);
    onDraftChange?.({ category: sample.input.category, city: sample.input.city });
    setError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!variant) return;
    setPending(true);
    setError(null);
    const websiteUrl = input.websiteUrl.trim().startsWith("http")
      ? input.websiteUrl.trim()
      : `https://${input.websiteUrl.trim()}`;
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...input, websiteUrl, variant, utm }),
      });
      const payload = (await response.json()) as AuditOffer & { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "The audit could not be started.");
        setPending(false);
        return;
      }
      saveOffer({ id: payload.id, input: payload.input, variant: payload.variant, utm });
      saveResult(payload);
      router.push(`/audit/${payload.id}`);
    } catch {
      setError("The audit could not be started. Check the connection and try again.");
      setPending(false);
    }
  }

  return (
    <form id="audit-form" onSubmit={onSubmit} className="rounded-3xl border border-line bg-white p-5 shadow-[0_20px_50px_rgb(11_31_58_/_8%)] sm:p-6">
      <div className="flex flex-wrap gap-2">
        {SAMPLE_CHOICES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => applySample(sample)}
            className="rounded-full border border-line bg-sand px-3 py-1 text-left text-xs font-medium text-navy hover:border-teal"
          >
            Try {sample.input.businessName}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs leading-5 text-muted">
        The three samples are fictional businesses with prepared answers. Any other name still runs, labeled as a generated illustration.
      </p>
      <div className="mt-5 grid gap-4">
        <Field label="Business name" value={input.businessName} onChange={(businessName) => update({ businessName })} autoComplete="organization" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="City or area" value={input.city} onChange={(city) => update({ city })} autoComplete="address-level2" />
          <Field label="Category" value={input.category} onChange={(category) => update({ category })} placeholder="HVAC, dentist, family law" />
        </div>
        <Field label="Website" value={input.websiteUrl} onChange={(websiteUrl) => setInput({ ...input, websiteUrl })} placeholder="https://" inputMode="url" />
        <Field label="Google Business URL" optional value={input.googleBusinessUrl ?? ""} onChange={(googleBusinessUrl) => setInput({ ...input, googleBusinessUrl })} inputMode="url" />
        <Field label="Yelp URL" optional value={input.yelpUrl ?? ""} onChange={(yelpUrl) => setInput({ ...input, yelpUrl })} inputMode="url" />
        <Field label="Email for the report" type="email" value={input.email} onChange={(email) => setInput({ ...input, email })} autoComplete="email" />
      </div>
      {error ? <p className="mt-4 text-sm text-alert">{error}</p> : null}
      <button
        type="submit"
        disabled={pending || !variant}
        className="mt-5 w-full rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-bright disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Checking Google and ChatGPT…" : "See my free local SEO score"}
      </button>
      <p className="mt-3 text-center text-xs text-muted">Free score, no account. The full report is a separate checkout.</p>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  optional,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "text" | "email" | "url";
}) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <label htmlFor={id} className="block text-sm font-medium text-navy">
      <span className="flex items-baseline justify-between gap-3">
        {label}
        {optional ? <span className="text-xs font-normal text-muted">Optional</span> : null}
      </span>
      <input
        id={id}
        required={!optional}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base font-normal text-ink outline-none ring-teal/30 placeholder:text-muted/70 focus:ring-4"
      />
    </label>
  );
}
