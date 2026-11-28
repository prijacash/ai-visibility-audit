import { runFreeAudit, runFullAudit } from "@/lib/agent/run";
import { sendReportEmail } from "@/lib/email/send";
import { renderReportPdf } from "@/lib/pdf/render";
import { newEventId } from "@/lib/ids";
import { appendEvent, readAudit, toPublic, writeAudit } from "@/lib/store";
import { AuditError, type AuditInput, type PriceVariant, type PublicAudit } from "@/lib/types";

export type CheckoutSessionLike = {
  id: string;
  payment_status: string | null;
  metadata: Record<string, string> | null;
};

export function metadataFromInput(auditId: string, input: AuditInput, priceCents: number): Record<string, string> {
  return {
    auditId,
    name: input.name,
    city: input.city,
    category: input.category,
    website: input.website,
    email: input.email,
    googleBusinessUrl: input.googleBusinessUrl ?? "",
    yelpUrl: input.yelpUrl ?? "",
    fixtureId: input.fixtureId ?? "",
    variant: input.variant,
    utmSource: input.utmSource ?? "",
    utmMedium: input.utmMedium ?? "",
    utmCampaign: input.utmCampaign ?? "",
    priceCents: String(priceCents),
  };
}

export function inputFromMetadata(metadata: Record<string, string>): AuditInput {
  const variant: PriceVariant = metadata.variant === "b" ? "b" : "a";
  return {
    name: metadata.name ?? "",
    city: metadata.city ?? "",
    category: metadata.category ?? "",
    website: metadata.website ?? "",
    email: metadata.email ?? "",
    googleBusinessUrl: metadata.googleBusinessUrl || undefined,
    yelpUrl: metadata.yelpUrl || undefined,
    fixtureId: metadata.fixtureId || undefined,
    variant,
    utmSource: metadata.utmSource || undefined,
    utmMedium: metadata.utmMedium || undefined,
    utmCampaign: metadata.utmCampaign || undefined,
  };
}

const inflight = new Map<string, Promise<PublicAudit>>();

export function fulfillAudit(id: string): Promise<PublicAudit> {
  const pending = inflight.get(id);
  if (pending) return pending;
  const run = fulfillAuditOnce(id).finally(() => inflight.delete(id));
  inflight.set(id, run);
  return run;
}

async function fulfillAuditOnce(id: string): Promise<PublicAudit> {
  const existing = await readAudit(id);
  if (!existing) throw new AuditError("That audit is not on this server.");
  if (existing.paid && existing.report && existing.emailStatus) return toPublic(existing);

  const report = existing.report ?? (await runFullAudit(existing));
  const withReport = { ...existing, paid: true, report };
  await writeAudit(withReport);

  const emailed = await sendReportEmail(report, await renderReportPdf(report));
  const saved = {
    ...withReport,
    emailStatus: emailed.status,
    emailDetail: emailed.detail,
    emailSubject: emailed.subject,
    emailPreview: emailed.preview,
  };
  await writeAudit(saved);
  await appendEvent({
    id: newEventId(),
    type: "paid_conversion",
    at: new Date().toISOString(),
    variant: saved.input.variant,
    category: saved.input.category,
    utmSource: saved.input.utmSource,
    utmMedium: saved.input.utmMedium,
    utmCampaign: saved.input.utmCampaign,
    auditId: saved.id,
    priceCents: saved.free.price.cents,
    mode: saved.free.mode,
  });
  return toPublic(saved);
}

export async function fulfillCheckoutSession(session: CheckoutSessionLike): Promise<PublicAudit> {
  if (session.payment_status !== "paid") {
    throw new AuditError("Payment is not complete yet.");
  }
  const metadata = session.metadata ?? {};
  const auditId = metadata.auditId ?? "";
  let stored = await readAudit(auditId);
  if (!stored) {
    const input = inputFromMetadata(metadata);
    if (!input.name || !input.website || !input.email) {
      throw new AuditError("Checkout session is missing the audit details.");
    }
    stored = await runFreeAudit(input, { id: auditId });
  }
  stored = { ...stored, stripeSessionId: session.id, paid: stored.paid };
  await writeAudit(stored);
  return fulfillAudit(stored.id);
}
