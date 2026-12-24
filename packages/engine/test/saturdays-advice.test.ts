/**
 * Three Saturdays' advice on Easy (D202): the plans, the provisional pick and the checkpoint after his first date, each
 * plan's price, word to the manager and main event, and the figures read from a world. Pure: figures in, advice out.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, SATURDAYS_ADVICE, THREE_SATURDAYS, cents, saturdaysAdvice, saturdaysFiguresOf, startThreeSaturdays,
  type Attraction, type SaturdaysFigures,
} from '../src';

const C = loadPinnedConstants();
const DATES = [25, 26, 27], END = 28, MB = 1;
const MANAGER = { house: 3_500, stars: 1.6, fee: cents(50_000) };
const TAKEOVER = 250;

/** Figures in `week`: his dates worked so far netting `nets`, his first meeting with the prospect if any. */
function figures(week: number, over: Partial<SaturdaysFigures> = {}, a: Partial<Attraction> = {}): SaturdaysFigures {
  const attraction = { hook: 'a national star', from: 25, to: 27, dates: 3, deal: { guarantee: 0, share: 0.3, over: 0 }, manager: MANAGER, ...a } as Attraction;
  const f: SaturdaysFigures = {
    week, dates: DATES, endWeek: END, townIndex: MB,
    visitor: { id: 'V', attraction }, prospect: 'P',
    saturdays: [...DATES, END].map((w) => ({ week: w, townIndex: 0 })), manager: MANAGER,
    firstStars: null, cashHouse: 2_900, takeoverPrice: TAKEOVER,
    datesNet: [], worked: [], prospectGain: null, line: 600_000, bars: { money: 450_000, starGain: 10, starHouse: 3_000, townHouse: 2_350 },
    ...over,
  };
  // His dates worked, where the Saturdays had them (unless the case says otherwise).
  return over.worked ? f : { ...f, worked: f.datesNet.map((_, i) => ({ week: f.dates[i]!, townIndex: f.saturdays.find((x) => x.week === f.dates[i])?.townIndex ?? 0 })) };
}
const met = (stars: number, house = 4_000) => ({ met: [{ id: 'P', week: 25, stars, house }] });

describe('the provisional pick (D202)', () => {
  it('recommends the star plan before his first week, when the booker can\'t forecast the meeting yet', () => {
    const a = saturdaysAdvice(figures(23));
    expect(a.recommended).toBe('star');
    expect(a.why).toEqual({ kind: 'provisional', stars: null, house: null, clears: null });
  });

  it('keeps the star plan through his first date even when the forecast is under the manager\'s stars, and says so', () => {
    const a = saturdaysAdvice(figures(25, { firstStars: 1.4 }));
    expect(a.recommended).toBe('star');
    expect(a.why).toMatchObject({ kind: 'provisional', stars: 1.4, clears: false });
    expect(a.plans.star.checkpoint).toMatchObject({ metric: 'manager', state: 'behind', now: 1.4, target: 1.6 });
  });

  it('recommends money when there\'s no prospect to make', () => {
    const a = saturdaysAdvice(figures(25, { prospect: null }));
    expect(a.plans.star.open).toBe(false);
    expect(a.recommended).toBe('money');
  });
});

