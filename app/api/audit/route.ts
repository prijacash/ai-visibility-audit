import { recordEvent } from "@/lib/analytics/log";
import { runAudit } from "@/lib/agent/run";
import { getCheckoutMode } from "@/lib/config";
import { priceDisplay } from "@/lib/billing/prices";
import { auditIdFor } from "@/lib/ids";
import { toFreeAudit } from "@/lib/present";
import { allow, auditRateLimit, clientKey } from "@/lib/rate";
import { auditRequestSchema, toAuditInput, utmOf, variantOf } from "@/lib/validation";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const rate = auditRateLimit();
  if (!allow(clientKey(request, "audit"), rate.limit, rate.windowMs)) {
    return NextResponse.json(
      { error: "Too many audits from this network. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send the business details as JSON." }, { status: 400 });
  }

  const parsed = auditRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the form and try again.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const input = toAuditInput(parsed.data);
  const variant = variantOf(parsed.data.variant);
  const utm = utmOf(parsed.data.utm);
  let record;
  try {
    record = await runAudit(input, "free");
  } catch (error) {
    const message = error instanceof Error ? error.message : "ChatGPT could not complete this audit.";
    return NextResponse.json(
      { error: `ChatGPT could not complete this audit. ${message} Try again in a minute.` },
      { status: 502 },
    );
  }
  if (record.failure) {
    return NextResponse.json({ error: record.failure }, { status: 502 });
  }
  const offer = {
    ...toFreeAudit(record),
    id: auditIdFor(record.input),
    variant,
    price: priceDisplay(variant),
    checkout: getCheckoutMode(),
  };

  recordEvent({
    name: "free_audit_completed",
    variant,
    category: record.input.category,
    utm,
    auditId: offer.id,
  });

  return NextResponse.json(offer);
}
