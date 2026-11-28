import { recordEvent } from "@/lib/analytics/log";
import { runAudit } from "@/lib/agent/run";
import { deliverReportEmail, renderReportEmail, type EmailDelivery } from "@/lib/email/message";
import { buildPdf } from "@/lib/report/pdf";
import { findOrder, rememberOrder } from "@/lib/store/orders";
import type { AuditInput, AuditRecord, PriceVariant, Utm } from "@/lib/types";

export async function fulfillOrder(options: {
  input: AuditInput;
  variant: PriceVariant;
  sessionId: string;
  utm?: Utm;
  reportUrl?: string;
  spy?: boolean;
}): Promise<{ record: AuditRecord; email: EmailDelivery }> {
  const existing = findOrder(options.sessionId);
  const alreadySpy = existing?.spy === true;
  const record = await runAudit(options.input, "full");
  if (existing) {
    return {
      record,
      email: {
        ...renderReportEmail(record, options.reportUrl),
        status: "already-sent",
      },
    };
  }

  const pdf = await buildPdf(record);
  const email = await deliverReportEmail({
    record,
    pdf,
    sessionId: options.sessionId,
    reportUrl: options.reportUrl,
  });
  rememberOrder({
    sessionId: options.sessionId,
    auditId: record.id,
    at: new Date().toISOString(),
    input: record.input,
    variant: options.variant,
    utm: options.utm,
    spy: options.spy || alreadySpy,
  });
  recordEvent({
    name: "purchase_completed",
    variant: options.variant,
    category: record.input.category,
    utm: options.utm,
    auditId: record.id,
  });
  if (options.spy) {
    recordEvent({
      name: "spy_purchased",
      variant: options.variant,
      category: record.input.category,
      utm: options.utm,
      auditId: record.id,
    });
  }
  return { record, email };
}
