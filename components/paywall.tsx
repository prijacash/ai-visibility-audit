"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { loadOffer, saveOffer } from "@/lib/client-storage";
import type { AuditOffer } from "@/lib/present";

export function Paywall({ offer }: { offer: AuditOffer }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function checkout() {
    setPending(true);
    const existing = loadOffer(offer.id);
    saveOffer({
      id: offer.id,
      input: offer.input,
      variant: offer.variant,
      utm: existing?.utm ?? {},
    });
    router.push(`/checkout/${offer.id}`);
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-navy text-white">
      <div className="border-b border-white/10 px-5 py-4 text-sm text-white/75">
        Locked: why each problem hurts you, and the step-by-step fix list.
      </div>
      <div className="grid gap-4 px-5 py-6 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-sm text-teal-bright">Full Audit</p>
          <p className="display mt-1 text-4xl">{offer.price}</p>
          <ul className="mt-4 grid gap-1 text-sm text-white/80">
            <li>Every finding across Google rank, reviews, website, listings and ChatGPT</li>
            <li>Why each problem hurts you</li>
            <li>Step-by-step fix list in priority order</li>
            <li>Downloadable PDF report</li>
          </ul>
          <p className="mt-3 text-sm text-white/70">Competitor Spy is an add-on on the next step, not part of the free score.</p>
        </div>
        <button
          type="button"
          onClick={checkout}
          disabled={pending}
          className="btn-primary rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-70"
        >
          {pending ? "Starting checkout…" : `Unlock the Full Audit for ${offer.price}`}
        </button>
      </div>
      <p className="px-5 pb-5 text-sm">
        <Link href="/#what-you-get" className="text-teal-bright underline-offset-4 hover:underline">
          See a sample report
        </Link>
      </p>
    </section>
  );
}
