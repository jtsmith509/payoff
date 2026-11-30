import { RngStream, seedStream, type RngSource } from '../core/rng';
import type { Alignment } from '../model/types';
import { MASK_ADJECTIVES, MASK_MISTER, MASK_NOUNS } from './naming/ring-names';
import { REGION_IDS, coherentCultures, generateRingName, generateUniqueRingName, type CultureId, type NamingContext, type PersonName, type RegionId, type RingName } from './naming/index';

/**
 * Ring names (D118): a wrestler is billed under a ring name from the naming generator (docs/NAMING.md), matched to his
 * side, heritage and the territory's region: about half are decorated ("Iron" Gene Logan, Mad Dog Baum, Sailor Peter
 * Kucharski, a masked man, a foreign-menace heel), the rest plain. Drawn from the `naming` stream only, so no other
 * stream, and no result, moves. His legal name stays on the record; the office knows who is under the mask.
 */

/** The territory's region for naming, fixed by the seed. */
export function territoryRegion(seed: number): RegionId {
  const r = new RngStream(seedStream(seed, 'naming_region'));
  return REGION_IDS[Math.floor(r.nextFloat() * REGION_IDS.length)]!;
}

/** A legal name as the generator's person: the first heritage the pair fits, else Anglo-American. */
export function personFromLegal(legal: string): PersonName {
  const [first = legal, ...rest] = legal.split(' ');
  const last = rest.join(' ') || legal;
  const fits = coherentCultures(first, last);
  const culture: CultureId = fits[0] ?? 'anglo';
  return { first, last, full: legal, culture, sex: 'male', pattern: fits.length ? 'heritage' : 'americanized' };
}

const PARTICLES = new Set(['the', 'of', 'von', 'van', 'der', 'den', 'de', 'del', 'la', 'le', 'el', 'du', 'da', 'di', 'mr', 'and']);
const words = (s: string): string[] => s.toLowerCase().replace(/["'\u201c\u201d.,]/g, '').split(/\s+/).filter((x) => x && !PARTICLES.has(x));
const DISTINCT_TRIES = 60;

/**
 * A ring name for a wrestler with this legal name and side, not already billed in the territory, and (so the fans can
 * tell men apart) sharing no gimmick word with a name already billed: no second "Red", no Crimson Defender beside a
 * Crimson Challenger. After DISTINCT_TRIES draws it settles for a name that is merely unbilled.
 */
export function billedName(rng: RngSource, seed: number, legal: string, alignment: Alignment, taken: ReadonlySet<string>): RingName {
  const ctx: NamingContext = { era: '1950s', region: territoryRegion(seed) };
  const person = personFromLegal(legal);
  const billed = new Set([...taken].map((t) => t.toLowerCase()));
  const used = new Set([...taken].flatMap(words));
  const own = new Set(words(legal));
  for (let i = 0; i < DISTINCT_TRIES; i++) {
    const x = generateRingName(rng, ctx, person, { alignment });
    if (!billed.has(x.display.toLowerCase()) && !words(x.display).some((t) => !own.has(t) && used.has(t))) return x;
  }
  return generateUniqueRingName(rng, ctx, person, taken, { alignment });
}

const MASK_ADJ = new Set(MASK_ADJECTIVES.map((w) => w.text));
const MASK_NOUN = new Set(MASK_NOUNS.map((w) => w.text));
/**
 * Whether a billed name is a masked identity (D124), read from the name alone: the generator's masked templates are
 * "The <mask adjective> <mask noun>", "The Masked <mask noun>" and "Mr. <Midnight|Mystery|Phantom>". The page draws
 * these men in a mask. Nothing is stored, so worlds and saves are unchanged.
 */
export function isMaskedRingName(display: string): boolean {
  const w = display.trim().split(/\s+/);
  if (w.length === 2 && w[0] === 'Mr.' && MASK_MISTER.includes(w[1]!)) return true;
  if (w.length !== 3 || w[0] !== 'The' || !MASK_NOUN.has(w[2]!)) return false;
  return w[1] === 'Masked' || MASK_ADJ.has(w[1]!);
}
