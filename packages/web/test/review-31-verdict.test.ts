/** Review 31. Compare the judge's result with the report the player can reopen. */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  barsOf, cents, classicFloorGate, ENGINE_VERSION, guaranteedAfter,
  stepWeek, takeProposal, TV_BIDS, type SimEvent, type WeekAnswers, type World,
} from '@payoff/engine';
import { cashProgress, roadEvidence } from '../src/campaign-goals';
import { tourResult } from '../src/ending-copy';
import { boutsOf } from '../src/records';
import { matchLine, weekReport, type WeekReport } from '../src/report';
import { checkSave, saveText, type Save } from '../src/save';
import { BIDS, NEW_GAME, openingEconomy, ROAD } from '../src/scenarios';
import { routeRows } from '../src/verdict-rows';

const C = loadPinnedConstants();

function delegate(world: World) {
  // Take the office's proposals as the page does. autoWeek gives a different cash result on this run.
  let answers: WeekAnswers = {};
  for (let i = 0; i < 40; i++) {
    const step = stepWeek(world, C, answers);
    if (step.kind === 'done') return step.result;
    if (step.kind !== 'decision') throw new Error(step.message);
    answers = takeProposal(answers, step.decision);
  }
  throw new Error('The office never finished booking the week');
}

function reload(save: Save): Save {
  const { constantsHash, rulesetVersion } = save.world.identity;
  const read = checkSave(JSON.parse(saveText(save)), {
    engine: ENGINE_VERSION, compatible: [], constantsHash, rulesetVersion, scenarioIds: [ROAD.id],
  });
  if (typeof read === 'string') throw new Error(read);
  return read;
}

// Controlled final-week inputs for the comparison rules. All figures below are in cents, seats or official stars.
const classic = (attendance = 4000, price = 200): SimEvent => ({
  id: 'E1', type: 'show', phase: 'night', week: 51, day: 'Sat', townId: 'T-A', showId: 'W51-Sat', participants: [],
  payload: { kind: 'tentpole', capacity: 4000, attendance, price },
});
const payoff = (stars: number | null, main = true): SimEvent => ({
  ...classic(), type: 'match_result', id: main ? 'E3' : 'E2', participants: main ? ['C0015', 'C0016'] : ['C0007', 'C0009'],
  payload: { matchId: main ? 'M2' : 'M1', position: main ? 'main' : 'semi', cardKind: 'tentpole', booked: { blowoff: true },
    starsDisplay: stars, starsRaw: stars, minutes: 18, finish: 'clean' },
});

