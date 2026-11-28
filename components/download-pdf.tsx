"use client";

import { useState } from "react";
import type { AuditInput } from "@/lib/types";

export function DownloadPdf({
  id,
  input,
  token,
  sessionId,
}: {
  id: string;
  input: AuditInput;
  token?: string;
  sessionId?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/report/${id}/pdf`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input, token, sessionId }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(payload?.error ?? "The PDF could not be built.");
        setPending(false);
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "ai-visibility-audit.pdf";
      link.click();
      URL.revokeObjectURL(url);
      setPending(false);
    } catch {
      setError("The PDF could not be built.");
      setPending(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={download}
        disabled={pending}
        className="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-deep disabled:opacity-70"
      >
        {pending ? "Preparing PDF…" : "Download PDF"}
      </button>
      {error ? <p className="mt-2 text-sm text-alert">{error}</p> : null}
    </div>
  );
}
