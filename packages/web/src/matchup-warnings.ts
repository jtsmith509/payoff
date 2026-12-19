import type { Alignment } from '@payoff/engine';

interface PairFacts {
  sides: readonly [Alignment, Alignment];
  settledCost?: number;
  missesGoal: boolean;
}

/** Only reasons that hold before the promoter makes any further choices. */
export function matchupWarning({ sides, settledCost, missesGoal }: PairFacts, hard: boolean): string | null {
  const reasons: string[] = [];
  if (sides[0] === sides[1]) reasons.push(sides[0] === 'face' ? 'Two faces' : 'Two heels');
  if (settledCost) reasons.push(hard ? 'Settled' : `Settled · ${Math.round(100 * settledCost)}% less`);
  if (missesGoal) reasons.push('No blowoff');
  return reasons.join(' · ') || null;
}

/** Input is already in the booker's order (name order on Hard). Keep the eligible pool for the advice above the list. */
export function matchupList<T extends { warning: string | null; prog: unknown }>(rows: T[], hide: boolean, hard: boolean, limit: number) {
  const eligible = hide ? rows.filter(row => !row.warning) : rows;
  const shown = hard ? eligible : eligible.filter((row, i) => i < limit || row.prog);
  return { eligible, shown, hidden: rows.length - eligible.length };
}
