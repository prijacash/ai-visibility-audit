import assert from "node:assert/strict";
import test from "node:test";
import { positionPoints, scoreVisibility } from "@/lib/score/visibility";

test("position points fall as the rank gets worse", () => {
  assert.equal(positionPoints(1), 100);
  assert.equal(positionPoints(2), 75);
  assert.equal(positionPoints(3), 55);
  assert.equal(positionPoints(4), 40);
  assert.equal(positionPoints(5), 25);
  assert.equal(positionPoints(null), 40);
});

test("scores mention rate, position quality, and coverage with the published weights", () => {
  const score = scoreVisibility(
    [
      { engine: "chatgpt", mentioned: false, position: null },
      { engine: "perplexity", mentioned: true, position: 4 },
      { engine: "gemini", mentioned: true, position: 1 },
    ],
    ["chatgpt", "perplexity", "gemini"],
  );
  assert.equal(score.mentionRate, 2 / 3);
  assert.equal(score.positionQuality, (40 + 100) / 2);
  assert.equal(score.engineCoverage, 2 / 3);
  const expected = Math.round((2 / 3) * 100 * 0.5 + ((40 + 100) / 2) * 0.3 + (2 / 3) * 100 * 0.2);
  assert.equal(score.overall, expected);
  assert.equal(score.insufficient, false);
});

test("an engine outage is not counted as a miss", () => {
  const score = scoreVisibility(
    [{ engine: "chatgpt", mentioned: true, position: 1 }],
    ["chatgpt", "grok"],
  );
  assert.equal(score.engineCoverage, 1);
  assert.equal(score.enginesAnswered, 1);
  assert.equal(score.overall, 100);
});

test("one engine scores mentions and rank, and a fourth-place mention on one of four prompts is 32", () => {
  const score = scoreVisibility(
    [
      { engine: "chatgpt", mentioned: false, position: null },
      { engine: "chatgpt", mentioned: false, position: null },
      { engine: "chatgpt", mentioned: true, position: 4 },
      { engine: "chatgpt", mentioned: false, position: null },
    ],
    ["chatgpt"],
  );
  assert.equal(score.weights.engineCoverage, 0);
  assert.equal(score.overall, 32);
});

test("no answers is an insufficient score of zero", () => {
  const score = scoreVisibility([], ["chatgpt"]);
  assert.equal(score.insufficient, true);
  assert.equal(score.overall, 0);
});
