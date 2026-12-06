/**
 * The Special Attraction (D164 step 5): an authored record on a wrestler, never inferred from his height, his
 * nationality or a Look grade. It names the hook in one line, where it matters (towns, or the whole circuit) and when
 * (an appearance window, with a limited number of dates in it).
 *
 * - **The window.** Outside it, or once his dates are spent, he can't be booked: he isn't on the booker's roster and a
 *   card that names him is refused. He's advertised, so he never comes in as a substitute. A week he works in the
 *   window spends a date (both of that week's cards count once). When the window ends or his dates are spent, he leaves at the week's end
 *   (`leaving: 'tour_ended'`).
 * - **The draw.** While he's in the window and the market, he's on the poster: the match he works is always among the
 *   advertised, and the show's advertised appeal is lifted by ATTRACTION_APPEAL. One attraction effect per show, on
 *   the most appealing match that has one. The booker's draw forecast reads the same lift. The match itself resolves
 *   as always.
 *
 * A world without the record (every stock world, Road to December before opening 3, every sandbox recipe) is unchanged.
 */

import { cents, type Cents } from '../core/money';

/**
 * A visiting star's terms (D192): paid once for each week he works, from the Saturday's settlement (his first night's
 * in a week without one), in place of a payoff and of any weekly pay: the guarantee, plus a share of that gate above a line.
 */
export interface AttractionDeal { readonly guarantee: Cents; readonly share: number; readonly over: Cents }
/** What a night he works pays him under his terms. */
export const attractionFee = (d: AttractionDeal, gate: Cents): Cents => cents(d.guarantee + Math.round(d.share * Math.max(0, gate - d.over)));

/** A Special Attraction's record (D164 step 5). */
export interface Attraction {
  /** The hook, in one line, for the card and the forecast: "a touring giant on a limited tour of the territory". */
  readonly hook: string;
  /** How the program bills him (the wrestler card's size and line); absent: as his profile reads. */
  readonly kind?: 'giant';
  /** Where it matters: town ids. Absent: the whole circuit. */
  readonly market?: readonly string[];
  /** The appearance window, weeks inclusive. */
  readonly from: number;
  readonly to: number;
  /** How many weeks of the window he works; absent: every week of it. */
  readonly dates?: number;
  /** The weeks he has worked in the window, in order. */
  readonly worked?: readonly number[];
  /** His terms (D192): a guarantee and a share of each night's gate, in place of the promotion's pay. */
  readonly deal?: AttractionDeal;
  /** His own lift to a show's appeal (D192): a national star draws more than a touring giant. Absent: ATTRACTION_APPEAL. */
  readonly appeal?: number;
}

/**
 * The lift to a show's advertised appeal when he's on it, in the window and the market (D164 step 5). Demand goes as
 * appeal^0.8, so 0.125 is about +10% on the house; `sim talent`'s attraction fixture checks it in buildings with room to
 * grow (the designer's target).
 */
export const ATTRACTION_APPEAL = 0.125;

/** Dates left in the window from `week` on (null: no limit). */
export function attractionDatesLeft(a: Attraction, week: number): number | null {
  if (a.dates === undefined) return null;
  const worked = a.worked ?? [];
  return Math.max(0, a.dates - worked.filter((w) => w < week).length);
}

/** Whether he can be booked in `week`: inside the window, with a date left (or this week already one of his dates). */
export function attractionOpen(a: Attraction | undefined, week: number): boolean {
  if (!a) return true;
  if (week < a.from || week > a.to) return false;
  if (a.dates === undefined) return true;
  const worked = a.worked ?? [];
  return worked.includes(week) || worked.length < a.dates;
}

/** Whether the attraction lifts a show in `week` in this town (open, and in the market; no town: the whole circuit only). */
/** His lift to a show's appeal where he's advertised this week (D192): 0 where he isn't. */
export function attractionLift(a: Attraction | undefined, week: number, townId?: string): number {
  return attractionHere(a, week, townId) ? a!.appeal ?? ATTRACTION_APPEAL : 0;
}

export function attractionHere(a: Attraction | undefined, week: number, townId?: string): boolean {
  if (!a || !attractionOpen(a, week)) return false;
  return !a.market || (townId !== undefined && a.market.includes(townId));
}

/** The record after a week he worked in the window. */
export function attractionWorked(a: Attraction, week: number): Attraction {
  const worked = a.worked ?? [];
  return worked.includes(week) ? a : Object.freeze({ ...a, worked: Object.freeze([...worked, week]) });
}

/** Whether his tour is over after `week`: the window has ended, or his dates are spent. */
export function attractionDone(a: Attraction, week: number): boolean {
  return week >= a.to || (a.dates !== undefined && (a.worked ?? []).length >= a.dates);
}

/** How many matches a show advertises (spec §5.2, override O44): the attraction's lift is on their sum. */
const ADVERTISED = 3;

/**
 * The card's appeals with the attraction's lift: one effect per show, on the most appealing match (ties to the later
 * slot) that has an attraction in it (`lifted[k]` says whether match k has one). He's on the poster, so that match is
 * raised to at least the advertised third's appeal, then lifted by its lift × the advertised sum: the sum of the three
 * most appealing matches becomes exactly (1 + lift) × what it was. `lifted[k]` is match k's lift (ATTRACTION_APPEAL
 * unless the attraction carries his own, D192), 0 without one.
 */
export function withAttraction(appeals: readonly number[], lifted: readonly number[]): number[] {
  let best = -1;
  appeals.forEach((v, k) => { if (lifted[k]! > 0 && (best < 0 || v >= appeals[best]!)) best = k; });
  if (best < 0) return [...appeals];
  const top = [...appeals].sort((a, b) => b - a).slice(0, ADVERTISED);
  const sum = top.reduce((a, b) => a + b, 0), third = top.at(-1)!;
  return appeals.map((v, k) => (k === best ? Math.max(v, third) + lifted[best]! * sum : v));
}
