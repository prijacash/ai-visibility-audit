import { formatPrice } from "@/lib/pricing";
import { getConfig } from "@/lib/config";
import type { FullReport } from "@/lib/types";

export type EmailResult = {
  status: "preview" | "sent" | "error";
  detail: string;
  subject: string;
  preview: string;
};

export async function sendReportEmail(report: FullReport, pdf: Uint8Array): Promise<EmailResult> {
  const config = getConfig();
  const subject = report.sample
    ? `Sample AI visibility report for ${report.business.name}`
    : `AI visibility report for ${report.business.name}`;
  const text = [
    `${report.business.name} scored ${report.score.overall} out of 100.`,
    report.sample ? "This report is sample data, not a live assistant query." : "",
    report.narrative,
    "",
    "The PDF is attached.",
    `Price point recorded for this visitor: ${formatPrice(report.price.cents)}.`,
  ]
    .filter(Boolean)
    .join("\n");
  const html = `<p><strong>${escapeHtml(report.business.name)}</strong> scored <strong>${report.score.overall}</strong> out of 100.</p>
${report.sample ? "<p>This report is sample data, not a live assistant query.</p>" : ""}
<p>${escapeHtml(report.narrative)}</p>
<p>The PDF is attached.</p>`;

  if (config.emailProvider === "console" || !config.resendKey) {
    console.info(
      `[email:preview] To ${report.business.email} — ${subject} — PDF ${pdf.byteLength} bytes. Not sent (no Resend key).`,
    );
    return {
      status: "preview",
      detail: "Logged on the server. Add RESEND_API_KEY and EMAIL_FROM to send it.",
      subject,
      preview: text,
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
      headers: {
        authorization: `Bearer ${config.resendKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: config.emailFrom,
        to: [report.business.email],
        subject,
        html,
        text,
        attachments: [
          {
            filename: `ai-visibility-${slug(report.business.name)}.pdf`,
            content: Buffer.from(pdf).toString("base64"),
          },
        ],
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      return {
        status: "error",
        detail: `Resend returned ${response.status}. ${detail.slice(0, 240)}`,
        subject,
        preview: text,
      };
    }
    return { status: "sent", detail: "Sent with Resend.", subject, preview: text };
  } catch (error) {
    return {
      status: "error",
      detail: error instanceof Error ? error.message : "Email failed.",
      subject,
      preview: text,
    };
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";
}
