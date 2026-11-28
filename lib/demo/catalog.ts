import { generateQueries } from "@/lib/agent/queries";
import { namesMatch, normalizeName } from "@/lib/agent/parse";
import { renderAnswer } from "@/lib/demo/render";
import {
  ENGINE_IDS,
  type AuditInput,
  type EngineId,
  type ProfileSnapshot,
  type RawAnswer,
  type WebsiteAudit,
} from "@/lib/types";

export type Fixture = {
  id: string;
  blurb: string;
  business: {
    name: string;
    city: string;
    category: string;
    website: string;
    googleBusinessUrl: string;
    yelpUrl: string;
  };
  competitors: string[];
  /** Position per query, or null when the business is left off the list. */
  cells: Record<EngineId, Array<number | null>>;
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
};

function site(input: Omit<WebsiteAudit, "source" | "fetched"> & { fetched?: boolean }): WebsiteAudit {
  return { source: "sample", fetched: input.fetched ?? true, ...input };
}

const harbor: Fixture = {
  id: "harbor-pine",
  blurb: "Named sometimes, usually behind two other shops. The site has no FAQ and two phone numbers.",
  business: {
    name: "Harbor & Pine HVAC",
    city: "Irvine",
    category: "HVAC",
    website: "https://harborandpine.example",
    googleBusinessUrl: "https://maps.example/harbor-and-pine",
    yelpUrl: "https://yelp.example/harbor-and-pine",
  },
  competitors: [
    "Bramble & Coil Heating",
    "Lantern Comfort Co",
    "Kite & Copper Air",
    "Redwood Mechanical",
  ],
  cells: {
    chatgpt: [3, 3, 2, 3],
    perplexity: [null, null, null, null],
    gemini: [2, 1, 2, 2],
    google_aio: [null, null, 4, null],
    grok: [4, null, 4, 3],
  },
  website: site({
    url: "https://harborandpine.example",
    performance: 61,
    seo: 78,
    accessibility: 84,
    pageSpeedNote: "Sample PageSpeed figures. The demo did not call the PageSpeed API.",
    hasFaqContent: false,
    schemaTypes: ["LocalBusiness"],
    nap: {
      nameFound: true,
      cityFound: true,
      phones: ["(949) 555-0148", "(949) 555-0190"],
      consistent: false,
    },
    hasContact: true,
    hasBooking: false,
    notes: [
      "Sample website audit. Harbor & Pine HVAC is fictional.",
      "Two phone numbers appear: (949) 555-0148 and (949) 555-0190.",
      "LocalBusiness schema is present. There is no FAQ section.",
      "A contact page exists. There is no booking path.",
    ],
  }),
  google: {
    provider: "sample",
    status: "found",
    name: "Harbor & Pine HVAC",
    rating: 4.4,
    reviewCount: 86,
    categories: ["HVAC contractor"],
    address: "100 Demo Street, Irvine, CA 92614",
    phone: "(949) 555-0148",
    url: "https://maps.example/harbor-and-pine",
    notes: [
      "Sample Google Business profile. The phone here matches only one of the numbers on the website.",
    ],
  },
  yelp: {
    provider: "sample",
    status: "found",
    name: "Harbor & Pine HVAC",
    rating: 3.5,
    reviewCount: 22,
    url: "https://yelp.example/harbor-and-pine",
    categories: ["Heating & Air Conditioning"],
    notes: ["Sample Yelp listing. The rating is invented for the demo."],
  },
};

const lumen: Fixture = {
  id: "lumen-dental",
  blurb: "Rarely named. Thin site, no Google Business match in the sample, a quiet Yelp page.",
  business: {
    name: "Lumen Dental Studio",
    city: "Austin",
    category: "dentist",
    website: "https://lumendental.example",
    googleBusinessUrl: "https://maps.example/lumen-dental",
    yelpUrl: "https://yelp.example/lumen-dental",
  },
  competitors: [
    "Cinder & Smile Studio",
    "Barton Oak Dental",
    "Little River Dentistry",
    "Shoal Creek Family Dental",
  ],
  cells: {
    chatgpt: [null, null, 4, null],
    perplexity: [null, null, null, null],
    gemini: [5, null, null, null],
    google_aio: [null, null, null, null],
    grok: [null, 3, null, null],
  },
  website: site({
    url: "https://lumendental.example",
    performance: 44,
    seo: 52,
    accessibility: 70,
    pageSpeedNote: "Sample PageSpeed figures. The demo did not call the PageSpeed API.",
    hasFaqContent: false,
    schemaTypes: [],
    nap: {
      nameFound: true,
      cityFound: false,
      phones: [],
      consistent: false,
    },
    hasContact: false,
    hasBooking: false,
    notes: [
      "Sample website audit. Lumen Dental Studio is fictional.",
      "The page names the studio and does not mention Austin.",
      "No phone, no FAQ, and no schema.org block.",
    ],
  }),
  google: {
    provider: "sample",
    status: "missing",
    notes: ["Sample lookup. No Google Business profile was found for this fictional studio."],
  },
  yelp: {
    provider: "sample",
    status: "found",
    name: "Lumen Dental Studio",
    rating: 4.0,
    reviewCount: 4,
    url: "https://yelp.example/lumen-dental",
    categories: ["Dentists"],
    notes: ["Sample Yelp listing with only a handful of invented reviews."],
  },
};

