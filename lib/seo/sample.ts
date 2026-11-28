import { googleRankScore, listingScore, overallLocalScore, reviewGapScore, websiteHealthScore } from "@/lib/seo/score";
import type { LocalSeo, NapRow, RankRow, ReviewRow, SpyCompetitor, SpyGap, SpyMove } from "@/lib/seo/types";

type Seed = {
  ranks: RankRow[];
  business: ReviewRow;
  competitors: ReviewRow[];
  nap: NapRow[];
  checksPassed: number;
  checksTotal: number;
  performance: number;
  spy: SpyCompetitor[];
  gaps: SpyGap[];
  moves: SpyMove[];
  teaser: string;
};

function finish(seed: Seed, chatgpt: number | null): LocalSeo {
  const google = googleRankScore(seed.ranks);
  const reviews = reviewGapScore(seed.business, seed.competitors);
  const website = websiteHealthScore(seed.performance, seed.checksPassed, seed.checksTotal);
  const listings = listingScore(seed.nap);
  return {
    ranks: seed.ranks,
    reviews: { business: seed.business, competitors: seed.competitors },
    nap: seed.nap,
    sections: {
      google,
      reviews,
      website,
      listings,
      chatgpt,
      overall: overallLocalScore({ google, reviews, website, listings, chatgpt }),
    },
    spy: { teaser: seed.teaser, competitors: seed.spy, gaps: seed.gaps, moves: seed.moves },
  };
}

const harbor: Seed = {
  ranks: [
    { query: "best HVAC in Irvine, CA", searchPosition: 7, mapsPosition: null, leaders: ["CoolBreeze Air", "Irvine Comfort Co", "Pacific West Heating"] },
    { query: "top rated HVAC Irvine, CA", searchPosition: 6, mapsPosition: 4, leaders: ["CoolBreeze Air", "Irvine Comfort Co"] },
    { query: "HVAC near Irvine, CA", searchPosition: null, mapsPosition: 5, leaders: ["Irvine Comfort Co", "CoolBreeze Air", "Pacific West Heating"] },
    { query: "emergency HVAC in Irvine, CA", searchPosition: null, mapsPosition: null, leaders: ["CoolBreeze Air", "Pacific West Heating"] },
  ],
  business: { name: "Harbor & Pine HVAC", rating: 4.1, count: 37 },
  competitors: [
    { name: "CoolBreeze Air", rating: 4.8, count: 412 },
    { name: "Irvine Comfort Co", rating: 4.6, count: 220 },
    { name: "Pacific West Heating", rating: 4.5, count: 180 },
  ],
  nap: [
    { field: "Name", website: "Harbor & Pine HVAC", google: "Harbor & Pine HVAC", yelp: "Harbor & Pine HVAC", consistent: true },
    { field: "Address", website: "100 Demo Harbor Way, Irvine, CA", google: "100 Demo Harbor Way, Irvine, CA", yelp: "100 Demo Harbor Way, Irvine, CA", consistent: true },
    { field: "Phone", website: "(555) 010-0199", google: "(555) 010-0142", yelp: "(555) 010-0142", consistent: false },
  ],
  checksPassed: 6,
  checksTotal: 14,
  performance: 46,
  teaser: "CoolBreeze Air has 412 Google reviews. Harbor & Pine HVAC has 37.",
  spy: [
    {
      name: "CoolBreeze Air",
      mapsRank: 1,
      searchRank: 1,
      rating: 4.8,
      reviewCount: 412,
      reviewVelocity: "About 18 new Google reviews a month",
      keywords: ["AC repair", "same-day HVAC", "Irvine"],
      website: "https://coolbreeze.example",
      performanceScore: 78,
      servicePages: 6,
      schema: true,
      faq: true,
      blog: true,
      listings: ["Google", "Yelp", "BBB"],
      chatgpt: true,
    },
    {
      name: "Irvine Comfort Co",
      mapsRank: 2,
      searchRank: 2,
      rating: 4.6,
      reviewCount: 220,
      reviewVelocity: "About 9 new Google reviews a month",
      keywords: ["HVAC installation", "maintenance plan"],
      website: "https://irvinecomfort.example",
      performanceScore: 71,
      servicePages: 4,
      schema: true,
      faq: true,
      blog: false,
      listings: ["Google", "Yelp"],
      chatgpt: true,
    },
    {
      name: "Pacific West Heating",
      mapsRank: 3,
      searchRank: 4,
      rating: 4.5,
      reviewCount: 180,
      reviewVelocity: "About 6 new Google reviews a month",
      keywords: ["furnace repair", "heating"],
      website: "https://pacificwest.example",
      performanceScore: 64,
      servicePages: 3,
      schema: true,
      faq: false,
      blog: false,
      listings: ["Google", "Yelp"],
      chatgpt: true,
    },
  ],
  gaps: [
    { theyHave: "A page titled for “best HVAC in Irvine”", youDont: "A homepage that never uses that phrase" },
    { theyHave: "400+ Google reviews mentioning AC repair in Irvine", youDont: "37 reviews, few of them naming the city" },
    { theyHave: "LocalBusiness schema and an FAQ", youDont: "No schema and no FAQ" },
    { theyHave: "The same phone on Google, Yelp, and the site", youDont: "A website phone that does not match Google" },
    { theyHave: "A mention when someone asks ChatGPT", youDont: "No mention on the main local prompt" },
  ],
  moves: [
    { title: "Ask for a review after every completed job", detail: "CoolBreeze Air’s pace is about 18 reviews a month. Match the service and the city in the request." },
    { title: "Publish the service pages they already have", detail: "They rank with separate pages for repair, install, and maintenance. One page per service, with Irvine in the title." },
    { title: "Copy their schema, not their name", detail: "Add LocalBusiness JSON-LD and an FAQ, using Harbor & Pine’s real phone and address." },
  ],
};

