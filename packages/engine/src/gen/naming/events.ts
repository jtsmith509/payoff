import type { RngSource } from '../../core/rng';
import { isBlockedEventName } from './blocklist';
import { REGION_DESCRIPTORS } from './organizations';
import { chance, drawUnique, pick, pickWeighted, type Weighted } from './random';
import { formProblems, hasDuplicateWord } from './text';
import { eraAllows, type Era, type NamingContext, type RegionId } from './types';
import { VENUE_BENEFACTORS } from './venues';

/*
 * Show, event, feud and stipulation names. Occasions list the show words that
 * suit them, so a pairing never clashes ("Christmas Night Grudge Card", never
 * "Christmas Night Fiesta"). Regional occasions only appear in their regions.
 */

export type Season = 'winter' | 'spring' | 'summer' | 'fall';

export interface OccasionDef {
  readonly text: string;
  readonly season: Season;
  /** Show words that suit this occasion. */
  readonly words: readonly string[];
  readonly regions?: readonly RegionId[];
  readonly eras?: readonly Era[];
}

const NORTH: readonly RegionId[] = ['northeast', 'midAtlantic', 'greatLakes', 'plains', 'mountainWest', 'pacificNorthwest'];
const COW_COUNTRY: readonly RegionId[] = ['texas', 'mountainWest', 'plains', 'midSouth'];

export const OCCASIONS: readonly OccasionDef[] = [
  { text: "New Year's Night", season: 'winter', words: ['Spectacular', 'Grudge Card', 'Classic', 'Showdown', 'Gala'] },
  { text: "Washington's Birthday", season: 'winter', words: ['Spectacular', 'Classic', 'Grudge Card'] },
  { text: 'Mardi Gras', season: 'winter', words: ['Spectacular', 'Extravaganza', 'Jubilee'], regions: ['florida'] },
  { text: "St. Patrick's Night", season: 'spring', words: ['Spectacular', 'Jamboree', 'Grudge Card', 'Gala'], regions: ['northeast', 'midAtlantic', 'greatLakes', 'plains'] },
  { text: 'Spring Thaw', season: 'spring', words: ['Showdown', 'Classic', 'Spectacular'], regions: NORTH },
  { text: 'Apple Blossom', season: 'spring', words: ['Spectacular', 'Classic', 'Jubilee'], regions: ['pacificNorthwest', 'midAtlantic', 'northeast'] },
  { text: 'Cinco de Mayo', season: 'spring', words: ['Fiesta', 'Spectacular', 'Classic'], regions: ['texas', 'california'] },
  { text: 'Memorial Day', season: 'spring', words: ['Spectacular', 'Classic', 'Carnival', 'Showdown'] },
  { text: 'Fourth of July', season: 'summer', words: ['Spectacular', 'Jamboree', 'Carnival', 'Extravaganza', 'Classic'] },
  { text: 'Independence Day', season: 'summer', words: ['Spectacular', 'Classic', 'Extravaganza'] },
  { text: 'Midsummer', season: 'summer', words: ['Classic', 'Carnival', 'Showdown', 'Jamboree'] },
  { text: 'County Fair', season: 'summer', words: ['Showdown', 'Jamboree', 'Spectacular'] },
  { text: 'Rodeo Week', season: 'summer', words: ['Roundup', 'Showdown', 'Jamboree'], regions: COW_COUNTRY },
  { text: 'Wheat Harvest', season: 'summer', words: ['Jamboree', 'Showdown', 'Spectacular'], regions: ['plains'] },
  { text: 'Peach Festival', season: 'summer', words: ['Jamboree', 'Spectacular'], regions: ['south'] },
  { text: 'Shrimp Festival', season: 'summer', words: ['Jamboree', 'Spectacular'], regions: ['florida'] },
  { text: 'Gold Rush Days', season: 'summer', words: ['Jamboree', 'Spectacular', 'Showdown'], regions: ['california'] },
  { text: 'Lumberjack Days', season: 'summer', words: ['Jamboree', 'Showdown'], regions: ['pacificNorthwest', 'greatLakes'] },
  { text: 'State Fair', season: 'fall', words: ['Spectacular', 'Classic', 'Showdown', 'Jamboree'] },
  { text: 'Labor Day', season: 'fall', words: ['Spectacular', 'Classic', 'Showdown', 'Jamboree', 'Carnival'] },
  { text: 'Harvest Moon', season: 'fall', words: ['Spectacular', 'Jamboree', 'Jubilee', 'Classic', 'Carnival'] },
  { text: 'Oktoberfest', season: 'fall', words: ['Spectacular', 'Classic', 'Jamboree'], regions: ['greatLakes', 'plains', 'texas', 'midAtlantic'] },
  { text: 'Cotton Festival', season: 'fall', words: ['Spectacular', 'Jamboree', 'Classic'], regions: ['south', 'midSouth', 'texas'] },
  { text: 'Homecoming', season: 'fall', words: ['Spectacular', 'Classic', 'Showdown'] },
  { text: 'Halloween Night', season: 'fall', words: ['Grudge Card', 'Showdown', 'Spectacular'] },
  { text: 'Thanksgiving Night', season: 'fall', words: ['Spectacular', 'Classic', 'Grudge Card', 'Showdown'] },
  { text: "Founders' Day", season: 'fall', words: ['Spectacular', 'Classic', 'Jubilee'] },
  { text: 'Christmas Night', season: 'winter', words: ['Grudge Card', 'Spectacular', 'Classic', 'Gala'] },
];

