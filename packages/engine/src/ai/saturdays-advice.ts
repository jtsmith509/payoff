/**
 * Three Saturdays' advice on Easy (D202, docs/SATURDAYS-REPORT.md "Easy's advice"): three plans, one per ending, a
 * provisional pick at the takeover and the real one at the checkpoint after his first date.
 *
 * Pure, and honest: it reads only `SaturdaysFigures`, the figures the page shows the owner (his terms and dates, each
 * local's first match with him, the manager's terms, the booker's forecast for the prospect against him, the office's
 * Saturday house at a price from Port Quinlan's own Saturdays, his dates' net from the books against the line). The page
 * shows what it says, and `sim saturdays`' advice policies follow it.
 *
 * - **Money**: his three dates at the cash-in price in Port Quinlan, no counteroffer, the booker's cards.
 * - **A local star**: the prospect against him on every date (he wins dirty, then the prospect by disqualification), the
 *   loss asked for at his last date, and the prospect over the best man left on the Saturday after, clean. His later
 *   dates at the money plan's price, the first only when the forecast house there clears the manager's. His second date
 *   goes to Millbrook before they meet (the hedge), at the office's price there: a date can only move before its week,
 *   so a refused loss then leaves Millbrook one move away, the Saturday after.
 * - **Millbrook**: one of his later dates and the Saturday after in Millbrook, at the office's price (it prices each
 *   town on its own Saturdays): the last date that can still move (I302); under the move rules (a run saved before
 *   0.60.0) or the finishes rules (D207) his second date while it can still move, else the next, as D202 tuned it.
 *
 * From the takeover the star plan is recommended (money only without a prospect): the booker's forecast for the first
 * meeting is shown with its checkpoint but doesn't decide, since on the tuning seeds it ran under the meeting's stars
 * three times in four. After his first date the checkpoint chooses: the star plan if the manager will put the prospect
 * over, else money if the first date is on the line's pace, else Millbrook. At his last date the star plan holds only
 * while the prospect is within reach of the star ending (`SATURDAYS_ADVICE.lastGain`, I330); further off, Millbrook.
 */
import type { Constants } from '@payoff/constants';
import type { World } from '../model/world';
import type { SaturdayHouse } from '../model/types';
import type { AddedSaturday } from '../sim/calendar';
import { ATTRACTION_APPEAL, managerAnswer, type Attraction, type ManagerBars, type VisitorAsk } from '../sim/attraction';
import { THREE_SATURDAYS, barsOf, visitorDates, type ScenarioState } from '../play/scenario';
import { seedSaturdayHouses } from './owner';
import { boutForecast } from './forecast';
import { bookerViewOf } from './view';
import { saturdayForecast } from './saturday-forecast';

export type SaturdaysPlanId = 'money' | 'star' | 'town';
export const SATURDAYS_PLANS: readonly SaturdaysPlanId[] = ['money', 'star', 'town'];

/** The advice's thresholds, tuned on `sim saturdays` seeds 1–40 under the New Game rules (D202, docs/SATURDAYS-REPORT.md). */
export const SATURDAYS_ADVICE = {
  /** The money plan's price on his dates (cents): `sim saturdays`' best cash-in price. */
  cashPrice: 350,
  /** The first meeting's length in the forecast (minutes): a main event's. */
  firstMinutes: 20,
  /**
   * At his last date, the star plan holds only while the prospect's Star Power is at least this far on the takeover
   * (BACKLOG 72, I330): further under it, the clean win and the Saturday after rarely reach +10, and Millbrook, one of
   * his dates there already by the hedge, wins more. Tuned on seeds 1–40 under a new game's rules (engine 0.65.0).
   */
  lastGain: -16,
};

