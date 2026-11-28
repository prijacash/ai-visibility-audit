import { z } from "zod";

import { fulfillAudit } from "@/lib/billing/fulfill";
import { createPaidCheckout } from "@/lib/billing/stripe";
import { runFreeAudit } from "@/lib/agent/run";
import { appOrigin, getConfig } from "@/lib/config";
import { isAuditId, newEventId } from "@/lib/ids";
import { allowRequest, clientKey } from "@/lib/rate-limit";
import { appendEvent, readAudit, writeAudit } from "@/lib/store";
import { AuditError } from "@/lib/types";
import { auditRequestSchema, emptyStringsToUndefined } from "@/lib/validation";

const checkoutSchema = z.object({
  auditId: z.string().refine(isAuditId, "Unknown audit."),
  input: auditRequestSchema,
});

export async function POST(request: Request) {
  if (!allowRequest(`checkout:${clientKey(request)}`, 20)) {
    return Response.json({ error: "Too many checkout attempts." }, { status: 429 });
  }
  const parsed = checkoutSchema.safeParse(emptyStringsToUndefined(await request.json().catch(() => null)));
  if (!parsed.success) return Response.json({ error: "Checkout is missing the audit." }, { status: 400 });

  try {
    let audit = await readAudit(parsed.data.auditId);
    if (!audit) {
      audit = await runFreeAudit(
        { ...parsed.data.input, variant: parsed.data.input.variant ?? "a" },
        { id: parsed.data.auditId },
      );
      await writeAudit(audit);
    }
    await appendEvent({
      id: newEventId(),
      type: "checkout_started",
      at: new Date().toISOString(),
      variant: audit.input.variant,
      category: audit.input.category,
      utmSource: audit.input.utmSource,
      utmMedium: audit.input.utmMedium,
      utmCampaign: audit.input.utmCampaign,
      auditId: audit.id,
      priceCents: audit.free.price.cents,
      mode: getConfig().mode,
    });

    const url = await createPaidCheckout(audit, appOrigin(request));
    if (url) return Response.json({ mode: "stripe", url });

    const paid = await fulfillAudit(audit.id);
    return Response.json({ mode: "simulated", audit: paid });
  } catch (error) {
    const message = error instanceof AuditError ? error.message : "Checkout failed.";
    if (!(error instanceof AuditError)) console.error(error);
    return Response.json({ error: message }, { status: error instanceof AuditError ? 400 : 500 });
  }
}
