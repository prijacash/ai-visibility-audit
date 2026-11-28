import { randomBytes, randomUUID } from "node:crypto";

export function newAuditId(): string {
  return `aud_${randomBytes(9).toString("hex")}`;
}

export function isAuditId(value: string): boolean {
  return /^aud_[a-f0-9]{18}$/.test(value);
}

export function newEventId(): string {
  return `evt_${randomUUID()}`;
}
