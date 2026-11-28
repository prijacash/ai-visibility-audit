import Stripe from "stripe";

import { metadataFromInput } from "@/lib/billing/fulfill";
import { getConfig } from "@/lib/config";
import type { StoredAudit } from "@/lib/types";

export function stripeClient(): Stripe | null {
  const config = getConfig();
  if (config.stripe !== "test" || !config.stripeKey) return null;
  return new Stripe(config.stripeKey);
}

export async function createPaidCheckout(audit: StoredAudit, origin: string): Promise<string | null> {
  const stripe = stripeClient();
  if (!stripe) return null;
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: audit.input.email,
    client_reference_id: audit.id,
    success_url: `${origin}/audit/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/audit/${audit.id}`,
    metadata: metadataFromInput(audit.id, audit.input, audit.free.price.cents),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: audit.free.price.cents,
          product_data: {
            name: `AI Visibility Audit - ${audit.input.name}`.slice(0, 120),
            description: `Full report for ${audit.input.category} in ${audit.input.city}`.slice(0, 300),
          },
        },
      },
    ],
  });
  return session.url;
}