describe('the checkpoint after his first date', () => {
  it('keeps the star plan when the manager will put the prospect over', () => {
    const a = saturdaysAdvice(figures(26, { datesNet: [500_000] }, met(1.8)), 'star');
    expect(a.plans.star.checkpoint).toMatchObject({ state: 'ahead', now: 1.8 });
    expect(a.why).toEqual({ kind: 'kept', plan: 'star' });
  });

  it('goes to Millbrook when the manager won\'t and his dates are behind the line\'s pace', () => {
    const a = saturdaysAdvice(figures(26, { datesNet: [500_000] }, met(1.4)), 'star');
    expect(a.plans.star.open).toBe(false);
    expect(a.plans.money.checkpoint).toMatchObject({ metric: 'pace', state: 'behind' });
    expect(a.recommended).toBe('town');
    expect(a.why).toEqual({ kind: 'switch', from: 'star', to: 'town', reason: 'pace' });
  });

  it('goes to money when the manager won\'t but his first date is on the pace', () => {
    const a = saturdaysAdvice(figures(26, { datesNet: [800_000] }, met(1.8, 3_000)), 'star');
    expect(a.plans.money.checkpoint).toMatchObject({ state: 'on', now: 2_400_000, target: 2_250_000 });
    expect(a.why).toEqual({ kind: 'switch', from: 'star', to: 'money', reason: 'manager' });
  });

  it('keeps a plan the owner switched to', () => {
    const moved = [25, 26, 27, END].map((w) => ({ week: w, townIndex: w === 27 ? MB : 0 }));
    expect(saturdaysAdvice(figures(27, { datesNet: [500_000, 500_000], saturdays: moved }, met(1.4)), 'town').why).toEqual({ kind: 'kept', plan: 'town' });
  });

  it('says a chosen plan is lost, not kept, once it can\'t make its ending (the 0.57.0 review)', () => {
    // His last date is this week and not in Millbrook: no date there worked, and none can move there now.
    const a = saturdaysAdvice(figures(27, { datesNet: [500_000, 500_000] }, met(1.4)), 'town');
    expect(a.plans.town.checkpoint).toMatchObject({ metric: 'town', state: 'lost' });
    expect(a.why).toEqual({ kind: 'lost', plan: 'town' });
  });

  it('counts a date he worked in Millbrook, and loses the town once the Saturday after can\'t move there', () => {
    const f = { datesNet: [500_000], worked: [{ week: 25, townIndex: MB }] };
    expect(saturdaysAdvice(figures(26, f, met(1.4)), 'town').plans.town.checkpoint).toMatchObject({ state: 'on' });
    expect(saturdaysAdvice(figures(END, { ...f, datesNet: [1, 1, 1] }, met(1.4)), 'town').plans.town.checkpoint).toMatchObject({ state: 'lost' });
  });

  it('the manager\'s answer, once given, stands for the star plan whatever the first match rated (the 0.57.0 review)', () => {
    const asked = { ...met(1.4), lossAsked: true as const };
    expect(saturdaysAdvice(figures(27, { datesNet: [500_000, 500_000] }, { ...asked, lossAgreed: { week: 27, local: 'P' } as never })).plans.star.checkpoint).toMatchObject({ state: 'ahead' });
    expect(saturdaysAdvice(figures(27, { datesNet: [500_000, 500_000] }, { ...met(1.8), lossAsked: true })).plans.star.checkpoint).toMatchObject({ state: 'lost' });
  });

  it('the star plan is lost when the prospect hasn\'t met him and only his last date is left', () => {
    expect(saturdaysAdvice(figures(26, { datesNet: [500_000] })).plans.star.checkpoint).toMatchObject({ state: 'on' });
    expect(saturdaysAdvice(figures(27, { datesNet: [500_000, 500_000] })).plans.star.checkpoint).toMatchObject({ state: 'lost' });
  });

  it('switches only to a plan still open: a missed Millbrook date leaves money, not Millbrook (the 0.58.0 review)', () => {
    // His week 26 date was booked in Millbrook and he didn't work it; by week 27 no date can move there.
    const missed = figures(27, { datesNet: [500_000], worked: [{ week: 25, townIndex: 0 }], saturdays: [25, 26, 27, END].map((w) => ({ week: w, townIndex: w === 26 ? MB : 0 })) }, met(1.4));
    const a = saturdaysAdvice(missed, 'star');
    expect(a.plans.town).toMatchObject({ open: false, checkpoint: { state: 'lost' } });
    expect(a.plans.money.checkpoint).toMatchObject({ state: 'behind' });
    expect(a.why).toEqual({ kind: 'switch', from: 'star', to: 'money', reason: 'closed' });
  });

  it('the manager counts a missed date as unspent, so the last date isn\'t his last (the 0.58.0 review)', () => {
    // A qualifying first match, but he has worked one date before his last: the engine counts two left and refuses.
    expect(saturdaysAdvice(figures(27, { datesNet: [500_000] }, met(1.8))).plans.star.checkpoint).toMatchObject({ state: 'lost' });
    expect(saturdaysAdvice(figures(27, { datesNet: [500_000, 500_000] }, met(1.8))).plans.star.checkpoint).toMatchObject({ state: 'ahead' });
  });

  it('with no plan chosen, names the star plan\'s pick rather than "kept"', () => {
    expect(saturdaysAdvice(figures(26, { datesNet: [500_000] }, met(1.8))).why).toEqual({ kind: 'pick', plan: 'star' });
  });
});

