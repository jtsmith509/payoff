/**
 * The Courier's lead after a called main event (BACKLOG 78): the call, the result, the forecast at lock time against
 * the house, and the feud's heat, then one next decision. Pure: the page records the call when the week runs and hands
 * over the outcome once it's applied. On Hard the lead is words only.
 */
import type { FinishType } from '@payoff/engine';

/** A called main event as the week ran it: the pair and the call by name, and the forecast going in. */
export interface CallRecord {
  week: number;
  which: 'loop' | 'big';
  a: string;
  b: string;
  /** null: a draw. */
  winner: string | null;
  finish: FinishType;
  /** The card's crowd a night, as forecast (the loop on Easy and Normal); null when there's no figure to compare. */
  crowd: { lo: number; hi: number; /** Town IDs, absent from older calls. */ towns?: string[] } | null;
  /** The pair's heat going in, as the Feuds view reads it; null when not known. */
  heatBefore: number | null;
  level: 'easy' | 'normal' | 'hard';
}

/** What happened: the main event's result, the card's average paid a night, and the pair's heat after the week. */
export interface CallOutcome {
  winner: string | null;
  finish: FinishType | 'no_contest';
  crowd: number | null;
  nights?: readonly { townId?: string; town: string; attendance: number }[];
  heatAfter: number | null;
  ended: boolean;
}

const n = (x: number) => Math.round(x).toLocaleString('en-US');

function crowdLine(r: CallRecord, crowd: number, nights: CallOutcome['nights']): string {
  if (!r.crowd) return `They drew ${n(crowd)} ${r.which === 'big' ? 'on Saturday' : 'a night'}.`;
  const { lo, hi, towns } = r.crowd;
  const forecast = `Forecast ${n(lo)}–${n(hi)} a night`;
  // Earlier papers have no coverage list. Keep their original comparison on replay.
  if (Array.isArray(towns) && towns.length && nights?.length && nights.every(x => x.townId)) {
    const covered = nights.filter(x => towns.includes(x.townId!));
    if (covered.length && covered.length < nights.length) {
      const mean = covered.reduce((sum, x) => sum + x.attendance, 0) / covered.length;
      const other = nights.filter(x => !towns.includes(x.townId!)).map(x => `${x.town} drew ${n(x.attendance)}.`);
      return `${forecast} in ${towns.length} town${towns.length === 1 ? '' : 's'}. They drew ${n(mean)} a night. ${other.join(' ')}`;
    }
  }
  return `${forecast}; they drew ${n(crowd)}.`;
}

/** The lead's lines, in order. */
export function callLead(r: CallRecord, o: CallOutcome, words: { finish: (f: FinishType) => string }): string[] {
  const out: string[] = [];
  const called = r.winner === null ? `You called a draw between ${r.a} and ${r.b}.` : `You called ${r.winner} over ${r.winner === r.a ? r.b : r.a} ${words.finish(r.finish)}.`;
  const same = o.winner === r.winner;
  const result = o.finish === 'no_contest' ? 'It ended in a no contest.'
    : o.winner === null ? (same ? 'It ended in a draw.' : 'It went to a draw instead.')
    : o.finish !== r.finish ? `${o.winner} won ${words.finish(o.finish)} instead.`
    : same ? `${o.winner} won.` : `${o.winner} won instead.`;
  out.push(`${called} ${result}`);
  if (r.level !== 'hard' && o.crowd !== null) {
    out.push(crowdLine(r, o.crowd, o.nights));
  }
  if (r.heatBefore !== null) {
    if (o.ended) out.push('Their feud is over.');
    else if (o.heatAfter !== null) {
      const d = o.heatAfter - r.heatBefore;
      out.push(r.level === 'hard'
        ? (d > 0.05 ? 'Their feud heated up.' : d < -0.05 ? 'Their feud cooled.' : 'Their feud\'s heat held.')
        : `Their feud's heat went from ${r.heatBefore.toFixed(2)} to ${o.heatAfter.toFixed(2)}.`);
    }
  }
  return out;
}

/**
 * The one decision the call leaves for next week, in order: somebody who has gone leaves the other without an opponent
 * (I488), a feud that ended needs a new opponent for its winner, a headliner plan names its next need, a feud ready for
 * its blowoff is run back or ended, else it keeps building.
 */
export function nextCall(x: { a: string; b: string; winner: string | null; ended: boolean; ready: boolean; need: string | null; /** Who can't be booked again: off the roster, or a visitor out of dates. */ gone?: readonly string[] }): string | null {
  const gone = [x.a, x.b].filter((name) => x.gone?.includes(name));
  if (gone.length === 2) return `Next week: ${x.a} and ${x.b} have gone. Find a new main event.`;
  if (gone.length) return `Next week: ${gone[0]} has gone. Find ${gone[0] === x.a ? x.b : x.a} a new opponent.`;
  if (x.ended) return x.winner ? `Next week: find ${x.winner} a new opponent.` : `Next week: find ${x.a} and ${x.b} new opponents.`;
  if (x.need) return `Next week: ${x.need}${/[.!?]$/.test(x.need) ? '' : '.'}`;
  if (x.ready) return `Next week: run ${x.a}–${x.b} back or end it.`;
  return `Next week: keep building ${x.a}–${x.b}.`;
}

type Pair = { a: string; b: string };
export function canMoveUp(pair: Pair, mains: readonly Pair[], ended: readonly Pair[]): boolean {
  const same = (x: Pair) => (x.a === pair.a && x.b === pair.b) || (x.a === pair.b && x.b === pair.a);
  return !mains.some(same) && !ended.some(same);
}

export function planDates(plan: { made: number; result?: { week: number; met: boolean } }, week: (n: number) => string): string {
  const made = 'Made Week ' + week(plan.made);
  return plan.result ? made + (plan.result.met ? ' · Kept Week ' : ' · Dropped Week ') + week(plan.result.week) : made;
}
