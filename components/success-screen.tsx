"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { ReportView } from "@/components/audit-views";
import { Frame } from "@/components/shell";
import { saveAudit } from "@/components/storage";
import type { PublicAudit } from "@/lib/types";

export function SuccessScreen() {
  const [state, setState] = useState<{ status: "loading" | "error" | "ready"; audit?: PublicAudit; error?: string }>({
    status: "loading",
  });

  useEffect(() => {
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (!sessionId) {
      queueMicrotask(() => {
        setState({ status: "error", error: "Stripe did not return a checkout session." });
      });
      return;
    }
    void fetch(`/api/reports/session?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        const data = (await response.json()) as { audit?: PublicAudit; error?: string };
        if (!response.ok || !data.audit) throw new Error(data.error ?? "Payment could not be confirmed.");
        saveAudit(data.audit);
        setState({ status: "ready", audit: data.audit });
      })
      .catch((reason: unknown) => {
        setState({ status: "error", error: reason instanceof Error ? reason.message : "Payment could not be confirmed." });
      });
  }, []);

  if (state.status === "loading") {
    return (
      <Frame>
        <p className="px-4 py-16 text-center">Confirming the test payment and writing the report…</p>
      </Frame>
    );
  }
  if (state.status === "error" || !state.audit) {
    return (
      <Frame>
        <div className="mx-auto max-w-xl px-4 py-16">
          <h1 className="display text-3xl">The report is not ready</h1>
          <p className="mt-3">{state.error}</p>
          <Link href="/" className="mt-6 inline-block text-teal underline">
            Back home
          </Link>
        </div>
      </Frame>
    );
  }
  return (
    <Frame mode={state.audit.free.mode}>
      <ReportView audit={state.audit} />
    </Frame>
  );
}