const northline: Fixture = {
  id: "northline-plumbing",
  blurb: "Named on almost every list, usually first or second. One Google AI Overview miss.",
  business: {
    name: "Northline Plumbing",
    city: "Seattle",
    category: "plumber",
    website: "https://northlineplumbing.example",
    googleBusinessUrl: "https://maps.example/northline-plumbing",
    yelpUrl: "https://yelp.example/northline-plumbing",
  },
  competitors: [
    "Rain City Pipeworks",
    "Cedar Drain Co",
    "Fremont & Main Plumbing",
    "Ballard Fixture Co",
  ],
  cells: {
    chatgpt: [1, 1, 1, 1],
    perplexity: [2, 2, 1, 2],
    gemini: [1, 1, 2, 1],
    google_aio: [2, null, 3, 2],
    grok: [1, 2, 1, 1],
  },
  website: site({
    url: "https://northlineplumbing.example",
    performance: 82,
    seo: 91,
    accessibility: 88,
    pageSpeedNote: "Sample PageSpeed figures. The demo did not call the PageSpeed API.",
    hasFaqContent: true,
    schemaTypes: ["Plumber", "FAQPage"],
    nap: {
      nameFound: true,
      cityFound: true,
      phones: ["(206) 555-0174"],
      consistent: true,
    },
    hasContact: true,
    hasBooking: true,
    notes: [
      "Sample website audit. Northline Plumbing is fictional.",
      "FAQ content, Plumber schema, one phone, and a booking link are all present.",
    ],
  }),
  google: {
    provider: "sample",
    status: "found",
    name: "Northline Plumbing",
    rating: 4.8,
    reviewCount: 214,
    categories: ["Plumber"],
    address: "300 Demo Street, Seattle, WA 98101",
    phone: "(206) 555-0174",
    url: "https://maps.example/northline-plumbing",
    notes: ["Sample Google Business profile with a strong invented review count."],
  },
  yelp: {
    provider: "sample",
    status: "found",
    name: "Northline Plumbing",
    rating: 4.5,
    reviewCount: 96,
    url: "https://yelp.example/northline-plumbing",
    categories: ["Plumbing"],
    notes: ["Sample Yelp listing."],
  },
};

export const FIXTURES: Fixture[] = [harbor, lumen, northline];

export type FixtureCard = {
  id: string;
  name: string;
  city: string;
  category: string;
  website: string;
  googleBusinessUrl: string;
  yelpUrl: string;
  blurb: string;
};

export function listFixtureCards(): FixtureCard[] {
  return FIXTURES.map((fixture) => ({
    id: fixture.id,
    name: fixture.business.name,
    city: fixture.business.city,
    category: fixture.business.category,
    website: fixture.business.website,
    googleBusinessUrl: fixture.business.googleBusinessUrl,
    yelpUrl: fixture.business.yelpUrl,
    blurb: fixture.blurb,
  }));
}

export function findFixture(input: Pick<AuditInput, "name" | "city" | "fixtureId">): Fixture | undefined {
  if (input.fixtureId) return FIXTURES.find((fixture) => fixture.id === input.fixtureId);
  const name = normalizeName(input.name);
  const city = normalizeName(input.city);
  return FIXTURES.find((fixture) => {
    const fixtureName = normalizeName(fixture.business.name);
    const cityToken = normalizeName(fixture.business.city);
    const cityHit = city.includes(cityToken) || cityToken.includes(city);
    const nameHit =
      name === fixtureName ||
      name.includes(fixtureName) ||
      fixtureName.includes(name) ||
      (namesMatch(input.name, fixture.business.name) && namesMatch(fixture.business.name, input.name));
    return cityHit && nameHit;
  });
}

export function fixtureAnswers(fixture: Fixture, businessName = fixture.business.name): RawAnswer[] {
  const queries = generateQueries(fixture.business.category, fixture.business.city);
  const answers: RawAnswer[] = [];
  for (const engine of ENGINE_IDS) {
    fixture.cells[engine].forEach((position, queryIndex) => {
      const query = queries[queryIndex] ?? queries[0]!;
      answers.push({
        engine,
        query,
        source: "sample",
        text: renderAnswer({
          engine,
          query,
          city: fixture.business.city,
          category: fixture.business.category,
          business: businessName,
          competitors: fixture.competitors,
          position,
          queryIndex,
        }),
      });
    });
  }
  return answers;
}

export function fixtureLabel(fixture: Fixture): string {
  return `Sample data. ${fixture.business.name} is fictional, and these answers were written for the demo. ChatGPT, Perplexity, Gemini, Google AI Overviews, and Grok were not queried.`;
}
