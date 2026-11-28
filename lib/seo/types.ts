export type RankRow = {
  query: string;
  searchPosition: number | null;
  mapsPosition: number | null;
  leaders: string[];
};

export type ReviewRow = {
  name: string;
  rating: number;
  count: number;
};

export type NapRow = {
  field: "Name" | "Address" | "Phone";
  website: string;
  google: string;
  yelp: string;
  consistent: boolean;
};

export type SpyCompetitor = {
  name: string;
  mapsRank: number | null;
  searchRank: number | null;
  rating: number;
  reviewCount: number;
  reviewVelocity: string;
  keywords: string[];
  website: string;
  performanceScore: number;
  servicePages: number;
  schema: boolean;
  faq: boolean;
  blog: boolean;
  listings: string[];
  chatgpt: boolean;
};

export type SpyGap = {
  theyHave: string;
  youDont: string;
};

export type SpyMove = {
  title: string;
  detail: string;
};

export type SectionScores = {
  google: number;
  reviews: number;
  website: number | null;
  listings: number;
  chatgpt: number | null;
  overall: number;
};

export type LocalSeo = {
  ranks: RankRow[];
  reviews: { business: ReviewRow; competitors: ReviewRow[] };
  nap: NapRow[];
  sections: SectionScores;
  spy: {
    teaser: string;
    competitors: SpyCompetitor[];
    gaps: SpyGap[];
    moves: SpyMove[];
  };
};
