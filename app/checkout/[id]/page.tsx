import { cookies } from "next/headers";
import { CheckoutPanel } from "@/components/checkout-panel";
import { auditPriceCents, formatUsd, priceDisplay, spyPriceCents, spyPriceDisplay } from "@/lib/billing/prices";
import { getCheckoutMode, stripeKeyStatus } from "@/lib/config";
import { profileById } from "@/lib/demo/catalog";
import type { PriceVariant } from "@/lib/types";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jar = await cookies();
  const variant: PriceVariant = jar.get("ava-variant")?.value === "b" ? "b" : "a";
  const profile = profileById(id);
  const stripe = stripeKeyStatus();
  const note =
    stripe === "refused-live"
      ? "A live Stripe key was found and refused. Checkout stays simulated until a test key is set."
      : stripe === "unrecognized"
        ? "STRIPE_SECRET_KEY is not a test key. Checkout stays simulated."
        : null;

  return (
    <main>
      <CheckoutPanel
        id={id}
        checkout={getCheckoutMode()}
        prices={{ a: priceDisplay("a"), b: priceDisplay("b") }}
        spyPrices={{ a: spyPriceDisplay("a"), b: spyPriceDisplay("b") }}
        totals={{
          a: formatUsd(auditPriceCents() + spyPriceCents("a")),
          b: formatUsd(auditPriceCents() + spyPriceCents("b")),
        }}
        stripeNote={note}
        initial={
          profile
            ? { input: profile.input, variant, utm: {} }
            : null
        }
      />
    </main>
  );
}