export const WEEKDAYS: readonly string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export type ShowKind = 'weekly' | 'major' | 'tentpole';

/** A generated show or event. */
export interface ShowName {
  readonly name: string;
  readonly kind: ShowKind;
  /** Season for occasion-based shows. */
  readonly season?: Season;
}

export interface ShowOptions {
  /** Default 'major'. */
  readonly kind?: ShowKind;
  /** Restrict occasion-based shows to a season. */
  readonly season?: Season;
}

function occasionsFor(ctx: NamingContext, season?: Season): OccasionDef[] {
  return OCCASIONS.filter((o) => (!o.regions || o.regions.includes(ctx.region)) && eraAllows(o, ctx.era) && (!season || o.season === season));
}

function buildShow(rng: RngSource, ctx: NamingContext, kind: ShowKind, season?: Season): ShowName {
  if (kind === 'weekly') {
    const day = pick(rng, WEEKDAYS);
    const form = pick(rng, ['Night Wrestling', 'Night Mat Card', 'Night at the Matches']);
    return { name: `${day} ${form}`, kind };
  }
  if (kind === 'tentpole' && !season) {
    const r = rng.nextFloat();
    if (r < 0.15) return { name: `${pick(rng, VENUE_BENEFACTORS)} Memorial ${pick(rng, ['Cup', 'Trophy', 'Tournament'])}`, kind };
    if (r < 0.27) return { name: `${pick(rng, REGION_DESCRIPTORS[ctx.region])} ${pick(rng, ['Classic', 'Jubilee', 'Cup'])}`, kind };
  }
  const occasions = occasionsFor(ctx, season);
  if (!occasions.length) throw new Error(`generateShowName: no occasion for ${season ?? 'any season'} in ${ctx.region}`);
  const occ = pick(rng, occasions);
  const word = pick(rng, occ.words);
  let prefix = '';
  if (kind === 'tentpole') {
    const r = rng.nextFloat();
    prefix = r < 0.3 ? 'Annual ' : r < 0.45 ? 'Big ' : r < 0.55 ? 'Grand ' : '';
  } else if (chance(rng, 0.15)) {
    prefix = 'Big ';
  }
  // "Big Spring Thaw" would read as the town of Big Spring, Texas.
  if (prefix === 'Big ' && occ.text.startsWith('Spring')) prefix = '';
  return { name: `${prefix}${occ.text} ${word}`, kind, season: occ.season };
}

const MAX_ATTEMPTS = 64;

/** Generate a show name: a weekly card, a major show, or the annual tentpole. */
export function generateShowName(rng: RngSource, ctx: NamingContext, opts: ShowOptions = {}): ShowName {
  const kind = opts.kind ?? 'major';
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const show = buildShow(rng, ctx, kind, opts.season);
    if (formProblems(show.name).length || isBlockedEventName(show.name)) continue;
    return show;
  }
  throw new Error('generateShowName: could not draw an acceptable name');
}

/** `generateShowName`, redrawn until the name is not in `taken`. */
export function generateUniqueShowName(rng: RngSource, ctx: NamingContext, taken: ReadonlySet<string>, opts: ShowOptions = {}): ShowName {
  return drawUnique(rng, taken, (r) => generateShowName(r, ctx, opts), (s) => s.name);
}

// ---- feuds ---------------------------------------------------------------

export interface FeudPlace {
  readonly text: string;
  readonly regions?: readonly RegionId[];
}

/** Where the incident that started a feud happened. */
export const FEUD_PLACES: readonly FeudPlace[] = [
  { text: 'Courthouse Steps' }, { text: 'Parking Lot' }, { text: 'Train Depot' }, { text: 'Bus Station' }, { text: 'Barbershop' },
  { text: 'Diner' }, { text: 'Pool Hall' }, { text: 'Hotel Lobby' }, { text: 'Television Studio' }, { text: 'Dressing Room' },
  { text: 'County Fair' }, { text: 'Ballpark' }, { text: 'Gas Station' }, { text: 'Dance Hall' }, { text: 'Used Car Lot' },
  { text: 'Radio Station' }, { text: 'Newsstand' }, { text: 'Drugstore' }, { text: 'Airport' }, { text: 'Lumber Yard' },
  { text: 'Feed Store', regions: ['plains', 'south', 'midSouth', 'texas', 'mountainWest'] },
  { text: 'Stockyards', regions: ['texas', 'plains'] },
  { text: 'Rodeo Grounds', regions: ['texas', 'mountainWest', 'plains'] },
  { text: 'Grain Elevator', regions: ['plains'] },
  { text: 'Sawmill', regions: ['pacificNorthwest', 'south'] },
  { text: 'Fishing Pier', regions: ['florida', 'california', 'northeast'] },
  { text: 'Riverboat', regions: ['midSouth'] },
  { text: 'Steel Mill', regions: ['greatLakes', 'midAtlantic'] },
  { text: 'Union Hall', regions: ['greatLakes', 'midAtlantic', 'northeast', 'pacificNorthwest'] },
  { text: 'Boardwalk', regions: ['midAtlantic', 'northeast', 'florida'] },
];

