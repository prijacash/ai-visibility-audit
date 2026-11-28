"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStoredOffer } from "@/lib/client-storage";
import type { AuditInput, PriceVariant, Utm } from "@/lib/types";

export function CheckoutPanel({
  id,
  initial,
  checkout,
  prices,
  spyPrices,
  stripeNote,
}: {
  id: string;
  initial: { input: AuditInput; variant: PriceVariant; utm: Utm } | null;
  checkout: "stripe" | "simulated";
  prices: Record<PriceVariant, string>;
  spyPrices: Record<PriceVariant, string>;
  stripeNote: string | null;
}) {
  const router = useRouter();
  const stored = useStoredOffer(id);
  const details = stored ?? initial;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [spy, setSpy] = useState(false);

  if (!details) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <h1 className="display text-3xl text-navy">Checkout needs the audit</h1>
        <p className="mt-3 text-muted">Open the free result in this browser, then continue to checkout.</p>
      </div>
    );
  }

  const price = prices[details.variant];

  async function pay() {
    if (!details) return;
    setPending(true);
    setError(null);
    const endpoint = checkout === "stripe" ? "/api/checkout" : "/api/checkout/simulate";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input: details.input, variant: details.variant, utm: details.utm, spy }),
      });
      const payload = (await response.json()) as { url?: string; redirect?: string; error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Checkout could not be completed.");
        setPending(false);
        return;
      }
      if (payload.url) {
        window.location.href = payload.url;
        return;
      }
      if (payload.redirect) {
        router.push(payload.redirect);
        return;
      }
      setError("Checkout did not return a next step.");
      setPending(false);
    } catch {
      setError("Checkout could not be completed.");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal">Checkout</p>
      <h1 className="display mt-2 text-4xl text-navy">Full local SEO report</h1>
      <div className="mt-6 rounded-3xl border border-line bg-white p-5">
        <p className="text-sm text-muted">{details.input.businessName}</p>
        <p className="mt-1 text-sm text-muted">
          {details.input.category} · {details.input.city}
        </p>
        <p className="display mt-4 text-4xl text-navy">{price}</p>
        <p className="mt-2 text-sm text-muted">Report email: {details.input.email}</p>
        <ul className="mt-4 grid gap-1 text-sm text-ink">
          <li>Google rank, reviews, site health, and listings</li>
          <li>What is missing, and how to improve</li>
          <li>ChatGPT bonus and a PDF</li>
        </ul>
        <label className="mt-4 flex items-start gap-3 text-sm text-navy">
          <input type="checkbox" className="mt-1" checked={spy} onChange={(event) => setSpy(event.target.checked)} />
          <span>Add the Competitor Spy Report for {spyPrices[details.variant]}. Side-by-side gaps for the top 3 competitors.</span>
        </label>
        {stripeNote ? <p className="mt-4 text-sm text-alert">{stripeNote}</p> : null}
        <p className="mt-4 text-sm leading-6 text-muted">
          {checkout === "stripe"
            ? "Stripe Checkout is in test mode. Use card 4242 4242 4242 4242. No live charge is made."
            : "Stripe is not configured, so this completes a simulated payment. No card is collected and no charge is made."}
        </p>
        <button
          type="button"
          onClick={pay}
          disabled={pending}
          className="mt-5 w-full rounded-xl bg-teal px-4 py-3 text-sm font-semibold text-white hover:bg-teal-bright disabled:opacity-70"
        >
          {pending ? "Working…" : checkout === "stripe" ? `Continue to Stripe · ${price}` : `Finish test checkout · ${price}`}
        </button>
        {error ? <p className="mt-3 text-sm text-alert">{error}</p> : null}
      </div>
    </div>
  );
}
