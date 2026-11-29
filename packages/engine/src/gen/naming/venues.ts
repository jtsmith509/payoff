import type { RngSource } from '../../core/rng';
import { isBlockedVenueName } from './blocklist';
import type { CityTier } from './cities';
import { drawUnique, pick, pickWeighted, words } from './random';
import { formProblems } from './text';
import { eraAllows, type Era, type NamingContext, type RegionId } from './types';

/*
 * Venue names are always "<distinguishing invented element> <venue type>":
 * a benefactor ("Harlan Memorial Coliseum"), a neighbourhood ("Eastside
 * Armory"), a street ("Fourth Street Athletic Club") or an invented county
 * ("Tolliver County Fairgrounds Arena"). The real city is NOT part of the
 * name: "<Real City> Municipal Auditorium" usually names a real building, so
 * the city is attached separately by the caller (docs/NAMING.md).
 */

/** How the distinguishing element is formed. */
export type VenuePrefix = 'benefactorMemorial' | 'benefactor' | 'neighborhood' | 'street' | 'county' | 'post';

export interface VenueKindDef {
  /** The type words, e.g. "National Guard Armory". */
  readonly kind: string;
  readonly prefixes: readonly VenuePrefix[];
  /** City tiers this kind suits. */
  readonly tiers: readonly CityTier[];
  /** Approximate wrestling capacity. */
  readonly capacity: readonly [number, number];
  readonly regions?: readonly RegionId[];
  readonly weight?: number;
  readonly eras?: readonly Era[];
}

const ALL_TIERS: readonly CityTier[] = ['town', 'city', 'large', 'metro'];

export const VENUE_KINDS: readonly VenueKindDef[] = [
  { kind: 'American Legion Hall', prefixes: ['post', 'neighborhood'], tiers: ['town', 'city'], capacity: [300, 900], weight: 1.5 },
  { kind: 'VFW Hall', prefixes: ['post', 'neighborhood'], tiers: ['town', 'city'], capacity: [250, 700], weight: 0.8 },
  { kind: 'High School Gymnasium', prefixes: ['benefactor', 'county'], tiers: ['town'], capacity: [400, 1200], weight: 1 },
  { kind: 'National Guard Armory', prefixes: ['neighborhood', 'street'], tiers: ['town', 'city', 'large'], capacity: [1200, 4000], weight: 1.2 },
  { kind: 'Armory', prefixes: ['neighborhood', 'street', 'benefactor'], tiers: ['town', 'city', 'large', 'metro'], capacity: [1200, 4500], weight: 1 },
  { kind: 'Fairgrounds Arena', prefixes: ['county'], tiers: ['town', 'city'], capacity: [800, 3000], weight: 1.2 },
  { kind: 'Fairgrounds Coliseum', prefixes: ['county'], tiers: ['town', 'city', 'large'], capacity: [1500, 5000], weight: 0.8 },
  { kind: 'Memorial Hall', prefixes: ['benefactorMemorial'], tiers: ['town', 'city', 'large'], capacity: [800, 3000], weight: 1.2 },
  { kind: 'Memorial Auditorium', prefixes: ['benefactorMemorial'], tiers: ['city', 'large', 'metro'], capacity: [2000, 6000], weight: 1 },
  { kind: 'Memorial Coliseum', prefixes: ['benefactorMemorial'], tiers: ['city', 'large', 'metro'], capacity: [3000, 9000], weight: 1 },
  { kind: 'Municipal Auditorium', prefixes: ['benefactor'], tiers: ['city', 'large', 'metro'], capacity: [2000, 7000], weight: 1.2 },
  { kind: 'Civic Auditorium', prefixes: ['benefactor'], tiers: ['city', 'large'], capacity: [1500, 5000], weight: 0.8 },
  { kind: 'City Auditorium', prefixes: ['benefactor'], tiers: ['town', 'city', 'large'], capacity: [1000, 4000], weight: 0.8 },
  { kind: 'Coliseum', prefixes: ['benefactor', 'neighborhood'], tiers: ['large', 'metro'], capacity: [4000, 10000], weight: 1 },
  { kind: 'Sportatorium', prefixes: ['benefactor', 'neighborhood', 'street'], tiers: ['city', 'large', 'metro'], capacity: [2000, 5000], regions: ['texas', 'south', 'midSouth', 'florida'], weight: 1.2 },
  { kind: 'Athletic Club', prefixes: ['benefactor', 'neighborhood', 'street'], tiers: ALL_TIERS, capacity: [400, 1500], weight: 1.2 },
  { kind: 'Garden', prefixes: ['benefactor', 'neighborhood'], tiers: ['large', 'metro'], capacity: [5000, 14000], regions: ['northeast', 'midAtlantic', 'greatLakes', 'plains'], weight: 1 },
  { kind: 'Arena', prefixes: ['benefactor', 'neighborhood', 'street'], tiers: ['city', 'large', 'metro'], capacity: [2000, 8000], weight: 1.2 },
  { kind: 'Sports Arena', prefixes: ['benefactor', 'neighborhood', 'street'], tiers: ['city', 'large', 'metro'], capacity: [2000, 7000], weight: 0.8 },
  { kind: 'Field', prefixes: ['benefactor'], tiers: ['city', 'large', 'metro'], capacity: [4000, 15000], weight: 0.4 },
  { kind: 'Turner Hall', prefixes: ['neighborhood', 'street'], tiers: ['town', 'city', 'large'], capacity: [500, 1500], regions: ['greatLakes', 'plains', 'midAtlantic', 'texas'], weight: 0.8 },
  { kind: 'Labor Temple', prefixes: ['neighborhood', 'street'], tiers: ['city', 'large', 'metro'], capacity: [600, 2000], regions: ['greatLakes', 'midAtlantic', 'northeast', 'pacificNorthwest', 'california'], weight: 0.6 },
  { kind: 'Pavilion', prefixes: ['benefactor', 'neighborhood'], tiers: ['town', 'city'], capacity: [600, 2500], weight: 0.8 },
];

