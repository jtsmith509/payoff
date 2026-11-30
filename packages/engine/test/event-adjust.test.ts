/**
 * Adjusting the December event budget (D127 G4, O107): after the commitment week and before the tentpole, a raise is
 * paid in full and buys the week's raise share; a cut comes off the budget and refunds the week's refund share; both
 * shrink toward December. Outside that window, and below nothing, it's refused.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, calendarWeek, eventAdjustRates, startRoadToDecember, stepWeek, type World, type WeekAnswers } from '../src';

const C = loadPinnedConstants();
const start = (seed: number) => startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;

/** Run one week with the office's proposals, the owner's decision changed by `change`. */
function weekWith(w: World, change: Record<string, unknown>) {
  let a: WeekAnswers = {};
  for (let g = 0; g < 20; g++) {
    const s = stepWeek(w, C, a);
    if (s.kind !== 'decision') return s;
    const d = s.decision;
    if (d.kind === 'owner') a = { ...a, owner: { ...d.proposal, ...change } };
    else if (d.kind === 'cards') a = { ...a, cards: d.proposal };
    else if (d.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
    else if (d.kind === 'refusal') a = { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
  }
  throw new Error('no end to the week');
}

describe('adjusting the December event budget', () => {
  it('raises at the week\'s raise share and cuts at its refund share, both falling toward the tentpole', () => {
    let w = start(2);
    while (w.week < 40) w = autoWeek(w, C).world; // the commitment week (40) has run
    const eb = w.promotion!.eventBudget!;
    expect(eb.production + eb.promotion).toBeGreaterThan(0);
    const rates = eventAdjustRates(calendarWeek(w.week + 1), C);
    expect(rates.raise).toBeCloseTo(C.EVENT_RAISE_EARLY, 9);
    const s = weekWith(w, { eventBudgetChange: { production: 100_000, promotion: -Math.min(eb.promotion, 50_000) } });
    expect(s.kind).toBe('done');
    if (s.kind !== 'done') return;
    const after = s.result.world.promotion!.eventBudget!;
    const cut = Math.min(eb.promotion, 50_000);
    expect(after.production).toBe(eb.production + Math.round(100_000 * C.EVENT_RAISE_EARLY));
    expect(after.promotion).toBe(eb.promotion - cut);
    const moves = s.result.ledger.filter((x) => x.account === 'event_budget').map((x) => x.amount as number);
    expect(moves).toContain(-100_000);
    if (cut) expect(moves).toContain(Math.round(cut * C.EVENT_REFUND_EARLY));
    // The owner's books keep the budget out of the recurring figures, gross (I138): the raise as one-time spending, the
    // refund as one-time income, never a refund netted into "spending".
    const wk = s.result.world.history.at(-1)!;
    expect(wk.oneTime).toBe(100_000);
    expect(wk.oneTimeIn ?? 0).toBe(cut ? Math.round(cut * C.EVENT_REFUND_EARLY) : 0);
  });

  it('refuses a change in the commitment week, at the tentpole, or below nothing', () => {
    let w = start(2);
    while (w.week < 39) w = autoWeek(w, C).world; // the commitment week (40) is next
    const at40 = weekWith(w, { eventBudgetChange: { production: 10_000, promotion: 0 } });
    expect(at40.kind).toBe('invalid');
    while (w.week < 40) w = autoWeek(w, C).world;
    const eb = w.promotion!.eventBudget!;
    const deep = weekWith(w, { eventBudgetChange: { production: -(eb.production + 100), promotion: 0 } });
    expect(deep.kind).toBe('invalid');
    while (w.week < 50) w = autoWeek(w, C).world; // the tentpole week (51) is next
    const at51 = weekWith(w, { eventBudgetChange: { production: 10_000, promotion: 0 } });
    expect(at51.kind).toBe('invalid');
  });
});
