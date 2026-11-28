import { generateQueries } from "@/lib/agent/queries";
import { renderAnswer } from "@/lib/demo/render";
import {
  ENGINE_IDS,
  type AuditInput,
  type EngineId,
  type ProfileSnapshot,
  type RawAnswer,
  type WebsiteAudit,
} from "@/lib/types";

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SyntheticCorpus = {
  queries: string[];
  answers: RawAnswer[];
  website: WebsiteAudit;
  google: ProfileSnapshot;
  yelp: ProfileSnapshot;
  sampleLabel: string;
};

export function synthesizeCorpus(input: Pick<AuditInput, "name" | "city" | "category" | "website">): SyntheticCorpus {
  const rand = mulberry32(hashString(`${input.name}|${input.city}|${input.category}`));
  const queries = generateQueries(input.category, input.city);
  const stems = ["Northstar", "Harborlight", "Fieldwork", "Copperlane"];
  const competitors = stems.map((stem) => `${stem} ${input.category}`);
  const answers: RawAnswer[] = [];

  for (const engine of ENGINE_IDS) {
    queries.forEach((query, queryIndex) => {
      const mentioned = rand() > 0.42;
      const position = mentioned ? 1 + Math.floor(rand() * 4) : null;
      answers.push({
        engine,
        query,
        source: "sample",
        text: renderAnswer({
          engine,
          query,
          city: input.city,
          category: input.category,
          business: input.name,
          competitors,
          position,
          queryIndex,
        }),
      });
    });
  }

  const hasFaq = rand() > 0.55;
  const hasSchema = rand() > 0.5;
  const phoneCount = rand() > 0.7 ? 2 : rand() > 0.25 ? 1 : 0;
  const phones =
    phoneCount === 0
      ? []
      : phoneCount === 1
        ? ["(555) 010-0142"]
        : ["(555) 010-0142", "(555) 010-0199"];
  const cityFound = rand() > 0.3;
  const hasContact = rand() > 0.35;
  const hasBooking = rand() > 0.6;
  const googleFound = rand() > 0.4;
  const yelpFound = rand() > 0.45;

  const website: WebsiteAudit = {
    url: input.website,
    source: "sample",
    fetched: true,
    performance: null,
    seo: null,
    accessibility: null,
    pageSpeedNote: "Sample stand-in. PageSpeed was not called.",
    hasFaqContent: hasFaq,
    schemaTypes: hasSchema ? ["LocalBusiness"] : [],
    nap: {
      nameFound: true,
      cityFound,
      phones,
      consistent: cityFound && phoneCount === 1,
    },
    hasContact,
    hasBooking,
    notes: [
      `Sample website findings for ${input.name}. The live site was not fetched.`,
      hasFaq ? "A sample FAQ is marked present." : "No FAQ in this sample.",
      phones.length > 1 ? "Two sample phone numbers, so NAP is inconsistent." : "Sample NAP check.",
    ],
  };

  const google: ProfileSnapshot = googleFound
    ? {
        provider: "sample",
        status: "found",
        name: input.name,
        rating: 4 + Math.round(rand() * 8) / 10,
        reviewCount: 10 + Math.floor(rand() * 80),
        categories: [input.category],
        address: `100 Demo Street, ${input.city}`,
        phone: phones[0],
        notes: ["Sample Google Business profile. Not a live lookup."],
      }
    : {
        provider: "sample",
        status: "missing",
        notes: ["Sample lookup found no Google Business profile. Not a live lookup."],
      };

  const yelp: ProfileSnapshot = yelpFound
    ? {
        provider: "sample",
        status: "found",
        name: input.name,
        rating: 3.5 + Math.round(rand() * 10) / 10,
        reviewCount: Math.floor(rand() * 40),
        categories: [input.category],
        notes: ["Sample Yelp listing. Not a live lookup."],
      }
    : {
        provider: "sample",
        status: "missing",
        notes: ["Sample lookup found no Yelp listing. Not a live lookup."],
      };

  return {
    queries,
    answers,
    website,
    google,
    yelp,
    sampleLabel: `Sample data. No engine keys are configured, so this is a stable fictional stand-in for ${input.name}, not a live answer from ChatGPT, Perplexity, Gemini, Google AI Overviews, or Grok.`,
  };
}

export function engineOrder(): EngineId[] {
  return [...ENGINE_IDS];
}
