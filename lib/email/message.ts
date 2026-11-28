import { getEmailMode, readEnv } from "@/lib/config";
import { fetchJson } from "@/lib/http";
import type { AuditRecord, EmailPreview } from "@/lib/types";

export type { EmailPreview };

export type EmailDelivery = EmailPreview & {
  status: "preview" | "sent" | "already-sent";
  providerId?: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderReportEmail(record: AuditRecord, reportUrl?: string): EmailPreview {
  const subject = `Your AI Visibility Audit for ${record.input.businessName}`;
  const top = record.fixes.slice(0, 3);
  const sample =
    record.dataLabel === "live"
      ? ""
      : "This message uses sample data. It was not produced from live AI engines.";
  const text = [
    `AI Visibility Score: ${record.score.overall}/100`,
    record.verdict,
    "",
    ...top.map((fix, index) => `${index + 1}. ${fix.title}\n${fix.action}`),
    "",
    reportUrl ? `Open the report: ${reportUrl}` : "",
    "The PDF report is attached.",
    sample,
  ]
    .filter(Boolean)
    .join("\n");

  const fixes = top
    .map(
      (fix) =>
        `<li><strong>${escapeHtml(fix.title)}</strong><br />${escapeHtml(fix.action)}</li>`,
    )
    .join("");
  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f4f7fb;font-family:Georgia,serif;color:#0b1f3a;">
    <div style="max-width:560px;margin:0 auto;padding:28px 20px;">
      <p style="font-family:Arial,sans-serif;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#0c8a68;">AI Visibility Audit</p>
      <h1 style="font-size:28px;line-height:1.2;margin:8px 0;">${escapeHtml(record.input.businessName)}</h1>
      <p style="font-family:Arial,sans-serif;font-size:42px;font-weight:700;color:#0c8a68;margin:12px 0;">${record.score.overall}</p>
      <p style="font-size:16px;line-height:1.5;">${escapeHtml(record.verdict)}</p>
      <ol style="font-family:Arial,sans-serif;font-size:15px;line-height:1.45;padding-left:18px;">${fixes}</ol>
      ${
        reportUrl
          ? `<p style="font-family:Arial,sans-serif;"><a href="${escapeHtml(reportUrl)}" style="color:#0b1f3a;">Open the full report</a></p>`
          : ""
      }
      <p style="font-family:Arial,sans-serif;font-size:13px;color:#5c6b82;">${escapeHtml(sample)} The PDF is attached.</p>
    </div>
  </body>
</html>`;

  return {
    to: record.input.email,
    from: readEnv("EMAIL_FROM") ?? "AI Visibility Audit <reports@example.com>",
    subject,
    text,
    html,
  };
}

export async function deliverReportEmail(options: {
  record: AuditRecord;
  pdf: Uint8Array;
  sessionId: string;
  reportUrl?: string;
}): Promise<EmailDelivery> {
  const preview = renderReportEmail(options.record, options.reportUrl);
  if (getEmailMode() !== "resend") {
    console.info(
      `[email preview] To ${preview.to} | ${preview.subject} | session ${options.sessionId} | ${options.pdf.byteLength} byte PDF`,
    );
    return { ...preview, status: "preview" };
  }

  const payload = await fetchJson("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${readEnv("RESEND_API_KEY")}`,
      "content-type": "application/json",
      "idempotency-key": `audit-${options.sessionId}`,
    },
    body: JSON.stringify({
      from: preview.from,
      to: [preview.to],
      subject: preview.subject,
      html: preview.html,
      text: preview.text,
      attachments: [
        {
          filename: "ai-visibility-audit.pdf",
          content: Buffer.from(options.pdf).toString("base64"),
        },
      ],
    }),
  });
  const providerId =
    payload && typeof payload === "object" && typeof (payload as { id?: unknown }).id === "string"
      ? (payload as { id: string }).id
      : undefined;
  return { ...preview, status: "sent", providerId };
}
