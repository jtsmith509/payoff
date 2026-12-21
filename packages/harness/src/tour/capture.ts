import { isDeepStrictEqual } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  stepWeek,
  takeProposal,
  DEFAULT_HOOKS,
  type WeekAnswers,
  type SimHooks,
  type Decision,
  type World,
} from '@payoff/engine';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { Book, Recorder, need } from './recorder';
import { observe, type Game } from './instrument';

export const seed = 19688;
export const modes = ['reference', 'carry', 'double', 'release', 'stop'] as const;
export type Mode = (typeof modes)[number];
export const scope = (mode: Mode) => 'promotion/' + seed + '/' + mode + '/week7/loop';
const native = { stepWeek, takeProposal, DEFAULT_HOOKS };
export function equal(a: unknown, b: unknown, label: string) {
  need(isDeepStrictEqual(a, b), label);
}
function start() {
  const c = loadPinnedConstants();
  let { world } = PROMOTION.start(seed, c, undefined, settings);
  while (world.week < 6) {
    let answers: WeekAnswers = {};
    for (;;) {
      const s = stepWeek(world, c, answers);
      if (s.kind === 'done') {
        world = s.result.world;
        break;
      }
      need(s.kind === 'decision', 'prefix');
      answers = takeProposal(answers, s.decision);
    }
  }
  return world;
}

// Controls are separate week-7 forks. The same intervention is given to
// both engines. No chosen substitute, valuation, match result or drop is injected.
export const scenarios = {
  reference: { four: false, hurt: [], wednesday: false },
  carry: { four: true, hurt: ['C0014'], wednesday: true },
  double: { four: true, hurt: ['C0014', 'C0027'], wednesday: false },
  release: { four: true, hurt: ['C0014', 'C0005', 'C0010', 'C0017'], wednesday: false },
  stop: { four: false, hurt: ['C0014'], wednesday: false },
};
function hooks(game: Game, mode: Mode): SimHooks {
  const base = game.DEFAULT_HOOKS;
  if (mode === 'reference') return base;
  const spec = scenarios[mode];
  return {
    ...base,
    rollInjuries({ match, night }) {
      const injured = match.wrestlers.filter(
        (id) =>
          (night.day === 'Mon' && spec.hurt.includes(id)) ||
          (night.day === 'Wed' && spec.wednesday && match.id === 'C7-L-1' && id !== 'C0027'),
      );
      return injured.map((wrestlerId) => ({ wrestlerId, drop: 12 }));
    },
  };
}
function offer(d: Decision) {
  if (d.kind === 'owner') return d;
  need(d.kind === 'cards' && d.view.pairs instanceof Map, 'unqualified decision');
  return { ...d, view: { ...d.view, pairs: [...d.view.pairs.entries()] } };
}
function play(game: Game, from: World, mode: Mode) {
  const base = hooks(game, mode);
  const constants = loadPinnedConstants();
  const opening = structuredClone(from);
  const calls: { offer: ReturnType<typeof offer>; method: 'takeProposal' | 'controlled-four'; answers: WeekAnswers }[] =
    [];
  let answers: WeekAnswers = {};
  let book: Book | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    const recorder = game.attach ? new Recorder(scope(mode), book) : undefined;
    game.attach?.(recorder!);
    const s = game.stepWeek(from, constants, answers, base);
    game.attach?.(null);
    if (s.kind === 'done') {
      equal(from, opening, mode + ' opening mutation');
      return {
        evidence: { mode, opening, scenario: scenarios[mode], calls, settled: s.result },
        trace: recorder?.finish(),
      };
    }
    need(
      s.kind === 'decision',
      mode + ' step ' + attempt + ' ' + s.kind + ('message' in s ? ' ' + s.message.slice(0, 120) : ''),
    );
    const d = s.decision;
    const issued = structuredClone(offer(d));
    answers = game.takeProposal(answers, d);
    const edit = d.kind === 'cards' && scenarios[mode].four;
    if (d.kind === 'cards') {
      const card = d.proposal.loop;
      if (recorder) book = new Book(scope(mode), card);
      if (edit)
        answers = { ...answers, cards: { loop: { id: card.id, kind: 'loop', matches: card.matches.slice(0, 4) } } };
    }
    calls.push({ offer: issued, method: edit ? 'controlled-four' : 'takeProposal', answers: structuredClone(answers) });
  }
  throw Error('unexpected number of decisions');
}
export type Trial = ReturnType<typeof play>['evidence'] & { trace: ReturnType<Recorder['finish']> };
export type Trials = Record<Mode, Trial>;
export async function runTours(): Promise<Trials> {
  const source = start();
  // Finish every uninstrumented control first. No observation object or
  // altered source is present in those runs.
  const controls = modes.map((mode) => play(native, source, mode).evidence);
  const fresh = start();
  equal(fresh, source, 'opening');
  const game = await observe();
  const runs = {} as Trials;
  try {
    for (const original of controls) {
      const mode = original.mode;
      const { evidence, trace } = play(game, fresh, mode);
      need(trace, 'missing recorder');
      equal(evidence.calls, original.calls, mode + ' decisions');
      for (const field of ['events', 'facts', 'ledger', 'summary', 'world'] as const)
        equal(evidence.settled[field], original.settled[field], mode + ' ' + field);
      equal(evidence.settled.world.rng, original.settled.world.rng, mode + ' random streams');
      equal(evidence, original, mode + ' whole trial');
      runs[mode] = { ...evidence, trace };
    }
  } finally {
    game.attach?.(null);
  }
  return runs;
}