describe('Review 31 · Road to December', () => {
  const { scenario, world: start } = ROAD.start(2, C, undefined, {
    ...NEW_GAME, economy: openingEconomy(ROAD.id, false)!, style: ROAD.style,
    premises: true, townMemory: true, styleFit: true,
  });

  it('keeps the delegated loss, the scoring bout and the actual headliner through two reloads', () => {
    const reports: WeekReport[] = [];
    let world = start;
    let result;
    do {
      result = delegate(world);
      reports.push(weekReport(world, result));
      world = result.world;
    } while (!ROAD.over(scenario, world));
    const verdict = ROAD.judge(scenario, world, result.events);
    expect(verdict).toMatchObject({ finished: true, won: false, goals: [
      { id: 'blowoff', met: false }, { id: 'house', met: true }, { id: 'cash', met: true },
    ] });
    expect(scenario).toMatchObject({ opening: 3, startCash: 17_885_308 });
    expect(world.promotion!.cash - scenario.startCash).toBe(3_304_534);
    const save: Save = { v: 2, engine: ENGINE_VERSION, scenario, world, reports, verdict, difficulty: 'easy',
      answers: {}, answersWeek: world.week + 1, draft: null };
    const loaded = reload(reload(save));
    expect(loaded.verdict).toEqual(verdict);
    const report = loaded.reports.find(r => r.week === loaded.scenario.endWeek)!;
    const show = report.nights.find(n => n.kind === 'tentpole')!;
    expect(report.cashAfter - loaded.scenario.startCash).toBe(3_304_534);
    expect(show).toMatchObject({ town: 'Port Quinlan', attendance: 4000, capacity: 4000 });
    const bouts = boutsOf(report).filter(b => b.day === show.day);
    expect(bouts.at(-1)).toMatchObject({ key: '51.Sat.5', match: {
      a: 'The Weasel', b: '"Steady" Sam Calder', blowoff: false, official: 3.75, critic: 3.5,
    } });
    const { judged, seatGap, starGap } = roadEvidence(loaded.world, 0, show);
    expect(bouts.filter(b => b.match.blowoff)).toMatchObject([{ key: '51.Sat.3', match: {
      a: 'The Phantom Terror', b: 'Rocky Oakes', official: 2.25, critic: 2,
    } }]);
    expect(judged).toBe(bouts[3]!.match);
    expect({ seatGap, starGap }).toEqual({ seatGap: 0, starGap: 1 });
    expect(cashProgress(report.cashAfter, loaded.scenario.startCash).gained).toBe(3_304_534);
  });

  const closing = (gain: number) => ({ ...start, week: scenario.endWeek,
    promotion: { ...start.promotion!, cash: cents(scenario.startCash + gain) } });

  it('counts a qualifying headliner once, and gives an official tie to the later match on the card (I542)', () => {
    const world = closing(1);
    for (const [early, stars] of [[3.25, 4], [3.25, 3.25], [3.5, 3.25]] as const) {
      const bouts = [payoff(early, false), payoff(stars)];
      const verdict = ROAD.judge(scenario, world, [classic(), ...bouts]);
      const card = bouts.map(e => matchLine(world, e, scenario.seed));
      expect(verdict.won).toBe(true);
      expect(card.at(-1)).toMatchObject({ a: 'The Midnight Condor', b: '"Flash" Earl Radford', blowoff: true });
      expect(roadEvidence(world, 0, { capacity: 4000, attendance: 4000, matches: card }).judged).toBe(early > stars ? card[0] : card[1]);
    }
  });

  it.each([
    { paid: 4000, gain: 1, missed: [] },
    { paid: 3999, gain: 1, missed: ['house'] },
    { paid: 4000, gain: 0, missed: ['cash'] },
    { paid: 4000, gain: -1, missed: ['cash'] },
  ])('judges $paid admissions and a cash change of $gain cent(s) at exactly 3.25 stars', ({ paid, gain, missed }) => {
    const verdict = ROAD.judge(scenario, closing(gain), [classic(paid), payoff(3.25)]);
    expect(verdict.goals.filter(g => !g.met).map(g => g.id)).toEqual(missed);
    expect(verdict.won).toBe(missed.length === 0);
  });

  it('keeps the old 90% and 4-star requirements together', () => {
    const legacy = { ...closing(1), halls: undefined, admission: undefined, finishes: undefined, feuds: undefined };
    expect(roadEvidence(legacy, 4000, undefined)).toMatchObject({ needed: 3600, target: 4 });
    expect(ROAD.judge(scenario, legacy, [classic(3600), payoff(4)]).won).toBe(true);
    expect(ROAD.judge(scenario, legacy, [classic(3599), payoff(3.75)]).goals.filter(g => !g.met).map(g => g.id))
      .toEqual(['blowoff', 'house']);
  });
});

it('Review 31 · an existing Television Bids story keeps a reached money target separate from the mandatory Classic gate', () => {
  const { scenario, world: start } = BIDS.start(2, C, {}, { ...NEW_GAME, style: BIDS.style });
  expect(scenario.moneyGate).toBeUndefined();
  const target = barsOf(TV_BIDS, start).money;
  expect(target).toBe(2_650_000);
  const guaranteed = guaranteedAfter(start.tv, scenario.endWeek).net;
  expect(guaranteed).toBeGreaterThan(0);
  const world = { ...start, week: scenario.endWeek, tv: { ...start.tv!, recognition: {} },
    promotion: { ...start.promotion!, cash: cents(scenario.startCash + target - guaranteed) } };
  const price = classicFloorGate(scenario) / 4000;
  const routes = ['money', 'face', 'market'];
  const win = BIDS.judge(scenario, world, [classic(4000, price)]);
  expect(win.won).toBe(true);
  expect(routeRows(win, routes, ['house']).rows.map(r => r.role)).toEqual(['won', 'other', 'other']);

  const loss = BIDS.judge(scenario, world, [classic(3999, price)]);
  expect(loss.won).toBe(false);
  expect(loss.goals.every(g => !g.met)).toBe(true);
  const rows = routeRows(loss, routes, ['house'], ['money']);
  expect(rows.common).toMatchObject([{ id: 'house', met: false }]);
  expect(rows.rows[0]).toMatchObject({ goal: { id: 'money' }, role: 'met' });
  expect(rows.won).toEqual([]);
});

it('Review 31 · Three Saturdays shows exact gains on every winning route and credits equality', () => {
  const { rows } = tourResult({ won: true, folded: false, money: true, star: true, town: true, place: 'Millbrook',
    over: 450001, target: 450000, final: { attendance: 3000, town: 'Millbrook' }, visited: true,
    local: { name: 'Reed', gain: 12.25 }, starGain: 10, starHouse: 3000, townHouse: 2400 });
  expect(rows.money).toContain('$0.01 over');
  expect(rows.star).toContain('2.25 Drawing Power over');
  expect(rows.star).toContain('Right on target');
  expect(rows.town).toContain('600 tickets over');
});
