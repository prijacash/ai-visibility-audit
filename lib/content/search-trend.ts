export type SearchTrendPoint = {
  label: string;
  /** Share of discovery, from 0 to 100. */
  share: number;
};

export type SearchTrend = {
  title?: string;
  points: SearchTrendPoint[];
  /** Where the figures came from. Shown under the chart. */
  sources: string;
};

/**
 * Sourced "where search is going" figures. Null hides the section.
 * Leave this null until the numbers and their sources are ready.
 * Do not put estimates or placeholder shares here.
 */
export const searchTrend: SearchTrend | null = null;