describe('a date he missed (I469)', () => {
  it("counts only the dates still to come in the money's pace", () => {
    // He was left off his first date's card and worked the second: one date is left, not two.
    const at = (net: number) => saturdaysAdvice(figures(27, { datesNet: [net], worked: [{ week: 26, townIndex: 0 }] }, met(1.4))).plans.money.checkpoint;
    expect(at(500_000)).toMatchObject({ metric: 'pace', now: 1_000_000, state: 'behind' });
    // $8,000 a date would have made it over three.
    expect(at(800_000)).toMatchObject({ now: 1_600_000, state: 'behind' });
    expect(at(1_200_000)).toMatchObject({ now: 2_400_000, state: 'on' });
  });

  it('settles the money once his last date has gone by, however many he worked', () => {
    const over = figures(END, { datesNet: [500_000, 500_000], worked: [26, 27].map((week) => ({ week, townIndex: 0 })) });
    const a = saturdaysAdvice(over, 'star');
    expect(a.plans.money).toMatchObject({ open: false, checkpoint: { state: 'lost', now: 1_000_000 } });
    expect(a.why).toEqual({ kind: 'lost', plan: 'star' });
    expect(saturdaysAdvice({ ...over, datesNet: [1_200_000, 1_200_000] }, 'star').plans.money.checkpoint).toMatchObject({ state: 'ahead' });
    expect(saturdaysAdvice(figures(END), 'star')).toMatchObject({ why: { kind: 'lost', plan: 'star' }, plans: { money: { open: false, checkpoint: { state: 'lost', now: null } } } });
  });

  it('stops saying his first date decides it once that date went by without him', () => {
    // The prospect can still meet him at the second date; after two missed, only the last is left and the star plan is gone.
    expect(saturdaysAdvice(figures(26, { firstStars: 1.7 }), 'star').why).toEqual({ kind: 'kept', plan: 'star' });
    expect(saturdaysAdvice(figures(26, { firstStars: 1.7 })).why).toEqual({ kind: 'pick', plan: 'star' });
    const two = saturdaysAdvice(figures(27, { firstStars: 1.7 }), 'star');
    expect(two.plans.money.checkpoint).toMatchObject({ state: 'behind', now: null });
    expect(two.why).toEqual({ kind: 'switch', from: 'star', to: 'money', reason: 'closed' });
  });
});

