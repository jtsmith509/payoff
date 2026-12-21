import { isDeepStrictEqual } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  generateDraftPool,
  createDraftWorld,
  officeDraft,
  draftContracts,
  stepWeek,
  takeProposal,
  renewalRoom,
  cents,
  type World,
  type WeekAnswers,
  type Decision,
  type TickResult,
  type StepResult,
  type RenewalAnswer,
} from '@payoff/engine';
import { FIRST } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { recordView } from '../television/scenarios';

export const C = loadPinnedConstants();
export const champ = 'C0023',
  rival = 'C0025',
  seed = 1;
export function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error('Contracts · ' + reason);
}
export function same(a: unknown, b: unknown, why: string) {
  check(isDeepStrictEqual(a, b), why);
}
export const ranges = {
  accept: [30, 38],
  counter: [30, 38],
  refused: [30, 38],
  let_go: [30, 38],
  raise: [30, 38],
  policy: [36, 37],
  revise: [36, 37],
  together: [36, 37],
  decline: [36, 37],
  late: [36, 37],
  wire: [31, 32],
  memo: [31, 32],
  plain: [31, 32],
} as const;
export type Path = keyof typeof ranges;
export const paths = Object.keys(ranges) as Path[];
type Renewal = Extract<Decision, { kind: 'renewal' }>;
type Choice = {
  key: string;
  kind: Decision['kind'];
  call: number;
  issue: unknown;
  after: WeekAnswers;
  method: 'proposal' | 'script';
  renewal?: Pick<Renewal, 'situation' | 'proposal'> & { room: number; answer: RenewalAnswer };
};
export type Frame = {
  path: Path;
  week: number;
  before: World;
  decisions: Choice[];
  rejected: { call: number; attempt: WeekAnswers; answer: Extract<StepResult, { kind: 'invalid' }> }[];
  previews: { call: number; attempt: WeekAnswers; issue: unknown }[];
  answers: WeekAnswers;
  calls: number;
  result: TickResult;
};

// Cache only immutable, ordinary, pre-study boundaries. No recorded state enters another control.
const openings = new Map<number, World>();
function opening(path: Path) {
  const start = ranges[path][0];
  if (!openings.has(start)) {
    const pool = generateDraftPool(FIRST.start(seed, C).world.identity, C, { recipe: 3 });
    let w = createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, C, settings.economy)), C, settings);
    for (;;) {
      openings.set(w.week + 1, w);
      if (w.week === 35) break;
      let a: WeekAnswers = {};
      for (;;) {
        const r = stepWeek(w, C, a);
        if (r.kind === 'done') {
          w = r.result.world;
          break;
        }
        check(r.kind === 'decision', 'ordinary warmup');
        a = takeProposal(a, r.decision);
      }
    }
  }
  const world = structuredClone(openings.get(start)!);
  const x = world.wrestlers[rival]!;
  function edited(id: string, patch: Partial<typeof x>) {
    return { ...world, wrestlers: { ...world.wrestlers, [id]: { ...world.wrestlers[id]!, ...patch } } };
  }
  if (path === 'together' || path === 'decline') return edited(rival, { deal: { ...x.deal!, endsWeek: 36 } });
  if (path === 'late') return edited(champ, { status: 'suspended', suspendedWeeksLeft: 1 });
  if (path === 'wire' || path === 'memo' || path === 'plain') {
    const y = edited(rival, { promoterLoyalty: 16, payPull: path === 'plain' ? 0 : 15 });
    return path === 'memo' ? { ...y, contacts: [] } : y;
  }
  return world;
}
const counter = (guarantee: number, points: number): RenewalAnswer => ({
  kind: 'counter',
  guarantee: cents(guarantee),
  points,
});
function choice(path: Path, d: Renewal): RenewalAnswer {
  if (d.situation.wrestlerId !== champ || path === 'policy') return d.proposal;
  if (path === 'let_go' || path === 'decline') return { kind: 'let_go' };
  if (path === 'counter') return counter(28000, 4);
  if (path === 'refused') return counter(24000, 3.5);
  return { kind: 'accept' };
}
export function play(path: Path, step: typeof stepWeek = stepWeek, from: World = opening(path)) {
  const frames: Frame[] = [];
  let before = from;
  while (before.week < ranges[path][1]) {
    const week = before.week + 1;
    let answers: WeekAnswers = {},
      calls = 0;
    const decisions: Choice[] = [],
      rejected: Frame['rejected'] = [],
      previews: Frame['previews'] = [];
    function run(a: WeekAnswers) {
      check(++calls < 60, 'session limit');
      return step(before, C, a);
    }
    function reject(a: WeekAnswers, key: string) {
      const answer = run(a);
      check(answer.kind === 'invalid' && answer.key === key, 'expected invalid ' + key);
      rejected.push({ call: calls, attempt: a, answer });
    }
    for (;;) {
      const r = run(answers);
      if (r.kind === 'done') {
        frames.push({ path, week, before, decisions, rejected, previews, answers, calls, result: r.result });
        before = r.result.world;
        break;
      }
      check(r.kind === 'decision', path + '/' + week + ' unexpected rejection');
      const d = r.decision,
        call = calls,
        issue = recordView(d);
      const proposed = takeProposal(answers, d);
      let after = proposed;
      let renewal: Choice['renewal'];
      if (d.kind === 'renewal') {
        const offer = (a: RenewalAnswer) => ({ ...answers, renewals: { ...answers.renewals, [d.key]: a } });
        if (path === 'revise' && d.situation.wrestlerId === champ) {
          reject(offer(counter(30100, 4)), d.key);
          reject(offer(counter(30000, 4.18)), d.key);
          reject(offer(counter(25500, 3.855)), d.key);
          const attempt = offer(counter(24000, 3.5)),
            p = run(attempt);
          check(p.kind === 'decision' && p.decision.kind === 'owner', 'superseded preview');
          previews.push({ call: calls, attempt, issue: recordView(p.decision) });
        }
        const answer = choice(path, d);
        if (answer !== d.proposal) after = offer(answer);
        renewal = {
          situation: d.situation,
          proposal: d.proposal,
          room: renewalRoom(d.view, d.situation.wrestlerId),
          answer,
        };
      }
      if (d.kind === 'owner') {
        const raise = { ...proposed, owner: { ...d.proposal, raises: [champ] } };
        if (path === 'raise' && week === 31) {
          reject({ ...raise, owner: { ...d.proposal, raises: [champ, champ] } }, d.key);
          after = raise;
        }
        if (path === 'accept' && week === 32) reject(raise, d.key);
      }
      answers = after;
      decisions.push({
        key: d.key,
        kind: d.kind,
        call,
        issue,
        after,
        method: after === proposed ? 'proposal' : 'script',
        ...(renewal ? { renewal } : {}),
      });
    }
  }
  return frames;
}
