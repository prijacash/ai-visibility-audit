import { fulfillOrder } from "@/lib/billing/fulfill";
import { readPaidSession } from "@/lib/billing/stripe";
import { getCheckoutMode } from "@/lib/config";
import { requestOrigin } from "@/lib/origin";
import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 60;

const bodySchema = z.object({
  sessionId: z.string().trim().min(4).max(200),
});

export async function POST(request: Request) {
  if (getCheckoutMode() !== "stripe") {
    return NextResponse.json({ error: "Stripe checkout is not configured." }, { status: 409 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !parsed.data.sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "A Stripe Checkout session id is required." }, { status: 400 });
  }

  try {
    const paid = await readPaidSession(parsed.data.sessionId);
    if (!paid) {
      return NextResponse.json({ error: "That payment is not complete yet." }, { status: 402 });
    }
    const origin = requestOrigin(request);
    const result = await fulfillOrder({
      input: paid.input,
      variant: paid.variant,
      sessionId: parsed.data.sessionId,
      utm: paid.utm,
      reportUrl: `${origin}/report/${paid.auditId}`,
      spy: paid.spy,
    });
    return NextResponse.json({
      id: result.record.id,
      emailStatus: result.email.status,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The payment could not be confirmed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
