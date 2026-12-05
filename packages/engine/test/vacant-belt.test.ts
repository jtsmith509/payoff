/**
 * The Vacant Belt (D177): Harbor City in spring, its champion gone to another office and the belt vacant; eight weeks
 * with a reliable veteran and a prospect worth building, judged on May's Saturday's gate and the new champion's Star
 * Power.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, NEWCOMER_MATCHES, RULESET_VERSION, STANDARD_SCENARIO, VACANT_BELT, VETERAN_MATCHES, cents, judgeVacantBelt, startVacantBelt, stepWeek,
  generateWorld, newTitle, takeProposal, tick, worldHash, type SimEvent, type WeekAnswers, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const STYLE = { featureStyle: 'feud', rosterStyle: 'mixed' } as const;
const { world: start, scenario } = startVacantBelt(identity(2), C, { economy: { version: 1 }, style: STYLE });

/** Plays a week accepting every proposal; `edit` may change the answers as each decision comes. */
function play(world: World, edit: (a: WeekAnswers) => WeekAnswers = (a) => a): { world: World; events: readonly SimEvent[] } {
  let answers: WeekAnswers = {};
  for (let guard = 0; guard < 50; guard++) {
    const step = stepWeek(world, C, answers);
    if (step.kind === 'done') return { world: step.result.world, events: step.result.events };
    if (step.kind === 'invalid' || step.kind === 'error') throw new Error(step.message);
    answers = edit(takeProposal(answers, step.decision));
  }
  throw new Error('too many decisions');
}

describe('the Vacant Belt', () => {
  it('hands over before week 14 with the belt vacant: its champion jumped to another office', () => {
    expect(start.week).toBe(VACANT_BELT.startWeek - 1);
    expect(scenario).toMatchObject({ id: VACANT_BELT.id, startWeek: 14, endWeek: 21, startCash: start.promotion!.cash });
    const t = start.promotion!.title!;
    expect(t.holder).toBeNull();
    const last = t.lineage.at(-1)!;
    expect(last).toMatchObject({ holder: scenario.departed, endedBy: 'departed' });
    expect(last.ended).toBe(VACANT_BELT.lastReignWeek + 1);
    expect(start.promotion!.roster).not.toContain(scenario.departed);
    expect(start.wrestlers[scenario.departed!]!.status).toBe('departed');
  });

  it('opens on the three Saturdays the AI ran with the belt, each grossing less than the one before', () => {
    // The same territory, replayed: the belt from week 1, crowned on January's Saturday; the office cut the price each
    // month to keep the hall full, so the gate slipped three shows running.
    let w: World = generateWorld(identity(2), C, { economy: { version: 1 } });
    w = { ...w, promotion: { ...w.promotion!, title: newTitle() } };
    const gates: number[] = [];
    while (w.week < VACANT_BELT.lastReignWeek) {
      const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
      w = r.world;
      const sat = r.events.find((e) => e.type === 'night_settled' && e.day === 'Sat');
      if (sat) gates.push(sat.payload.gate as number);
    }
    expect(gates).toHaveLength(3);
    expect(gates[1]!).toBeLessThan(gates[0]!);
    expect(gates[2]!).toBeLessThan(gates[1]!);
    expect(start.promotion!.title!.lineage[0]!.won).toBe(4);
    // The takeover letter quotes them: the start records each Saturday's price and gate, and the office he went to.
    expect(scenario.slip!.map((n) => n.week)).toEqual([4, 8, 12]);
    expect(scenario.slip!.map((n) => n.gate)).toEqual(gates);
    expect(scenario.slip![1]!.price).toBeLessThan(scenario.slip![0]!.price);
    expect(scenario.slip![2]!.price).toBeLessThan(scenario.slip![1]!.price);
    expect(scenario.departedTo).toMatch(/ office$/);
  });

  it('gives the owner a reliable veteran and a prospect worth building', () => {
    const vet = start.wrestlers[scenario.veteran!]!, pro = start.wrestlers[scenario.prospect!]!;
    expect(start.promotion!.roster).toEqual(expect.arrayContaining([scenario.veteran, scenario.prospect]));
    expect(vet.careerMatches).toBeGreaterThanOrEqual(VETERAN_MATCHES);
    expect(vet.doBusiness).toBeGreaterThanOrEqual(C.RELIABILITY_BAND_HIGH);
    expect(pro.careerMatches).toBeLessThan(NEWCOMER_MATCHES);
    expect(pro.status).toBe('active');
    expect(pro.alignment).toBe('face');
    expect(pro.grades.persona.value).toBeGreaterThanOrEqual(83);
    const sp = start.promotion!.roster.filter((id) => id !== scenario.prospect).map((id) => start.wrestlers[id]!.starPower).sort((a, b) => b - a);
    expect(pro.starPower).toBe(sp[3]);
    expect(pro.starPower).toBeLessThan(vet.starPower);
  });

  it('squares its contracts: none ends inside the run', () => {
    const ends = start.promotion!.roster.map((id) => start.wrestlers[id]!.deal!.endsWeek);
    expect(Math.min(...ends)).toBeGreaterThan(VACANT_BELT.endWeek);
  });

  it('starts the same territory every time, under the style chosen at New Game', () => {
    const again = startVacantBelt(identity(2), C, { economy: { version: 1 }, style: STYLE });
    expect(worldHash(again.world)).toBe(worldHash(start));
    expect(start.style).toBeDefined();
    expect(start.promotion!.featureStyle).toBe('feud');
    const plain = startVacantBelt(identity(2), C, { economy: { version: 1 } });
    expect(plain.world.style).toBeUndefined();
  });

  it('judges May\'s Saturday: a champion, the gate and his Star Power', () => {
    let w = start, last: readonly SimEvent[] = [];
    // The owner's price on the two Saturdays: $2.00.
    const dear = (a: WeekAnswers) => (a.owner && !a.cards && (w.week + 1 === VACANT_BELT.aprilWeek || w.week + 1 === VACANT_BELT.endWeek) ? { ...a, owner: { ...a.owner, ticketPrice: cents(200) } } : a);
    while (w.week < VACANT_BELT.endWeek) {
      const before = judgeVacantBelt(scenario, w, last);
      expect(before.finished).toBe(false);
      const r = play(w, dear);
      w = r.world; last = r.events;
    }
    const v = judgeVacantBelt(scenario, w, last);
    expect(v.finished).toBe(true);
    expect(v.goals.map((g) => g.id)).toEqual(['crowned', 'gate', 'star']);
    const holder = w.promotion!.title!.holder;
    const settled = last.find((e) => e.type === 'night_settled' && e.day === 'Sat')!;
    expect(v.goals[0]!.met).toBe(holder !== null);
    expect(v.goals[1]!.met).toBe((settled.payload.gate as number) >= VACANT_BELT.houseGate);
    expect(v.goals[2]!.met).toBe(holder !== null && w.wrestlers[holder]!.starPower >= VACANT_BELT.starPower);
    expect(v.won).toBe(v.goals.every((g) => g.met));
  });

  it('a fold is a loss', () => {
    const folded = { ...start, week: VACANT_BELT.endWeek, status: 'folded' as const };
    const v = judgeVacantBelt(scenario, folded, []);
    expect(v).toMatchObject({ finished: true, won: false });
  });
});
