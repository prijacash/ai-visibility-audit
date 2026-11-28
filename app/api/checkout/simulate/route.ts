import { randomUUID } from "node:crypto";
import { recordEvent } from "@/lib/analytics/log";
import { fulfillOrder } from "@/lib/billing/fulfill";
import { signAudit } from "@/lib/billing/token";
import { getCheckoutMode } from "@/lib/config";
import { auditIdFor } from "@/lib/ids";
import { requestOrigin } from "@/lib/origin";
import { allow, clientKey } from "@/lib/rate";
import { checkoutSchema, utmOf } from "@/lib/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (getCheckoutMode() !== "simulated") {
    return NextResponse.json(
      { error: "Stripe test checkout is configured. Continue there instead of the simulation." },
      { status: 409 },
    );
  }
  if (!allow(clientKey(request, "simulate"), 12, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many checkout attempts. Wait a few minutes." }, { status: 429 });
  }

  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the checkout details." }, { status: 400 });
  }

  const id = auditIdFor(parsed.data.input);
  const utm = utmOf(parsed.data.utm);
  recordEvent({
    name: "checkout_started",
    variant: parsed.data.variant,
    category: parsed.data.input.category,
    utm,
    auditId: id,
  });

  const sessionId = `sim_${randomUUID()}`;
  const origin = requestOrigin(request);
  const spy = parsed.data.spy === true;
  await fulfillOrder({
    input: parsed.data.input,
    variant: parsed.data.variant,
    sessionId,
    utm,
    reportUrl: `${origin}/report/${id}`,
    spy,
  });

  const spyQuery = spy ? `&spy=${encodeURIComponent(signAudit(`${id}:spy`))}` : "";
  return NextResponse.json({
    redirect: `/report/${id}?token=${encodeURIComponent(signAudit(id))}${spyQuery}`,
  });
}
