/**
 * The career record's rules (Promotion Mode, D236): what a promotion career opens with, what it may do, and when a
 * championship can first be crowned.
 */
import type { CareerFeature, CareerOpening, StoryWindow, World } from '../model/world';
import { calendarWeek } from './calendar';

export const CAREER_MODE = 'promotion-1952-v1' as const;
/** Eight seasons: January 1, 1952 to January 1, 1960. */
export const CAREER_LAST_TURN = 416 as const;
/** What release 1 opens with, earned or not. */
export const OPEN_FEATURES: readonly CareerFeature[] = Object.freeze(['touring', 'flagshipPlanning', 'localTV'] as const);
/** The First Champion story: offered in week 2, announced at week 4, crowned at 8, defended at 12. */
export const FIRST_CHAMPION_WINDOW: StoryWindow = Object.freeze({
  story: 'first-champion', feature: 'championships', introduction: 2,
  beats: Object.freeze([{ key: 'announce', week: 4 }, { key: 'crown', week: 8 }, { key: 'defend', week: 12 }] as const),
});

/** The record for a new promotion: the features it earned plus the open ones, once each, sorted, frozen. */
export function careerOpening(earned: readonly CareerFeature[], openingPay: CareerOpening['openingPay'] | null = 'trade-v1', talent: CareerOpening['market'] | null = null): CareerOpening {
  const features = Object.freeze([...new Set<CareerFeature>([...earned, ...OPEN_FEATURES])].sort());
  return Object.freeze({ mode: CAREER_MODE, features, lastTurn: CAREER_LAST_TURN, window: FIRST_CHAMPION_WINDOW, ...(openingPay ? { openingPay } : {}), ...(talent ? { market: talent, draw: 'names-v1' as const } : {}) });
}

/** Whether the world may use `f`: always without a record (today's rules), else only what the record lists. */
export const careerAllows = (world: Pick<World, 'career'>, f: CareerFeature): boolean => world.career === undefined || world.career.features.includes(f);

/** The earliest week a belt commissioned in `week` can be crowned: the second big show after it. */
export function earliestCrowning(week: number): number {
  let seen = 0;
  for (let w = week + 1; ; w++) if (calendarWeek(w).isBigShowWeek && ++seen === 2) return w;
}