describe('the last date: the prospect\'s gain (BACKLOG 72, I330)', () => {
  // His second date played in Millbrook (the star plan's hedge); this is his last date's week and the manager agrees.
  const hedged = [25, 26, 27, END].map((w) => ({ week: w, townIndex: w === 26 ? MB : 0 }));
  const last = (gain: number, over: Partial<SaturdaysFigures> = {}) => figures(27, { datesNet: [500_000, 500_000], saturdays: hedged, prospectGain: gain, ...over }, met(1.8));

  it('sends the Saturday after to Millbrook when the prospect is too far under the takeover to reach the star ending', () => {
    const a = saturdaysAdvice(last(SATURDAYS_ADVICE.lastGain - 4), 'star');
    expect(a.plans.star.checkpoint).toMatchObject({ state: 'ahead' });
    expect(a.recommended).toBe('town');
    expect(a.why).toEqual({ kind: 'switch', from: 'star', to: 'town', reason: 'gain' });
    expect(a.plans.town.ask).toEqual({ id: 'V', towns: [{ week: END, townIndex: MB }] });
  });

  it('keeps the star plan when the prospect is within reach, at the cutoff or over it', () => {
    expect(saturdaysAdvice(last(SATURDAYS_ADVICE.lastGain), 'star').why).toEqual({ kind: 'kept', plan: 'star' });
    expect(saturdaysAdvice(last(-10), 'star').why).toEqual({ kind: 'kept', plan: 'star' });
  });

  it('keeps the star plan when Millbrook can\'t be made: none of his dates was there', () => {
    const a = saturdaysAdvice(last(-30, { saturdays: [25, 26, 27, END].map((w) => ({ week: w, townIndex: 0 })) }), 'star');
    expect(a.plans.town.open).toBe(false);
    expect(a.why).toEqual({ kind: 'kept', plan: 'star' });
  });

  it('with no plan chosen, the star plan\'s default switches the same way (the branch review)', () => {
    const a = saturdaysAdvice(last(SATURDAYS_ADVICE.lastGain - 4));
    expect(a.recommended).toBe('town');
    expect(a.why).toMatchObject({ kind: 'switch', to: 'town', reason: 'gain' });
  });

  it('never fires for an owner who chose money or Millbrook (the branch review)', () => {
    for (const plan of ['money', 'town'] as const) {
      const a = saturdaysAdvice(last(-30), plan);
      expect(a.why).not.toMatchObject({ reason: 'gain' });
    }
    expect(saturdaysAdvice(last(-30), 'town').why).toEqual({ kind: 'kept', plan: 'town' });
  });

  it('keeps the star plan when the prospect\'s gain isn\'t known (the branch review)', () => {
    const f = { ...last(-30), prospectGain: null } as SaturdaysFigures;
    expect(saturdaysAdvice(f, 'star').why).toEqual({ kind: 'kept', plan: 'star' });
  });

  it('only at his last date: after his first date the manager\'s answer decides, as before', () => {
    const f = figures(26, { datesNet: [500_000], saturdays: hedged, prospectGain: -30 }, met(1.8));
    expect(saturdaysAdvice(f, 'star').why).toEqual({ kind: 'kept', plan: 'star' });
  });
});

