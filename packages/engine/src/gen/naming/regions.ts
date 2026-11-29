import type { CultureId, Era, RegionId } from './types';

/** Display data for a region. */
export interface RegionInfo {
  readonly id: RegionId;
  readonly label: string;
  /** Two-letter state codes the region covers (approximate wrestling-geography grouping). */
  readonly states: readonly string[];
}

export const REGIONS: Readonly<Record<RegionId, RegionInfo>> = Object.freeze({
  northeast: { id: 'northeast', label: 'New England & Upstate New York', states: ['ME', 'NH', 'VT', 'MA', 'RI', 'CT', 'NY'] },
  midAtlantic: { id: 'midAtlantic', label: 'Mid-Atlantic', states: ['NY', 'NJ', 'PA', 'DE', 'MD', 'DC'] },
  greatLakes: { id: 'greatLakes', label: 'Great Lakes & Upper Midwest', states: ['OH', 'MI', 'IN', 'IL', 'WI', 'MN'] },
  plains: { id: 'plains', label: 'Central Plains', states: ['MO', 'KS', 'NE', 'IA', 'ND', 'SD'] },
  south: { id: 'south', label: 'Southeast', states: ['VA', 'WV', 'NC', 'SC', 'GA', 'AL'] },
  midSouth: { id: 'midSouth', label: 'Mid-South', states: ['TN', 'KY', 'AR', 'MS', 'OK', 'LA'] },
  texas: { id: 'texas', label: 'Texas & the Southwest', states: ['TX', 'NM', 'AZ'] },
  florida: { id: 'florida', label: 'Florida & the Gulf Coast', states: ['FL', 'AL', 'MS', 'LA'] },
  california: { id: 'california', label: 'California', states: ['CA'] },
  pacificNorthwest: { id: 'pacificNorthwest', label: 'Pacific Northwest', states: ['WA', 'OR', 'ID'] },
  mountainWest: { id: 'mountainWest', label: 'Mountain West', states: ['CO', 'UT', 'MT', 'WY', 'ID', 'NV'] },
});

/**
 * Relative heritage weights per region (not percentages; each row is
 * normalized when drawn). Judgment calls informed by the broad shape of the
 * 1950 census and the ethnic geography of the territory era: Irish, Italian,
 * Jewish and Polish weight in the Northeast and Great Lakes cities; German and
 * Scandinavian across the Midwest and Plains; Mexican-American in Texas, the
 * Southwest and California; Black American in the South, the Mid-South and
 * the big Northern cities; French-Canadian in New England, Cajun on the Gulf;
 * Czech in Texas and the Plains; Japanese- and Chinese-American on the West
 * Coast. Approximate by design.
 */
export const REGION_CULTURE_WEIGHTS: Readonly<Record<Era, Readonly<Record<RegionId, Readonly<Partial<Record<CultureId, number>>>>>>> = Object.freeze({
  '1950s': {
    northeast: {
      anglo: 22, irish: 20, italian: 14, french: 12, polish: 7, german: 5, jewishAmerican: 5, portuguese: 4, scottish: 3,
      blackAmerican: 3, greek: 2, scandinavian: 1, czechSlovak: 0.5, hungarian: 0.5, southSlavic: 0.3, chineseAmerican: 0.2,
    },
    midAtlantic: {
      anglo: 16, irish: 15, italian: 16, jewishAmerican: 10, german: 10, blackAmerican: 10, polish: 8, czechSlovak: 3,
      hungarian: 2, southSlavic: 2, greek: 2, scottish: 2, scandinavian: 0.5, french: 0.5, portuguese: 0.5,
      mexicanAmerican: 0.3, chineseAmerican: 0.3,
    },
    greatLakes: {
      anglo: 20, german: 18, polish: 12, irish: 10, italian: 8, blackAmerican: 8, scandinavian: 7, czechSlovak: 3,
      hungarian: 3, southSlavic: 3, jewishAmerican: 3, greek: 2, scottish: 2, french: 1.5, mexicanAmerican: 1,
    },
    plains: {
      anglo: 32, german: 25, scandinavian: 10, irish: 8, blackAmerican: 5, czechSlovak: 4, scottish: 3, polish: 2,
      italian: 2, mexicanAmerican: 2, french: 1, jewishAmerican: 1, greek: 0.5, hungarian: 0.5, southSlavic: 0.5,
    },
    south: {
      anglo: 45, blackAmerican: 30, scottish: 8, irish: 6, german: 4, italian: 1.5, french: 1, jewishAmerican: 1, greek: 1,
      polish: 0.3,
    },
    midSouth: {
      anglo: 45, blackAmerican: 25, scottish: 8, irish: 7, german: 5, french: 2, italian: 1, mexicanAmerican: 1,
      jewishAmerican: 0.5, czechSlovak: 0.3,
    },
    texas: {
      anglo: 38, mexicanAmerican: 25, blackAmerican: 12, german: 8, irish: 5, scottish: 4, czechSlovak: 3, italian: 1.5,
      french: 1, polish: 1, jewishAmerican: 0.5, greek: 0.3, chineseAmerican: 0.2,
    },
    florida: {
      anglo: 34, blackAmerican: 24, french: 8, irish: 6, scottish: 5, german: 5, italian: 5, jewishAmerican: 3, greek: 2,
      mexicanAmerican: 2, polish: 0.5,
    },
    california: {
      anglo: 34, mexicanAmerican: 14, irish: 8, german: 8, italian: 8, blackAmerican: 6, jewishAmerican: 4, scandinavian: 3,
      portuguese: 3, japaneseAmerican: 3, scottish: 3, chineseAmerican: 2, southSlavic: 1.5, french: 1, greek: 1, polish: 1,
      hungarian: 0.3,
    },
    pacificNorthwest: {
      anglo: 36, scandinavian: 14, german: 12, irish: 9, scottish: 5, italian: 4, japaneseAmerican: 2, blackAmerican: 2,
      southSlavic: 1.5, chineseAmerican: 1, french: 1, polish: 1, greek: 1, jewishAmerican: 1,
    },
    mountainWest: {
      anglo: 45, german: 10, mexicanAmerican: 8, scandinavian: 7, irish: 7, scottish: 5, italian: 3, southSlavic: 2, greek: 2,
      blackAmerican: 1, polish: 1, japaneseAmerican: 0.5, czechSlovak: 0.5,
    },
  },
});
