import { isDeepStrictEqual } from 'node:util';
import {
  generateDraftPool,
  createDraftWorld,
  officeDraft,
  draftContracts,
  autoWeek,
  stepWeek,
  takeProposal,
  type World,
  type WeekAnswers,
  type TickResult,
  type Decision,
} from '@payoff/engine';
import { FIRST } from '../../../web/src/scenarios';
import { C, play as contracts } from '../contracts/scenarios';
import { settings } from '../history-trial/reference';
import { recordView } from '../television/scenarios';
export { C };
export function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw Error('Retirement · ' + why);
}
export function same(a: unknown, b: unknown, why: string) {
  check(isDeepStrictEqual(a, b), why);
}
function plan(seed: number, worker: string, start: number, end: number, longevity: number | null = null) {
  return { seed, worker, start, end, longevity };
}
export const plans = {
  wear: plan(16, 'C0016', 38, 43),
  injury: plan(8, 'C0011', 38, 43),
  equal: plan(16, 'C0016', 40, 42, 6.742220133839202),
  below: plan(16, 'C0016', 40, 41, 6.742220133839201),
  rebound: plan(8, 'C0011', 40, 41, 14.68),
  floor: plan(8, 'C0011', 40, 41, 8.02),
  return: plan(8, 'C0011', 40, 41, 30),
  minor: plan(6, 'C0019', 11, 12),
  working: plan(6, 'C0019', 11, 12, 12),
  expiry: plan(1, 'C0023', 36, 38),
  both: plan(1, 'C0023', 36, 38, 6.7),
};
export type Path = keyof typeof plans;
export const paths = Object.keys(plans) as Path[];
export type Frame = {
  path: Path;
  week: number;
  before: World;
  answers: WeekAnswers;
  result: TickResult;
  choices: {
    call: number;
    key: string;
    kind: Decision['kind'];
    issue: unknown;
    method: 'proposal' | 'script';
    after: WeekAnswers;
  }[];
};
// Cache ordinary boundaries only. The paired controls start from the identical
// week 39 close or earlier study opening, changing just one starting measurement.
const starts = new Map<string, World>();
export function opening(path: Path): World {
  const { seed, worker, start, longevity } = plans[path],
    key = seed + '/' + start;
  if (!starts.has(key)) {
    if (seed === 1) starts.set(key, contracts('let_go').find((x) => x.week === 36)!.before);
    else if (start === 40) starts.set(key, play(seed === 8 ? 'injury' : 'wear')[2]!.before);
    else {
      const pool = generateDraftPool(FIRST.start(seed, C).world.identity, C, { recipe: 3 });
      let w = createDraftWorld(
        pool,
        officeDraft(pool, 'booker', draftContracts(pool, C, settings.economy)),
        C,
        settings,
      );
      while (w.week < start - 1) w = autoWeek(w, C).world;
      starts.set(key, w);
    }
  }
  const w = structuredClone(starts.get(key)!);
  if (longevity === null) return w;
  return { ...w, wrestlers: { ...w.wrestlers, [worker]: { ...w.wrestlers[worker]!, longevity } } };
}
export function play(path: Path, step: typeof stepWeek = stepWeek, from: World = opening(path)): Frame[] {
  const frames: Frame[] = [];
  let before = from;
  while (before.week < plans[path].end) {
    const week = before.week + 1,
      choices: Frame['choices'] = [];
    let answers: WeekAnswers = {};
    for (;;) {
      check(choices.length < 60, 'session limit');
      const res = step(before, C, answers);
      if (res.kind === 'done') {
        frames.push({ path, week, before, choices, answers, result: res.result });
        before = res.result.world;
        break;
      }
      check(res.kind === 'decision', 'unhandled rejection');
      const d = res.decision;
      const decline = plans[path].seed === 1 && d.kind === 'renewal' && d.situation.wrestlerId === 'C0023';
      answers = decline
        ? { ...answers, renewals: { ...answers.renewals, [d.key]: { kind: 'let_go' } } }
        : takeProposal(answers, d);
      choices.push({
        call: choices.length + 1,
        key: d.key,
        kind: d.kind,
        issue: recordView(d),
        method: decline ? 'script' : 'proposal',
        after: answers,
      });
    }
  }
  return frames;
}