describe('what each plan does in a week', () => {
  it('money: the cash-in price on his dates, the takeover\'s on the Saturday after, the booker\'s cards', () => {
    expect(saturdaysAdvice(figures(25)).plans.money).toMatchObject({ price: SATURDAYS_ADVICE.cashPrice, ask: null, bout: null });
    expect(saturdaysAdvice(figures(24)).plans.money.price).toBeNull();
    expect(saturdaysAdvice(figures(END, { datesNet: [1, 1, 1] })).plans.money.price).toBe(TAKEOVER);
  });

  it('the star plan: the office\'s price (null) on his first date unless the house at the cash-in price clears the manager\'s, the cash-in price after', () => {
    expect(saturdaysAdvice(figures(25)).plans.star.price).toBeNull();
    expect(saturdaysAdvice(figures(25, { cashHouse: 3_600 })).plans.star.price).toBe(SATURDAYS_ADVICE.cashPrice);
    expect(saturdaysAdvice(figures(26, { datesNet: [1] }, met(1.8))).plans.star.price).toBe(SATURDAYS_ADVICE.cashPrice);
    expect(saturdaysAdvice(figures(END, { datesNet: [1, 1, 1] }, met(1.8))).plans.star.price).toBe(TAKEOVER);
  });

  it('the star plan\'s main events: he wins dirty, then the prospect by DQ, clean on the last date if the loss is agreed, then over the best man left', () => {
    const bout = (week: number, agreed = false) => saturdaysAdvice(figures(week, { datesNet: DATES.filter((w) => w < week).map(() => 1) }, met(1.8)), 'star', agreed).plans.star.bout;
    expect(bout(25)).toEqual({ a: 'P', b: 'V', winner: 'V', finish: 'dirty' });
    expect(bout(26)).toEqual({ a: 'P', b: 'V', winner: 'P', finish: 'dq' });
    expect(bout(27)).toEqual({ a: 'P', b: 'V', winner: 'P', finish: 'dq' });
    expect(bout(27, true)).toEqual({ a: 'P', b: 'V', winner: 'P', finish: 'clean' });
    expect(bout(END)).toEqual({ a: 'P', b: null, winner: 'P', finish: 'clean' });
    expect(bout(24)).toBeNull();
  });

  it('the star plan asks for the loss at his last date only, once they\'ve met', () => {
    expect(saturdaysAdvice(figures(26, { datesNet: [1] }, met(1.8))).plans.star.ask).toBeNull();
    expect(saturdaysAdvice(figures(27, { datesNet: [1, 1] }, met(1.8))).plans.star.ask).toEqual({ id: 'V', loss: { local: 'P' } });
    expect(saturdaysAdvice(figures(27, { datesNet: [1, 1] })).plans.star.ask).toBeNull();
    expect(saturdaysAdvice(figures(27, { datesNet: [1, 1] }, { ...met(1.8), lossAsked: true })).plans.star.ask).toBeNull();
  });

  it('the star plan moves his second date to Millbrook before the meeting, and plays it at the office\'s price there', () => {
    expect(saturdaysAdvice(figures(24)).plans.star.ask).toEqual({ id: 'V', towns: [{ week: 26, townIndex: MB }] });
    expect(saturdaysAdvice(figures(25)).plans.star.ask).toEqual({ id: 'V', towns: [{ week: 26, townIndex: MB }] });
    const hedged = { saturdays: [{ week: 25, townIndex: 0 }, { week: 26, townIndex: MB }, { week: 27, townIndex: 0 }, { week: END, townIndex: 0 }] };
    expect(saturdaysAdvice(figures(25, hedged)).plans.star.ask).toBeNull();
    const at26 = saturdaysAdvice(figures(26, { datesNet: [1], ...hedged }, met(1.8)));
    expect(at26.plans.star).toMatchObject({ ask: null, price: null });
    expect(saturdaysAdvice(figures(26, { datesNet: [1], ...hedged }, met(1.4)), 'star').plans.town).toMatchObject({ ask: { id: 'V', towns: [{ week: END, townIndex: MB }] }, checkpoint: { state: 'on' } });
  });

  it('Millbrook: his last date that can still move and the Saturday after (I302: a town\'s talk fades, so the date nearest it)', () => {
    expect(saturdaysAdvice(figures(24)).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 27, townIndex: MB }, { week: END, townIndex: MB }] });
    expect(saturdaysAdvice(figures(25)).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 27, townIndex: MB }, { week: END, townIndex: MB }] });
    expect(saturdaysAdvice(figures(26, { datesNet: [1] })).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 27, townIndex: MB }, { week: END, townIndex: MB }] });
    const moved = figures(27, { datesNet: [1, 1], saturdays: [{ week: 25, townIndex: 0 }, { week: 26, townIndex: MB }, { week: 27, townIndex: 0 }, { week: END, townIndex: MB }] });
    expect(saturdaysAdvice(moved).plans.town).toMatchObject({ ask: null, price: null, checkpoint: { metric: 'town', state: 'on' } });
  });

  it('Millbrook under the move rules (a run saved before 0.60.0): his second date while it can move, as it was tuned (D202)', () => {
    expect(saturdaysAdvice(figures(24, { moves: true })).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 26, townIndex: MB }, { week: END, townIndex: MB }] });
    expect(saturdaysAdvice(figures(26, { moves: true, datesNet: [1] })).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 27, townIndex: MB }, { week: END, townIndex: MB }] });
  });

  it('Millbrook under the finishes rules (D207): his second date while it can move, the route that wins there', () => {
    expect(saturdaysAdvice(figures(24, { finishes: true })).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 26, townIndex: MB }, { week: END, townIndex: MB }] });
    expect(saturdaysAdvice(figures(26, { finishes: true, datesNet: [1] })).plans.town.ask).toEqual({ id: 'V', towns: [{ week: 27, townIndex: MB }, { week: END, townIndex: MB }] });
  });

  it('Millbrook still moves a visiting date when a past one booked there went by without him (the 0.58.0 review)', () => {
    const f = figures(26, { worked: [], saturdays: [25, 26, 27, END].map((w) => ({ week: w, townIndex: w === 25 ? MB : 0 })) });
    expect(saturdaysAdvice(f).plans.town).toMatchObject({ checkpoint: { state: 'behind' }, ask: { id: 'V', towns: [{ week: 27, townIndex: MB }, { week: END, townIndex: MB }] } });
  });

  it('Millbrook is lost once none of his dates can move there', () => {
    expect(saturdaysAdvice(figures(END, { datesNet: [1, 1, 1] })).plans.town).toMatchObject({ open: false, checkpoint: { state: 'lost' } });
  });
});

