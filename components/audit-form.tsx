"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  captureUtm,
  ensureVariant,
  saveOffer,
  saveResult,
  useUtm,
  useVariant,
  VARIANT_LOGGED_KEY,
} from "@/lib/client-storage";
import type { PlaceMatch } from "@/lib/places/match";
import type { AuditOffer } from "@/lib/present";
import type { AuditInput } from "@/lib/types";

const empty: AuditInput = {
  businessName: "",
  city: "",
  category: "",
  websiteUrl: "",
  email: "",
};

export function AuditForm({
  onDraftChange,
}: {
  onDraftChange?: (draft: { category: string; city: string }) => void;
}) {
  const router = useRouter();
  const variant = useVariant();
  const utm = useUtm();
  const [input, setInput] = useState<AuditInput>(empty);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [websiteOpen, setWebsiteOpen] = useState(false);
  const [step, setStep] = useState<"details" | "confirm">("details");
  const [matches, setMatches] = useState<PlaceMatch[]>([]);
  const [source, setSource] = useState<"demo" | "live">("demo");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unlisted, setUnlisted] = useState(false);
  const [mapsLink, setMapsLink] = useState("");
  const [fallbackSite, setFallbackSite] = useState("");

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

  async function findListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!variant) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/places", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          businessName: input.businessName,
          city: input.city,
          category: input.category,
        }),
      });
      const payload = (await response.json()) as { matches?: PlaceMatch[]; source?: "demo" | "live"; error?: string };
      if (!response.ok) {
        setError(payload.error ?? "The listing lookup failed.");
        setPending(false);
        return;
      }
      const found = payload.matches ?? [];
      setMatches(found);
      setSource(payload.source === "live" ? "live" : "demo");
      setSelectedId(found[0]?.placeId ?? null);
      setUnlisted(found.length === 0);
      setFallbackSite(input.websiteUrl);
      setStep("confirm");
    } catch {
      setError("The listing lookup failed. Check the connection and try again.");
    } finally {
      setPending(false);
    }
  }

  async function runConfirmed(place: Partial<PlaceMatch> | null) {
    if (!variant) return;
    setPending(true);
    setError(null);
    const websiteUrl = place?.website || fallbackSite || input.websiteUrl;
    const body: AuditInput = {
      businessName: place?.name || input.businessName,
      city: input.city,
      category: input.category,
      websiteUrl,
      email: "",
      googleBusinessUrl: place?.mapsUrl || mapsLink || undefined,
      address: place?.address,
      placeId: place?.placeId,
    };
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, variant, utm }),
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

  const selected = matches.find((match) => match.placeId === selectedId) ?? matches[0];

  if (step === "confirm") {
    return (
      <div id="audit-form" className="rounded-3xl bg-white p-4 text-navy shadow-[0_20px_50px_rgb(0_0_0_/_28%)] sm:p-5">
        <p className="text-sm font-extrabold">Is this you?</p>
        {source === "demo" ? (
          <p className="mt-1 text-[11px] leading-4 text-muted">Example listings for this demo. Not a live Google lookup.</p>
        ) : null}
        {selected ? (
          <MatchCard match={selected} selected />
        ) : (
          <p className="mt-3 text-sm text-muted">No listing matched that name and city.</p>
        )}
        {matches.length > 1 ? (
          <ul className="mt-3 grid gap-2">
            {matches.slice(1).map((match) => (
              <li key={match.placeId}>
                <button type="button" onClick={() => { setSelectedId(match.placeId); setUnlisted(false); }} className="w-full text-left">
                  <MatchCard match={match} selected={match.placeId === selectedId} compact />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {selected && !unlisted ? (
            <button type="button" disabled={pending} onClick={() => void runConfirmed(selected)} className="btn-primary rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-70">
              {pending ? "Checking…" : "Confirm"}
            </button>
          ) : null}
          <button type="button" onClick={() => setUnlisted((open) => !open)} className="rounded-xl px-3 py-3 text-sm font-semibold text-teal">
            Not listed? Paste your Google Maps link or website
          </button>
        </div>
        {unlisted ? (
          <div className="mt-3 grid gap-2">
            <Field label="Google Maps link" value={mapsLink} onChange={setMapsLink} placeholder="https://maps.google.com/..." />
            <Field label="Website" value={fallbackSite} onChange={setFallbackSite} placeholder="yourbusiness.com (optional)" />
            <button
              type="button"
              disabled={pending || (!mapsLink.trim() && !fallbackSite.trim())}
              onClick={() => void runConfirmed(null)}
              className="btn-primary rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-70"
            >
              {pending ? "Checking…" : "Use this business"}
            </button>
          </div>
        ) : null}
        {error ? <p className="mt-3 text-sm text-alert">{error}</p> : null}
        <button type="button" onClick={() => setStep("details")} className="mt-3 text-xs font-semibold text-muted">
          Edit name
        </button>
      </div>
    );
  }

  return (
    <form id="audit-form" onSubmit={findListing} className="rounded-3xl bg-white p-4 text-navy shadow-[0_20px_50px_rgb(0_0_0_/_28%)] sm:p-5">
      <div className="grid gap-2.5">
        <Field label="Business name" value={input.businessName} onChange={(businessName) => update({ businessName })} placeholder="e.g. Emerald Healing Center" autoComplete="organization" />
        <div className="grid grid-cols-2 gap-2">
          <Field label="City" value={input.city} onChange={(city) => update({ city })} placeholder="e.g. Newport Beach" autoComplete="address-level2" />
          <Field label="Category" value={input.category} onChange={(category) => update({ category })} placeholder="e.g. Massage spa" />
        </div>
        {websiteOpen ? (
          <Field label="Website" value={input.websiteUrl} onChange={(websiteUrl) => update({ websiteUrl })} placeholder="yourbusiness.com (optional)" inputMode="url" />
        ) : (
          <button type="button" onClick={() => setWebsiteOpen(true)} className="w-fit text-xs font-semibold text-teal">
            Add website (optional)
          </button>
        )}
      </div>
      {error ? <p className="mt-3 text-sm text-alert">{error}</p> : null}
      <button type="submit" disabled={pending || !variant} className="btn-primary mt-3 w-full rounded-xl px-4 py-3.5 text-base font-bold disabled:cursor-wait disabled:opacity-70">
        {pending ? "Finding your listing…" : "Check my score"}
      </button>
    </form>
  );
}

function MatchCard({ match, selected, compact = false }: { match: PlaceMatch; selected: boolean; compact?: boolean }) {
  return (
    <article className={`flex gap-3 rounded-2xl border p-3 ${selected ? "border-teal bg-teal-soft" : "border-line bg-white"}`}>
      {match.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={match.photo} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
      ) : (
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-sand text-[10px] font-semibold text-muted">No photo</div>
      )}
      <div className="min-w-0">
        <p className="font-semibold text-navy">{match.name}</p>
        {match.address ? <p className="text-xs leading-5 text-muted">{match.address}</p> : null}
        {match.rating != null ? (
          <p className="text-xs text-ink">{match.rating} stars{match.reviewCount != null ? ` · ${match.reviewCount} reviews` : ""}</p>
        ) : null}
        {!compact && match.website ? <p className="truncate text-xs text-teal">{match.website.replace(/^https?:\/\//, "")}</p> : null}
      </div>
    </article>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete?: string;
  inputMode?: "text" | "url";
}) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <label htmlFor={id} className="block">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</span>
      <input
        id={id}
        required={label !== "Website" && label !== "Google Maps link"}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none ring-teal/30 placeholder:text-muted/80 focus:ring-4"
      />
    </label>
  );
}
