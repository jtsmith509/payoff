/**
 * The December event budget and the towns' promotion reputation (D98, D109) [override O103]: commitment and payment,
 * the build weeks' buzz, the tentpole's production lift, and the reputation an overhyped night costs.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, validateConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, calendarWeek, eventWeeks, generateWorld, isBuildWeek, isEventBudgetWeek, nextReputation,
  nightPromoSpend, ownerPolicy, reputationChange, resolveMatchModel, syntheticWeek, tick,
  type Cents, type EventBudget, type OwnerView, type SimHooks, type TickResult, type World,
} from '../src';
import { C } from './fixtures/territory';

const start = (() => {
  let w = generateWorld({ seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
  while (w.week < 39) w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
  return { ...w, promotion: { ...w.promotion!, cash: 10_000_000 as Cents } } as World; // $100,000 in hand for the budgets below
})();

/** The real AI, except that it commits `budget` (or nothing) in the commitment week. */
const owner = (budget: { production: number; promotion: number } | null): SimHooks['ownerDecisions'] => ({ constants, view }) => {
  const { eventBudget: _ai, ...rest } = ownerPolicy(view, constants);
  return isEventBudgetWeek(view.calendar, constants) && budget ? { ...rest, eventBudget: { production: budget.production as Cents, promotion: budget.promotion as Cents } } : rest;
};

function runTo(week: number, budget: { production: number; promotion: number } | null, extra: Partial<SimHooks> = {}): TickResult[] {
  const out: TickResult[] = [];
  let w = start;
  while (w.week < week) {
    const r = tick(w, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: owner(budget), ...extra } });
    out.push(r);
    w = r.world;
  }
  return out;
}

describe('committing the budget', () => {
  it('is paid at once in week 40 and recorded on the promotion for this year\'s tentpole', () => {
    const [r] = runTo(40, { production: 500_000, promotion: 220_000 });
    expect(r!.summary.calendar.week).toBe(40);
    expect(r!.ledger.filter((e) => e.account === 'event_budget').map((e) => e.amount)).toEqual([-720_000]);
    expect(r!.events.filter((e) => e.type === 'event_budget').map((e) => e.payload)).toEqual([{ year: 1, production: 500_000, promotion: 220_000 }]);
    expect(r!.world.promotion!.eventBudget).toEqual<EventBudget>({ year: 1, production: 500_000 as Cents, promotion: 220_000 as Cents });
    expect(r!.facts.filter((f) => f.claim === 'event_budget').every((f) => f.audience === 'office')).toBe(true);
  });

  it('can\'t exceed the cash on hand, and only the commitment week takes one', () => {
    expect(() => runTo(40, { production: 10_000_001, promotion: 0 })).toThrow(/exceeds the cash on hand/);
    const wrongWeek: SimHooks['ownerDecisions'] = ({ constants, view }) => ({ ...ownerPolicy(view, constants), eventBudget: { production: 100 as Cents, promotion: 0 as Cents } });
    expect(() => tick(start, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: wrongWeek } })).not.toThrow(); // week 40 itself
    const at40 = runTo(40, null).at(-1)!.world;
    expect(() => tick(at40, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: wrongWeek } })).toThrow(/first week of the build window/);
  });
});

describe('the build weeks and the night', () => {
  it('promotion lifts buzz in the tentpole town only, from the commitment week', () => {
    const none = runTo(40, null)[0]!.summary.towns, promo = runTo(40, { production: 0, promotion: 2_200_000 })[0]!.summary.towns;
    expect(promo[0]!.buzzAfter).toBeGreaterThan(none[0]!.buzzAfter);
    expect(promo.slice(1).map((t) => t.buzzAfter)).toEqual(none.slice(1).map((t) => t.buzzAfter));
  });

  it('the tentpole\'s matches see this year\'s production budget; no other card does', () => {
    const seen: Array<{ kind: string; production: number | null }> = [];
    const spy: Partial<SimHooks> = { resolveMatch: (ctx) => { seen.push({ kind: ctx.cardKind, production: ctx.frozen.eventBudget?.production ?? null }); return resolveMatchModel(ctx); } };
    runTo(51, { production: 500_000, promotion: 0 }, spy);
    const tentpole = seen.filter((s) => s.kind === 'tentpole');
    expect(tentpole.length).toBeGreaterThan(0);
    expect(tentpole.every((s) => s.production === 500_000)).toBe(true);
  });

  it('an overhyped tentpole costs the town\'s reputation; an honest one barely moves it', () => {
    const repChange = (rs: TickResult[]) => { const a = rs.at(-1)!.summary.towns[0]!; return a.reputationAfter - a.reputationBefore; };
    const honest = repChange(runTo(51, null));
    const hyped = repChange(runTo(51, { production: 0, promotion: 8_000_000 }));
    expect(Math.abs(honest)).toBeLessThan(3);
    expect(hyped).toBeLessThan(honest - 3);
  });
});

