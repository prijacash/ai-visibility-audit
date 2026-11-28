import assert from "node:assert/strict";
import test from "node:test";
import { readAiOverview } from "@/lib/engines/read";
import { readOutscraperMaps, readSerpApiMaps } from "@/lib/listings/read";

test("AI Overview text blocks become a ranked answer", () => {
  const overview = readAiOverview({
    ai_overview: {
      text_blocks: [
        { type: "paragraph", snippet: "Homeowners in Irvine usually compare:" },
        { type: "list", list: [{ snippet: "CoolBreeze Air — repair." }, { title: "Harbor & Pine HVAC" }] },
      ],
      references: [{ link: "https://example.com/roundup" }],
    },
  });
  assert.ok(overview);
  assert.match(overview.text, /1\. CoolBreeze Air/);
  assert.match(overview.text, /2\. Harbor & Pine HVAC/);
  assert.deepEqual(overview.citations, ["https://example.com/roundup"]);
  assert.equal(readAiOverview({}), null);
});

test("listing readers accept the documented SerpApi and Outscraper shapes", () => {
  const serp = readSerpApiMaps({
    local_results: [{ title: "Harbor & Pine HVAC", rating: 4.1, reviews: 37, phone: "(555) 010-0142", address: "100 Demo Harbor Way" }],
  });
  assert.equal(serp.found, true);
  assert.equal(serp.reviewCount, 37);
  const outscraper = readOutscraperMaps({
    data: [[{ name: "Mesa Bright Dental", rating: 4.8, reviews: 210, full_address: "200 Sample Cactus Rd" }]],
  });
  assert.equal(outscraper.found, true);
  assert.equal(outscraper.name, "Mesa Bright Dental");
  assert.equal(readSerpApiMaps({}).found, false);
});
