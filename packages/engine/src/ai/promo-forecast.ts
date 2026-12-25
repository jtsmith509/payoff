/**
 * The promo forecast (D211): what one promo on a card should do this week, by the booker's read (his estimates, never
 * the truth). Star Power from the tick's own segment exposure and the promo's multiplier, the feud's heat with and
 * without the promo by the engine's weekly heat update, and the grade drivers its tone adds. Read-only: it draws nothing.
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import type { Card } from '../model/types';
import { segmentExposure } from '../dev/ratings';
import { PROMO_SHOWUP_SP, focusOf, placeOf, promoExposureMult, promoHeatPart, toneDrivers, toneOf } from '../rel/promos';
import { pairKey } from '../rel/relationships';
import { positionLabel, positionWeight } from '../sim/card';
import { weekNights } from '../sim/calendar';
import { heatForecast, type PairBooking } from './forecast';
import type { BookerView } from './view';

/** The crowd a forecast assumes when the page gives none: Star Power is read per thousand in the house. */
export const PROMO_FORECAST_ATTENDANCE = 1000;
/** Stars the forecast gives each of the pair's bouts: an average night, the promo's effect apart from the match's. */
export const PROMO_FORECAST_STARS = 2.5;
/** The house's night-to-night spread, a share of the exposure. */
const ATTENDANCE_SPREAD = 0.2;
const Z80 = 1.2816;

export interface PromoForecast {
  /** The speaker's Star Power from the promo over the week's nights. */
  readonly starPower: number;
  /** A self push at a feud rival: what the rival loses (≤ 0); otherwise 0. */
  readonly targetStarPower: number;
  /** The feud's heat after the week with the promo and without it (null: no target, or no pair he reads). */
  readonly heatAfter: number | null;
  readonly heatWithout: number | null;
  /** The drivers the promo's tone adds to his Face and Heel grades over the week (the off side's is a cost). */
  readonly face: number;
  readonly heel: number;
  /** Self pushes in a row with this one (0 for a match push). */
  readonly streak: number;
  /** The 80% range of the Star Power. */
  readonly ranges: { readonly starPower: readonly [number, number] };
}

/**
 * One promo's week by the booker's read. `nights` defaults to the card's nights this week (the loop's, or the big
 * show's one); `attendance` to PROMO_FORECAST_ATTENDANCE a night. `repeats` is what the pair's towns would charge for
 * the bout's finish without the promo, which clears what they remember (I475).
 */
export function promoForecast(view: BookerView, card: Pick<Card, 'kind' | 'matches' | 'segments'>, segmentId: string, c: Constants, opts: { readonly attendance?: number; readonly nights?: number; readonly repeats?: number } = {}): PromoForecast {
  const s = (card.segments ?? []).find((x) => x.id === segmentId);
  if (!s) throw new Error(`promoForecast: no promo ${segmentId} on the card`);
  const who = s.wrestlerId;
  const me = view.roster.find((r) => r.id === who);
  const side = me?.alignment ?? 'face';
  const focus = focusOf(s), tone = toneOf(s, side);
  const nights = opts.nights ?? weekNights(view.calendar).filter((n) => n.card === (card.kind === 'loop' ? 'loop' : 'big')).length;
  const attendance = opts.attendance ?? PROMO_FORECAST_ATTENDANCE;
  const n = card.matches.length;
  const k = card.matches.findIndex((m) => m.wrestlers.includes(who));
  const wPos = positionWeight(k < 0 || n === 0 ? 'opener' : positionLabel(k, n), c);
  // Placed after his own bout: the winner's self push pays more (the loser's heat promo is in promoHeatPart). A draw
  // has no winner, whatever it stores.
  const p = placeOf(s);
  const anchor = p?.when === 'after' ? card.matches.find((m) => m.id === p.matchId && m.wrestlers.includes(who)) : undefined;
  const afterWin = anchor !== undefined && anchor.finish !== 'draw' && anchor.plannedWinner === who;
  const persona = me?.est.persona ?? 50;
  const past = me?.selfPromos ?? 0;
  const starPower = segmentExposure(persona, 50, attendance, wPos) * promoExposureMult({ focus, streak: past, afterWin }) * nights;
  const t = s.targetId;
  const pair = t === undefined ? undefined : view.pairs.get(pairKey(who, t));
  const rival = focus === 'self' && pair?.program ? true : false;
  let heatAfter: number | null = null, heatWithout: number | null = null;
  if (t !== undefined && pair) {
    const bout = card.matches.find((m) => m.wrestlers.includes(who) && m.wrestlers.includes(t));
    const bookings: PairBooking[] = bout ? Array.from({ length: nights }, (_, j) => ({ stars: PROMO_FORECAST_STARS, finish: bout.finish === 'draw' ? 'draw' : bout.finish, blowoff: bout.blowoff === true, townId: `town-${j}` })) : [];
    heatWithout = heatForecast(view, who, t, bookings, false, c, undefined, undefined, opts.repeats)?.after ?? null;
    heatAfter = heatForecast(view, who, t, bookings, true, c, who, promoHeatPart(s, card.matches, side, rival))?.after ?? null;
  }
  const d = toneDrivers({ side, tone, charisma: persona });
  const spread = Z80 * Math.hypot(0.06 * (1.1 - clamp(view.booker.talentEvaluation, 0, 100) / 100), ATTENDANCE_SPREAD);
  return {
    starPower, targetStarPower: rival ? -PROMO_SHOWUP_SP * starPower : 0, heatAfter, heatWithout,
    face: d.face * nights, heel: d.heel * nights, streak: focus === 'self' ? past + 1 : 0,
    ranges: { starPower: [Math.max(0, starPower * (1 - spread)), starPower * (1 + spread)] },
  };
}

/**
 * The booker's call on a promo (D211): a promo at a feud rival sells the match, anything else talks the speaker up;
 * the tone is always his own side's. `why` is his one line for it.
 */
export function bookerPromoCall(view: BookerView, card: Pick<Card, 'segments'>, segmentId: string): { focus: 'self' | 'match'; tone: 'over' | 'heat'; why: string } {
  const s = (card.segments ?? []).find((x) => x.id === segmentId);
  if (!s) throw new Error(`bookerPromoCall: no promo ${segmentId} on the card`);
  const name = (id: string) => view.roster.find((r) => r.id === id)?.name ?? id;
  const side = view.roster.find((r) => r.id === s.wrestlerId)?.alignment ?? 'face';
  const tone = side === 'face' ? 'over' : 'heat';
  const feud = s.targetId !== undefined && view.pairs.get(pairKey(s.wrestlerId, s.targetId))?.program;
  const toneWhy = side === 'face' ? 'a face gets over' : 'a heel gets heat';
  if (feud) return { focus: 'match', tone, why: `${name(s.wrestlerId)} is in a feud with ${name(s.targetId!)}: sell the match, and ${toneWhy}.` };
  return { focus: 'self', tone, why: `${name(s.wrestlerId)} has no feud to sell: talk himself up, and ${toneWhy}.` };
}
