import { bandIndex, type OwnerRosterEntry } from '@payoff/engine';
import { numberWords } from '../paper-tell';
import { Cap, listNames } from './formatters';

/** Use the figures on the page, including the rounding used by powerCell. */
export const tier = (power: number) => Math.round(power) >= 450 ? 0 : Math.round(power) >= 200 ? 1 : 2;
export const skills = { Ring: 'physicality', Talk: 'storytelling', Look: 'persona' } as const;

/** Up to three facts about this roster, each saying who (D254). A nickname in quotes is left out, as in anything said aloud. */
export function missing(rows: readonly OwnerRosterEntry[], nameOf: (id: string) => string): string[] {
  const facts: string[] = [], who = (some: readonly OwnerRosterEntry[]) => listNames(some.map((r) => nameOf(r.id).replace(/"[^"]*"\s*/g, '')));
  const ranked = [...rows].sort((a, b) => Math.round(b.starPower) - Math.round(a.starPower));
  const top = ranked.filter(r => tier(r.starPower) === 0);
  if (rows.length && rows.every(r => r.alignment === 'face' || r.alignment === 'heel')) {
    // No arbitrary fifth name when the figures tie across the cut.
    if (rows.length >= 5 && (!ranked[5] || Math.round(ranked[4]!.starPower) > Math.round(ranked[5].starPower))) {
      for (const side of ['face', 'heel']) {
        const odd = ranked.slice(0, 5).filter(r => r.alignment !== side);
        if (odd.length < 2) facts.push(odd[0] ? `Four of your five biggest names are ${side}s. ${who(odd)} is the only ${odd[0].alignment!} up there.` : `Your five biggest names are ${side}s.`);
      }
    }
    if (!facts.length) for (const side of ['face', 'heel']) {
      if (!top.some(r => r.alignment === side)) facts.push(`No ${side}s on top.`);
    }
  }
  if (rows.length >= 6) {
    const older = rows.filter(r => (r.age ?? 0) >= 35).length, young = rows.filter(r => (r.age ?? 0) < 30);
    if (older > rows.length / 2) facts.push(`${Cap(numberWords(older))} of ${rows.length} are 35 or older.${!young.length ? ' Nobody is under 30.' : young.length < 3 ? ` Under 30, you have ${who(young)}.` : ''}`);
    const reads = Object.entries(skills).map(([label, key]) => ({
      label, good: rows.filter(r => bandIndex(r.est[key]) > 8),
    })).sort((a, b) => a.good.length - b.good.length);
    for (const { label, good } of reads) {
      if (good.length < 3) facts.push(`${good.length ? `Only ${who(good)} grade${good.length === 1 ? 's' : ''}` : 'Nobody grades'} better than a C+ for ${label}.`);
    }
  }
  return facts.slice(0, 3);
}