describe('the figures from a world', () => {
  const ident = (seed: number) => ({ seed, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C), scenarioId: THREE_SATURDAYS.id });

  it('reads the takeover\'s price, his dates and the manager, and no forecast for the meeting before his window', () => {
    const { world, scenario } = startThreeSaturdays(ident(3), C, { economy: { version: 1 }, admission: true });
    expect(scenario.takeoverPrice).toBe(world.promotion!.saturdayPrice ?? world.promotion!.ticketPrice);
    const f = saturdaysFiguresOf(world, C, scenario)!;
    expect(f).toMatchObject({ week: world.week + 1, dates: DATES, endWeek: END, townIndex: MB, prospect: scenario.prospect, takeoverPrice: scenario.takeoverPrice, datesNet: [] });
    expect(f.moves).toBe(false);
    expect(saturdaysFiguresOf({ ...world, moves: { version: 1 } } as typeof world, C, scenario)!.moves).toBe(true);
    expect(f.firstStars).toBeNull();
    expect(f.cashHouse).toBeGreaterThan(0);
    expect(saturdaysAdvice(f).recommended).toBe('star');
  });

  it('an older run without the takeover\'s price reads it from Port Quinlan\'s last Saturday before the takeover', () => {
    const { world, scenario } = startThreeSaturdays(ident(3), C, { economy: { version: 1 } });
    const { takeoverPrice: _drop, ...old } = scenario;
    const f = saturdaysFiguresOf(world, C, old)!;
    expect(f.takeoverPrice).toBeGreaterThan(0);
  });

  it('has no prospect once he is going at the top of the week (seed 582: he left on his last date\'s week, and the loss was asked of him)', () => {
    for (const mark of ['pendingDeparture', 'pendingRetirement'] as const) {
      const { world, scenario } = startThreeSaturdays(ident(3), C, { economy: { version: 1 }, admission: true });
      const pro = scenario.prospect!;
      expect(saturdaysFiguresOf(world, C, scenario)!.prospect).toBe(pro);
      const going = { ...world, wrestlers: { ...world.wrestlers, [pro]: { ...world.wrestlers[pro]!, [mark]: true } } };
      expect(saturdaysFiguresOf(going, C, scenario)!.prospect).toBeNull();
    }
  });

  it('is null outside Three Saturdays', () => {
    const { world, scenario } = startThreeSaturdays(ident(3), C, { economy: { version: 1 } });
    expect(saturdaysFiguresOf(world, C, { ...scenario, visitor: undefined })).toBeNull();
  });
});
