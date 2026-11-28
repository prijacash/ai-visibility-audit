import Link from "next/link";
import { ReportGate } from "@/components/report-gate";
import { ReportView } from "@/components/report-view";
import { runAudit } from "@/lib/agent/run";
import { authorizeReport } from "@/lib/billing/access";
import { fulfillOrder } from "@/lib/billing/fulfill";
import { getEmailMode } from "@/lib/config";
import { renderReportEmail } from "@/lib/email/message";
import { headers } from "next/headers";
import { verifyAuditToken } from "@/lib/billing/token";
import { findOrder } from "@/lib/store/orders";

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string; session_id?: string; spy?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const token = query.token;
  const sessionId = query.session_id;

  if (!token && !sessionId) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="display text-3xl text-navy">The full report is locked</h1>
        <p className="mt-3 text-muted">Finish checkout to open the prompt detail, website audit, and PDF.</p>
        <Link href={`/audit/${id}`} className="mt-6 inline-block font-semibold text-teal">
          Back to the free score
        </Link>
      </main>
    );
  }

  const access = await authorizeReport({ id, token, sessionId });
  if (!access.ok) {
    return (
      <main>
        <ReportGate id={id} token={token} sessionId={sessionId} />
      </main>
    );
  }

  if (access.sessionId?.startsWith("cs_")) {
    const headerStore = await headers();
    const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
    const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host") ?? "localhost:3000";
    const proto = headerStore.get("x-forwarded-proto") ?? "http";
    const origin = configured || `${proto}://${host}`;
    await fulfillOrder({
      input: access.input,
      variant: access.variant,
      sessionId: access.sessionId,
      utm: access.utm,
      reportUrl: `${origin}/report/${id}`,
    });
  }

  const record = await runAudit(access.input, "full");
  const emailMode = getEmailMode();
  const email = emailMode === "preview" ? renderReportEmail(record) : null;

  return (
    <main>
      <ReportView
        record={record}
        email={email}
        emailMode={emailMode}
        token={token}
        sessionId={sessionId}
        spyUnlocked={verifyAuditToken(`${id}:spy`, query.spy) || Boolean(sessionId && findOrder(sessionId)?.spy)}
      />
    </main>
  );
}
