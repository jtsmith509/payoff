/**
 * The December event budget and the towns' promotion reputation (D98, D109) [override O103]: commitment and payment,
 * the build weeks' buzz, the tentpole's production lift, and the reputation an overhyped night costs.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, isEventBudgetWeek, ownerPolicy, resolveMatchModel, tick,
  type Cents, type EventBudget, type SimHooks, type TickResult, type World,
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
