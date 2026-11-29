/**
 * The playable owner (D102, D113): a week played by replay reaches each decision in turn, the AI's proposals reproduce
 * the AI week exactly, a rejected answer comes back to the player, and the Road to December scenario judges its goals.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, ROAD_TO_DECEMBER, STANDARD_SCENARIO, autoWeek, judgeRoadToDecember, startRoadToDecember, stepWeek, worldHash,
  type Decision, type SimEvent, type WeekAnswers, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const { world: start, scenario } = startRoadToDecember(identity(2), C);

/** Accept every proposal, collecting the decisions in the order they came. */
function playAccepting(world: World, edit?: (d: Decision, a: WeekAnswers) => WeekAnswers): { world: World; decisions: Decision[]; events: readonly SimEvent[] } {
  let answers: WeekAnswers = {};
  const decisions: Decision[] = [];
  for (let guard = 0; guard < 50; guard++) {
    const step = stepWeek(world, C, answers);
    if (step.kind === 'done') return { world: step.result.world, decisions, events: step.result.events };
    if (step.kind === 'invalid') throw new Error(step.message);
    const d = step.decision;
    decisions.push(d);
    const accept: WeekAnswers = d.kind === 'owner' ? { ...answers, owner: d.proposal }
      : d.kind === 'cards' ? { ...answers, cards: d.proposal }
      : d.kind === 'refusal' ? { ...answers, refusals: { ...answers.refusals, [d.key]: d.proposal } }
      : { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
    answers = edit ? edit(d, accept) : accept;
  }
  throw new Error('too many decisions');
}

describe('playing a week by replay', () => {
  it('the scenario hands over at the start of week 40', () => {
    expect(start.week).toBe(ROAD_TO_DECEMBER.startWeek - 1);
    expect(scenario.startCash).toBe(start.promotion!.cash);
  });

  it('the owner decides first, then the cards; week 40 carries the December budget proposal', () => {
    const { decisions } = playAccepting(start);
    expect(decisions.slice(0, 2).map((d) => d.kind)).toEqual(['owner', 'cards']);
    const owner = decisions[0]!;
    expect(owner.kind === 'owner' && owner.proposal.eventBudget !== undefined).toBe(true);
  });

  it('accepting every proposal reproduces the AI\'s weeks exactly, through the tentpole', () => {
    let played = start, auto = start;
    for (let k = 0; k < 12; k++) {
      played = playAccepting(played).world;
      auto = autoWeek(auto, C).world;
      expect(worldHash(played)).toBe(worldHash(auto));
    }
  });

  it('an illegal card comes back to the player against the cards decision', () => {
    let answers: WeekAnswers = {};
    for (;;) {
      const step = stepWeek(start, C, answers);
      if (step.kind !== 'decision') throw new Error('expected a decision');
      if (step.decision.kind === 'owner') { answers = { ...answers, owner: step.decision.proposal }; continue; }
      if (step.decision.kind === 'cards') {
        const p = step.decision.proposal;
        const m = p.loop.matches[0]!;
        const bad = { ...p, loop: { ...p.loop, matches: [{ ...m, wrestlers: [m.wrestlers[0], m.wrestlers[0]] as [string, string] }, ...p.loop.matches.slice(1)] } };
        const r = stepWeek(start, C, { ...answers, cards: bad });
        expect(r.kind).toBe('invalid');
        expect(r.kind === 'invalid' && r.key).toBe('cards');
        return;
      }
    }
  });

  it('the player\'s own answer changes the week (no December budget: no event payment)', () => {
    const noBudget = playAccepting(start, (d, a) => (d.kind === 'owner' ? { ...a, owner: { ...d.proposal, eventBudget: null } } : a));
    expect(noBudget.world.promotion!.eventBudget).toBeNull();
    expect(playAccepting(start).world.promotion!.eventBudget).not.toBeNull();
  });
});

describe('Road to December', () => {
  it('judges its three goals once the tentpole has run', () => {
    let w = start;
    let events: readonly SimEvent[] = [];
    while (w.week < ROAD_TO_DECEMBER.endWeek) { const r = playAccepting(w); w = r.world; events = r.events; }
    const v = judgeRoadToDecember(scenario, w, events);
    expect(v.finished).toBe(true);
    expect(v.goals.map((g) => g.id)).toEqual(['blowoff', 'house', 'cash']);
    expect(v.won).toBe(v.goals.every((g) => g.met));
    expect(judgeRoadToDecember(scenario, start, []).finished).toBe(false);
  });
});