/**
 * Invented benefactor and namesake surnames for venues, counties and posts.
 * Checked against the real-venue word list (no Kiel, Cobo, Ellis, Hirsch,
 * Boutwell, Rogers, ...).
 */
export const VENUE_BENEFACTORS: readonly string[] = words(`
  Harlan Whitcomb Pruett Ashby Calloway Delmont Fairchild Garland Hollister Kendrick Langford Merriwether Prescott
  Radcliffe Stanhope Thayer Underwood Whitaker Ainsworth Bramwell Carrington Dunmore Ellsworth Fenwick Gilmer Hadley
  Hartsell Holloway Ingersoll Jessup Kimbrell Lattimer Lockwood Mabry Marbury Northcutt Oakley Pemberton Quimby
  Ransome Rutherford Satterlee Sedgwick Thornbury Tolliver Truesdell Upchurch Vandiver Wadsworth Wexford
  Winslow Yardley Abernethy Bancroft Brigham Cartwright Chatfield Coburn Crandall Dabney Eastman
  Fairbanks Garrison Granger Haverford Hendricks Hollingsworth Kincaid McAllister Norwood Osgood Partridge
  Prentiss Rowland Sheffield Thackeray Townsend Waverly Whitlock Willoughby Woodbury
`);

/** Invented-sounding neighbourhood prefixes (generic; no real wrestling-venue neighbourhoods such as Sunnyside or Ridgewood). */
export const VENUE_NEIGHBORHOODS: readonly string[] = words(`
  Eastside Westside Northside Southside North_End South_End East_End West_End Lakeside Bayside Harborside
  Hillcrest Fairview Mill_District Stockyards Depot Riverfront Uptown Old_Town Railyard Foundry Levee Wharf Waterfront
  Union_Square Market_District Brookside Parkside Cedar_Hill Oak_Grove Pine_Ridge Elmwood Maplewood Highland_Park
`);

/** Street prefixes. */
export const VENUE_STREETS: readonly string[] = words(`
  First_Street Second_Street Third_Street Fourth_Street Fifth_Street Sixth_Street Seventh_Street Eighth_Street
  Ninth_Street Tenth_Street Main_Street Market_Street Grand_Avenue Broad_Street Front_Street Water_Street
  Commerce_Street Elm_Street Pine_Street Center_Street Union_Avenue Railroad_Avenue Canal_Street Mill_Street
  Depot_Street Court_Street Church_Street Spring_Street Locust_Street Walnut_Street
`);

/** A generated venue. */
export interface VenueName {
  /** The venue's proper name, without the city: "Harlan Memorial Coliseum". */
  readonly name: string;
  /** The venue type words: "Memorial Coliseum". */
  readonly kind: string;
  /** Approximate wrestling capacity range for the kind. */
  readonly capacity: readonly [number, number];
}

export interface VenueOptions {
  /** Size of the town the venue is in; defaults to 'city'. */
  readonly tier?: CityTier;
  /** Force a venue kind (one of `VENUE_KINDS[].kind`). */
  readonly kind?: string;
}

function prefixText(rng: RngSource, prefix: VenuePrefix): string {
  switch (prefix) {
    case 'benefactorMemorial':
    case 'benefactor':
      return pick(rng, VENUE_BENEFACTORS);
    case 'neighborhood':
      return pick(rng, VENUE_NEIGHBORHOODS);
    case 'street':
      return pick(rng, VENUE_STREETS);
    case 'county':
      return `${pick(rng, VENUE_BENEFACTORS)} County`;
    case 'post':
      return `${pick(rng, VENUE_BENEFACTORS)} Post`;
  }
}

/** Venue kinds that suit a context and town size. */
export function venueKindsFor(ctx: NamingContext, tier: CityTier): VenueKindDef[] {
  return VENUE_KINDS.filter((k) => k.tiers.includes(tier) && (!k.regions || k.regions.includes(ctx.region)) && eraAllows(k, ctx.era));
}

const MAX_ATTEMPTS = 64;

/** Generate a fictional venue name suited to the region and town size. */
export function generateVenueName(rng: RngSource, ctx: NamingContext, opts: VenueOptions = {}): VenueName {
  const tier = opts.tier ?? 'city';
  const kinds = opts.kind ? VENUE_KINDS.filter((k) => k.kind === opts.kind) : venueKindsFor(ctx, tier);
  if (!kinds.length) throw new Error(`generateVenueName: no venue kind for ${opts.kind ?? tier} in ${ctx.region}`);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const def = pickWeighted(rng, kinds.map((k) => ({ value: k, weight: k.weight ?? 1 })));
    const prefix = pick(rng, def.prefixes);
    // "Memorial" kinds already carry the word; the prefix is just the benefactor.
    const name = `${prefixText(rng, prefix)} ${def.kind}`;
    if (formProblems(name).length || isBlockedVenueName(name)) continue;
    return { name, kind: def.kind, capacity: def.capacity };
  }
  throw new Error('generateVenueName: could not draw an acceptable name');
}

/** `generateVenueName`, redrawn until the name is not in `taken`. */
export function generateUniqueVenueName(rng: RngSource, ctx: NamingContext, taken: ReadonlySet<string>, opts: VenueOptions = {}): VenueName {
  return drawUnique(rng, taken, (r) => generateVenueName(r, ctx, opts), (v) => v.name);
}
