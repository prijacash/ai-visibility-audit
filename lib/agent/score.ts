import type {
  PresenceInput,
  ProfileSnapshot,
  ScoreBreakdown,
  WebsiteAudit,
} from "@/lib/types";

export const MENTION_POINTS = 45;
export const POSITION_POINTS = 25;
export const COVERAGE_POINTS = 20;
export const PRESENCE_POINTS = 10;

const PRESENCE_WEIGHTS: Record<keyof PresenceInput, number> = {
  faq: 2,
  schema: 2,
  nap: 2,
  contact: 1,
  booking: 1,
  google: 1,
  yelp: 1,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 1st place = 1, 5th place and worse = 0. Unranked mentions are scored by the caller. */
export function positionFactor(position: number | null, mentioned: boolean): number {
  if (!mentioned) return 0;
  if (position == null) return 0.45;
  return clamp(1 - (position - 1) / 4, 0, 1);
}

export function presencePoints(presence: PresenceInput): { points: number; measured: boolean } {
  let earned = 0;
  let possible = 0;
  for (const key of Object.keys(PRESENCE_WEIGHTS) as (keyof PresenceInput)[]) {
    const value = presence[key];
    if (value == null) continue;
    possible += PRESENCE_WEIGHTS[key];
    if (value) earned += PRESENCE_WEIGHTS[key];
  }
  if (possible === 0) return { points: 0, measured: false };
  return { points: (earned / possible) * PRESENCE_POINTS, measured: true };
}

export function presenceFrom(
  website: WebsiteAudit,
  google: ProfileSnapshot,
  yelp: ProfileSnapshot,
): PresenceInput {
  const siteKnown = website.fetched || website.source === "sample";
  return {
    faq: siteKnown ? website.hasFaqContent : null,
    schema: siteKnown ? website.schemaTypes.length > 0 : null,
    nap: siteKnown ? website.nap.consistent : null,
    contact: siteKnown ? website.hasContact : null,
    booking: siteKnown ? website.hasBooking : null,
    google: google.status === "found" ? true : google.status === "missing" ? false : null,
    yelp: yelp.status === "found" ? true : yelp.status === "missing" ? false : null,
  };
}

export function scoreAudit(input: {
  answers: { engine: string; mentioned: boolean; position: number | null }[];
  presence: PresenceInput;
}): ScoreBreakdown {
  const answers = input.answers;
  const mentions = answers.filter((answer) => answer.mentioned).length;
  const mentionRate = answers.length ? mentions / answers.length : 0;
  const mentionPoints = mentionRate * MENTION_POINTS;
  const positionPoints = answers.length
    ? (answers.reduce((sum, answer) => sum + positionFactor(answer.position, answer.mentioned), 0) /
        answers.length) *
      POSITION_POINTS
    : 0;
  const engines = new Set(answers.map((answer) => answer.engine));
  const mentionedEngines = new Set(
    answers.filter((answer) => answer.mentioned).map((answer) => answer.engine),
  );
  const coveragePoints =
    (engines.size ? mentionedEngines.size / engines.size : 0) * COVERAGE_POINTS;
  const presence = presencePoints(input.presence);
  const enginePoints = mentionPoints + positionPoints + coveragePoints;
  const raw = enginePoints + (presence.measured ? presence.points : 0);
  const scaled = presence.measured
    ? raw
    : enginePoints * (100 / (MENTION_POINTS + POSITION_POINTS + COVERAGE_POINTS));
  const overall =
    answers.length === 0 && !presence.measured ? 0 : clamp(Math.round(scaled), 0, 100);

  return {
    overall,
    mention: Math.round(mentionPoints),
    position: Math.round(positionPoints),
    coverage: Math.round(coveragePoints),
    presence: presence.measured ? Math.round(presence.points) : 0,
    presenceMeasured: presence.measured,
    mentionRate,
    mentions,
    answersScored: answers.length,
    enginesMentioned: mentionedEngines.size,
    enginesScored: engines.size,
  };
}
