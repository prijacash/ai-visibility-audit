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
  totals,
  stripeNote,
}: {
  id: string;
  initial: { input: AuditInput; variant: PriceVariant; utm: Utm } | null;
  checkout: "stripe" | "simulated";
  prices: Record<PriceVariant, string>;
  spyPrices: Record<PriceVariant, string>;
  totals: Record<PriceVariant, string>;
  stripeNote: string | null;
}) {
  const router = useRouter();
  const stored = useStoredOffer(id);
  const details = stored ?? initial;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [spy, setSpy] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const reportEmail = email ?? details?.input.email ?? "";

  if (!details) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <h1 className="display text-3xl text-navy">Checkout needs the audit</h1>
        <p className="mt-3 text-muted">Open the free result in this browser, then continue to checkout.</p>
      </div>
    );
  }

  const price = prices[details.variant];
  const spyPrice = spyPrices[details.variant];
  const total = spy ? totals[details.variant] : price;

  async function pay() {
    if (!details) return;
    if (!reportEmail.includes("@")) {
      setError("Enter an email for the report.");
      return;
    }
    const input = { ...details.input, email: reportEmail.trim() };
    setPending(true);
    setError(null);
    const endpoint = checkout === "stripe" ? "/api/checkout" : "/api/checkout/simulate";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input, variant: details.variant, utm: details.utm, spy }),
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
      <h1 className="display mt-2 text-4xl text-navy">Full Audit</h1>
      <div className="mt-6 rounded-3xl border border-line bg-white p-5">
        <p className="text-sm text-muted">{details.input.businessName}</p>
        <p className="mt-1 text-sm text-muted">
          {details.input.category} · {details.input.city}
        </p>
        <label className="mt-4 block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Email for the report</span>
          <input
            type="email"
            required
            value={reportEmail}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@business.com"
            autoComplete="email"
            className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-sm text-ink outline-none ring-teal/30 focus:ring-4"
          />
        </label>
        <ul className="mt-4 grid gap-2 text-sm text-ink">
          <li className="flex justify-between gap-4">
            <span>Full Audit</span>
            <span className="font-semibold text-navy">{price}</span>
          </li>
          {spy ? (
            <li className="flex justify-between gap-4">
              <span>Competitor Spy</span>
              <span className="font-semibold text-navy">{spyPrice}</span>
            </li>
          ) : null}
          <li className="flex justify-between gap-4 border-t border-line pt-2">
            <span className="font-semibold text-navy">Total</span>
            <span className="font-semibold text-navy">{total}</span>
          </li>
        </ul>
        <label className="mt-4 flex items-start gap-3 text-sm text-navy">
          <input type="checkbox" className="mt-1" checked={spy} onChange={(event) => setSpy(event.target.checked)} />
          <span>
            Add Competitor Spy for {spyPrice}. Your top 3 local competitors side by side, the They have / You don&apos;t table, and Steal these moves. Spy is only sold with the Full Audit.
          </span>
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
          className="btn-primary mt-5 w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-70"
        >
          {pending ? "Working…" : checkout === "stripe" ? `Continue to Stripe · ${total}` : `Finish test checkout · ${total}`}
        </button>
        {error ? <p className="mt-3 text-sm text-alert">{error}</p> : null}
      </div>
    </div>
  );
}
