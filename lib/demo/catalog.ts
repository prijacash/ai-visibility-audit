import type { AnswerGrid } from "@/lib/demo/answers";
import type { AuditInput, ListingProfile, WebsiteAudit, WebsiteCheck } from "@/lib/types";

export type DemoProfile = {
  id: string;
  input: AuditInput;
  phone: string;
  address: string;
  competitors: { name: string; blurb: string }[];
  businessBlurb: string;
  grid: AnswerGrid;
  citations: Partial<Record<string, string[]>>;
  website: WebsiteAudit;
  listings: ListingProfile[];
};

function checks(partial: Partial<Record<WebsiteCheck["id"], { passed: boolean; detail: string }>>): WebsiteCheck[] {
  const labels: Record<WebsiteCheck["id"], string> = {
    faq: "FAQ content",
    schema_local: "LocalBusiness schema",
    schema_faq: "FAQPage schema",
    nap: "Name, address, and phone",
    contact: "Contact path",
    booking: "Booking path",
    title: "Title tag",
    meta_description: "Meta description",
    h1: "H1",
    service_city: "Service and city on the page",
    service_pages: "Dedicated service links",
    https: "HTTPS",
    custom_domain: "Custom domain",
    viewport: "Mobile viewport",
  };
  return (Object.keys(labels) as WebsiteCheck["id"][]).map((id) => ({
    id,
    label: labels[id],
    passed: partial[id]?.passed ?? false,
    detail: partial[id]?.detail ?? "Not included in this prepared sample.",
  }));
}

const harborGrid: AnswerGrid = {
  best: { chatgpt: "omit", perplexity: 4, gemini: "omit", google_aio: "omit", grok: 5 },
  hire: { chatgpt: "omit", perplexity: "omit", gemini: "omit", google_aio: "omit", grok: "omit" },
  top: { chatgpt: 4, perplexity: 3, gemini: "omit", google_aio: "omit", grok: "omit" },
  emergency: { chatgpt: "omit", perplexity: "omit", gemini: "omit", google_aio: "omit", grok: "omit" },
  brand: { chatgpt: 1, perplexity: 1, gemini: 1, google_aio: 1, grok: 1 },
};

const mesaGrid: AnswerGrid = {
  best: { chatgpt: 1, perplexity: 1, gemini: 2, google_aio: 1, grok: 2 },
  hire: { chatgpt: 2, perplexity: 1, gemini: 1, google_aio: 2, grok: 3 },
  top: { chatgpt: 1, perplexity: 1, gemini: 1, google_aio: 1, grok: 2 },
  emergency: { chatgpt: "omit", perplexity: 1, gemini: 2, google_aio: "omit", grok: "omit" },
  brand: { chatgpt: 1, perplexity: 1, gemini: 1, google_aio: 1, grok: 1 },
};

const northlineGrid: AnswerGrid = {
  best: { chatgpt: 3, perplexity: 2, gemini: 1, google_aio: 2, grok: "omit" },
  hire: { chatgpt: "omit", perplexity: "omit", gemini: 3, google_aio: "omit", grok: "omit" },
  top: { chatgpt: 2, perplexity: 4, gemini: 2, google_aio: 4, grok: "omit" },
  emergency: { chatgpt: "omit", perplexity: 5, gemini: 3, google_aio: "omit", grok: "omit" },
  brand: { chatgpt: 1, perplexity: 1, gemini: 1, google_aio: 1, grok: 1 },
};

