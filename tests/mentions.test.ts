import assert from "node:assert/strict";
import test from "node:test";
import { parseMention } from "@/lib/parse/mentions";
import { mentionsBusiness } from "@/lib/text";

test("ranks a numbered list and keeps the other names", () => {
  const text = [
    "Compare these shops:",
    "1. CoolBreeze Air — same-day repair.",
    "2. Irvine Comfort Co — maintenance plans.",
    "3. Harbor & Pine HVAC — a smaller crew.",
  ].join("\n");
  const parsed = parseMention(text, "Harbor & Pine HVAC");
  assert.equal(parsed.mentioned, true);
  assert.equal(parsed.position, 3);
  assert.deepEqual(
    parsed.competitors.map((competitor) => competitor.name),
    ["CoolBreeze Air", "Irvine Comfort Co"],
  );
});

test("treats an ampersand and the word and as the same name", () => {
  const parsed = parseMention("1. Harbor and Pine HVAC — listed first.", "Harbor & Pine HVAC");
  assert.equal(parsed.mentioned, true);
  assert.equal(parsed.position, 1);
});

test("does not treat a city-plus-category line as the business", () => {
  assert.equal(mentionsBusiness("best HVAC in Irvine", "Irvine HVAC"), false);
  const parsed = parseMention("1. Best HVAC in Irvine — a generic roundup.", "Irvine HVAC");
  assert.equal(parsed.mentioned, false);
  assert.equal(parsed.competitors[0]?.name, "Best HVAC in Irvine");
});

test("marks an unranked prose mention without inventing a position", () => {
  const parsed = parseMention(
    "I would call Harbor & Pine HVAC if you want a smaller crew. CoolBreeze is busier.",
    "Harbor & Pine HVAC",
  );
  assert.equal(parsed.mentioned, true);
  assert.equal(parsed.position, null);
  assert.equal(parsed.competitors.length, 0);
});

test("returns competitors when the business is absent", () => {
  const parsed = parseMention("1. CoolBreeze Air — busy.\n2. Irvine Comfort Co — local.", "Harbor & Pine HVAC");
  assert.equal(parsed.mentioned, false);
  assert.equal(parsed.competitors.length, 2);
});
