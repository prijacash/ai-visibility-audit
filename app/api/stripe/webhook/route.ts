import { fulfillCheckoutSession } from "@/lib/billing/fulfill";
import { stripeClient } from "@/lib/billing/stripe";
import { getConfig } from "@/lib/config";
import { AuditError } from "@/lib/types";

export async function POST(request: Request) {
  const stripe = stripeClient();
  const secret = getConfig().stripeWebhookSecret;
  if (!stripe || !secret) {
    return Response.json({ error: "Stripe webhooks are not configured." }, { status: 400 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing Stripe signature." }, { status: 400 });

  const body = await request.text();
  let event: ReturnType<typeof stripe.webhooks.constructEvent>;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    return Response.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status === "paid") {
      try {
        await fulfillCheckoutSession({
          id: session.id,
          payment_status: session.payment_status,
          metadata: session.metadata,
        });
      } catch (error) {
        const message = error instanceof AuditError ? error.message : "Fulfillment failed.";
        console.error(message);
        return Response.json({ error: message }, { status: 500 });
      }
    }
  }

  return Response.json({ received: true });
}