const mesa: Seed = {
  ranks: [
    { query: "best dentist in Scottsdale, AZ", searchPosition: 1, mapsPosition: 1, leaders: ["Mesa Bright Dental"] },
    { query: "top rated dentist Scottsdale, AZ", searchPosition: 2, mapsPosition: 1, leaders: ["Cactus Smile Studio", "Mesa Bright Dental"] },
    { query: "dentist near Scottsdale, AZ", searchPosition: 1, mapsPosition: 2, leaders: ["Mesa Bright Dental", "Old Town Dental"] },
    { query: "emergency dentist in Scottsdale, AZ", searchPosition: 4, mapsPosition: 3, leaders: ["Old Town Dental", "Cactus Smile Studio"] },
  ],
  business: { name: "Mesa Bright Dental", rating: 4.8, count: 210 },
  competitors: [
    { name: "Cactus Smile Studio", rating: 4.7, count: 260 },
    { name: "Old Town Dental", rating: 4.6, count: 140 },
    { name: "Saguaro Family Dentistry", rating: 4.5, count: 90 },
  ],
  nap: [
    { field: "Name", website: "Mesa Bright Dental", google: "Mesa Bright Dental", yelp: "Mesa Bright Dental", consistent: true },
    { field: "Address", website: "200 Sample Cactus Rd, Scottsdale, AZ", google: "200 Sample Cactus Rd, Scottsdale, AZ", yelp: "200 Sample Cactus Rd, Scottsdale, AZ", consistent: true },
    { field: "Phone", website: "(555) 010-0177", google: "(555) 010-0177", yelp: "(555) 010-0177", consistent: true },
  ],
  checksPassed: 12,
  checksTotal: 14,
  performance: 81,
  teaser: "Cactus Smile Studio has 260 Google reviews. Mesa Bright Dental has 210.",
  spy: [
    {
      name: "Cactus Smile Studio",
      mapsRank: 2,
      searchRank: 2,
      rating: 4.7,
      reviewCount: 260,
      reviewVelocity: "About 11 new Google reviews a month",
      keywords: ["cosmetic dentist", "new patients"],
      website: "https://cactussmile.example",
      performanceScore: 84,
      servicePages: 8,
      schema: true,
      faq: true,
      blog: true,
      listings: ["Google", "Yelp"],
      chatgpt: true,
    },
    {
      name: "Old Town Dental",
      mapsRank: 3,
      searchRank: 3,
      rating: 4.6,
      reviewCount: 140,
      reviewVelocity: "About 4 new Google reviews a month",
      keywords: ["family dentist"],
      website: "https://oldtown.example",
      performanceScore: 69,
      servicePages: 3,
      schema: true,
      faq: false,
      blog: false,
      listings: ["Google", "Yelp"],
      chatgpt: false,
    },
    {
      name: "Saguaro Family Dentistry",
      mapsRank: 4,
      searchRank: 5,
      rating: 4.5,
      reviewCount: 90,
      reviewVelocity: "About 3 new Google reviews a month",
      keywords: ["kids dentist"],
      website: "https://saguaro.example",
      performanceScore: 73,
      servicePages: 4,
      schema: false,
      faq: true,
      blog: false,
      listings: ["Google"],
      chatgpt: false,
    },
  ],
  gaps: [
    { theyHave: "A cosmetic-dentistry page that ranks on its own", youDont: "That phrase only in a paragraph" },
    { theyHave: "FAQ schema on the patient questions", youDont: "An FAQ with no FAQPage markup" },
  ],
  moves: [
    { title: "Mark up the FAQ you already wrote", detail: "The questions are on the page. FAQPage schema is the missing piece." },
    { title: "Give emergency visits their own page", detail: "Old Town Dental outranks you on the emergency prompt." },
  ],
};

