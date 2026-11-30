import Stripe from "stripe";
import { assertStripeTestKey } from "@/lib/config";
import { priceCents, spyPriceCents, stripePriceId } from "@/lib/billing/prices";
import { auditIdFor } from "@/lib/ids";
import type { AuditInput, PriceVariant, Utm } from "@/lib/types";

let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (!client) client = new Stripe(assertStripeTestKey());
  return client;
}

function metadata(input: AuditInput, variant: PriceVariant, id: string, utm?: Utm): Stripe.MetadataParam {
  return {
    auditId: id,
    businessName: input.businessName.slice(0, 80),
    city: input.city.slice(0, 80),
    category: input.category.slice(0, 60),
    websiteUrl: input.websiteUrl.slice(0, 450),
    email: input.email.slice(0, 120),
    address: input.address?.slice(0, 180) ?? "",
    placeId: input.placeId?.slice(0, 200) ?? "",
    googleBusinessUrl: input.googleBusinessUrl?.slice(0, 450) ?? "",
    yelpUrl: input.yelpUrl?.slice(0, 450) ?? "",
    sampleId: input.sampleId?.slice(0, 40) ?? "",
    variant,
    utmSource: utm?.source?.slice(0, 120) ?? "",
    utmMedium: utm?.medium?.slice(0, 120) ?? "",
    utmCampaign: utm?.campaign?.slice(0, 120) ?? "",
  };
}

export async function createCheckoutSession(options: {
  input: AuditInput;
  variant: PriceVariant;
  origin: string;
  utm?: Utm;
  spy?: boolean;
}): Promise<{ id: string; url: string }> {
  const stripe = getStripe();
  const id = auditIdFor(options.input);
  const price = stripePriceId(options.variant);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: options.input.email,
    success_url: `${options.origin}/report/${id}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${options.origin}/audit/${id}?checkout=cancel`,
    metadata: { ...metadata(options.input, options.variant, id, options.utm), spy: options.spy ? "1" : "0" },
    line_items: [
      price
        ? { price, quantity: 1 }
        : {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: priceCents(options.variant),
              product_data: {
                name: `Local SEO audit - ${options.input.businessName}`.slice(0, 120),
              },
            },
          },
      ...(options.spy
        ? [
            {
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: spyPriceCents(options.variant),
                product_data: { name: "Competitor Spy Report" },
              },
            },
          ]
        : []),
    ],
  });
  if (!session.url) throw new Error("Stripe did not return a checkout URL.");
  return { id: session.id, url: session.url };
}

export type PaidSession = {
  auditId: string;
  input: AuditInput;
  variant: PriceVariant;
  utm: Utm;
  spy: boolean;
};

export function paidSessionFromMetadata(
  meta: Stripe.Metadata | null,
  paid: boolean,
): PaidSession | null {
  if (!paid || !meta?.auditId || !meta.businessName || !meta.email) return null;
  const variant: PriceVariant = meta.variant === "b" ? "b" : "a";
  return {
    auditId: meta.auditId,
    variant,
    utm: {
      source: meta.utmSource || undefined,
      medium: meta.utmMedium || undefined,
      campaign: meta.utmCampaign || undefined,
    },
    spy: meta.spy === "1",
    input: {
      businessName: meta.businessName,
      city: meta.city ?? "",
      category: meta.category ?? "",
      websiteUrl: meta.websiteUrl ?? "",
      email: meta.email,
      googleBusinessUrl: meta.googleBusinessUrl || undefined,
      yelpUrl: meta.yelpUrl || undefined,
      sampleId: meta.sampleId || undefined,
      address: meta.address || undefined,
      placeId: meta.placeId || undefined,
    },
  };
}

export async function readPaidSession(sessionId: string): Promise<PaidSession | null> {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const paid = session.payment_status === "paid" || session.status === "complete";
  return paidSessionFromMetadata(session.metadata, paid);
}
