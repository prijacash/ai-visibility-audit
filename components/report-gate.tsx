"use client";

import { useEffect, useState } from "react";
import { ReportView } from "@/components/report-view";
import { loadOffer } from "@/lib/client-storage";
import type { AuditRecord, EmailPreview } from "@/lib/types";

export function ReportGate({
  id,
  token,
  sessionId,
}: {
  id: string;
  token?: string;
  sessionId?: string;
}) {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "ready"; record: AuditRecord; email: EmailPreview | null; emailMode: "resend" | "preview" }
    | { status: "error"; message: string }
  >({ status: "loading" });

  useEffect(() => {
    const offer = loadOffer(id);
    const controller = new AbortController();
    async function run() {
      if (sessionId?.startsWith("cs_")) {
        const confirmed = await fetch("/api/checkout/confirm", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId }),
          signal: controller.signal,
        });
        if (!confirmed.ok) {
          const payload = (await confirmed.json().catch(() => null)) as { error?: string } | null;
          setState({ status: "error", message: payload?.error ?? "Payment could not be confirmed." });
          return;
        }
      }
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id,
          token,
          sessionId,
          input: offer?.input,
          variant: offer?.variant,
          utm: offer?.utm,
        }),
        signal: controller.signal,
      });
      const payload = (await response.json()) as {
        record?: AuditRecord;
        email?: EmailPreview | null;
        emailMode?: "resend" | "preview";
        error?: string;
      };
      if (!response.ok || !payload.record) {
        setState({ status: "error", message: payload.error ?? "The report is not available." });
        return;
      }
      setState({
        status: "ready",
        record: payload.record,
        email: payload.email ?? null,
        emailMode: payload.emailMode ?? "preview",
      });
    }
    run().catch(() => {
      if (!controller.signal.aborted) {
        setState({ status: "error", message: "The report could not be loaded." });
      }
    });
    return () => controller.abort();
  }, [id, sessionId, token]);

  if (state.status === "loading") {
    return <p className="mx-auto max-w-3xl px-4 py-16 text-muted">Building the full report…</p>;
  }
  if (state.status === "error") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="display text-3xl text-navy">Report locked</h1>
        <p className="mt-3 text-muted">{state.message}</p>
      </div>
    );
  }
  return (
    <ReportView
      record={state.record}
      email={state.email}
      emailMode={state.emailMode}
      token={token}
      sessionId={sessionId}
    />
  );
}
