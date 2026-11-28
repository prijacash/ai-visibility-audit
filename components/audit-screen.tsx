"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { FreeResult, ReportView } from "@/components/audit-views";
import { Frame } from "@/components/shell";
import { loadAudit, saveAudit } from "@/components/storage";
import type { PublicAudit } from "@/lib/types";

export function AuditScreen({ view }: { view: "free" | "report" }) {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "missing" }
    | { status: "ready"; audit: PublicAudit; serverMiss: boolean }
  >({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const local = loadAudit(id);
    void fetch(`/api/audits/${id}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("missing");
        const data = (await response.json()) as { audit: PublicAudit };
        const merged = mergeAudit(data.audit, local);
        saveAudit(merged);
        if (!cancelled) setState({ status: "ready", audit: merged, serverMiss: false });
      })
      .catch(() => {
        if (cancelled) return;
        if (local) setState({ status: "ready", audit: local, serverMiss: true });
        else setState({ status: "missing" });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.status === "loading") {
    return (
      <Frame>
        <p className="px-4 py-16 text-center">Loading the audit…</p>
      </Frame>
    );
  }
  if (state.status === "missing") {
    return (
      <Frame>
        <div className="mx-auto max-w-xl px-4 py-16">
          <h1 className="display text-3xl">This audit is not on this device</h1>
          <p className="mt-3 text-muted">
            Demo storage lives with the server instance and in this browser. Run the audit again from the home page.
          </p>
          <Link href="/" className="mt-6 inline-block rounded-full bg-teal px-4 py-2 text-sm font-semibold text-cream">
            Start over
          </Link>
        </div>
      </Frame>
    );
  }

  const mode = state.audit.free.mode;
  if (view === "report") {
    if (!state.audit.paid || !state.audit.report) {
      return (
        <Frame mode={mode}>
          <div className="mx-auto max-w-xl px-4 py-16">
            <h1 className="display text-3xl">The full report is still locked</h1>
            <p className="mt-3 text-muted">The free score is ready. The PDF is available after checkout.</p>
            <Link href={`/audit/${state.audit.id}`} className="mt-6 inline-block text-teal underline">
              Back to the free score
            </Link>
          </div>
        </Frame>
      );
    }
    return (
      <Frame mode={mode}>
        <ReportView audit={state.audit} />
      </Frame>
    );
  }

  return (
    <Frame mode={mode}>
      <FreeResult audit={state.audit} serverMiss={state.serverMiss} />
    </Frame>
  );
}

function mergeAudit(remote: PublicAudit, local: PublicAudit | null): PublicAudit {
  if (!local) return remote;
  if (remote.paid && remote.report) return remote;
  if (local.paid && local.report) return { ...remote, ...local, free: remote.free };
  return remote;
}