/** The object a feud is "about". */
export const FEUD_OBJECTS: readonly string[] = [
  'Stolen Trophy', 'Torn Robe', 'Broken Cane', 'Missing Belt', 'Torn Mask', 'Ripped Contract', 'Unpaid Purse', 'Thrown Chair',
  'Lost Wager', 'Forged Contract', 'Ruined Suit', 'Broken Mirror',
];

const PLACE_NOUNS: readonly Weighted<string>[] = [
  { value: 'Grudge', weight: 3 }, { value: 'Feud', weight: 2 }, { value: 'Incident', weight: 2 }, { value: 'Affair', weight: 1.5 },
  { value: 'Brawl', weight: 1.5 }, { value: 'Ambush', weight: 1 }, { value: 'Showdown', weight: 1 }, { value: 'War', weight: 0.5 },
];
const OBJECT_NOUNS: readonly Weighted<string>[] = [
  { value: 'Grudge', weight: 3 }, { value: 'Feud', weight: 2 }, { value: 'Affair', weight: 2 }, { value: 'Incident', weight: 1.5 },
  { value: 'Vendetta', weight: 1 }, { value: 'Controversy', weight: 1 },
];
const RIVAL_NOUNS: readonly Weighted<string>[] = [
  { value: 'Feud', weight: 3 }, { value: 'War', weight: 2 }, { value: 'Rivalry', weight: 2 }, { value: 'Grudge', weight: 1 },
  { value: 'Vendetta', weight: 1 },
];

/** A generated feud name. */
export interface FeudName {
  /** "Courthouse Steps Grudge". */
  readonly name: string;
  /** "the Courthouse Steps Grudge". */
  readonly inProse: string;
}

export interface FeudOptions {
  /** The two feuding wrestlers' surnames (or short names); enables "Dolan-Mullins Feud". */
  readonly rivals?: readonly [string, string];
}

/** Generate a feud name from an incident place, an object, or the rivals' names. */
export function generateFeudName(rng: RngSource, ctx: NamingContext, opts: FeudOptions = {}): FeudName {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const r = rng.nextFloat();
    let name: string;
    const rivals = opts.rivals;
    if (rivals && rivals[0] !== rivals[1] && r < 0.3) {
      name = `${rivals[0]}-${rivals[1]} ${pickWeighted(rng, RIVAL_NOUNS)}`;
    } else if (r < 0.75) {
      const places = FEUD_PLACES.filter((p) => !p.regions || p.regions.includes(ctx.region));
      name = `${pick(rng, places).text} ${pickWeighted(rng, PLACE_NOUNS)}`;
    } else {
      name = `${pick(rng, FEUD_OBJECTS)} ${pickWeighted(rng, OBJECT_NOUNS)}`;
    }
    if (formProblems(name).length || hasDuplicateWord(name) || isBlockedEventName(name)) continue;
    return { name, inProse: `the ${name}` };
  }
  throw new Error('generateFeudName: could not draw an acceptable name');
}

// ---- stipulations --------------------------------------------------------

export interface StipulationDef {
  readonly name: string;
  readonly weight: number;
  readonly regions?: readonly RegionId[];
  readonly eras?: readonly Era[];
}

/** Era-typical match stipulations. */
export const STIPULATIONS: readonly StipulationDef[] = [
  { name: 'Loser Leaves Town', weight: 3 },
  { name: 'Two Out of Three Falls', weight: 3 },
  { name: 'Texas Death Match', weight: 2 },
  { name: 'No Time Limit', weight: 1.5 },
  { name: 'No Disqualification', weight: 1.5 },
  { name: 'Lumberjack Match', weight: 1.5 },
  { name: 'Grudge Match', weight: 1.5 },
  { name: 'Loser Leaves the Territory', weight: 1 },
  { name: 'Strap Match', weight: 1 },
  { name: 'Dog Collar Match', weight: 1 },
  { name: 'Handicap Match', weight: 1 },
  { name: 'Battle Royal', weight: 1 },
  { name: 'Boxer vs. Wrestler', weight: 1 },
  { name: 'Bullrope Match', weight: 1, regions: ['texas', 'mountainWest', 'plains', 'midSouth'] },
  { name: 'Steel Cage Match', weight: 0.5 },
];

/** Draw a stipulation suited to the region and era. */
export function generateStipulation(rng: RngSource, ctx: NamingContext): string {
  const options = STIPULATIONS.filter((s) => (!s.regions || s.regions.includes(ctx.region)) && eraAllows(s, ctx.era)).map((s) => ({ value: s.name, weight: s.weight }));
  return pickWeighted(rng, options);
}