// ---- Codex 0.11.0 review: promises on a changed card, isolation, forecasting (D112) [override O104] ----

/** Week 40 from `start`, with the given injuries on Monday night and substitute policy. */
function week40(opts: { injure?: (matchId: string) => readonly string[]; noSubs?: boolean; spareOpener?: boolean } = {}): TickResult {
  const extra: Partial<SimHooks> = {};
  // Leave the opener's pair off the loop card, so a substitute is available.
  if (opts.spareOpener) extra.bookCards = (input) => { const wc = DEFAULT_HOOKS.bookCards(input); return { ...wc, loop: { ...wc.loop, matches: wc.loop.matches.slice(1) } }; };
  if (opts.injure) {
    const injure = opts.injure;
    extra.rollInjuries = (ctx) => (ctx.night.day === 'Mon' ? injure(ctx.match.id).map((wrestlerId) => ({ wrestlerId, drop: 16 })) : []);
  }
  if (opts.noSubs) extra.chooseSubstitute = () => null;
  return tick(start, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: owner(null), ...extra } });
}

describe('a show is judged against the card as announced (credit by replacement, D112)', () => {
  const base = week40();
  const loop = base.summary.cards.loop;
  const main = loop.matches.at(-1)!;
  const promiseIn = (r: TickResult, townIndex: number) => r.summary.towns[townIndex]!.promises[0]!;

  it('an injured headliner leaves the promise unchanged; a dropped main event counts 0★', () => {
    const dropped = week40({ injure: (id) => (id === main.id ? main.wrestlers : []), noSubs: true });
    const b = promiseIn(base, 1), d = promiseIn(dropped, 1); // Tuesday, Town B: after Monday's injury
    expect(d.advertisedAppeal).toBeCloseTo(b.advertisedAppeal, 12);
    expect(d.spend).toBe(b.spend);
    expect(dropped.events.some((e) => e.type === 'match_dropped' && e.day === 'Tue')).toBe(true);
    expect(d.delivered).toBeLessThan(b.delivered);
  });

  it('a substitute earns credit discounted by his lower appeal, never more than the advertised match', () => {
    const plain = week40({ spareOpener: true });
    const subbed = week40({ spareOpener: true, injure: (id) => (id === main.id ? [main.wrestlers[0]] : []) });
    expect(subbed.events.some((e) => e.type === 'substitution' && e.day === 'Tue')).toBe(true);
    expect(promiseIn(subbed, 1).advertisedAppeal).toBeCloseTo(promiseIn(plain, 1).advertisedAppeal, 12);
    expect(promiseIn(subbed, 1).delivered).toBeLessThanOrEqual(promiseIn(plain, 1).delivered + 1);
  });

  it('a cancelled show costs the fixed penalty, and every town\'s reputation moves by exactly its promises', () => {
    const cancelled = week40({ injure: (id) => loop.matches.find((m) => m.id === id)?.wrestlers ?? [], noSubs: true });
    const tue = cancelled.summary.towns[1]!;
    expect(cancelled.events.some((e) => e.type === 'show_cancelled' && e.day === 'Tue')).toBe(true);
    expect(tue.promises.map((p) => p.cancelled)).toEqual([true]);
    for (const r of [base, cancelled]) for (const t of r.summary.towns) {
      const expected = nextReputation(t.reputationBefore, t.promises.map((p) => ({ spend: p.spend, advertisedAppeal: p.advertisedAppeal, delivered: p.delivered, cancelled: p.cancelled })), C);
      expect(t.reputationAfter).toBeCloseTo(expected, 12);
    }
    const p = tue.promises[0]!;
    expect(reputationChange({ spend: p.spend, advertisedAppeal: p.advertisedAppeal, delivered: 0, cancelled: true }, C)).toBeCloseTo(-C.REP_K * Math.sqrt(p.spend / C.PROMO_BASE) * C.REP_CANCEL_STARS, 12);
  });
});

