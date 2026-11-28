import { z } from "zod";

import { parseVariant } from "@/lib/pricing";

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const optionalText = z.string().trim().max(120).optional();

export const auditRequestSchema = z.object({
  name: z.string().trim().min(2, "Enter the business name.").max(120),
  city: z.string().trim().min(2, "Enter a city or area.").max(120),
  category: z.string().trim().min(2, "Enter a category, such as HVAC or dentist.").max(80),
  website: z
    .string()
    .trim()
    .max(300)
    .refine(isHttpUrl, "Enter a website that starts with http:// or https://."),
  email: z.string().trim().min(3).max(200).email("Enter a valid email for the report."),
  googleBusinessUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isHttpUrl, "Google Business link must start with http:// or https://.")
    .optional(),
  yelpUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isHttpUrl, "Yelp link must start with http:// or https://.")
    .optional(),
  fixtureId: z.string().trim().max(40).optional(),
  variant: z.enum(["a", "b"]).optional(),
  utmSource: optionalText,
  utmMedium: optionalText,
  utmCampaign: optionalText,
});

export type AuditRequestInput = z.infer<typeof auditRequestSchema>;

export function emptyStringsToUndefined(body: unknown): unknown {
  if (!body || typeof body !== "object") return body;
  const record = { ...(body as Record<string, unknown>) };
  for (const key of [
    "googleBusinessUrl",
    "yelpUrl",
    "fixtureId",
    "utmSource",
    "utmMedium",
    "utmCampaign",
    "variant",
  ]) {
    if (typeof record[key] === "string" && record[key].trim() === "") {
      delete record[key];
    }
  }
  return record;
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export function readVariantCookie(header: string | null): "a" | "b" | null {
  if (!header) return null;
  const match = header.match(/(?:^|;\s*)ava_variant=(a|b)(?:;|$)/);
  return parseVariant(match?.[1]);
}
