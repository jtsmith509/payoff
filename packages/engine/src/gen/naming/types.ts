/**
 * Shared types for the naming generator (docs/NAMING.md).
 *
 * Everything here is data or a pure function of an `RngSource`; nothing reads
 * the clock, the environment or global randomness.
 */

/**
 * Eras the naming data knows. Only the 1950s territory era exists today; data
 * entries may carry an `eras` tag so later eras can add or retire names
 * without touching the generators.
 */
export const ERAS = ['1950s'] as const;
export type Era = (typeof ERAS)[number];

/**
 * US regions used to weight heritage and to flavour places. Regions are
 * broader than wrestling territories: a territory loop sits inside one region.
 */
export const REGION_IDS = [
  'northeast',
  'midAtlantic',
  'greatLakes',
  'plains',
  'south',
  'midSouth',
  'texas',
  'florida',
  'california',
  'pacificNorthwest',
  'mountainWest',
] as const;
export type RegionId = (typeof REGION_IDS)[number];

/** Heritage pools ("name cultures"). A person's first and last name always come from one culture. */
export const CULTURE_IDS = [
  'anglo',
  'irish',
  'scottish',
  'german',
  'scandinavian',
  'italian',
  'polish',
  'czechSlovak',
  'hungarian',
  'southSlavic',
  'greek',
  'french',
  'portuguese',
  'jewishAmerican',
  'mexicanAmerican',
  'blackAmerican',
  'japaneseAmerican',
  'chineseAmerican',
] as const;
export type CultureId = (typeof CULTURE_IDS)[number];

export type Sex = 'male' | 'female';

/** Wrestler alignment as the naming layer sees it. */
export type Alignment = 'face' | 'heel';

/** The small context every generator takes. */
export interface NamingContext {
  readonly era: Era;
  readonly region: RegionId;
}

/** True when an entry tagged with `eras` (or untagged, meaning every era) is valid in `era`. */
export function eraAllows(entry: { readonly eras?: readonly Era[] }, era: Era): boolean {
  return entry.eras === undefined || entry.eras.includes(era);
}
