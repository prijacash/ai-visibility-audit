import { digits, mentionsBusiness } from "@/lib/text";
import type { WebsiteCheck } from "@/lib/types";

export type NapExpectation = {
  businessName: string;
  phone?: string;
  address?: string;
};

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function jsonLdBlocks(html: string): unknown[] {
  const blocks: unknown[] = [];
  const pattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(pattern)) {
    try {
      blocks.push(JSON.parse(match[1]));
    } catch {
      blocks.push(null);
    }
  }
  return blocks;
}

function collectTypes(value: unknown, found: Set<string>): void {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) collectTypes(item, found);
    return;
  }
  const record = value as Record<string, unknown>;
  const type = record["@type"];
  const types = Array.isArray(type) ? type : type ? [type] : [];
  for (const entry of types) {
    if (typeof entry === "string") found.add(entry);
  }
  if (Array.isArray(record["@graph"])) collectTypes(record["@graph"], found);
}

const LOCAL_TYPES = new Set([
  "LocalBusiness",
  "HVACBusiness",
  "Dentist",
  "Attorney",
  "LegalService",
  "HomeAndConstructionBusiness",
  "ProfessionalService",
  "MedicalBusiness",
  "Physician",
  "Plumber",
  "Electrician",
  "RoofingContractor",
  "GeneralContractor",
  "Store",
  "Restaurant",
]);

function phonesIn(html: string): string[] {
  const formatted = html.match(/\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/g) ?? [];
  const compact = html.match(/tel:\+?1?(\d{10})\b/gi) ?? [];
  return [...formatted, ...compact]
    .map((match) => digits(match))
    .filter((value) => value.length >= 10);
}

export function auditHtml(html: string, expected: NapExpectation): WebsiteCheck[] {
  const text = visibleText(html);
  const types = new Set<string>();
  for (const block of jsonLdBlocks(html)) collectTypes(block, types);

  const hasFaqSchema = types.has("FAQPage");
  const hasFaqCopy =
    /frequently asked questions/i.test(text) ||
    (html.match(/<details\b/gi) ?? []).length >= 2 ||
    hasFaqSchema;
  const hasLocalSchema = [...types].some((type) => LOCAL_TYPES.has(type));
  const hasContact =
    /href=["'][^"']*(mailto:|tel:|\/contact)/i.test(html) ||
    /<(?:a|button)\b[^>]*>[^<]*(contact us|call us)[^<]*</i.test(html);
  const hasBooking =
    /href=["'][^"']*(book|schedul|appointment|calendly)/i.test(html) ||
    /<(?:a|button)\b[^>]*>[^<]*(book|schedule|appointment)[^<]*</i.test(html);

  const nameFound = mentionsBusiness(text, expected.businessName);
  const foundPhones = phonesIn(html);
  const expectedDigits = expected.phone ? digits(expected.phone) : "";
  const phoneOk = expectedDigits
    ? foundPhones.some((phone) => phone.endsWith(expectedDigits.slice(-10)))
    : foundPhones.length > 0;
  const addressOk = expected.address
    ? expected.address
        .split(/[,\s]+/)
        .filter((part) => /\d/.test(part) || part.length > 3)
        .slice(0, 2)
        .every((part) => text.toLowerCase().includes(part.toLowerCase()))
    : true;
  const napPassed = nameFound && phoneOk && addressOk;

  let napDetail = "Name and a phone number are both on the page.";
  if (!nameFound) napDetail = `The page text does not include “${expected.businessName}”.`;
  else if (!phoneOk && expected.phone) {
    napDetail = `The page does not show the expected phone ${expected.phone}.`;
  } else if (!phoneOk) napDetail = "No phone number was found in the page text.";
  else if (!addressOk) napDetail = "The expected street or city was not found next to the business name.";

  return [
    {
      id: "faq",
      label: "FAQ content",
      passed: hasFaqCopy,
      detail: hasFaqCopy
        ? "The page has an FAQ, a details accordion, or FAQPage schema."
        : "No FAQ heading, accordion, or FAQPage schema was found.",
    },
    {
      id: "schema_local",
      label: "LocalBusiness schema",
      passed: hasLocalSchema,
      detail: hasLocalSchema
        ? `JSON-LD includes ${[...types].filter((type) => LOCAL_TYPES.has(type)).join(", ")}.`
        : "No LocalBusiness (or a known subtype) was found in JSON-LD.",
    },
    {
      id: "schema_faq",
      label: "FAQPage schema",
      passed: hasFaqSchema,
      detail: hasFaqSchema
        ? "FAQPage is present in JSON-LD."
        : "FAQPage JSON-LD was not found.",
    },
    {
      id: "nap",
      label: "Name, address, and phone",
      passed: napPassed,
      detail: napDetail,
    },
    {
      id: "contact",
      label: "Contact path",
      passed: hasContact,
      detail: hasContact
        ? "A contact, email, or phone link is present."
        : "No contact, mailto, or tel link was found.",
    },
    {
      id: "booking",
      label: "Booking path",
      passed: hasBooking,
      detail: hasBooking
        ? "A booking or scheduling link is present."
        : "No book, schedule, or appointment action was found.",
    },
  ];
}
