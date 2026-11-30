"use client";

import { Paywall } from "@/components/paywall";
import { ScoreRing } from "@/components/score-ring";
import { useStoredResult, useVariant } from "@/lib/client-storage";
import { dataLabelCopy, type AuditOffer } from "@/lib/present";
import type { PriceVariant } from "@/lib/types";

function place(position: number | null): string {
  return position == null ? "not in the top results" : `#${position}`;
}

export function AuditScreen({
  id,
  initial,
  cancelled,
  prices,
  checkout,
}: {
  id: string;
  initial: AuditOffer | null;
  cancelled: boolean;
  prices: Record<PriceVariant, string>;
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
  const titles = offer.problemTitles ?? [];
  const rank = offer.mainRank ?? null;

  if (offer.failure) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="display text-3xl text-navy">This audit did not finish</h1>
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
          <p className="text-sm font-semibold uppercase tracking-wide text-teal">SEO score</p>
          <h1 className="display mt-1 text-4xl text-navy">{offer.input.businessName}</h1>
          <p className="mt-1 text-sm text-muted">
            {offer.input.category} · {offer.input.city}
          </p>
          {offer.input.address ? <p className="mt-1 text-sm text-ink">{offer.input.address}</p> : null}
        </div>
      </header>
      <section className="rounded-3xl border border-line bg-white p-5">
        <h2 className="text-lg font-semibold text-navy">Where you rank on Google</h2>
        {rank ? (
          <>
            <p className="mt-2 font-medium text-navy">{rank.query}</p>
            <p className="mt-2 text-sm text-ink">
              Google Search {place(rank.searchPosition)} · Maps {place(rank.mapsPosition)}
            </p>
            {rank.leaders.length > 0 ? <p className="mt-2 text-sm text-alert">Ahead of you: {rank.leaders.join(", ")}</p> : null}
          </>
        ) : (
          <p className="mt-2 text-sm text-muted">Google rank was not returned for this check.</p>
        )}
      </section>
      <section className="rounded-3xl border border-line bg-white p-5">
        <h2 className="text-lg font-semibold text-navy">Your top 3 problems</h2>
        <p className="mt-1 text-sm text-muted">Named here. The reason and the fix are in the Full Audit.</p>
        <ol className="mt-4 grid gap-2">
          {titles.map((title, index) => (
            <li key={title} className="rounded-2xl border border-line px-4 py-3 text-sm font-semibold text-navy">
              {index + 1}. {title}
            </li>
          ))}
        </ol>
        <div className="relative mt-4 overflow-hidden rounded-2xl border border-line">
          <div className="pointer-events-none select-none space-y-2 p-4 blur-sm" aria-hidden="true">
            <p className="text-sm font-semibold text-navy">Why this hurts you</p>
            <p className="text-sm text-muted">The explanation of the first problem, and the steps to fix it, stay in the Full Audit.</p>
            <p className="text-sm font-semibold text-navy">Step-by-step fix</p>
            <p className="text-sm text-muted">Priority, impact, and the exact change to make on the site and the Google profile.</p>
          </div>
          <p className="border-t border-line px-4 py-3 text-sm text-navy">Locked. The Full Audit explains each problem and lists the fixes in order.</p>
        </div>
      </section>
      <Paywall offer={offer} />
    </div>
  );
}
