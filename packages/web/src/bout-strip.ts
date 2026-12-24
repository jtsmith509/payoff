/** What the match being booked should do, in the one place the page says it: the strip at the foot of the window (I500). */

export interface StripFact { key: 'rating' | 'read' | 'heat' | 'feud' | 'power' | 'crowd'; label: string; lines: string[]; note?: string; gauge?: [number, number] }
export interface StripInput {
  /** The expected rating as printed; null on Champion, which gets the booker's `read` in words instead. */
  stars: string | null;
  note?: string | null;
  heat: { now: number; after: number; ends: boolean } | null;
  /** Each wrestler and what Drawing Power they gain or lose. */
  power: readonly string[] | null;
  crowd: string;
  read?: string;
  reader?: string;
  feud?: string;
}

export function stripFacts(x: StripInput): StripFact[] {
  if (x.read !== undefined) return [
    { key: 'read', label: `${x.reader ?? 'The booker'}'s read`, lines: [x.read] },
    ...(x.feud ? [{ key: 'feud', label: 'Feud', lines: [x.feud] } as StripFact] : []),
    { key: 'crowd', label: 'Crowd', lines: [x.crowd] },
  ];
  const facts: StripFact[] = [];
  if (x.stars) facts.push({ key: 'rating', label: 'Expected rating', lines: [x.stars], ...(x.note ? { note: x.note } : {}) });
  if (x.heat) facts.push({ key: 'heat', label: 'Heat', ...(x.heat.ends ? { lines: [`${x.heat.now.toFixed(2)}, then the feud ends`] }
    : { lines: [`${x.heat.now.toFixed(2)} → ${x.heat.after.toFixed(2)}`], gauge: [x.heat.now, x.heat.after] }) });
  if (x.power?.length) facts.push({ key: 'power', label: 'Drawing Power', lines: [...x.power] });
  facts.push({ key: 'crowd', label: 'Crowd', lines: [x.crowd] });
  return facts;
}