export const DEMO_PROFILES: DemoProfile[] = [
  {
    id: "harbor-pine-hvac",
    input: {
      businessName: "Harbor & Pine HVAC",
      city: "Irvine, CA",
      category: "HVAC",
      websiteUrl: "https://harborpinehvac.example",
      email: "owner@harborpinehvac.example",
      googleBusinessUrl: "https://maps.google.com/?cid=1000000000000000001",
      yelpUrl: "https://www.yelp.com/biz/harbor-and-pine-hvac-irvine-example",
      sampleId: "harbor-pine-hvac",
    },
    phone: "(555) 010-0142",
    address: "100 Demo Harbor Way, Irvine, CA 92612",
    businessBlurb: "smaller residential crew, with little citation footprint beyond its own site.",
    competitors: [
      { name: "CoolBreeze Air", blurb: "same-day AC repair and the longest review trail in this sample." },
      { name: "Irvine Comfort Co", blurb: "maintenance plans and replacement quotes." },
      { name: "Pacific West Heating", blurb: "stronger on furnaces than on cooling." },
      { name: "Summit Air Group", blurb: "leans commercial, with thin residential detail." },
    ],
    grid: harborGrid,
    citations: {
      best: [
        "https://www.yelp.com/search?find_desc=HVAC&find_loc=Irvine",
        "https://www.bbb.org/us/ca/irvine",
        "https://irvine-home.example/best-hvac",
      ],
    },
    website: {
      source: "demo",
      url: "https://harborpinehvac.example",
      performanceScore: 46,
      seoScore: 58,
      checks: checks({
        faq: { passed: false, detail: "No FAQ heading, accordion, or FAQPage schema was found." },
        schema_local: { passed: false, detail: "No LocalBusiness JSON-LD was found." },
        schema_faq: { passed: false, detail: "FAQPage JSON-LD was not found." },
        nap: {
          passed: false,
          detail: "The sample site shows (555) 010-0199, while the Google profile shows (555) 010-0142.",
        },
        contact: { passed: true, detail: "A phone link is in the header." },
        booking: { passed: false, detail: "No book, schedule, or appointment action was found." },
      }),
    },
    listings: [
      {
        platform: "google",
        source: "demo",
        found: true,
        name: "Harbor & Pine HVAC",
        rating: 4.1,
        reviewCount: 37,
        phone: "(555) 010-0142",
        address: "100 Demo Harbor Way, Irvine, CA 92612",
        url: "https://maps.google.com/?cid=1000000000000000001",
        note: "Sample Google Business profile. The phone does not match the sample website.",
      },
      {
        platform: "yelp",
        source: "demo",
        found: true,
        name: "Harbor & Pine HVAC",
        rating: 3.5,
        reviewCount: 11,
        phone: "(555) 010-0142",
        address: "100 Demo Harbor Way, Irvine, CA 92612",
        url: "https://www.yelp.com/biz/harbor-and-pine-hvac-irvine-example",
        note: "Sample Yelp profile. It is marked unclaimed and has few reviews.",
      },
    ],
  },
  {
    id: "mesa-bright-dental",
    input: {
      businessName: "Mesa Bright Dental",
      city: "Scottsdale, AZ",
      category: "dentist",
      websiteUrl: "https://mesabrightdental.example",
      email: "hello@mesabrightdental.example",
      googleBusinessUrl: "https://maps.google.com/?cid=1000000000000000002",
      yelpUrl: "https://www.yelp.com/biz/mesa-bright-dental-scottsdale-example",
      sampleId: "mesa-bright-dental",
    },
    phone: "(555) 010-0177",
    address: "200 Sample Cactus Rd, Scottsdale, AZ 85251",
    businessBlurb: "family dentistry with a complete profile and recent reviews in this sample.",
    competitors: [
      { name: "Cactus Smile Studio", blurb: "cosmetic focus and a busy new-patient offer." },
      { name: "Old Town Dental", blurb: "long-tenured practice near downtown Scottsdale." },
      { name: "Saguaro Family Dentistry", blurb: "pediatric and family visits." },
      { name: "Desert Peak Dental", blurb: "emergency visits, shorter review history." },
    ],
    grid: mesaGrid,
    citations: {
      best: ["https://www.yelp.com/search?find_desc=dentist&find_loc=Scottsdale"],
    },
    website: {
      source: "demo",
      url: "https://mesabrightdental.example",
      performanceScore: 81,
      seoScore: 90,
      checks: checks({
        faq: { passed: true, detail: "The sample site has a patient FAQ." },
        schema_local: { passed: true, detail: "JSON-LD includes Dentist." },
        schema_faq: { passed: false, detail: "The FAQ is visible, but FAQPage JSON-LD was not found." },
        nap: { passed: true, detail: "Name, address, and phone match the sample Google profile." },
        contact: { passed: true, detail: "A phone link and a contact page are present." },
        booking: { passed: true, detail: "The homepage has a “Book a visit” action." },
      }),
    },
    listings: [
      {
        platform: "google",
        source: "demo",
        found: true,
        name: "Mesa Bright Dental",
        rating: 4.8,
        reviewCount: 210,
        phone: "(555) 010-0177",
        address: "200 Sample Cactus Rd, Scottsdale, AZ 85251",
        url: "https://maps.google.com/?cid=1000000000000000002",
        note: "Sample Google Business profile with a matching name, address, and phone.",
      },
      {
        platform: "yelp",
        source: "demo",
        found: true,
        name: "Mesa Bright Dental",
        rating: 4.6,
        reviewCount: 90,
        phone: "(555) 010-0177",
        address: "200 Sample Cactus Rd, Scottsdale, AZ 85251",
        url: "https://www.yelp.com/biz/mesa-bright-dental-scottsdale-example",
        note: "Sample Yelp profile. Categories and NAP match the website.",
      },
    ],
  },
  {
    id: "northline-family-law",
    input: {
      businessName: "Northline Family Law",
      city: "Austin, TX",
      category: "family law attorney",
      websiteUrl: "https://northlinefamilylaw.example",
      email: "office@northlinefamilylaw.example",
      googleBusinessUrl: "https://maps.google.com/?cid=1000000000000000003",
      sampleId: "northline-family-law",
    },
    phone: "(555) 010-0134",
    address: "300 Example Congress Ave, Austin, TX 78701",
    businessBlurb: "a family-law practice that shows up in some local answers and not others.",
    competitors: [
      { name: "Barton Creek Family Law", blurb: "often first in Austin family-law roundups in this sample." },
      { name: "Lone Star Counsel", blurb: "divorce and custody, with a larger citation trail." },
      { name: "Hill & River Attorneys", blurb: "broader civil practice that still ranks for family law." },
      { name: "Capitol Family Counsel", blurb: "downtown practice with fewer recent mentions." },
    ],
    grid: northlineGrid,
    citations: {
      best: ["https://www.yelp.com/search?find_desc=family+law&find_loc=Austin"],
    },
    website: {
      source: "demo",
      url: "https://northlinefamilylaw.example",
      performanceScore: 64,
      seoScore: 76,
      checks: checks({
        faq: { passed: false, detail: "Practice pages describe services, but there is no FAQ." },
        schema_local: { passed: true, detail: "JSON-LD includes Attorney." },
        schema_faq: { passed: false, detail: "FAQPage JSON-LD was not found." },
        nap: { passed: true, detail: "Name, address, and phone match the sample Google profile." },
        contact: { passed: true, detail: "A consultation email and phone link are present." },
        booking: { passed: false, detail: "No scheduling action was found. Contact is a mailto link only." },
      }),
    },
    listings: [
      {
        platform: "google",
        source: "demo",
        found: true,
        name: "Northline Family Law",
        rating: 4.4,
        reviewCount: 28,
        phone: "(555) 010-0134",
        address: "300 Example Congress Ave, Austin, TX 78701",
        url: "https://maps.google.com/?cid=1000000000000000003",
        note: "Sample Google Business profile. Review count is still thin.",
      },
      {
        platform: "yelp",
        source: "demo",
        found: false,
        note: "No Yelp profile was included for this fictional firm.",
      },
    ],
  },
];

export function profileById(id: string): DemoProfile | undefined {
  return DEMO_PROFILES.find((profile) => profile.id === id);
}
