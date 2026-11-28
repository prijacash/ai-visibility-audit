"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { loadOffer, saveOffer } from "@/lib/client-storage";
import type { AuditOffer } from "@/lib/present";

export function Paywall({ offer }: { offer: AuditOffer }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const lockedFixes = offer.locked.fixCount;
  const website =
    offer.locked.websiteIssueCount == null
      ? "the website audit"
      : `${offer.locked.websiteIssueCount} failed website check${offer.locked.websiteIssueCount === 1 ? "" : "s"}`;

  async function checkout() {
    setPending(true);
    setError(null);
    const existing = loadOffer(offer.id);
    saveOffer({
      id: offer.id,
      input: offer.input,
      variant: offer.variant,
      utm: existing?.utm ?? {},
    });
    if (offer.checkout === "simulated") {
      router.push(`/checkout/${offer.id}`);
      return;
    }
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input: offer.input, variant: offer.variant }),
      });
      const payload = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !payload.url) {
        setError(payload.error ?? "Checkout could not be started.");
        setPending(false);
        return;
      }
      window.location.href = payload.url;
    } catch {
      setError("Checkout could not be started.");
      setPending(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-navy text-white">
      <div className="border-b border-white/10 px-5 py-4 text-sm text-white/75">
        Locked: prompt-by-prompt excerpts, {website}
        {offer.locked.listingsIncluded ? ", Google Business and Yelp" : ""}
        {lockedFixes > 0 ? `, and ${lockedFixes} more fix${lockedFixes === 1 ? "" : "es"}` : ""}.
      </div>
      <div className="grid gap-4 px-5 py-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-sm text-teal-bright">Full report</p>
          <p className="display mt-1 text-4xl">{offer.price}</p>
          <ul className="mt-4 grid gap-1 text-sm text-white/80">
            <li>Every ChatGPT prompt, competitor, and cited source</li>
            <li>What&apos;s missing, and how to improve your GEO</li>
            <li>Website, Google Business, Yelp, a PDF, and an email copy</li>
          </ul>
        </div>
        <button
          type="button"
          onClick={checkout}
          disabled={pending}
          className="rounded-xl bg-teal px-5 py-3 text-sm font-semibold text-white hover:bg-teal-bright disabled:opacity-70"
        >
          {pending ? "Starting checkout…" : `Get the full report for ${offer.price}`}
        </button>
      </div>
      <p className="px-5 pb-5 text-sm">
        <Link href="/#what-you-get" className="text-teal-bright underline-offset-4 hover:underline">
          See a sample report
        </Link>
      </p>
      {error ? <p className="px-5 pb-5 text-sm text-white">{error}</p> : null}
    </section>
  );
}
