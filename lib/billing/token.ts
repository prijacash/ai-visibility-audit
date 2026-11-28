import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Unlock token for simulated checkout. Production deploys that take real
 * test payments should set AUDIT_SIGNING_SECRET. The fallback is only for
 * the keyless demo, where the report is fictional anyway.
 */
const DEMO_FALLBACK = "demo-only-signing-secret";

function secret(): string {
  return process.env.AUDIT_SIGNING_SECRET?.trim() || DEMO_FALLBACK;
}

export function signAudit(id: string): string {
  return createHmac("sha256", secret()).update(id).digest("base64url");
}

export function verifyAuditToken(id: string, token: string | undefined): boolean {
  if (!token) return false;
  const expected = signAudit(id);
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
