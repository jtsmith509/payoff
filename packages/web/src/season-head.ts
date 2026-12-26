/** Road to December. Use the same highest official payoff as the judge, keeping card order on a tie. */
import { cashMiss, FOLDED } from './ending-copy';

interface Payoff { a: string; b: string; blowoff: boolean; official: number | null }

export function bestPayoff<T extends Payoff>(bouts: readonly T[]): T | undefined {
  return bouts.reduce<T | undefined>((best, m) =>
    m.blowoff && (!best || (m.official ?? -1) >= (best.official ?? -1)) ? m : best, undefined);
}

export interface SeasonFacts {
  won: boolean; folded: boolean; house: boolean; payoff: boolean; cash: boolean;
  /** Null: the final report has no Classic. Undefined: that report is unavailable. */
  show: { attendance: number; capacity: number } | null | undefined;
  judged: Payoff | undefined; target: number; share: number; gained: number;
}

export function seasonHead(f: SeasonFacts): string {
  if (f.folded) return FOLDED;
  const m = f.judged;
  if (f.won) return m && m.official !== null && m.official >= f.target ? `${m.a} and ${m.b} settled it at the Classic.` : '';
  if (!f.house) {
    if (f.show === null) return 'The Classic didn’t run.';
    const gap = f.show && Math.ceil(f.share * f.show.capacity) - f.show.attendance;
    return gap && gap > 0 ? `The Classic fell ${gap.toLocaleString('en-US')} seat${gap === 1 ? '' : 's'} short.` : 'The Classic missed its target.';
  }
  if (!f.payoff) {
    if (!f.show) return 'The feud payoff missed its target.';
    if (!m) return 'No feud payoff booked.';
    if (m.official === null) return 'The feud payoff went unrated.';
    return `The feud payoff earned ${m.official} star${m.official === 1 ? '' : 's'}. You needed ${f.target}.`;
  }
  return !f.cash ? cashMiss(f.gained) : '';
}
