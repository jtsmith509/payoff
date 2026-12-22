/**
 * A feud that draws pays both sides (I410, docs/superpowers/specs/2026-12-22-feud-pays-design.md; BACKLOG 123 step 3).
 * Under `World.feudPay`, each week a running feud's advertised bouts bring in fans by the pair's heat, and a rate of those
 * fans becomes new Star Power: FEUD_PAY_WIN_SHARE to the side that won more of the week's meetings, the rest by each side's
 * work. The blowoff winner also takes FEUD_PAY_FINAL_SHARE of everything the feud paid. A challenger (bottom half against
 * a top-three rival at the feud's start) "has the star's number" after winning at least two weeks and more than the star.
 *
 * The constants live here, not in constants.json, so the constants hash (and every older world's) holds; the sameness
 * harness set them (docs/SAMENESS-REPORT.md, "Version 277, step 3").
 */
import type { Constants } from '@payoff/constants';

/** Star Power per fan the feud brought in. Tuned in Version 277 (SAMENESS-REPORT): anything larger broke the breakout band. */
export const FEUD_PAY_RATE = 0.002;
/** The share of a week's pool that goes to the side that won more of the week's meetings. */
export const FEUD_PAY_WIN_SHARE = 0.6;
/** The share of everything a feud paid that its blowoff winner also takes. */
export const FEUD_PAY_FINAL_SHARE = 0.5;
/** Weekly Star Power decay under the feud pay (the walk's WALK_DECAY otherwise), so new standing doesn't inflate the roster. */
export const FEUD_PAY_DECAY = 0.0125;

/** A running feud's pay record, on its program. */
export interface FeudPay {
  /** Both wrestlers' Star Power when the feud began. */
  readonly opening: Readonly<Record<string, number>>;
  /** Star Power the feud has paid out so far, both sides together. */
  readonly paid: number;
  /** Weeks each side won more of the feud's meetings. */
  readonly won: Readonly<Record<string, number>>;
  /** The bottom-half side against a top-three rival when the feud began. */
  readonly challenger?: string;
}

/** The part of a bout's appeal the pair's heat supplies (appeal ∝ heat^HEAT_APPEAL_EXP); none at a heat of 1 or less. */
export function feudLift(appeal: number, heat: number, c: Constants): number {
  return heat > 1 ? appeal * (1 - heat ** -c.HEAT_APPEAL_EXP) : 0;
}

/** The night's house times the bout's lift over the card's advertised appeal. */
export function fansBrought(attendance: number, lift: number, advertisedSum: number): number {
  return advertisedSum > 0 ? (attendance * lift) / advertisedSum : 0;
}

/** The side that won more of the week's meetings; null on an even week. */
export function weekWinner(meetings: ReadonlyArray<{ readonly winner: string | null }>, a: string, b: string): string | null {
  const wa = meetings.filter((m) => m.winner === a).length, wb = meetings.filter((m) => m.winner === b).length;
  return wa > wb ? a : wb > wa ? b : null;
}

/** The week's pool: FEUD_PAY_WIN_SHARE to the winner (split on an even week), the rest by performance (even if none). */
export function splitPool(pool: number, a: string, b: string, winner: string | null, perf: Readonly<Record<string, number>>): Record<string, number> {
  const win = pool * FEUD_PAY_WIN_SHARE, work = pool - win;
  const pa = Math.max(0, perf[a] ?? 0), pb = Math.max(0, perf[b] ?? 0), total = pa + pb;
  const share = (id: string, p: number) => (winner === null ? win / 2 : winner === id ? win : 0) + (total > 0 ? (work * p) / total : work / 2);
  return { [a]: share(a, pa), [b]: share(b, pb) };
}

/** The bottom-half side (rank above half the roster) against a top-three rival; rank 1 has the most Star Power. */
export function challengerOf(a: string, b: string, rank: (id: string) => number, rosterSize: number): string | undefined {
  const lower = (x: string, y: string) => rank(y) <= 3 && rank(x) > rosterSize / 2;
  return lower(a, b) ? a : lower(b, a) ? b : undefined;
}

/** The challenger has won at least two weeks and more weeks than the star. */
export function hasNumber(pay: FeudPay | undefined): boolean {
  if (!pay?.challenger) return false;
  const mine = pay.won[pay.challenger] ?? 0;
  const theirs = Object.entries(pay.won).filter(([id]) => id !== pay.challenger).reduce((s, [, n]) => s + n, 0);
  return mine >= 2 && mine > theirs;
}

/** One bout of the week, as the feud pay reads it. */
export interface PayBout {
  readonly wrestlers: readonly [string, string];
  readonly winner: string | null;
  readonly attendance: number;
  readonly appeal: number;
  /** One of the night's top three bouts by appeal, the ones the bill sold. */
  readonly advertised: boolean;
  /** Those three bouts' appeal together. */
  readonly advertisedSum: number;
  readonly perf: Readonly<Record<string, number>>;
}

/**
 * The pair's week: their own meetings only (a bout a substitute worked is not theirs), the fans the advertised ones brought
 * at the pair's heat going in, the pool split by who won more of the meetings and each side's average work.
 */
export function weekPay(bouts: readonly PayBout[], a: string, b: string, heat: number, c: Constants): { met: boolean; fans: number; take: Record<string, number>; winner: string | null } {
  const mine = bouts.filter((x) => (x.wrestlers[0] === a && x.wrestlers[1] === b) || (x.wrestlers[0] === b && x.wrestlers[1] === a));
  const fans = mine.reduce((s, x) => s + (x.advertised ? fansBrought(x.attendance, feudLift(x.appeal, heat, c), x.advertisedSum) : 0), 0);
  const winner = weekWinner(mine, a, b);
  const avg = (id: string) => (mine.length > 0 ? mine.reduce((s, x) => s + (x.perf[id] ?? 0), 0) / mine.length : 0);
  return { met: mine.length > 0, fans, take: splitPool(FEUD_PAY_RATE * fans, a, b, winner, { [a]: avg(a), [b]: avg(b) }), winner };
}

export function openPay(a: string, b: string, power: (id: string) => number, challenger: string | undefined): FeudPay {
  return Object.freeze({
    opening: Object.freeze({ [a]: power(a), [b]: power(b) }), paid: 0, won: Object.freeze({ [a]: 0, [b]: 0 }),
    ...(challenger ? { challenger } : {}),
  });
}

export function addWeek(pay: FeudPay, take: Readonly<Record<string, number>>, winner: string | null): FeudPay {
  const won = winner === null ? pay.won : Object.freeze({ ...pay.won, [winner]: (pay.won[winner] ?? 0) + 1 });
  return Object.freeze({ ...pay, paid: pay.paid + Object.values(take).reduce((s, x) => s + x, 0), won });
}

export function finalShare(pay: FeudPay): number {
  return pay.paid * FEUD_PAY_FINAL_SHARE;
}
