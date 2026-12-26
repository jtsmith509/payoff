import { bandIndex, type OwnerRosterEntry } from '@payoff/engine';

/** Use the figures on the page, including the rounding used by powerCell. */
export const tier = (power: number) => Math.round(power) >= 450 ? 0 : Math.round(power) >= 200 ? 1 : 2;
export const skills = { Ring: 'physicality', Talk: 'storytelling', Look: 'persona' } as const;

export function missing(rows: readonly OwnerRosterEntry[]): string[] {
  const facts: string[] = [];
  const ranked = [...rows].sort((a, b) => Math.round(b.starPower) - Math.round(a.starPower));
  const top = ranked.filter(r => tier(r.starPower) === 0);
  if (rows.length && rows.every(r => r.alignment === 'face' || r.alignment === 'heel')) {
    // No arbitrary fifth name when the figures tie across the cut.
    if (rows.length >= 5 && (!ranked[5] || Math.round(ranked[4]!.starPower) > Math.round(ranked[5].starPower))) {
      for (const side of ['face', 'heel']) {
        const n = ranked.slice(0, 5).filter(r => r.alignment === side).length;
        if (n >= 4) facts.push(`${n === 4 ? 'Four of your five' : 'Your five'} biggest names are ${side}s.`);
      }
    }
    if (!facts.length) for (const side of ['face', 'heel']) {
      if (!top.some(r => r.alignment === side)) facts.push(`No ${side}s on top.`);
    }
  }
  const older = rows.filter(r => (r.age ?? 0) >= 35).length;
  if (older > rows.length / 2) facts.push(`${older} of ${rows.length} are 35 or older.`);
  if (rows.length >= 6) {
    const reads = Object.entries(skills).map(([label, key]) => ({
      label, count: rows.filter(r => bandIndex(r.est[key]) > 8).length,
    })).sort((a, b) => a.count - b.count);
    for (const { label, count } of reads) {
      if (count <= 2) facts.push(`${['Nobody grades', 'Only one wrestler grades', 'Only two wrestlers grade'][count]} above C+ for ${label}.`);
    }
  }
  return facts.slice(0, 3);
}
