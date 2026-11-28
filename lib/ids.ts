import { createHash } from "node:crypto";
import { DEMO_PROFILES, profileById, type DemoProfile } from "@/lib/demo/catalog";
import { normalizeName } from "@/lib/text";
import type { AuditInput } from "@/lib/types";

export function matchProfile(input: Pick<AuditInput, "businessName" | "sampleId">): DemoProfile | undefined {
  if (input.sampleId) {
    const byId = profileById(input.sampleId);
    if (byId && normalizeName(byId.input.businessName) === normalizeName(input.businessName)) {
      return byId;
    }
  }
  return DEMO_PROFILES.find(
    (profile) => normalizeName(profile.input.businessName) === normalizeName(input.businessName),
  );
}

export function auditIdFor(input: AuditInput): string {
  const profile = matchProfile(input);
  if (profile) return profile.id;
  const digest = createHash("sha256")
    .update(
      [
        normalizeName(input.businessName),
        normalizeName(input.city),
        normalizeName(input.category),
        input.websiteUrl.trim().toLowerCase(),
      ].join("|"),
    )
    .digest("hex")
    .slice(0, 12);
  return `aud_${digest}`;
}
