/**
 * Three Saturdays (D192): the takeover in Harbor City at week 23 with the champion, an authored prospect and the
 * visiting star; his three dates and the Saturday after he leaves; the judge's three endings.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, THREE_SATURDAYS, VISIT_BUZZ, judgeThreeSaturdays, startThreeSaturdays, tick, visitorDates,
  type SimEvent, type SimHooks, type VisitorAsk, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C), scenarioId: THREE_SATURDAYS.id });
const start = (seed: number) => startThreeSaturdays(id(seed), C, { economy: { version: 1 } });
const asking = (asks: Record<number, VisitorAsk>): SimHooks => ({ ...DEFAULT_HOOKS, ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(asks[i.view.calendar.week] ? { visitor: asks[i.view.calendar.week] } : {}) }) });
const playOut = (world: World, endWeek: number, hooks: SimHooks = DEFAULT_HOOKS) => {
  const events: SimEvent[] = [];
  let last: SimEvent[] = [];
  while (world.week < endWeek) { const r = tick(world, { constants: C, hooks }); world = r.world; last = [...r.events]; events.push(...r.events); }
  return { world, events, last };
};

describe('Three Saturdays (D192)', () => {
  const { world, scenario } = start(1);
  const v = scenario.visitor!;
  it('hands over Harbor City before week 23 with the champion, the prospect and the visiting star', () => {
    expect(world.week).toBe(THREE_SATURDAYS.startWeek - 1);
    expect(scenario).toMatchObject({ id: 'three-saturdays', startWeek: 23, endWeek: 28 });
    expect(world.promotion!.title!.holder).toBe(scenario.champion);
    expect(world.promotion!.roster).toEqual(expect.arrayContaining([v, scenario.prospect!, scenario.champion!]));
    expect(world.saturdays).toEqual([25, 26, 27, 28].map((week) => ({ week, townIndex: 0 })));
    const others = world.promotion!.roster.filter((x) => x !== v).map((x) => world.wrestlers[x]!.starPower);
    expect(world.wrestlers[v]!.starPower).toBeGreaterThan(Math.max(...others));
    expect(world.wrestlers[v]!.attraction).toMatchObject({ from: 25, to: 27, dates: 3, deal: THREE_SATURDAYS.deal, counter: THREE_SATURDAYS.counter, manager: THREE_SATURDAYS.manager });
    expect(world.wrestlers[v]!.deal).toBeUndefined();
    // The money ending's line: one full Harbor City house at the takeover's price, after the payoffs and the rent.
    expect(scenario.without).toBeGreaterThan(0);
    expect(scenario.without).toBeLessThan(world.towns[0]!.capacity * world.promotion!.ticketPrice);
    expect(scenario.takeoverStarPower![scenario.prospect!]).toBe(world.wrestlers[scenario.prospect!]!.starPower);
    expect(scenario.takeoverStarPower![v]).toBeUndefined();
  });
  it('is the same territory for the same seed', () => {
    expect(JSON.stringify(start(1).world)).toBe(JSON.stringify(world));
  });
  it('plays his three dates on the Saturdays, never for the belt, and judges the Saturday after', () => {
    const r = playOut(world, scenario.endWeek);
    const his = r.events.filter((e) => e.type === 'match_result' && e.participants.includes(v));
    expect([...new Set(his.map((e) => e.week))]).toEqual([25, 26, 27]);
    expect(his.every((e) => e.payload.cardKind !== 'loop')).toBe(true);
    expect(r.events.some((e) => (e.type === 'title_change' || e.type === 'title_defense') && e.participants.includes(v))).toBe(false);
    expect(r.world.wrestlers[v]!.status).not.toBe('active');
    const dates = visitorDates(r.world, v);
    expect(dates.map((d) => d.week)).toEqual([25, 26, 27]);
    const verdict = judgeThreeSaturdays(scenario, r.world, r.last);
    expect(verdict.finished).toBe(true);
    expect(verdict.goals.map((g) => g.id).sort()).toEqual(['money', 'star', 'town']);
    expect(verdict.won).toBe(verdict.goals.some((g) => g.met));
    const money = verdict.goals.find((g) => g.id === 'money')!;
    expect(money.met).toBe(dates.reduce((s, d) => s + d.net, 0) - 3 * scenario.without! >= THREE_SATURDAYS.money);
    // The star ending's headliner faced him on one of his dates.
    const star = verdict.goals.find((g) => g.id === 'star')!;
    const faced = (r.world.wrestlers[v]!.attraction!.met ?? []).map((m) => r.world.wrestlers[m.id]!.ringName ?? r.world.wrestlers[m.id]!.name);
    if (star.met) expect(faced.some((n) => star.detail.startsWith(`${n}:`))).toBe(true);
    expect(verdict.goals.find((g) => g.id === 'town')!.met).toBe(false);
    // The endings' words follow the visitor's division (backlog 34), never a hard-coded pronoun.
    expect(money.label).toMatch(/^His dates net .+ after his cut than 3 full houses without him$/);
    const hers = { ...r.world, characters: { ...r.world.characters, [v]: { ...r.world.characters[v]!, division: 'women' as const } } };
    const her = judgeThreeSaturdays(scenario, hers, r.last).goals;
    expect(her.find((g) => g.id === 'money')!.label).toMatch(/^Her dates net .+ after her cut than 3 full houses without her$/);
    expect(her.find((g) => g.id === 'star')!.label).toMatch(/^A local who faced her headlines /);
  });
  it('a date and the final Saturday moved to Millbrook are judged for the town ending', () => {
    const r = playOut(world, scenario.endWeek, asking({ 23: { id: v, towns: [{ week: 27, townIndex: 1 }, { week: 28, townIndex: 1 }] } }));
    const millbrook = world.towns[1]!.id;
    expect(visitorDates(r.world, v).find((d) => d.week === 27)!.townId).toBe(millbrook);
    const show = r.last.find((e) => e.type === 'show' && e.payload.kind !== 'loop')!;
    expect(show.payload.townId).toBe(millbrook);
    const town = judgeThreeSaturdays(scenario, r.world, r.last).goals.find((g) => g.id === 'town')!;
    expect(town.met).toBe((show.payload.attendance as number) >= THREE_SATURDAYS.townHouse);
    expect(town.detail).toContain('Millbrook');
  });
  it('his date leaves its town talking: Millbrook\'s buzz after his date there', () => {
    const at = (hooks?: SimHooks) => playOut(world, 27, hooks).world.towns[1]!.buzz;
    const moved = at(asking({ 23: { id: v, towns: [{ week: 27, townIndex: 1 }] } }));
    expect(moved - at()).toBeGreaterThan(VISIT_BUZZ * 0.5);
  });
});

describe('a Saturday week short a pair without him (sim saturdays seed 421)', () => {
  it('lets the loop run three bouts when only the visiting star would make the fourth: he works the Saturday only', () => {
    const rules = { economy: { version: 1 as const }, style: HARBOR_STYLE, premises: true as const, townMemory: true as const, styleFit: true as const, settledMemory: true as const, moves: true as const, halls: true as const, admission: true as const };
    const { world } = startThreeSaturdays(id(421), C, rules);
    const { events } = playOut(world, THREE_SATURDAYS.dates[2]!);
    expect(events.some((e) => e.type === 'roster_shortage' && e.payload.cardId === `C${THREE_SATURDAYS.dates[2]}-L`)).toBe(true);
  });
});
