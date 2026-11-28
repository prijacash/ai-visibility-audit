"use client";

import { EngineList } from "@/components/engine-list";
import { FixList } from "@/components/fix-list";
import { Paywall } from "@/components/paywall";
import { ScoreRing } from "@/components/score-ring";
import { useStoredResult, useVariant } from "@/lib/client-storage";
import { dataLabelCopy, percent, type AuditOffer } from "@/lib/present";
import type { PriceVariant } from "@/lib/types";

export function AuditScreen({
  id,
  initial,
  cancelled,
  prices,
  spyPrices,
  checkout,
}: {
  id: string;
  initial: AuditOffer | null;
  cancelled: boolean;
  prices: Record<PriceVariant, string>;
  spyPrices: Record<PriceVariant, string>;
  checkout: AuditOffer["checkout"];
}) {
  const stored = useStoredResult(id);
  const storedVariant = useVariant(initial?.variant ?? null);
  const base = stored ?? initial;
  const chosen = stored?.variant ?? storedVariant ?? initial?.variant ?? "a";
  const offer: AuditOffer | null = base
    ? { ...base, variant: chosen, price: prices[chosen], checkout }
    : null;

  if (!offer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="display text-3xl text-navy">This audit is not on this device</h1>
        <p className="mt-3 max-w-xl text-muted">
          Start from the home page. The three prepared samples can also be opened from there.
        </p>
      </div>
    );
  }

  const banner = dataLabelCopy(offer);
  const weight = (value: number) => `${Math.round(value * 100)}%`;

  if (offer.failure) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="display text-3xl text-navy">ChatGPT did not finish this audit</h1>
        <p className="mt-3 max-w-xl rounded-2xl border border-alert/30 bg-alert-bg px-4 py-3 text-sm leading-6 text-alert">
          {offer.failure}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:py-12">
      {banner ? (
        <p className="rounded-2xl border border-teal/30 bg-teal-soft px-4 py-3 text-sm leading-6 text-navy">{banner}</p>
      ) : null}
      {cancelled ? (
        <p className="rounded-2xl border border-line bg-white px-4 py-3 text-sm text-navy">
          Checkout was cancelled. The free score is still here.
        </p>
      ) : null}
      <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <ScoreRing score={offer.localScore} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal">Local SEO score</p>
          <h1 className="display mt-1 text-4xl text-navy">{offer.input.businessName}</h1>
          <p className="mt-1 text-sm text-muted">
            {offer.input.category} · {offer.input.city}
          </p>
          <p className="mt-3 text-lg leading-7 text-ink">{offer.verdict}</p>
        </div>
      </header>
      <details className="rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted">
        <summary className="cursor-pointer font-medium text-navy">How this score is calculated</summary>
        <p className="mt-2 leading-6">
          Unbranded ChatGPT prompts only. Mention rate {percent(offer.score.mentionRate)} (weight{" "}
          {weight(offer.score.weights.mentionRate)}), average position quality {Math.round(offer.score.positionQuality)}{" "}
          (weight {weight(offer.score.weights.positionQuality)})
          {offer.score.weights.engineCoverage > 0
            ? `, and the share of engines that named you ${percent(offer.score.engineCoverage)} (weight ${weight(offer.score.weights.engineCoverage)})`
            : ""}
          . {offer.score.mentioned} of {offer.score.considered} answers named the business.
        </p>
      </details>
      <section>
        <h2 className="text-lg font-semibold text-navy">Bonus: what ChatGPT says</h2>
        <div className="mt-3">
          <EngineList engines={offer.engines} />
        </div>
      </section>
      <section>
        <h2 className="text-lg font-semibold text-navy">Start with these two fixes</h2>
        <div className="mt-3">
          <FixList fixes={offer.topFixes} />
        </div>
      </section>
      <section className="rounded-3xl border border-line bg-white p-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal">Add-on</p>
        <h2 className="mt-1 text-lg font-semibold text-navy">Competitor Spy Report · {spyPrices[chosen]}</h2>
        <p className="mt-2 text-sm text-navy">{offer.spyTeaser}</p>
        <p className="mt-3 rounded-xl bg-sand px-3 py-6 text-sm text-muted blur-sm select-none" aria-hidden="true">
          Review velocity, service pages, schema, FAQ, and whether ChatGPT names each competitor.
        </p>
        <p className="mt-3 text-sm text-muted">One competitor insight is free. The side-by-side is a separate add-on at checkout.</p>
      </section>
      <Paywall offer={offer} />
    </div>
  );
}
