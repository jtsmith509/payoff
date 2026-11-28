import type { RngSource } from '../../core/rng';
import { isBlockedPersonName } from './blocklist';
import { CULTURES, americanFirstPool, heritageFirstPool } from './cultures/index';
import { chance, drawUnique, pickWeighted, type Weighted } from './random';
import { REGION_CULTURE_WEIGHTS } from './regions';
import { hasDuplicateWord } from './text';
import { CULTURE_IDS, eraAllows, type CultureId, type NamingContext, type Sex } from './types';

/**
 * How a person's first name relates to their culture:
 *  - `heritage`: first and last name both from the culture's own pools;
 *  - `americanized`: an everyday American first name with the culture's
 *    surname ("Frank Kowalski"). The only cross pattern the generator makes.
 */
export type NamePattern = 'heritage' | 'americanized';

/** A person's legal (real) name. */
export interface PersonName {
  readonly first: string;
  readonly last: string;
  /** "First Last". */
  readonly full: string;
  readonly culture: CultureId;
  readonly sex: Sex;
  readonly pattern: NamePattern;
}

export interface PersonNameOptions {
  /** Default 'male' (the 1950s wrestling roster). */
  readonly sex?: Sex;
  /** Force a heritage instead of drawing one from the region's weights. */
  readonly culture?: CultureId;
}

/** Heritage weights for a context, as a weighted list (only cultures valid in the era). */
export function cultureWeights(ctx: NamingContext): readonly Weighted<CultureId>[] {
  const row = REGION_CULTURE_WEIGHTS[ctx.era][ctx.region];
  const out: Weighted<CultureId>[] = [];
  for (const id of CULTURE_IDS) {
    const w = row[id];
    if (w !== undefined && w > 0 && eraAllows(CULTURES[id], ctx.era)) out.push({ value: id, weight: w });
  }
  return out;
}

/** Draw a heritage for a person in this region and era. One `nextFloat` draw. */
export function pickCulture(rng: RngSource, ctx: NamingContext): CultureId {
  return pickWeighted(rng, cultureWeights(ctx));
}

const MAX_ATTEMPTS = 64;

/**
 * Generate a coherent real name: first and last name from one heritage (or
 * the Americanized pattern for that heritage), never a famous real person,
 * never a repeated word ("Thomas Thomas").
 */
export function generatePersonName(rng: RngSource, ctx: NamingContext, opts: PersonNameOptions = {}): PersonName {
  const sex = opts.sex ?? 'male';
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const culture = CULTURES[opts.culture ?? pickCulture(rng, ctx)];
    const americanized = culture.americanizedFirstChance > 0 && chance(rng, culture.americanizedFirstChance);
    const first = (americanized ? americanFirstPool(sex) : heritageFirstPool(culture, sex)).draw(rng);
    const last = culture.surnames.draw(rng);
    const full = `${first} ${last}`;
    if (hasDuplicateWord(full) || isBlockedPersonName(full)) continue;
    return { first, last, full, culture: culture.id, sex, pattern: americanized ? 'americanized' : 'heritage' };
  }
  throw new Error('generatePersonName: could not draw an acceptable name');
}

/**
 * `generatePersonName`, redrawn until the full name is not in `taken`
 * (compared case- and punctuation-insensitively). Deterministic for a given
 * stream state and `taken`.
 */
export function generateUniquePersonName(rng: RngSource, ctx: NamingContext, taken: ReadonlySet<string>, opts: PersonNameOptions = {}): PersonName {
  return drawUnique(rng, taken, (r) => generatePersonName(r, ctx, opts), (p) => p.full);
}

/**
 * True when a first/last pair is one the generator could produce for
 * `culture`: both from its pools, or an Americanized first name with its
 * surname when the culture allows that pattern.
 */
export function isCoherentPair(first: string, last: string, culture: CultureId, sex: Sex = 'male'): boolean {
  const c = CULTURES[culture];
  if (!c.surnames.has(last)) return false;
  if (heritageFirstPool(c, sex).has(first)) return true;
  return c.americanizedFirstChance > 0 && americanFirstPool(sex).has(first);
}

/** Every culture for which (first, last) is coherent. Empty means the pair is incoherent. */
export function coherentCultures(first: string, last: string, sex: Sex = 'male'): CultureId[] {
  return CULTURE_IDS.filter((id) => isCoherentPair(first, last, id, sex));
}
