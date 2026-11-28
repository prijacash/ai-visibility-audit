import { mkdirSync, readFileSync, appendFileSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import type { AnalyticsEvent, PublicAudit, StoredAudit } from "@/lib/types";
import { isAuditId } from "@/lib/ids";

const audits = new Map<string, StoredAudit>();
const events: AnalyticsEvent[] = [];
let directory: string | null = null;

function dataDirectory(): string {
  if (directory) return directory;
  const preferred = path.join(process.cwd(), "data");
  try {
    mkdirSync(preferred, { recursive: true });
    const probe = path.join(preferred, ".write-probe");
    writeFileSync(probe, "ok");
    directory = preferred;
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), "ai-visibility-audit");
    mkdirSync(fallback, { recursive: true });
    directory = fallback;
    return fallback;
  }
}

function auditPath(id: string): string {
  return path.join(dataDirectory(), "audits", `${id}.json`);
}

export async function writeAudit(audit: StoredAudit): Promise<void> {
  audits.set(audit.id, audit);
  try {
    const folder = path.join(dataDirectory(), "audits");
    mkdirSync(folder, { recursive: true });
    writeFileSync(auditPath(audit.id), JSON.stringify(audit));
  } catch {
    // The in-memory copy still serves this process. Vercel instances do not share disks.
  }
}

export async function readAudit(id: string): Promise<StoredAudit | null> {
  if (!isAuditId(id)) return null;
  const cached = audits.get(id);
  if (cached) return cached;
  try {
    const file = auditPath(id);
    if (!existsSync(file)) return null;
    const parsed = JSON.parse(readFileSync(file, "utf8")) as StoredAudit;
    audits.set(id, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function toPublic(audit: StoredAudit): PublicAudit {
  return {
    id: audit.id,
    input: audit.input,
    free: audit.free,
    paid: audit.paid,
    report: audit.paid ? (audit.report ?? null) : null,
    emailStatus: audit.emailStatus ?? null,
    emailDetail: audit.emailDetail ?? null,
    emailSubject: audit.emailSubject ?? null,
    emailPreview: audit.emailPreview ?? null,
  };
}

export async function appendEvent(event: AnalyticsEvent): Promise<void> {
  if (
    event.auditId &&
    (event.type === "free_audit_completed" ||
      event.type === "paid_conversion" ||
      event.type === "checkout_started")
  ) {
    const existing = await readEvents();
    if (existing.some((item) => item.type === event.type && item.auditId === event.auditId)) return;
  }
  events.push(event);
  try {
    appendFileSync(path.join(dataDirectory(), "events.jsonl"), `${JSON.stringify(event)}\n`);
  } catch {
    // Kept in memory for this process.
  }
}

export async function readEvents(): Promise<AnalyticsEvent[]> {
  const fromDisk: AnalyticsEvent[] = [];
  try {
    const file = path.join(dataDirectory(), "events.jsonl");
    if (existsSync(file)) {
      const lines = readFileSync(file, "utf8").trim().split("\n").slice(-5000);
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          fromDisk.push(JSON.parse(line) as AnalyticsEvent);
        } catch {
          // Skip a torn line.
        }
      }
    }
  } catch {
    // Fall through to memory.
  }
  const seen = new Set(fromDisk.map((event) => event.id));
  return [...fromDisk, ...events.filter((event) => !seen.has(event.id))];
}