const northline: Seed = {
  ranks: [
    { query: "best family law attorney in Austin, TX", searchPosition: 3, mapsPosition: 2, leaders: ["Barton Creek Family Law", "Northline Family Law"] },
    { query: "top rated family law attorney Austin, TX", searchPosition: 4, mapsPosition: 3, leaders: ["Lone Star Counsel", "Barton Creek Family Law"] },
    { query: "family law attorney near Austin, TX", searchPosition: null, mapsPosition: 5, leaders: ["Barton Creek Family Law", "Hill & River Attorneys"] },
    { query: "emergency family law attorney in Austin, TX", searchPosition: null, mapsPosition: null, leaders: ["Lone Star Counsel"] },
  ],
  business: { name: "Northline Family Law", rating: 4.4, count: 28 },
  competitors: [
    { name: "Barton Creek Family Law", rating: 4.7, count: 160 },
    { name: "Lone Star Counsel", rating: 4.6, count: 95 },
    { name: "Hill & River Attorneys", rating: 4.3, count: 70 },
  ],
  nap: [
    { field: "Name", website: "Northline Family Law", google: "Northline Family Law", yelp: "Not listed", consistent: false },
    { field: "Address", website: "300 Example Congress Ave, Austin, TX", google: "300 Example Congress Ave, Austin, TX", yelp: "Not listed", consistent: false },
    { field: "Phone", website: "(555) 010-0134", google: "(555) 010-0134", yelp: "Not listed", consistent: false },
  ],
  checksPassed: 8,
  checksTotal: 14,
  performance: 64,
  teaser: "Barton Creek Family Law has 160 Google reviews. Northline Family Law has 28, and no Yelp profile.",
  spy: [
    {
      name: "Barton Creek Family Law",
      mapsRank: 1,
      searchRank: 1,
      rating: 4.7,
      reviewCount: 160,
      reviewVelocity: "About 7 new Google reviews a month",
      keywords: ["divorce", "custody", "Austin"],
      website: "https://bartoncreek.example",
      performanceScore: 76,
      servicePages: 7,
      schema: true,
      faq: true,
      blog: true,
      listings: ["Google", "Yelp", "Avvo"],
      chatgpt: true,
    },
    {
      name: "Lone Star Counsel",
      mapsRank: 2,
      searchRank: 2,
      rating: 4.6,
      reviewCount: 95,
      reviewVelocity: "About 4 new Google reviews a month",
      keywords: ["divorce attorney"],
      website: "https://lonestar.example",
      performanceScore: 70,
      servicePages: 5,
      schema: true,
      faq: true,
      blog: false,
      listings: ["Google", "Yelp"],
      chatgpt: true,
    },
    {
      name: "Hill & River Attorneys",
      mapsRank: 4,
      searchRank: 5,
      rating: 4.3,
      reviewCount: 70,
      reviewVelocity: "About 2 new Google reviews a month",
      keywords: ["family law"],
      website: "https://hillriver.example",
      performanceScore: 61,
      servicePages: 2,
      schema: false,
      faq: false,
      blog: false,
      listings: ["Google"],
      chatgpt: false,
    },
  ],
  gaps: [
    { theyHave: "A Yelp and Avvo profile with the same phone", youDont: "No Yelp profile" },
    { theyHave: "Separate pages for divorce and custody", youDont: "One practice page covering every service" },
    { theyHave: "160 Google reviews", youDont: "28 reviews" },
  ],
  moves: [
    { title: "Open the Yelp profile with the Google phone", detail: "Barton Creek Family Law is listed in both places under one number." },
    { title: "Split divorce and custody onto their own pages", detail: "Those are the queries where Lone Star Counsel ranks ahead." },
  ],
};

