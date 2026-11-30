import { z } from "zod";
import type { AuditInput, PriceVariant, Utm } from "@/lib/types";

function emptyToUndefined(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

const optionalWebsite = z.preprocess(emptyToUndefined, z.string().trim().optional()).transform((value, ctx) => {
  if (!value) return "";
  const withProtocol = value.includes("://") ? value : `https://${value}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      ctx.addIssue({ code: "custom", message: "Enter a website such as yourbusiness.com." });
      return z.NEVER;
    }
    return url.toString();
  } catch {
    ctx.addIssue({ code: "custom", message: "Enter a website such as yourbusiness.com." });
    return z.NEVER;
  }
});

const optionalEmail = z.preprocess(emptyToUndefined, z.string().trim().optional()).transform((value, ctx) => {
  if (!value) return "";
  const parsed = z.email().max(120).safeParse(value);
  if (!parsed.success) {
    ctx.addIssue({ code: "custom", message: "Enter a valid email." });
    return z.NEVER;
  }
  return parsed.data;
});

const httpUrl = z.string().trim().refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}, "Enter a full http or https URL.");

const utmSchema = z
  .object({
    source: z.string().trim().max(120).optional(),
    medium: z.string().trim().max(120).optional(),
    campaign: z.string().trim().max(120).optional(),
    content: z.string().trim().max(120).optional(),
    term: z.string().trim().max(120).optional(),
  })
  .partial()
  .optional();

export const auditRequestSchema = z.object({
  businessName: z.string().trim().min(2, "Enter the business name.").max(80, "That name is too long."),
  city: z.string().trim().min(2, "Enter a city or area.").max(80, "That city is too long."),
  category: z.string().trim().min(2, "Enter a category.").max(60, "That category is too long."),
  websiteUrl: optionalWebsite,
  email: optionalEmail,
  googleBusinessUrl: z.preprocess(emptyToUndefined, httpUrl.optional()),
  yelpUrl: z.preprocess(emptyToUndefined, httpUrl.optional()),
  sampleId: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
  address: z.preprocess(emptyToUndefined, z.string().trim().max(180).optional()),
  placeId: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
  variant: z.enum(["a", "b"]).optional(),
  utm: utmSchema,
});

export type AuditRequest = z.infer<typeof auditRequestSchema>;

export function toAuditInput(request: AuditRequest): AuditInput {
  return {
    businessName: request.businessName,
    city: request.city,
    category: request.category,
    websiteUrl: request.websiteUrl,
    email: request.email,
    googleBusinessUrl: request.googleBusinessUrl,
    yelpUrl: request.yelpUrl,
    sampleId: request.sampleId,
    address: request.address,
    placeId: request.placeId,
  };
}

export function variantOf(value: unknown): PriceVariant {
  return value === "b" ? "b" : "a";
}

export function utmOf(value: AuditRequest["utm"]): Utm {
  return {
    source: value?.source,
    medium: value?.medium,
    campaign: value?.campaign,
    content: value?.content,
    term: value?.term,
  };
}

const inputSchema = z.object({
  businessName: z.string().trim().min(2, "Enter the business name.").max(80),
  city: z.string().trim().min(2, "Enter a city or area.").max(80),
  category: z.string().trim().min(2, "Enter a category.").max(60),
  websiteUrl: optionalWebsite,
  email: z.email("Enter a valid email.").max(120),
  googleBusinessUrl: z.preprocess(emptyToUndefined, httpUrl.optional()),
  yelpUrl: z.preprocess(emptyToUndefined, httpUrl.optional()),
  sampleId: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
  address: z.preprocess(emptyToUndefined, z.string().trim().max(180).optional()),
  placeId: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
});

export const checkoutSchema = z.object({
  input: inputSchema,
  variant: z.enum(["a", "b"]),
  utm: utmSchema,
  spy: z.boolean().optional(),
});

export const reportAccessSchema = z.object({
  id: z.string().trim().min(3).max(80).optional(),
  input: inputSchema.optional(),
  token: z.string().max(200).optional(),
  sessionId: z.string().max(200).optional(),
  variant: z.enum(["a", "b"]).optional(),
  utm: utmSchema,
});

export const analyticsSchema = z.object({
  name: z.enum(["variant_assigned", "free_audit_completed", "checkout_started", "purchase_completed", "spy_purchased"]),
  variant: z.enum(["a", "b"]).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  utm: utmSchema,
  auditId: z.string().trim().max(80).optional(),
});
