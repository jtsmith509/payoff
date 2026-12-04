/**
 * The First Champion (D168): Road's territory in April with no belt; the owner commissions one at the first Saturday,
 * it can't be booked before its crowning night, the booker crowns a champion on that night, and the scenario judges
 * the crowning, the first defense and the cash.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, FIRST_CHAMPION, RULESET_VERSION, STANDARD_SCENARIO, commissionProblems, commissionTitle, firstChampionCommission, judgeFirstChampion,
  startFirstChampion, stepWeek, takeProposal, titleProblems, worldHash, autoWeek,
  type Card, type SimEvent, type WeekAnswers, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const { world: start, scenario } = startFirstChampion(identity(2), C);

/** Plays a week accepting every proposal; `edit` may change the answers as each decision comes. */
function play(world: World, edit: (a: WeekAnswers) => WeekAnswers = (a) => a): { world: World; events: readonly SimEvent[]; answers: WeekAnswers } {
  let answers: WeekAnswers = {};
  for (let guard = 0; guard < 50; guard++) {
    const step = stepWeek(world, C, answers);
    if (step.kind === 'done') return { world: step.result.world, events: step.result.events, answers };
    if (step.kind === 'invalid' || step.kind === 'error') throw new Error(step.message);
    answers = edit(takeProposal(answers, step.decision));
  }
  throw new Error('too many decisions');
}

const commission = (a: WeekAnswers): WeekAnswers => (a.owner && !a.cards ? { ...a, owner: { ...a.owner, commission: firstChampionCommission() } } : a);

describe('the First Champion', () => {
  it('hands over before week 14, with no championship', () => {
    expect(start.week).toBe(FIRST_CHAMPION.startWeek - 1);
    expect(start.promotion!.title).toBeUndefined();
    expect(scenario).toMatchObject({ id: FIRST_CHAMPION.id, startWeek: 14, endWeek: 25, startCash: start.promotion!.cash });
  });

  it('squares its contracts under personal deals: none ends inside the run', () => {
    const { world } = startFirstChampion(identity(2), C, { economy: { version: 1 } });
    const ends = world.promotion!.roster.map((id) => world.wrestlers[id]!.deal!.endsWeek);
    expect(Math.min(...ends)).toBeGreaterThan(FIRST_CHAMPION.endWeek);
  });

  it('checks a commission: one belt, a name, a later big show', () => {
    expect(commissionProblems({ name: 'Heavyweight Championship', crowning: 21 }, 17, undefined)).toEqual([]);
    expect(commissionProblems({ name: '  ', crowning: 21 }, 17, undefined)[0]).toMatch(/needs a name/);
    expect(commissionProblems({ name: 'X'.repeat(49), crowning: 21 }, 17, undefined)[0]).toMatch(/needs a name/);
    expect(commissionProblems({ name: 'X', crowning: 17 }, 17, undefined)[0]).toMatch(/big show after week 17/);
    expect(commissionProblems({ name: 'X', crowning: 20 }, 17, undefined)[0]).toMatch(/no big show/);
    expect(commissionProblems({ name: 'X', crowning: 21 }, 17, commissionTitle({ name: 'Y', crowning: 21 }))[0]).toMatch(/already has the Y/);
  });

  it('a commissioned belt can\'t be put on the line before its crowning night', () => {
    const t = commissionTitle({ name: 'Heavyweight Championship', crowning: 21 });
    const card: Card = { id: 'C17-B', kind: 'big', matches: [{ id: 'C17-B-1', wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'clean', minutes: 10, title: t.id! }] };
    expect(titleProblems(card, t, () => true, 17)[0]).toMatch(/first contested in week 21/);
    expect(titleProblems(card, t, () => true, 21)).toEqual([]);
  });

  it('accepting every proposal plays the AI\'s weeks: the AI never commissions a belt', () => {
    let played = start, auto = start;
    for (let k = 0; k < 4; k++) {
      played = play(played).world;
      auto = autoWeek(auto, C).world;
      expect(worldHash(played)).toBe(worldHash(auto));
    }
    expect(played.promotion!.title).toBeUndefined();
  });

  it('commissioned at the first Saturday, crowned at the second, defended at the third, then judged', () => {
    let w = start;
    while (w.week < FIRST_CHAMPION.announceWeek - 1) w = play(w).world;
    const announced = play(w, commission);
    w = announced.world;
    expect(announced.events.find((e) => e.type === 'title_commissioned')?.payload).toMatchObject({ title: 'Heavyweight Championship', crowning: 21 });
    expect(w.promotion!.title).toMatchObject({ holder: null, crowning: 21, lineage: [] });
    // A commission is once: a second one is refused.
    const again = stepWeek(w, C, { owner: { ...play(w).answers.owner!, commission: firstChampionCommission() } });
    expect(again.kind).toBe('invalid');
    // Until the crowning the booker leaves it off his cards.
    const weeks: { week: number; events: readonly SimEvent[]; titled: boolean }[] = [];
    while (w.week < FIRST_CHAMPION.endWeek) {
      const r = play(w);
      weeks.push({ week: r.world.week, events: r.events, titled: !!(r.answers.cards?.big?.matches.some((m) => m.title)) });
      w = r.world;
    }
    expect(weeks.filter((x) => x.titled).map((x) => x.week)).toEqual([21, 25]);
    const t = w.promotion!.title!;
    expect(t.lineage[0]?.won).toBe(21);
    const verdict = judgeFirstChampion(scenario, w, weeks.at(-1)!.events);
    expect(verdict.finished).toBe(true);
    expect(verdict.goals.map((g) => g.id)).toEqual(['crowned', 'defense', 'cash']);
    expect(verdict.goals[0]!.met).toBe(true);
    expect(verdict.goals[1]!.detail).toMatch(/★|unrated|no champion defended/);
  });

  it('without a commission there\'s nothing to crown', () => {
    let w = start;
    let events: readonly SimEvent[] = [];
    while (w.week < FIRST_CHAMPION.endWeek) ({ world: w, events } = play(w));
    const verdict = judgeFirstChampion(scenario, w, events);
    expect(verdict.goals[0]).toMatchObject({ met: false, detail: 'no championship was commissioned' });
    expect(verdict.goals[1]!.met).toBe(false);
    expect(verdict.won).toBe(false);
  });
});