/** What the page shows the owner, all the advice reads. */
export interface SaturdaysFigures {
  /** The week being decided (the next to play). */
  readonly week: number;
  readonly dates: readonly number[];
  readonly endWeek: number;
  /** The second town (Millbrook) by index. */
  readonly townIndex: number;
  readonly visitor: { readonly id: string; readonly attraction: Attraction };
  /** The booker's prospect, the star plan's local. */
  readonly prospect: string | null;
  /** The scenario's Saturdays (his dates and the one after) and their towns. */
  readonly saturdays: readonly AddedSaturday[];
  /** The manager's terms for a loss. */
  readonly manager: ManagerBars;
  /** The booker's forecast for the prospect's first meeting with him (stars, the centre), null once they've met. */
  readonly firstStars: number | null;
  /** The office's Saturday house in Port Quinlan at the cash-in price with him on the bill (its centre), from its own Saturdays and his lift; null without any. */
  readonly cashHouse: number | null;
  /** Saturday's price at the takeover (cents): the money and star plans' price on the Saturday after his dates. */
  readonly takeoverPrice: number;
  /** His dates so far from the books: each one's net after his cut (cents), and the line one full house nets without him. */
  readonly datesNet: readonly number[];
  /** The dates he has worked so far and the town each played (by index): what the books show. */
  readonly worked: readonly { readonly week: number; readonly townIndex: number }[];
  /** The prospect's Star Power gained since the takeover (null without a prospect): the star ending's measure. */
  readonly prospectGain: number | null;
  /** The run plays under the move rules (saved before 0.60.0, D203): the Millbrook plan keeps the route it was tuned on. */
  readonly moves?: boolean;
  /** The run plays under the finishes rules (D207): the Millbrook plan sends his second date, the route that wins there. */
  readonly finishes?: boolean;
  readonly line: number;
  readonly bars: { readonly money: number; readonly starGain: number; readonly starHouse: number; readonly townHouse: number };
}

/** The figures from a world and the scenario, as the page shows them. Null outside Three Saturdays. */
export function saturdaysFiguresOf(world: World, c: Constants, scenario: ScenarioState): SaturdaysFigures | null {
  const v = scenario.visitor, a = v ? world.wrestlers[v]?.attraction : undefined, p = world.promotion;
  if (!v || !a?.deal || !a.manager || !p) return null;
  const x = barsOf(THREE_SATURDAYS, world);
  const week = world.week + 1;
  // A prospect who goes at the top of the week (leaving or retiring) is gone before the card: tick drops him first.
  const goes = (id: string) => !!(world.wrestlers[id]?.pendingDeparture || world.wrestlers[id]?.pendingRetirement);
  const pro = scenario.prospect && p.roster.includes(scenario.prospect) && !goes(scenario.prospect) ? scenario.prospect : null;
  const met = pro ? (a.met ?? []).some((m) => m.id === pro) : false;
  let firstStars: number | null = null;
  if (pro && !met) {
    const view = bookerViewOf(world, c);
    const f = view ? boutForecast(view, { kind: 'big', wrestlers: [pro, v], label: 'main', minutes: SATURDAYS_ADVICE.firstMinutes, matchCount: 6 }, c) : null;
    firstStars = f ? f.stars.mid : null;
  }
  const home = world.towns[0]!;
  const houses: readonly SaturdayHouse[] = (p.saturdayHouses ?? seedSaturdayHouses(world.history))[home.id] ?? [];
  // His lift on the advertised bill: demand goes as appeal^0.8 (D164 step 5).
  const draw = (1 + (a.appeal ?? ATTRACTION_APPEAL)) ** 0.8;
  const cash = saturdayForecast(houses, SATURDAYS_ADVICE.cashPrice, home.capacity, c, p.staff.owner.grades.financialMgmt, draw);
  // An older save has no takeover price: Port Quinlan's last Saturday before the takeover, else the ticket price.
  const ran = visitorDates(world, v);
  const takeoverPrice = scenario.takeoverPrice ?? [...houses].reverse().find((h) => h.week < scenario.startWeek)?.price ?? p.saturdayPrice ?? p.ticketPrice;
  return {
    week, dates: x.dates, endWeek: scenario.endWeek, townIndex: x.townIndex,
    visitor: { id: v, attraction: a }, prospect: pro,
    saturdays: world.saturdays ?? [], manager: a.manager,
    firstStars, cashHouse: cash ? cash.mid : null, takeoverPrice,
    datesNet: ran.map((d) => d.net),
    worked: ran.map((d) => ({ week: d.week, townIndex: world.towns.findIndex((t) => t.id === d.townId) })),
    moves: !!world.moves,
    finishes: !!world.finishes,
    prospectGain: pro ? (world.wrestlers[pro]?.starPower ?? 0) - (scenario.takeoverStarPower?.[pro] ?? world.wrestlers[pro]?.starPower ?? 0) : null,
    line: scenario.without ?? 0,
    bars: { money: x.money, starGain: x.starGain, starHouse: x.starHouse, townHouse: x.townHouse },
  };
}

