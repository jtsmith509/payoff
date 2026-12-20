import { isDeepStrictEqual } from 'node:util';
import {
  DEFAULT_HOOKS,
  cents,
  stepWeek,
  takeProposal,
  type World,
  type Decision,
  type SimHooks,
  type WeekAnswers,
  type StepResult,
  type RecoveryPlan,
  type TickResult,
} from '@payoff/engine';
import {
  C,
  PINNED,
  fixtureWorld,
  hooks,
  PROMOTION as fixture,
  WRESTLERS,
} from '../../../engine/test/fixtures/territory';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { recordView } from '../television/scenarios';
export function check(b: unknown, where: string): asserts b {
  if (!b) throw Error('Recovery · ' + where);
}
export function same(a: unknown, b: unknown, where: string) {
  check(isDeepStrictEqual(a, b), where);
}
export const plans = {
  keep: 25,
  fire: 25,
  again: 25,
  edit: 25,
  shadowNow: 26,
  shadowWait: 27,
  silent: 24,
  automatic: 25,
  retire: 25,
  early: 24,
  both: 25,
  partial: 25,
  overlap: 32,
  mixed: 26,
  expire: 34,
  fold: 24,
  foldZero: 24,
  foldNew: 23,
  foldDone: 24,
} as const;
export type Lane = keyof typeof plans;
export const lanes = Object.keys(plans) as Lane[];
export const constants = (lane: Lane) => (lane.startsWith('shadow') ? PINNED : C);
export type Issue = Extract<Decision, { kind: 'recovery' }>;
type Pause = { key: string; kind: Decision['kind']; issue: unknown; after: WeekAnswers; attempt: number };
export type Frame = {
  lane: Lane;
  week: number;
  before: World;
  decisions: Pause[];
  invalid: { attempt: WeekAnswers; result: Extract<StepResult, { kind: 'invalid' }>; call: number }[];
  superseded: { attempt: WeekAnswers; issue: Issue; call: number }[];
  answers: WeekAnswers;
  result: TickResult;
  calls: number;
};
function opening(lane: Lane): World {
  if (lane.startsWith('shadow')) {
    let w = PROMOTION.start(19688, PINNED, undefined, settings).world;
    while (w.week < 20) {
      let a: WeekAnswers = {};
      for (;;) {
        const r = stepWeek(w, PINNED, a);
        if (r.kind === 'done') {
          w = r.result.world;
          break;
        }
        check(r.kind === 'decision', 'opening');
        a = takeProposal(a, r.decision);
      }
    }
    return w;
  }
  const outside =
    lane === 'silent'
      ? []
      : [
          {
            id: 'X1',
            name: 'Walt Draper',
            office: 'the Lakeshore office',
            honesty: lane === 'automatic' ? 0 : 60,
            ties: ['W08', 'W09', 'W01'].map((wrestlerId) => ({
              wrestlerId,
              stake: lane === 'automatic' ? ('grudge' as const) : ('neutral' as const),
            })),
          },
        ];
  const w = fixtureWorld({
    wrestlers: WRESTLERS.map((w) => (w.id === 'W08' && lane === 'automatic' ? { ...w, doBusiness: 45 } : w)),
    promotion: {
      staff: { ...fixture.staff, owner: { ...fixture.staff.owner, archetype: 'old_schooler' } },
      ...(lane.startsWith('fold')
        ? { cash: cents(lane === 'foldZero' ? 562000 : lane === 'fold' ? 561999 : 10000) }
        : {}),
    },
  });
  return { ...w, contacts: outside };
}
function setup(lane: Lane, week: number): SimHooks {
  if (lane.startsWith('shadow')) return DEFAULT_HOOKS;
  const pair = ['keep', 'fire', 'again', 'edit'].includes(lane);
  return hooks({
    ...(lane.startsWith('fold') && (week === 24 || lane === 'foldNew') ? { attendance: () => 0 } : {}),
    weeklyLongevityDrift: (ctx) =>
      ctx.wrestler.id === 'W08' &&
      ((week === 24 && ['retire', 'partial'].includes(lane)) || (week === 23 && lane === 'early'))
        ? -100
        : DEFAULT_HOOKS.weeklyLongevityDrift(ctx),
    resolveMatch: (ctx) => {
      const o = DEFAULT_HOOKS.resolveMatch(ctx);
      const fromTop = ctx.matchCount - ctx.indexFromOpener;
      const wed = ctx.night.day === 'Wed' && week === 23 && fromTop === 1;
      const fri =
        ctx.night.day === 'Fri' &&
        ((week === 23 && ((pair && fromTop === 2) || (lane === 'overlap' && fromTop === 1))) ||
          (week === 24 && ['mixed', 'foldZero', 'fold'].includes(lane) && fromTop === 2));
      if (ctx.cardKind !== 'loop' || !(wed || fri)) return o;
      const m = ctx.match,
        loser = m.wrestlers.find((w) => w !== m.plannedWinner)!;
      return {
        ...o,
        winnerId: null,
        finish: 'no_contest',
        starsRaw: fromTop === 1 ? Math.min(o.starsRaw ?? 0, 2) : 1,
        offenders: ['both', 'partial'].includes(lane) ? [...m.wrestlers] : [loser],
      };
    },
  });
}
const plan = (p: Partial<RecoveryPlan> = {}): RecoveryPlan => ({
  fire: false,
  suspendWeeks: 0,
  storyAngle: false,
  makeItRight: false,
  ...p,
});
function choose(lane: Lane, d: Issue) {
  const i = d.incident;
  if (lane === 'automatic' || lane === 'shadowNow') return d.proposal;
  if (lane === 'overlap') return plan({ suspendWeeks: i.id.includes('Wed') ? 8 : 2, makeItRight: true });
  if (lane === 'foldDone' || lane === 'silent') return plan();
  if (i.canVerify) return plan({ verify: true });
  if (lane === 'shadowWait') return plan({ suspendWeeks: 4, makeItRight: true });
  if (i.id.includes('Wed') && ['keep', 'fire', 'again', 'edit'].includes(lane))
    return plan({ fire: lane === 'fire' || lane === 'edit' });
  return plan({ makeItRight: true });
}
export function play(lane: Lane, step: typeof stepWeek = stepWeek) {
  let before = opening(lane);
  const frames: Frame[] = [];
  while (before.week < plans[lane]) {
    check(before.status === 'running', 'terminal world ' + lane);
    const week = before.week + 1,
      base = setup(lane, week);
    const decisions: Pause[] = [],
      invalid: Frame['invalid'] = [],
      superseded: Frame['superseded'] = [];
    let answers: WeekAnswers = {},
      calls = 0;
    function call(a: WeekAnswers) {
      check(++calls < 100, 'loop');
      return step(before, constants(lane), a, base);
    }
    for (;;) {
      const r = call(answers);
      if (r.kind === 'done') {
        frames.push({ lane, week, before, decisions, invalid, superseded, answers, result: r.result, calls });
        before = r.result.world;
        break;
      }
      check(r.kind === 'decision', lane + '/' + week + ' ' + ('message' in r ? r.message : ''));
      const d = r.decision,
        attempt = calls;
      answers = takeProposal(answers, d);
      if (d.kind === 'recovery') {
        const respond = (value: RecoveryPlan) => ({
          ...answers,
          recoveries: { ...answers.recoveries, [d.key]: value },
        });
        const bad = (p: RecoveryPlan) => {
          const a = respond(p),
            v = call(a);
          check(v.kind === 'invalid' && v.key === d.key, 'invalid plan ' + lane);
          invalid.push({ attempt: a, result: v, call: calls });
        };
        if (lane === 'silent' || (lane === 'keep' && week === 25)) bad(plan({ verify: true }));
        if (lane === 'shadowWait' && week === 22) bad(plan({ verify: true, makeItRight: true }));
        if (lane === 'early' || (lane === 'retire' && week === 25)) bad(plan({ fire: true }));
        if (lane === 'both' && week === 25) bad(plan({ storyAngle: true }));
        if (lane === 'overlap' && d.incident.id.includes('Fri')) bad(plan({ suspendWeeks: 1 }));
        if (lane === 'edit' && week === 25 && d.incident.id.includes('Wed')) {
          const a = respond(plan()),
            old = call(a);
          check(old.kind === 'decision' && old.decision.kind === 'recovery', 'preview');
          superseded.push({ attempt: a, issue: old.decision, call: calls });
        }
        answers = respond(choose(lane, d));
      }
      decisions.push({ key: d.key, kind: d.kind, issue: recordView(d), after: answers, attempt });
    }
  }
  return frames;
}
