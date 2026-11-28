import { recordEvent } from "@/lib/analytics/log";
import { createCheckoutSession } from "@/lib/billing/stripe";
import { getCheckoutMode } from "@/lib/config";
import { auditIdFor } from "@/lib/ids";
import { requestOrigin } from "@/lib/origin";
import { allow, clientKey } from "@/lib/rate";
import { checkoutSchema, utmOf } from "@/lib/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (getCheckoutMode() !== "stripe") {
    return NextResponse.json(
      { error: "Stripe test mode is not configured. Use the simulated checkout." },
      { status: 409 },
    );
  }
  if (!allow(clientKey(request, "checkout"), 12, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many checkout attempts. Wait a few minutes." }, { status: 429 });
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the checkout details." }, { status: 400 });
  }

  try {
    const session = await createCheckoutSession({
      input: parsed.data.input,
      variant: parsed.data.variant,
      origin: requestOrigin(request),
      utm: utmOf(parsed.data.utm),
      spy: parsed.data.spy === true,
    });
    recordEvent({
      name: "checkout_started",
      variant: parsed.data.variant,
      category: parsed.data.input.category,
      utm: utmOf(parsed.data.utm),
      auditId: auditIdFor(parsed.data.input),
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stripe checkout could not be started.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