/** A plan's checkpoint as it stands this week. */
export interface SaturdaysCheckpoint {
  /** 'manager': the first meeting against his manager's bars; 'pace': his dates' net against the line's pace; 'town': a date in Millbrook. */
  readonly metric: 'manager' | 'pace' | 'town';
  /** 'ahead' met; 'on' on the way; 'behind' slipping; 'lost' out of reach. */
  readonly state: 'ahead' | 'on' | 'behind' | 'lost';
  /** The figure and its target: stars and house for the manager; projected and needed money (cents) for the pace. */
  readonly now: number | null;
  readonly target: number;
  readonly house?: number | null;
}

/** The plan's main event this week: the prospect and his opponent (null: the best man on the card), the winner and finish. */
export interface SaturdaysBout { readonly a: string; readonly b: string | null; readonly winner: string; readonly finish: 'clean' | 'dirty' | 'dq' }

export interface SaturdaysPlanAdvice {
  readonly id: SaturdaysPlanId;
  /** Saturday's price this week (cents; null: the office's). */
  readonly price: number | null;
  /** The owner's word on him this week (null: nothing to say). */
  readonly ask: VisitorAsk | null;
  /** The plan's main event this week (null: the booker's). */
  readonly bout: SaturdaysBout | null;
  readonly checkpoint: SaturdaysCheckpoint | null;
  /** Whether the plan can still be followed. */
  readonly open: boolean;
}

/**
 * Why the advice recommends its plan: 'provisional' at the takeover (the first meeting's forecast against the manager's
 * bars); 'kept' the plan the owner chose, still open; 'switch' the checkpoint chose another; 'pick' the checkpoint's
 * plan when the owner hasn't chosen one; 'lost' the plan the owner chose can't make its ending, and nothing takes over.
 */
export type SaturdaysWhy =
  | { readonly kind: 'provisional'; readonly stars: number | null; readonly house: number | null; readonly clears: boolean | null }
  | { readonly kind: 'kept'; readonly plan: SaturdaysPlanId }
  | { readonly kind: 'pick'; readonly plan: SaturdaysPlanId }
  | { readonly kind: 'lost'; readonly plan: SaturdaysPlanId }
  | { readonly kind: 'switch'; readonly from: SaturdaysPlanId; readonly to: SaturdaysPlanId; readonly reason: 'manager' | 'pace' | 'closed' | 'gain' };

export interface SaturdaysAdvice {
  readonly plans: Readonly<Record<SaturdaysPlanId, SaturdaysPlanAdvice>>;
  readonly recommended: SaturdaysPlanId;
  readonly why: SaturdaysWhy;
}

/** How many of his dates have run before `f.week`. */
const worked = (f: SaturdaysFigures) => f.datesNet.length;

/**
 * His dates as the calendar has them this week (the 0.58.0 review), the one list the town checkpoint, the town moves and
 * the manager's forecast all read: whether he has worked a date in Millbrook, whether a date still to come (this week's
 * included) is there, and the dates that can still move (a date moves only in a week before its own).
 */
