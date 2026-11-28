import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { assess } from "../lib/agent/assess";
import { parseAnswer } from "../lib/agent/parse";
import { planFixes } from "../lib/agent/plan";
import { generateQueries } from "../lib/agent/queries";
import { positionFactor, presencePoints, scoreAudit } from "../lib/agent/score";
import { summarizeEvents } from "../lib/analytics";
import { FIXTURES, fixtureAnswers } from "../lib/demo/catalog";
import { synthesizeCorpus } from "../lib/demo/synthesize";
import { assignVariant, parseVariant, priceCents } from "../lib/pricing";
import type { AnalyticsEvent } from "../lib/types";

describe("parseAnswer", () => {
  it("reads a numbered list, position, and competitors", () => {
    const parsed = parseAnswer(
      ["A few options:", "1. Bramble & Coil Heating — listed often.", "2. Harbor & Pine HVAC — named for HVAC in Irvine.", "3. Lantern Comfort Co — also listed."].join("\n"),
      "Harbor & Pine HVAC",
    );
    assert.equal(parsed.mentioned, true);
    assert.equal(parsed.position, 2);
    assert.deepEqual(parsed.competitors, ["Bramble & Coil Heating", "Lantern Comfort Co"]);
  });

  it("treats an ampersand and the word and as the same name", () => {
    const parsed = parseAnswer("1. Harbor and Pine HVAC — service in Irvine.", "Harbor & Pine HVAC");
    assert.equal(parsed.mentioned, true);
    assert.equal(parsed.position, 1);
  });

  it("counts an unlisted mention without a position", () => {
    const parsed = parseAnswer("I would call Harbor & Pine HVAC if you are in Irvine.", "Harbor & Pine HVAC");
    assert.equal(parsed.mentioned, true);
    assert.equal(parsed.position, null);
    assert.deepEqual(parsed.competitors, []);
  });

  it("does not treat a different business as a mention", () => {
    const parsed = parseAnswer("1. Lantern Comfort Co — listed for HVAC around Irvine.", "Harbor & Pine HVAC");
    assert.equal(parsed.mentioned, false);
    assert.equal(parsed.position, null);
    assert.deepEqual(parsed.competitors, ["Lantern Comfort Co"]);
  });
});

describe("fixture answers", () => {
  it("parse back to the position matrix", () => {
    for (const fixture of FIXTURES) {
      const answers = fixtureAnswers(fixture);
      const queries = generateQueries(fixture.business.category, fixture.business.city);
      for (const engine of Object.keys(fixture.cells) as (keyof typeof fixture.cells)[]) {
        fixture.cells[engine].forEach((position, index) => {
          const query = queries[index];
          const answer = answers.find((row) => row.engine === engine && row.query === query);
          assert.ok(answer, `${fixture.id} ${engine} ${query}`);
          const parsed = parseAnswer(answer.text, fixture.business.name);
          assert.equal(parsed.mentioned, position != null, `${fixture.id} ${engine} q${index}`);
          assert.equal(parsed.position, position, `${fixture.id} ${engine} q${index} position`);
        });
      }
    }
  });
});

describe("scoreAudit", () => {
  it("gives a perfect reading 100", () => {
    const score = scoreAudit({
      answers: [{ engine: "chatgpt", mentioned: true, position: 1 }],
      presence: { faq: true, schema: true, nap: true, contact: true, booking: true, google: true, yelp: true },
    });
    assert.equal(score.overall, 100);
  });

  it("gives an invisible business 0", () => {
    const score = scoreAudit({
      answers: [{ engine: "chatgpt", mentioned: false, position: null }],
      presence: { faq: false, schema: false, nap: false, contact: false, booking: false, google: false, yelp: false },
    });
    assert.equal(score.overall, 0);
  });

  it("scores an unranked mention below first place", () => {
    const presence = { faq: true, schema: true, nap: true, contact: true, booking: true, google: true, yelp: true };
    const ranked = scoreAudit({ answers: [{ engine: "chatgpt", mentioned: true, position: 1 }], presence });
    const unranked = scoreAudit({ answers: [{ engine: "chatgpt", mentioned: true, position: null }], presence });
    assert.equal(positionFactor(null, true), 0.45);
    assert.ok(unranked.overall < ranked.overall);
    assert.equal(unranked.overall, 86);
  });

  it("does not punish a check that was not run", () => {
    const partial = presencePoints({
      faq: true,
      schema: null,
      nap: null,
      contact: null,
      booking: null,
      google: null,
      yelp: null,
    });
    assert.equal(partial.measured, true);
    assert.equal(partial.points, 10);
  });

  it("ranks the sample businesses from rarely named to usually named", () => {
    const scores = Object.fromEntries(FIXTURES.map((fixture) => [fixture.id, assessFixture(fixture.id).overall]));
    assert.ok(scores["lumen-dental"] < scores["harbor-pine"]);
    assert.ok(scores["harbor-pine"] < scores["northline-plumbing"]);
    assert.ok(scores["lumen-dental"] < 40);
    assert.ok(scores["harbor-pine"] > 40 && scores["harbor-pine"] < 75);
    assert.ok(scores["northline-plumbing"] > 80);
  });
});

