/**
 * The owner's own cap on points (I525): the arithmetic and the words, the same on the draft, the Roster, a contract, the pay
 * letter and the Office's page. It counts points alone. A cap stops a new promise; it never touches a deal already signed.
 */
import { sumPoints, type OwnerView } from '@payoff/engine';
import { batch, namesFor, type PayMoves } from './contracts';
import { signedRaises } from './raise-desk';

export interface CapInput {
  /** Points on the deals signed today. */
  now: number;
  /** Points once this week's changes, confirmed or waiting for review, are in. */
  after: number;
  /** The game's limit, and the owner's cap below it. */
  limit: number; cap: number | null;
  /** Whether those changes promise anything not already confirmed. */
  fresh: boolean;
}
export interface CapNow {
  most: number;
  /** Below zero when over. */
  left: number; week: number;
  stopped: 'cap' | 'limit' | null;
  /** The whole number of points that would carry a promise the cap stopped: the game's limit means taking it off. */
  raiseTo: number | null;
}

export function capNow(i: CapInput): CapNow {
  const most = Math.min(i.limit, i.cap ?? Infinity), left = sumPoints([most, -i.after]);
  const stopped = i.after > i.limit ? 'limit' : left < 0 && i.fresh ? 'cap' : null;
  return { most, left, week: sumPoints([i.after, -i.now]), stopped, raiseTo: stopped === 'cap' ? Math.min(i.limit, Math.ceil(i.after)) : null };
}

const points = (x: number) => x.toFixed(2);
/** What's left, or how far over and what that means. */
export function capSaid(i: CapInput, n: CapNow): string {
  if (n.stopped === 'limit') return `${points(sumPoints([i.after, -i.limit]))} over the limit of ${i.limit}.`;
  if (n.left < 0) return `${points(-n.left)} over your cap.${n.stopped ? '' : ' Every deal you have stands, but no new one fits until you’re back under it.'}`;
  return i.cap === null ? `${points(n.left)} left.` : n.left === 0 ? 'Your cap is full.' : `${points(n.left)} left under your cap.`;
}

/** The Office's roster and this week's moves against the cap. `confirmed`: the Office's answer, already promised. */
export function rosterCap(v: Pick<OwnerView, 'roster' | 'pool' | 'pointLimit' | 'pointsCap'>, moves: Moves, confirmed: Moves | null | undefined): CapInput {
  return { now: sumPoints(v.roster.map((r) => r.deal?.points ?? 0)), after: batch(v.roster, v.pool, moves).points, limit: v.pointLimit!, cap: v.pointsCap ?? null,
    // More dollars and no more points is no new promise of the gate.
    fresh: newPromises({ ...moves, raises: [...(moves.raises ?? []).filter((id) => v.roster.some((r) => r.id === id && (r.raisePoints ?? Infinity) > (r.deal?.points ?? 0))),
      ...Object.entries(signedRaises(moves)).filter(([id, t]) => t.points > (v.roster.find((r) => r.id === id)?.deal?.points ?? 0)).map(([id]) => id)], raiseTalks: [] }, confirmed) };
}

type Moves = PayMoves;
/** Whether these moves sign or raise anybody the office hasn't already confirmed this week. */
export function newPromises(moves: Moves, confirmed: Moves | null | undefined): boolean {
  const had = new Set([...namesFor(confirmed, 'hire'), ...(confirmed?.raises ?? []), ...Object.keys(signedRaises(confirmed))]);
  return [...namesFor(moves, 'hire'), ...(moves.raises ?? [])].some((id) => !had.has(id));
}

/** Where a new cap opens: the next five above what's promised. */
export const startingCap = (promised: number, floor: number, limit = 75): number => Math.min(limit - 1, Math.max(floor, Math.min(limit - 1, Math.ceil(promised / 5) * 5)));

/** The points that come free as deals end, the next three weeks they do. */
export function comingFree(roster: readonly { id: string; deal?: { points: number; endsWeek: number } }[], week: number): { week: number; points: number; deals: number }[] {
  const by = new Map<number, number[]>();
  for (const { deal } of roster) if (deal && deal.endsWeek >= week) by.set(deal.endsWeek, [...(by.get(deal.endsWeek) ?? []), deal.points]);
  return [...by].sort(([a], [b]) => a - b).slice(0, 3).map(([w, xs]) => ({ week: w, points: sumPoints(xs), deals: xs.length }));
}