function datesNow(f: SaturdaysFigures): { workedThere: boolean; comingThere: boolean; movable: number[] } {
  const there = (w: number) => f.saturdays.find((s) => s.week === w)?.townIndex === f.townIndex;
  return {
    workedThere: f.worked.some((d) => d.townIndex === f.townIndex),
    comingThere: f.dates.some((w) => w >= f.week && there(w)),
    movable: f.dates.filter((w) => w > f.week),
  };
}

/**
 * The dates the manager will count as left when the loss is asked at his last date (the 0.58.0 review): his dates
 * unspent now (his dates less the ones he has worked), less the ones still to come before the last, as the engine
 * counts them (`attractionDatesLeft`). A date
 * he missed stays unspent, so he won't call the last one his last.
 */
function datesLeftAtLast(f: SaturdaysFigures): number {
  const last = f.dates.at(-1)!, owed = f.visitor.attraction.dates ?? f.dates.length;
  return owed - f.worked.filter((d) => d.week < f.week).length - f.dates.filter((w) => w >= f.week && w < last).length;
}

/**
 * The manager's answer to the loss the star plan asks for at his last date, as things stand (the 0.57.0 review: on the
 * dates actually left). He hears one ask only: once asked, his answer stands, for whoever it was asked. Without an ask,
 * false once his last date has gone by, or when the prospect hasn't met him and no date before the last is left for
 * their first meeting; null while that first meeting is still to come; else what he would say at the last date.
 */
function managerWill(f: SaturdaysFigures): boolean | null {
  if (!f.prospect) return false;
  const a = f.visitor.attraction, last = f.dates.at(-1)!;
  if (a.lossAsked) return a.lossAgreed !== undefined;
  if (f.week > last) return false;
  const first = (a.met ?? []).find((m) => m.id === f.prospect) ?? null;
  if (!first) return f.dates.some((w) => w >= f.week && w < last) ? null : false;
  return managerAnswer({ datesLeft: datesLeftAtLast(f), askedBefore: false, first }, f.manager).agreed;
}

/**
 * The money plan's pace: his dates' net so far and as much again for each date still to come, against three lines and the
 * bar. A date he was left off is neither (I469), and once none is left the money is made or lost.
 */
function pace(f: SaturdaysFigures): SaturdaysCheckpoint {
  const n = f.dates.length, k = worked(f), target = f.line * n + f.bars.money, left = f.dates.filter((w) => w >= f.week).length;
  if (!k) return { metric: 'pace', state: left === n ? 'on' : left ? 'behind' : 'lost', now: null, target };
  const net = f.datesNet.reduce((s, x) => s + x, 0);
  const projected = net + (left * net) / k;
  return { metric: 'pace', state: !left ? (net >= target ? 'ahead' : 'lost') : projected >= target ? 'on' : 'behind', now: Math.round(projected), target };
}

/** The star plan's checkpoint: the forecast for the first meeting before it, the manager's answer after. */
function managerCheck(f: SaturdaysFigures, house: number | null): SaturdaysCheckpoint {
  const will = managerWill(f);
  if (will === null) {
    // Before his first week the booker can't forecast the meeting: the plan stays on until he can.
    const clears = (f.firstStars === null || f.firstStars >= f.manager.stars) && (house === null || house >= f.manager.house);
    return { metric: 'manager', state: clears ? 'on' : 'behind', now: f.firstStars, target: f.manager.stars, house };
  }
  const first = (f.visitor.attraction.met ?? []).find((m) => m.id === f.prospect);
  return { metric: 'manager', state: will ? 'ahead' : 'lost', now: first?.stars ?? null, target: f.manager.stars, house: first?.house ?? null };
}

