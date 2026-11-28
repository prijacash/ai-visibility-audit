import { fulfillOrder } from "@/lib/billing/fulfill";
import { getStripe, paidSessionFromMetadata } from "@/lib/billing/stripe";
import { readEnv } from "@/lib/config";
import { requestOrigin } from "@/lib/origin";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = readEnv("STRIPE_WEBHOOK_SECRET");
  if (!secret) {
    return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET is not set." }, { status: 500 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  const body = await request.text();
  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const paid = paidSessionFromMetadata(
      session.metadata,
      session.payment_status === "paid" || session.status === "complete",
    );
    if (paid) {
      await fulfillOrder({
        input: paid.input,
        variant: paid.variant,
        sessionId: session.id,
        utm: paid.utm,
        reportUrl: `${requestOrigin(request)}/report/${paid.auditId}`,
        spy: paid.spy,
      });
    }
  }

  return NextResponse.json({ received: true });
}
