import type { PublicAudit } from "@/lib/types";

const keyFor = (id: string) => `ava-audit:${id}`;

export function saveAudit(audit: PublicAudit) {
  try {
    localStorage.setItem(keyFor(audit.id), JSON.stringify(audit));
  } catch {
    // Private mode can refuse storage. The server copy still works on this instance.
  }
}

export function loadAudit(id: string): PublicAudit | null {
  try {
    const raw = localStorage.getItem(keyFor(id));
    if (!raw) return null;
    return JSON.parse(raw) as PublicAudit;
  } catch {
    return null;
  }
}