/** Whether the star plan charges the cash-in price this week: on a later date always; on the first, when the forecast house clears the manager's. */
function starPrice(f: SaturdaysFigures): number | null {
  if (!f.dates.includes(f.week)) return null;
  if (f.week !== f.dates[0]) return SATURDAYS_ADVICE.cashPrice;
  return f.cashHouse !== null && f.cashHouse >= f.manager.house ? SATURDAYS_ADVICE.cashPrice : null;
}

/** The Millbrook plan's moves: the next date that can still move, and the Saturday after, to Millbrook. */
function townMoves(f: SaturdaysFigures): AddedSaturday[] {
  const there = (w: number) => f.saturdays.find((s) => s.week === w)?.townIndex === f.townIndex;
  const d = datesNow(f);
  // His last date that can still move (I302: without the move rules a town's talk fades week to week, so the date
  // nearest the Saturday after leaves it the most; `sim saturdays`' third-date route). A date booked there that went by
  // without him working it there doesn't count (the 0.58.0 review): the checkpoint's own list decides.
  // Under the move rules (a run saved before 0.60.0) the second date, as D202 tuned it: there his talk carried. Under
  // the finishes rules (D207) the second date too: there the second-date route won 63 and 70 of 100, the third 35 and 47.
  const pick = d.workedThere || d.comingThere ? null : f.moves || f.finishes ? d.movable.find((w) => w === f.dates[1]) ?? d.movable[0] ?? null : d.movable.at(-1) ?? null;
  const want = [...(pick !== null ? [pick] : []), ...(f.endWeek > f.week ? [f.endWeek] : [])];
  return want.filter((w) => !there(w) && f.saturdays.some((s) => s.week === w)).map((week) => ({ week, townIndex: f.townIndex }));
}

/** The takeover's price on the Saturday after his dates (a price raised for him stands until it's changed). */
const back = (f: SaturdaysFigures) => (f.week === f.endWeek ? f.takeoverPrice : null);

function plan(f: SaturdaysFigures, id: SaturdaysPlanId, lossAgreed: boolean): SaturdaysPlanAdvice {
  const v = f.visitor.id, a = f.visitor.attraction, onDate = f.dates.includes(f.week);
  if (id === 'money') {
    const ck = pace(f);
    return { id, price: onDate ? SATURDAYS_ADVICE.cashPrice : back(f), ask: null, bout: null, checkpoint: ck, open: ck.state !== 'lost' };
  }
  if (id === 'star') {
    const pro = f.prospect;
    const ck = managerCheck(f, f.week <= f.dates[0]! ? (starPrice(f) !== null ? f.cashHouse : null) : null);
    const k = f.dates.indexOf(f.week), last = f.dates.at(-1)!;
    // The hedge: his second date in Millbrook while it can still move, so a refused loss leaves Millbrook one move away
    // (the Saturday after), not two.
    const there = (w: number) => f.saturdays.find((s) => s.week === w)?.townIndex === f.townIndex;
    const hedge = f.dates[1] !== undefined && f.week < f.dates[1] && !there(f.dates[1]) ? f.dates[1] : null;
    const ask: VisitorAsk | null = !pro ? null
      : f.week === last && !a.lossAsked && (a.met ?? []).some((m) => m.id === pro) ? { id: v, loss: { local: pro } }
      : hedge !== null ? { id: v, towns: [{ week: hedge, townIndex: f.townIndex }] } : null;
    const bout: SaturdaysBout | null = !pro ? null
      : k === 0 ? { a: pro, b: v, winner: v, finish: 'dirty' }
      : k > 0 ? { a: pro, b: v, winner: pro, finish: k === f.dates.length - 1 && lossAgreed ? 'clean' : 'dq' }
      : f.week === f.endWeek ? { a: pro, b: null, winner: pro, finish: 'clean' } : null;
    return { id, price: onDate ? (there(f.week) ? null : starPrice(f)) : back(f), ask, bout, checkpoint: ck, open: !!pro && ck.state !== 'lost' };
  }
  const moves = townMoves(f);
  const there = (w: number) => f.saturdays.find((s) => s.week === w)?.townIndex === f.townIndex;
  // The ending needs one of his dates there and the Saturday after there (the 0.57.0 review: on the dates as they ran).
  // A date counts once he has worked it there, or while it's still to come there; a date can move only in a week before
  // it, so the Saturday after is out of reach from its own week unless it's there already.
  const d = datesNow(f), dated = d.workedThere || d.comingThere;
  const finalOk = there(f.endWeek) || f.endWeek > f.week;
  // On: a date is there and the Saturday after is or can be; behind: none yet, one can still move; lost: neither.
  const state = !finalOk ? 'lost' : dated ? 'on' : d.movable.length ? 'behind' : 'lost';
  const ck: SaturdaysCheckpoint = { metric: 'town', state, now: null, target: f.bars.townHouse };
  return { id, price: null, ask: moves.length ? { id: v, towns: moves } : null, bout: null, checkpoint: ck, open: ck.state !== 'lost' };
}

