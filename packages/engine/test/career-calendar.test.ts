/**
 * A career's Week 1 opens on Tuesday, January 1 (Promotion Mode): the Monday night is not played, and pay that is not
 * tied to a night is paid in full. Every other week, and every world with no career record, keeps the calendar as is.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, calendarOf, careerOpening, createDraftWorld, generateDraftPool,
  officeDraft, tick, townAtIndex, weekNights, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const drawn = (seed: number, career: boolean): World => {
  const pool = generateDraftPool(id(seed), c, { recipe: 2 });
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, career ? { career: careerOpening([]) } : {});
};
const days = (w: { career?: unknown }, week: number) => weekNights(calendarOf(w as never, week)).map((n) => n.day);

describe('the calendar of a career', () => {
  it('drops Week 1\'s Monday and nothing else', () => {
    const career = { career: careerOpening([]) };
    expect(days(career, 1)).toEqual(['Tue', 'Wed', 'Thu', 'Fri']);
    expect(calendarOf(career, 1).quietMonday).toBe(true);
    expect(days(career, 2)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    expect(calendarOf(career, 2).quietMonday).toBeUndefined();
    expect(days({}, 1)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    expect(calendarOf({}, 1).quietMonday).toBeUndefined();
  });
});

describe('Week 1 of a career, ticked', () => {
  const run = (career: boolean) => {
    const w = drawn(5, career);
    return { w, r: tick(w, { constants: c, hooks: DEFAULT_HOOKS }) };
  };
  const career = run(true), plain = run(false);
  it('holds no show, attendance or gate for the Monday town', () => {
    const monday = (x: { w: World }) => townAtIndex(x.w, 0)!.id;
    const touches = (x: ReturnType<typeof run>) => x.r.events.filter((e) => JSON.stringify(e).includes(monday(x)) && /show|attend|gate/i.test(e.type)).length
      + x.r.ledger.filter((e) => e.townId === monday(x) && (e.account === 'gate' || e.account === 'payoff')).length;
    expect(touches(plain)).toBeGreaterThan(0);
    expect(touches(career)).toBe(0);
  });
  it('reports four loop shows', () => {
    expect(career.r.summary.nights.length).toBe(4);
    expect(plain.r.summary.nights.length).toBe(5);
  });
  it('pays what is not tied to a night in full', () => {
    const fixed = (x: ReturnType<typeof run>) => x.r.ledger.filter((e) => e.account === 'retainer' || e.account === 'guarantee').reduce((a, e) => a + e.amount, 0);
    expect(fixed(plain)).not.toBe(0);
    expect(fixed(career)).toBe(fixed(plain));
  });
});