const BY_ID: Record<string, Seed> = {
  "harbor-pine-hvac": harbor,
  "mesa-bright-dental": mesa,
  "northline-family-law": northline,
};

export function sampleLocalSeo(id: string, chatgpt: number | null): LocalSeo | null {
  const seed = BY_ID[id];
  return seed ? finish(seed, chatgpt) : null;
}

export function generatedLocalSeo(input: { businessName: string; city: string; category: string }, chatgpt: number | null): LocalSeo {
  const city = input.city.split(",")[0].trim();
  const category = input.category.trim();
  const names = ["Cedar & Co", "Northstar Local", "Bright Path Group"];
  return finish(
    {
      ranks: [
        { query: `best ${category} in ${input.city}`, searchPosition: 8, mapsPosition: null, leaders: names },
        { query: `top rated ${category} ${input.city}`, searchPosition: null, mapsPosition: 6, leaders: names.slice(0, 2) },
        { query: `${category} near ${input.city}`, searchPosition: null, mapsPosition: null, leaders: names },
      ],
      business: { name: input.businessName, rating: 4.0, count: 12 },
      competitors: names.map((name, index) => ({ name, rating: 4.7 - index * 0.1, count: 180 - index * 40 })),
      nap: [
        { field: "Name", website: input.businessName, google: input.businessName, yelp: "Not checked", consistent: false },
        { field: "Address", website: `400 Sample Street, ${city}`, google: "Not found", yelp: "Not checked", consistent: false },
        { field: "Phone", website: "(555) 010-0190", google: "Not found", yelp: "Not checked", consistent: false },
      ],
      checksPassed: 5,
      checksTotal: 14,
      performance: 52,
      teaser: `${names[0]} has about 180 Google reviews. ${input.businessName} has 12 in this sample.`,
      spy: names.map((name, index) => ({
        name,
        mapsRank: index + 1,
        searchRank: index + 1,
        rating: 4.7 - index * 0.1,
        reviewCount: 180 - index * 40,
        reviewVelocity: "Sample pace only",
        keywords: [category, city],
        website: "https://example.com",
        performanceScore: 70,
        servicePages: 4 - index,
        schema: index === 0,
        faq: index < 2,
        blog: index === 0,
        listings: ["Google"],
        chatgpt: index === 0,
      })),
      gaps: [
        { theyHave: `A page for “best ${category} in ${city}”`, youDont: "No page aimed at that search" },
        { theyHave: "More Google reviews", youDont: "A thin review count in this sample" },
      ],
      moves: [
        { title: "Publish one service page for the city", detail: `Use “${category}” and “${city}” in the title and the first paragraph.` },
        { title: "Ask recent customers for a Google review", detail: "The sample leaders are ahead on review count." },
      ],
    },
    chatgpt,
  );
}