/**
 * The advice for the week. `followed` is the plan the owner chose to follow (null before any); `lossAgreed` whether
 * the manager agreed this week's loss (read on the Cards, after the Office's word).
 */
export function saturdaysAdvice(f: SaturdaysFigures, followed: SaturdaysPlanId | null = null, lossAgreed = false): SaturdaysAdvice {
  const plans = { money: plan(f, 'money', lossAgreed), star: plan(f, 'star', lossAgreed), town: plan(f, 'town', lossAgreed) };
  // Once his first date has gone by without him it decides nothing (I469): the checkpoints below read the dates left.
  if (!worked(f) && f.week <= f.dates[0]!) {
    // The star plan until the first meeting whatever the forecast says: on seeds 1–40 the forecast ran under the
    // meeting's stars two times in three, and money taken on his first date costs the star plan (D202). The forecast is
    // shown, and the checkpoint after his first date decides. Clears null: the forecast comes with his first week.
    const ck = plans.star.checkpoint!;
    const clears = f.firstStars === null ? null : ck.state === 'on';
    return { plans, recommended: plans.star.open ? 'star' : 'money', why: { kind: 'provisional', stars: f.firstStars, house: ck.house ?? null, clears } };
  }
  // The plan the owner chose (the 0.57.0 review: only a plan chosen is "kept"); without one, the star plan's checkpoint
  // decides as it would have.
  const from = followed ?? 'star';
  if (from === 'star' && !plans.star.open) {
    // Only to a plan that can still make its ending (the 0.58.0 review): money on its pace, else Millbrook while it's
    // open, else money while it's open at all; with none open, the star plan is lost and the rest plays for the money.
    const onPace = plans.money.checkpoint!.state === 'on' || plans.money.checkpoint!.state === 'ahead';
    const to: SaturdaysPlanId | null = onPace ? 'money' : plans.town.open ? 'town' : plans.money.open ? 'money' : null;
    if (!to) return { plans, recommended: 'money', why: { kind: 'lost', plan: from } };
    return { plans, recommended: to, why: { kind: 'switch', from, to, reason: to === 'town' ? 'pace' : onPace ? 'manager' : 'closed' } };
  }
  // His last date (BACKLOG 72, I330): the manager will put the prospect over, but the prospect is too far under the
  // takeover for the clean win and the Saturday after to reach the star ending; Millbrook, while it can still be made,
  // wins more there. Only that week: after it the plan followed carries the switch.
  if (from === 'star' && f.week === f.dates.at(-1) && plans.town.open && f.prospectGain !== null && f.prospectGain < SATURDAYS_ADVICE.lastGain) {
    return { plans, recommended: 'town', why: { kind: 'switch', from, to: 'town', reason: 'gain' } };
  }
  if (!followed) return { plans, recommended: from, why: { kind: 'pick', plan: from } };
  return { plans, recommended: from, why: plans[from].open ? { kind: 'kept', plan: from } : { kind: 'lost', plan: from } };
}
