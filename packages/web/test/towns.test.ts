/**
 * A town remembers a feud, on the page (D182 release 2): what a bout or a planned week would show its towns again, in
 * words, before it costs; and every scenario starts under the town rules when asked.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { REPEAT_BEAT, type TownBeat } from '@payoff/engine';
import { lastRoadShow, meetingWords, paidChange, boutRepeat, planRepeats, repeatAdvice, seenWords, timesWord, visitName } from '../src/towns';
import { scenarioIds, scenarioDef } from '../src/scenarios';

const C = loadPinnedConstants();
const names: Record<string, string> = { T1: 'Millbrook', T2: 'Ashby', T3: 'Dover', T4: 'Eastport', T5: 'Fallon' };
const town = (id: string) => names[id] ?? id;
const beat = (townId: string, winner: string, kind: 'clean' | 'escape', count: number, week = 10): TownBeat => ({ townId, week, winner, kind, count });

describe('a bout the towns have seen (boutRepeat)', () => {
  const rel = { townBeats: [beat('T1', 'A', 'escape', 2), beat('T2', 'A', 'clean', 1)] };
  it('names the towns that would see it again, and its cost', () => {
    const r = boutRepeat(rel, ['T1', 'T2', 'T3'], 'A', 'dq', 11)!;
    expect(r.seen).toEqual([{ townId: 'T1', count: 3 }]);
    expect(r.cost).toBeCloseTo(2 * REPEAT_BEAT, 10);
    expect(seenWords(r, town, 3, 'Radford', 'dq')).toBe('Millbrook has seen this escape twice');
    expect(repeatAdvice(r, town, 3, 'Radford', 'dq', true)).toBe('Millbrook has seen this escape twice: Millbrook\'s had enough of this finish, and seeing it a third time costs the feud 0.06 heat. A different winner or a clean win resets it, and so does an interview between them on the same card.');
    expect(repeatAdvice(r, town, 3, 'Radford', 'dq', false)).not.toMatch(/heat/);
  });
  it('is nothing for a new beat', () => {
    expect(boutRepeat(rel, ['T1', 'T2'], 'B', 'dirty', 11)).toBeNull();
    expect(boutRepeat(undefined, ['T1'], 'A', 'dirty', 11)).toBeNull();
  });
  it('a clean win, in two towns: "Millbrook and Ashby have seen Radford win clean once"', () => {
    const r = boutRepeat({ townBeats: [beat('T1', 'A', 'clean', 1), beat('T2', 'A', 'clean', 1)] }, ['T1', 'T2', 'T3'], 'A', 'clean', 11)!;
    expect(seenWords(r, town, 3, 'Radford', 'clean')).toBe('Millbrook and Ashby have seen Radford win clean once');
    expect(repeatAdvice(r, town, 3, 'Radford', 'clean', true)).toContain('the towns have had enough of this finish, and seeing it a second time');
  });
  it('every town on the loop', () => {
    const ids = ['T1', 'T2', 'T3', 'T4', 'T5'];
    const r = boutRepeat({ townBeats: ids.map((t) => beat(t, 'A', 'escape', 1)) }, ids, 'A', 'dirty', 11)!;
    expect(seenWords(r, town, 5, 'Radford', 'dirty')).toBe('Every loop town has seen this escape once');
    expect(r.cost).toBeCloseTo(5 * REPEAT_BEAT, 10);
  });
  it('counts in words', () => {
    expect([1, 2, 3, 4].map(timesWord)).toEqual(['once', 'twice', '3 times', '4 times']);
  });
});

describe('the planner\'s weeks walked forward (planRepeats)', () => {
  const towns = ['T1', 'T2'];
  it('a week that repeats last week\'s beat is marked; a change starts again; the blowoff costs nothing', () => {
    const r = planRepeats(undefined, [
      { wk: 10, winner: 'A', finish: 'dirty', blowoff: false, townIds: towns },
      { wk: 11, winner: 'A', finish: 'dq', blowoff: false, townIds: towns },
      { wk: 12, winner: 'B', finish: 'dirty', blowoff: false, townIds: towns },
      { wk: 13, winner: 'B', finish: 'dirty', blowoff: true, townIds: ['T1'] },
    ]);
    expect([...r.keys()]).toEqual([11]);
    expect(r.get(11)!.seen).toEqual([{ townId: 'T1', count: 2 }, { townId: 'T2', count: 2 }]);
  });
  it('starts from what the towns remember now', () => {
    const r = planRepeats([beat('T1', 'A', 'escape', 2, 9)], [{ wk: 10, winner: 'A', finish: 'dirty', blowoff: false, townIds: towns }]);
    expect(r.get(10)!.seen).toEqual([{ townId: 'T1', count: 3 }]);
  });
});

describe('every scenario starts under the town rules when asked', () => {
  it.each(scenarioIds().filter((x) => x !== 'sandbox'))('%s', (id) => {
    const def = scenarioDef(id)!;
    const on = def.start(3, C, undefined, { economy: { version: 1 }, ...(def.defaultStyle ? { style: def.defaultStyle } : {}), premises: true, townMemory: true });
    const off = def.start(3, C, undefined, { economy: { version: 1 }, ...(def.defaultStyle ? { style: def.defaultStyle } : {}), premises: true });
    expect(on.world.townMemory).toEqual({ version: 1 });
    expect(off.world.townMemory).toBeUndefined();
  });
});

describe('what the town saw last time', () => {
  it('keeps the escape rule beside the last finish, even before choosing a winner', () => {
    const last = { week: 1, big: false, blowoff: false, winner: 'A', minutes: 9, finish: 'dirty' as const };
    expect(meetingWords(undefined, town, true)).toBeNull();
    expect(meetingWords(last, () => 'Moose', true)).toContain('Moose won dirty. Another dirty win or DQ by Moose');
    expect(meetingWords({ ...last, finish: 'dq' }, () => 'Moose', true)).toContain('won by DQ');
    expect(meetingWords(last, town, false)).not.toContain('escape');
    expect(meetingWords({ ...last, winner: null, finish: 'draw' }, town, true)).toContain('draw');
    expect(meetingWords({ ...last, winner: null, finish: 'no_contest' }, town, true)).toContain('no contest');
  });
  it('keeps paid changes factual at every level, without attributing a cause', () => {
    expect(paidChange(1232, 1225, 'easy')).toBe('+7 paid');
    expect(paidChange(1225, 1232, 'easy')).toBe('−7 paid');
    expect(paidChange(1225, 1232, 'standard')).toBe('fewer paid');
    expect(paidChange(1232, 1225, 'hard')).toBe('more paid');
    expect(paidChange(1225, 1225, 'hard')).toBe('same paid house');
  });
});

describe('the last time the road came to a town', () => {
  const night = (town: string, kind: 'loop' | 'big' | 'tentpole', day: string, attendance = 1000) => ({ town, kind, day, attendance, capacity: 4000 });
  const week = (week: number, ...nights: ReturnType<typeof night>[]) => ({ week, nights });
  const home = [week(3, night('Port Quinlan', 'loop', 'Mon', 2129), night('Millbrook', 'loop', 'Tue')), week(4, night('Millbrook', 'loop', 'Tue'), night('Port Quinlan', 'big', 'Sat', 1720))];
  it('is the last visit when nothing has been on there since', () => {
    const v = lastRoadShow(home, 'Millbrook', 5)!;
    expect([v.r.week, v.n.day, v.since]).toEqual([4, 'Tue', false]);
    expect(visitName(v)).toBe('last visit');
  });
  it('is named for its day once a Saturday has been on there since, and still compares road with road', () => {
    const v = lastRoadShow(home, 'Port Quinlan', 5)!;
    expect([v.r.week, v.n.attendance, v.since]).toEqual([3, 2129, true]);
    expect(visitName(v)).toBe('last Monday show');
  });
  it('sees a Saturday in the same week, and forgets it after the next road show', () => {
    const both = week(6, night('Port Adair', 'loop', 'Fri'), night('Port Adair', 'tentpole', 'Sat')), after = week(7, night('Port Adair', 'loop', 'Fri'));
    expect(visitName(lastRoadShow([both], 'Port Adair', 7)!)).toBe('last Friday show');
    expect(visitName(lastRoadShow([both, after], 'Port Adair', 8)!)).toBe('last visit');
  });
  it('looks only before the week asked about, and at nights that were held', () => {
    expect(lastRoadShow(home, 'Port Quinlan', 3)).toBeNull();
    expect(lastRoadShow([week(2, { ...night('Port Quinlan', 'loop', 'Mon'), capacity: 0 })], 'Port Quinlan', 3)).toBeNull();
  });
});

it('dates the last result and counts only matching decisions for this pairing', () => {
  const last = { week: 40, big: false, blowoff: false, winner: 'A', minutes: 9, finish: 'dirty' as const };
  const m = { ids: ['A', 'B'] as [string, string], winnerId: 'A', winner: 'Logan', a: 'Logan', b: 'Ace', finish: 'dirty' };
  const nights = Array.from({ length: 5 }, () => ({ matches: [m] }));
  const line = () => meetingWords(last, () => 'Logan', true, { when: 'Last week', pair: ['B', 'A'], nights });
  expect(line()).toContain('Last week · Logan won dirty on all five nights.');
  nights[0]!.matches = [{ ...m, winnerId: 'B' }];
  nights[1]!.matches = [{ ...m, finish: 'clean' }];
  nights[2]!.matches = [{ ...m, ids: ['A', 'C'] }];
  expect(line()).toContain('on two of four nights');
  expect(meetingWords(last, () => 'Logan', false, { when: 'Week 40', pair: ['B', 'A'], nights: [] })).toBe('Week 40 · Logan won dirty.');
});
