import assert from "node:assert/strict";
import test from "node:test";
import { runAudit } from "@/lib/agent/run";
import { SAMPLE_CHOICES } from "@/lib/demo/choices";
import { DEMO_PROFILES } from "@/lib/demo/catalog";
import { buildPdf } from "@/lib/report/pdf";
import { toFreeAudit } from "@/lib/present";

process.env.AUDIT_MODE = "demo";

test("prepared samples stay in a useful score order and the free view hides the rest", async () => {
  const [harbor, mesa, northline] = await Promise.all(
    DEMO_PROFILES.map((profile) => runAudit(profile.input, "free")),
  );
  assert.ok(harbor.score.overall < northline.score.overall);
  assert.ok(northline.score.overall < mesa.score.overall);
  assert.ok(mesa.score.overall >= 75);
  assert.equal(harbor.dataLabel, "prepared-sample");
  assert.equal(harbor.score.overall, 32);
  assert.ok(harbor.local.sections.overall < northline.local.sections.overall);
  assert.ok(northline.local.sections.overall < mesa.local.sections.overall);
  assert.equal(harbor.local.spy.competitors.length, 3);
  assert.match(harbor.verdict, /Google/);
  assert.equal(harbor.fixes[0]?.id, "map-pack");
  const best = harbor.mentions.find((mention) => mention.queryId === "best" && mention.engine === "chatgpt");
  assert.equal(best?.mentioned, false);

  const free = toFreeAudit(harbor);
  assert.equal(free.problemTitles.length, 3);
  assert.equal(free.problemTitles.some((title) => /why|fix|step/i.test(title) && title.length > 80), false);
  assert.equal("gaps" in free, false);
  assert.equal("fixes" in free, false);
  assert.equal("answers" in free, false);
  assert.ok(free.mainRank);
  assert.match(free.mainRank.query, /HVAC/);
  assert.equal(free.localScore, harbor.local.sections.overall);
});

test("an unknown name is a generated sample, not a live lookup", async () => {
  const record = await runAudit(
    {
      businessName: "Sample Oven Repair",
      city: "Boise, ID",
      category: "appliance repair",
      websiteUrl: "https://sampleoven.example",
      email: "owner@sampleoven.example",
    },
    "full",
  );
  assert.equal(record.mode, "demo");
  assert.equal(record.dataLabel, "generated-sample");
  assert.equal(record.answers.every((answer) => answer.source === "demo"), true);
  assert.ok(record.score.overall >= 0 && record.score.overall <= 100);
});

test("sample form choices match the prepared profiles", () => {
  assert.deepEqual(
    SAMPLE_CHOICES.map((choice) => choice.id),
    DEMO_PROFILES.map((profile) => profile.id),
  );
  for (const choice of SAMPLE_CHOICES) {
    const profile = DEMO_PROFILES.find((item) => item.id === choice.id);
    assert.equal(choice.input.businessName, profile?.input.businessName);
    assert.equal(choice.input.websiteUrl.endsWith(".example"), true);
  }
});

test("the PDF starts with a PDF header", async () => {
  const record = await runAudit(DEMO_PROFILES[0].input, "full");
  const pdf = await buildPdf(record);
  assert.equal(Buffer.from(pdf.subarray(0, 5)).toString("utf8"), "%PDF-");
  assert.ok(pdf.byteLength > 1000);
});