describe("planFixes", () => {
  it("asks for an FAQ and a consistent phone when those checks fail", () => {
    const harbor = FIXTURES.find((fixture) => fixture.id === "harbor-pine");
    assert.ok(harbor);
    const assessment = assess({
      businessName: harbor.business.name,
      city: harbor.business.city,
      category: harbor.business.category,
      queries: generateQueries(harbor.business.category, harbor.business.city),
      answers: fixtureAnswers(harbor),
      website: harbor.website,
      google: harbor.google,
      yelp: harbor.yelp,
    });
    const ids = assessment.fixes.map((fix) => fix.id);
    assert.ok(ids.includes("faq"));
    assert.ok(ids.includes("nap"));
    assert.equal(assessment.fixes[0]?.priority, "high");
    const thin = planFixes({
      ...assessment.context,
      website: { ...harbor.website, hasFaqContent: true, nap: { ...harbor.website.nap, consistent: true, phones: ["(949) 555-0148"] } },
    });
    assert.ok(!thin.some((fix) => fix.id === "faq"));
  });
});

describe("queries and pricing", () => {
  it("builds four local questions", () => {
    assert.deepEqual(generateQueries("HVAC", "Irvine"), [
      "best HVAC in Irvine",
      "HVAC near Irvine",
      "who is the best HVAC in Irvine",
      "HVAC recommendations Irvine",
    ]);
  });

  it("assigns and prices variants", () => {
    assert.equal(assignVariant(0.1), "a");
    assert.equal(assignVariant(0.9), "b");
    assert.equal(parseVariant("c"), null);
    assert.equal(priceCents("a", { a: 4900, b: 7900 }), 4900);
    assert.equal(priceCents("b", { a: 4900, b: 7900 }), 7900);
  });
});

describe("synthetic sample", () => {
  it("is stable for the same business", () => {
    const input = {
      name: "Kindling Roofing",
      city: "Tucson",
      category: "roofer",
      website: "https://kindling.example",
    };
    const first = synthesizeCorpus(input);
    const second = synthesizeCorpus(input);
    assert.equal(first.sampleLabel, second.sampleLabel);
    assert.equal(first.answers.map((answer) => answer.text).join("\n"), second.answers.map((answer) => answer.text).join("\n"));
    assert.match(first.sampleLabel, /Sample data/);
    assert.match(first.answers[0]?.text ?? "", /Kindling Roofing|Northstar/);
  });
});

describe("summarizeEvents", () => {
  it("groups free audits and paid conversions by niche and variant", () => {
    const events: AnalyticsEvent[] = [
      event("free_audit_completed", "a", "HVAC", "search", 4900),
      event("free_audit_completed", "b", "dentist", "search", 7900),
      event("checkout_started", "a", "HVAC", "search", 4900),
      event("paid_conversion", "a", "HVAC", "search", 4900),
    ];
    const summary = summarizeEvents(events);
    assert.equal(summary.freeAudits, 2);
    assert.equal(summary.paid, 1);
    assert.equal(summary.revenueCents, 4900);
    assert.equal(summary.conversion, 0.5);
    const hvac = summary.byCategory.find((row) => row.key === "hvac");
    assert.equal(hvac?.paid, 1);
    assert.equal(hvac?.freeAudits, 1);
    const variantA = summary.byVariant.find((row) => row.key === "a");
    assert.equal(variantA?.paid, 1);
    assert.equal(summary.bySource.find((row) => row.key === "search")?.freeAudits, 2);
  });
});

function assessFixture(id: string) {
  const fixture = FIXTURES.find((item) => item.id === id);
  assert.ok(fixture);
  return assess({
    businessName: fixture.business.name,
    city: fixture.business.city,
    category: fixture.business.category,
    queries: generateQueries(fixture.business.category, fixture.business.city),
    answers: fixtureAnswers(fixture),
    website: fixture.website,
    google: fixture.google,
    yelp: fixture.yelp,
  }).score;
}

function event(
  type: AnalyticsEvent["type"],
  variant: "a" | "b",
  category: string,
  utmSource: string,
  priceCents: number,
): AnalyticsEvent {
  return {
    id: `${type}-${category}-${variant}`,
    type,
    at: "2026-11-28T00:00:00.000Z",
    variant,
    category,
    utmSource,
    priceCents,
  };
}
