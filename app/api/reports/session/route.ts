import { fulfillCheckoutSession } from "@/lib/billing/fulfill";
import { stripeClient } from "@/lib/billing/stripe";
import { AuditError } from "@/lib/types";

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId || !sessionId.startsWith("cs_")) {
    return Response.json({ error: "Missing checkout session." }, { status: 400 });
  }
  const stripe = stripeClient();
  if (!stripe) return Response.json({ error: "Stripe is not configured." }, { status: 400 });
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const audit = await fulfillCheckoutSession({
      id: session.id,
      payment_status: session.payment_status,
      metadata: session.metadata,
    });
    return Response.json({ audit });
  } catch (error) {
    const message = error instanceof AuditError ? error.message : "Could not load the paid report.";
    if (!(error instanceof AuditError)) console.error(error);
    return Response.json({ error: message }, { status: 400 });
  }
}
