import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { AuditInput, PriceVariant, Utm } from "@/lib/types";

export type SavedOrder = {
  sessionId: string;
  auditId: string;
  at: string;
  input: AuditInput;
  variant: PriceVariant;
  utm?: Utm;
  spy?: boolean;
};

const memory = new Map<string, SavedOrder>();

function directory(): string | null {
  const dir = process.env.AUDIT_DATA_DIR?.trim() || "/tmp/ai-visibility-audit";
  try {
    mkdirSync(dir, { recursive: true });
    return dir;
  } catch {
    return null;
  }
}

function fileFor(sessionId: string, dir: string): string {
  const safe = sessionId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80);
  return join(dir, `order-${safe}.json`);
}

/**
 * Process memory plus a best-effort file under /tmp. Serverless instances
 * do not share this store. Email sending also uses a Resend idempotency key.
 * TODO: replace with a database before relying on this for real orders.
 */
function auditKey(auditId: string): string {
  return `audit:${auditId}`;
}

export function rememberOrder(order: SavedOrder): void {
  memory.set(order.sessionId, order);
  memory.set(auditKey(order.auditId), order);
  const dir = directory();
  if (!dir) return;
  try {
    writeFileSync(fileFor(order.sessionId, dir), JSON.stringify(order));
  } catch {
    // The preview still renders if the disk is not writable.
  }
}

export function findOrder(sessionId: string): SavedOrder | null {
  const cached = memory.get(sessionId);
  if (cached) return cached;
  const dir = directory();
  if (!dir) return null;
  const path = fileFor(sessionId, dir);
  if (!existsSync(path)) return null;
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as SavedOrder;
    if (!parsed.sessionId || !parsed.auditId || !parsed.input) return null;
    memory.set(sessionId, parsed);
    memory.set(auditKey(parsed.auditId), parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function findLatestOrder(auditId: string): SavedOrder | null {
  return memory.get(auditKey(auditId)) ?? null;
}