describe('the budget touches only this year\'s tentpole', () => {
  const night = (cardKind: 'loop' | 'big' | 'tentpole') => ({ day: 'Sat' as const, townIndex: 0, card: cardKind === 'loop' ? 'loop' as const : 'big' as const, cardKind });
  const frozenWith = (eventBudget: EventBudget | null) => ({ calendar: calendarWeek(51), dials: { production: 'normal', promotion: 'normal' }, eventBudget }) as never;
  const budget = { year: 1, production: 650_000 as Cents, promotion: 1_000_000 as Cents };
  it('the night\'s promotion share reaches only the tentpole, and only in its own year', () => {
    const dial = C.PROMOTION_SPEND_NORMAL;
    expect(nightPromoSpend(frozenWith(budget), night('tentpole'), C)).toBe(dial + 5_000);
    expect(nightPromoSpend(frozenWith(budget), night('big'), C)).toBe(dial);
    expect(nightPromoSpend(frozenWith(budget), night('loop'), C)).toBe(dial);
    expect(nightPromoSpend(frozenWith({ ...budget, year: 0 }), night('tentpole'), C)).toBe(dial);
    expect(nightPromoSpend(frozenWith(null), night('tentpole'), C)).toBe(dial);
  });

  it('a second commitment in the same year is refused', () => {
    const committed = { ...start, promotion: { ...start.promotion!, eventBudget: { year: 1, production: 100 as Cents, promotion: 0 as Cents } } } as World;
    expect(() => tick(committed, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: owner({ production: 100, promotion: 0 }) } })).toThrow(/already committed/);
  });

  it('the build window follows TENTPOLE_BUILD_MONTHS, through the week before the tentpole', () => {
    const at = (months: number) => validateConstants({ ...C, TENTPOLE_BUILD_MONTHS: months });
    expect(eventWeeks(C)).toEqual({ commit: 40, tentpole: 51 });
    expect([39, 40, 50, 51].map((w) => isBuildWeek(calendarWeek(w), C))).toEqual([false, true, true, false]);
    expect(eventWeeks(at(1))).toEqual({ commit: 44, tentpole: 51 });
    expect(eventWeeks(at(0))).toEqual({ commit: 48, tentpole: 51 }); // December's own first week: three build weeks
  });
});

describe('the owner forecasts from recurring books (Codex 0.11.0 review)', () => {
  // Week 41, an Old-Schooler with $250,000, 11 active wrestlers, $20,000 a week out and $1,000 a week profit.
  const view = (oneTime: boolean): OwnerView => ({
    calendar: calendarWeek(41), cash: 25_000_000 as Cents, ticketPrice: 150 as Cents, archetype: 'old_schooler',
    owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.51,
    roster: Array.from({ length: 11 }, (_, k) => ({ id: `W${10 + k}`, starPower: k, status: 'active' as const, est: { physicality: 50, storytelling: 50, persona: 50 } })),
    pool: [],
    history: [37, 38, 39, 40].map((wk) => wk === 40
      ? { ...syntheticWeek(wk, 150 as Cents, { outflow: 3_000_000, net: -900_000 }), ...(oneTime ? { oneTime: 1_000_000 as Cents } : {}) }
      : syntheticWeek(wk, 150 as Cents, { outflow: 2_000_000, net: 100_000 })),
  });
  it('a week-40 event payment no longer makes a profitable owner cut talent', () => {
    expect(ownerPolicy(view(false), C).release).not.toBeNull(); // the payment read as operations: a release
    expect(ownerPolicy(view(true), C).release).toBeNull(); // marked one-time: the roster stays
  });
});
