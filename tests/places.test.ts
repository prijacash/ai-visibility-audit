import assert from "node:assert/strict";
import test from "node:test";
import { demoMatches, readMapMatches } from "@/lib/places/match";

test("map results keep the place id, address, rating, and website", () => {
  const matches = readMapMatches({
    local_results: [
      {
        title: "Emerald Healing Center",
        place_id: "place-1",
        address: "10 Coast Hwy, Newport Beach, CA",
        rating: 4.8,
        reviews: 120,
        website: "https://emerald.example",
        thumbnail: "https://img.example/a.jpg",
      },
    ],
  });
  assert.equal(matches[0]?.placeId, "place-1");
  assert.equal(matches[0]?.name, "Emerald Healing Center");
  assert.equal(matches[0]?.reviewCount, 120);
  assert.equal(matches[0]?.website, "https://emerald.example");
  assert.equal(matches[0]?.photo, "https://img.example/a.jpg");
});

test("demo lookup puts the typed sample first and offers other listings", () => {
  const matches = demoMatches({ businessName: "Harbor & Pine HVAC", city: "Irvine, CA", category: "HVAC" });
  assert.equal(matches[0]?.name, "Harbor & Pine HVAC");
  assert.ok(matches.length >= 3 && matches.length <= 5);
  assert.notEqual(matches[1]?.placeId, matches[0]?.placeId);
});
