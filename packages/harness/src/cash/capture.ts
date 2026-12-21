import { loadPinnedConstants } from '@payoff/constants';
import { stepWeek, takeProposal, type Decision, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { check, equal, Probe, observe, type Game, type Trace } from './observe';

export const cases = ['shadow', 'original', 'paid', 'failed', 'setup', 'both', 'second', 'free', 'reordered'] as const;
export type Name = (typeof cases)[number];
type Use = { offer: Decision; method: 'proposal' | 'study'; attempt: number };
export type Trial = {
  name: Name;
  opening: World;
  decisions: Use[];
  answers: WeekAnswers;
  result: TickResult;
  trace: Trace;
};
function opening(seed: number, weeks: number) {
  const c = loadPinnedConstants();
  let { world } = PROMOTION.start(seed, c, undefined, settings);
  while (world.week < weeks) {
    let a: WeekAnswers = {};
    for (;;) {
      const s = stepWeek(world, c, a);
      if (s.kind === 'done') {
        world = s.result.world;
        break;
      }
      check(s.kind === 'decision', 'prelude');
      a = takeProposal(a, s.decision);
    }
  }
  return world;
}
function week(name: Name, w: World, game: Game): Trial {
  const c = loadPinnedConstants();
  const decisions: Use[] = [];
  let answers: WeekAnswers = {};
  for (;;) {
    check(decisions.length < 12, 'offer limit');
    // stepWeek starts from the same boundary on every new offer. A tentative
    // queue is local to that attempt. Publish only the accepted pass.
    const probe = new Probe(name, w, answers);
    game.attach?.(probe);
    let s;
    try {
      s = game.stepWeek(w, c, answers);
    } finally {
      game.attach?.(null);
    }
    if (s.kind === 'done') return { name, opening: w, answers, decisions, result: s.result, trace: probe.trace };
    check(s.kind === 'decision', 'unsupported week ' + name);
    const d = s.decision;
    answers = game.takeProposal(answers, d);
    let method: Use['method'] = 'proposal';
    if (d.kind === 'refusal' && name !== 'shadow') {
      method = 'study';
      answers = { ...answers, refusals: { ...answers.refusals, [d.key]: name === 'setup' ? 'call_bluff' : 'pay' } };
    }
    if (d.kind === 'recovery' && name !== 'original') {
      method = 'study';
      const first = d.incident.matchId === 'C21-B-2';
      const fire = name === 'free' && first;
      const makeItRight = name === 'free' ? first : name !== 'second' || !first;
      answers = {
        ...answers,
        recoveries: { ...answers.recoveries, [d.key]: { fire, storyAngle: false, makeItRight, suspendWeeks: 0 } },
      };
    }
    decisions.push({ offer: d, method, attempt: decisions.length + 1 });
  }
}
function run(game: Game) {
  const start = opening(19688, 20);
  const shadow = week('shadow', start, game);
  // Only this stress branch changes initial attributes. Neither payments nor
  // incident records are injected. Real checks and performances produce both.
  const wrestlers = { ...start.wrestlers };
  for (const id of ['C0013', 'C0017']) wrestlers[id] = { ...wrestlers[id]!, doBusiness: 1, refusalPrecedent: 2 };
  const setup = week('setup', { ...start, wrestlers }, game);
  const pair = setup.result.world;
  return [
    shadow,
    week('original', shadow.result.world, game),
    week('paid', start, game),
    week('failed', opening(19696, 24), game),
    setup,
    week('both', pair, game),
    week('second', pair, game),
    week('free', pair, game),
    week('reordered', { ...pair, pendingRecoveries: [...pair.pendingRecoveries].reverse() }, game),
  ];
}
export async function capture() {
  const plain = run({ stepWeek, takeProposal });
  const recorded = run(await observe());
  for (const [i, t] of recorded.entries()) {
    const control = plain[i]!;
    const { name, opening, answers, decisions, result } = t;
    equal(name, cases[i], 'trial order');
    equal(opening, control.opening, 'opening world');
    equal(decisions, control.decisions, 'issued offers');
    equal(answers, control.answers, 'submitted choices');
    equal(result.world.rng, control.result.world.rng, 'streams');
    equal(result, control.result, 'native settlement');
  }
  return recorded;
}
