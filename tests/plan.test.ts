import assert from "node:assert/strict";
import test from "node:test";
import { buildFixPlan } from "@/lib/fixes/plan";
import type { EngineSummary } from "@/lib/types";

function summary(partial: Pick<EngineSummary, "engine" | "status" | "competitors">): EngineSummary {
  return {
    label: partial.engine,
    mentionCount: partial.status === "mentioned" ? 1 : 0,
    queryCount: 4,
    bestPosition: partial.status === "mentioned" ? 2 : null,
    ...partial,
  };
}

test("a business losing unbranded prompts is told to publish a citable page first", () => {
  const fixes = buildFixPlan({
    businessName: "Harbor & Pine HVAC",
    city: "Irvine, CA",
    category: "HVAC",
    mentionRate: 0.15,
    leader: "CoolBreeze Air",
    missedQueries: ["best HVAC in Irvine, CA"],
    engines: [
      summary({ engine: "chatgpt", status: "absent", competitors: ["CoolBreeze Air"] }),
      summary({ engine: "perplexity", status: "mentioned", competitors: ["CoolBreeze Air"] }),
      summary({ engine: "gemini", status: "absent", competitors: [] }),
      summary({ engine: "google_aio", status: "absent", competitors: ["CoolBreeze Air"] }),
      summary({ engine: "grok", status: "mentioned", competitors: ["CoolBreeze Air"] }),
    ],
    website: null,
    listings: [],
  });
  assert.equal(fixes[0]?.id, "citation-gap");
  assert.equal(fixes[1]?.id, "engine-chatgpt");
  assert.equal(fixes.some((fix) => fix.id === "prompt-gap"), false);
});

test("website failures become fixes when the audit included the site", () => {
  const fixes = buildFixPlan({
    businessName: "Mesa Bright Dental",
    city: "Scottsdale, AZ",
    category: "dentist",
    mentionRate: 0.9,
    leader: "Cactus Smile Studio",
    missedQueries: ["emergency dentist in Scottsdale, AZ"],
    engines: [
      summary({ engine: "chatgpt", status: "mentioned", competitors: [] }),
      summary({ engine: "perplexity", status: "mentioned", competitors: [] }),
      summary({ engine: "gemini", status: "mentioned", competitors: [] }),
      summary({ engine: "google_aio", status: "mentioned", competitors: [] }),
      summary({ engine: "grok", status: "mentioned", competitors: [] }),
    ],
    website: {
      source: "demo",
      url: "https://mesabrightdental.example",
      performanceScore: 81,
      seoScore: 90,
      checks: [
        { id: "faq", label: "FAQ", passed: true, detail: "present" },
        { id: "schema_local", label: "Local", passed: true, detail: "present" },
        { id: "schema_faq", label: "FAQ schema", passed: false, detail: "missing" },
        { id: "nap", label: "NAP", passed: true, detail: "match" },
        { id: "contact", label: "Contact", passed: true, detail: "present" },
        { id: "booking", label: "Booking", passed: true, detail: "present" },
      ],
    },
    listings: [],
  });
  assert.equal(fixes[0]?.id, "prompt-gap");
  assert.equal(fixes.some((fix) => fix.id === "schema-faq"), true);
  assert.equal(fixes.some((fix) => fix.id === "citation-gap"), false);
});
