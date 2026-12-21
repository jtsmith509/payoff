import { isDeepStrictEqual } from 'node:util';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  THREE_SATURDAYS,
  cents,
  stepWeek,
  takeProposal,
  tick,
  generateWorld,
  startThreeSaturdays,
  createDraftWorld,
  officeDraft,
  generateDraftPool,
  type Decision,
  type World,
  type SimHooks,
  type TickResult,
  type WeekAnswers,
  type StepResult,
  type OwnerDecisions,
} from '@payoff/engine';
import { recordView } from '../television/scenarios';
export const c = loadPinnedConstants();
export function check(a: unknown, msg: string): asserts a {
  if (!a) throw Error('Special · ' + msg);
}
export function same(a: unknown, b: unknown, msg: string) {
  check(isDeepStrictEqual(a, b), msg);
}
// Last recorded week, inclusive. Each path starts from a fresh, separate world.
export const plans = {
  classic: 53,
  cancel: 51,
  unfunded: 51,
  wash: 41,
  rounding: 50,
  original: 28,
  counter: 28,
  plain: 28,
  permission: 28,
  honor: 28,
  return: 28,
  repeat: 28,
  unknown: 28,
  weak: 28,
  small: 28,
  road: 2,
  replace: 2,
  release: 2,
  jump: 1,
  depart: 1,
  decline: 1,
  tour: 1,
  expiry: 2,
} as const;
export type Lane = keyof typeof plans;
export const lanes = Object.keys(plans) as Lane[];
const identity = (seed: number, scenarioId: string = STANDARD_SCENARIO) => ({
  seed,
  scenarioId,
  constantsHash: constantsHash(c),
  engineVersion: ENGINE_VERSION,
  rulesetVersion: RULESET_VERSION,
});
export function open(lane: Lane): World {
  if (plans[lane] >= 40) {
    let w = generateWorld(identity(3), c);
    while (w.week < 39) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    return w;
  }
  if (plans[lane] === 28)
    return startThreeSaturdays(identity(lane === 'return' ? 3 : lane === 'weak' ? 4 : 1, THREE_SATURDAYS.id), c, {
      economy: { version: 1 },
    }).world;
  if (lane === 'road') {
    const w = generateWorld(identity(5), c),
      id = w.promotion!.roster[0]!;
    return {
      ...w,
      wrestlers: {
        ...w.wrestlers,
        [id]: {
          ...w.wrestlers[id]!,
          attraction: {
            hook: 'a national star',
            from: 1,
            to: 1,
            dates: 1,
            appeal: 0.6,
            deal: { guarantee: cents(40000), share: 0.2, over: cents(100000) },
          },
        },
      },
    };
  }
  const pool = generateDraftPool(identity(2), c, { recipe: 2 });
  const w = createDraftWorld(pool, officeDraft(pool, 'booker'), c);
  const man = w.promotion!.roster[0]!;
  // Controlled opening states exercise the engine's refund rules. We do
  // not assert a prehistory for the departure flag or the draft debit.
  if (lane === 'release') return w;
  if (lane === 'expiry')
    return { ...w, promotion: { ...w.promotion!, allowance: { ...w.promotion!.allowance!, until: 1 } } };
  const leaving =
    lane === 'jump' ? 'jumped' : lane === 'decline' ? 'not_renewed' : lane === 'tour' ? 'tour_ended' : null;
  return {
    ...w,
    wrestlers: {
      ...w.wrestlers,
      [man]: {
        ...w.wrestlers[man]!,
        ...(lane === 'replace' ? { pendingRetirement: true } : { pendingDeparture: true }),
        ...(leaving ? { leaving } : {}),
      },
    },
  };
}
function hooks(lane: Lane, week: number): SimHooks {
  if (week !== 51 || !['cancel', 'unfunded'].includes(lane)) return DEFAULT_HOOKS;
  // Same explicit hooks in the control and instrumented builds. The engine
  // owns the effective card, drops, cancellation, promises and settlement.
  return {
    ...DEFAULT_HOOKS,
    rollInjuries: (ctx) =>
      ctx.night.day === 'Fri' ? ctx.match.wrestlers.map((wrestlerId) => ({ wrestlerId, drop: 16 })) : [],
    chooseSubstitute: () => null,
  };
}
function owner(lane: Lane, w: World, d: OwnerDecisions): OwnerDecisions {
  const week = w.week + 1;
  if (plans[lane] >= 40) {
    if (week === 40)
      return {
        ...d,
        eventBudget:
          lane === 'unfunded' || lane === 'rounding' ? null : { production: cents(120000), promotion: cents(160000) },
      };
    if (lane === 'rounding') {
      if (week === 41) return { ...d, eventBudgetChange: { production: 10001, promotion: 1 } };
      if (week === 50) return { ...d, eventBudgetChange: { production: -1, promotion: 0 } };
    } else if (lane !== 'unfunded' && (week === 41 || week === 50))
      return { ...d, eventBudgetChange: { production: lane === 'wash' ? 42500 : 50000, promotion: -50000 } };
    return d;
  }
  if (plans[lane] === 28) {
    const id = w.promotion!.roster.find((p) => w.wrestlers[p]!.attraction?.deal)!;
    const terms = w.wrestlers[id]?.attraction;
    if (week === 23) {
      const towns = [
        { week: 27, townIndex: 1 },
        { week: 28, townIndex: 1 },
      ];
      if (lane === 'small') towns.unshift({ week: 25, townIndex: 1 });
      return { ...d, visitor: { id, towns, ...(lane === 'original' ? {} : { counter: true as const }) } };
    }
    if ((lane === 'counter' || lane === 'original') && week >= 25 && week <= 27)
      return { ...d, ticketPrice: cents(225) };
    if (lane === 'plain') return d;
    if (week === 27 || (lane === 'repeat' && week === 26)) {
      const local =
        lane === 'unknown'
          ? w.promotion!.roster.find((p) => p !== id && !terms!.met?.some((m) => m.id === p))!
          : terms!.met![0]!.id;
      return { ...d, visitor: { id, loss: { local } } };
    }
    return d;
  }
  if (lane === 'road') return d;
  return {
    ...d,
    release: lane === 'release' && week === 1 ? 'C0004' : null,
    hire: lane === 'replace' && week === 1 ? 'C0011' : null,
  };
}
type Invalid = { attempt: WeekAnswers; result: Extract<StepResult, { kind: 'invalid' }> };
export type Frame = {
  lane: Lane;
  week: number;
  before: World;
  decisions: { key: string; kind: string; issue: unknown; after: WeekAnswers }[];
  invalid: Invalid[];
  answers: WeekAnswers;
  result: TickResult;
};
export function play(lane: Lane, step: typeof stepWeek = stepWeek) {
  const frames: Frame[] = [];
  let before = open(lane);
  while (before.week < plans[lane]) {
    const week = before.week + 1,
      base = hooks(lane, week);
    let answers: WeekAnswers = {};
    const decisions: Frame['decisions'] = [],
      invalid: Invalid[] = [];
    function reject(attempt: WeekAnswers) {
      const r = step(before, c, attempt, base);
      check(r.kind === 'invalid', 'expected rejection ' + lane + '/' + week);
      invalid.push({ attempt, result: r });
    }
    for (;;) {
      check(decisions.length < 100, 'decision loop');
      const r = step(before, c, answers, base);
      if (r.kind === 'done') {
        frames.push({ lane, week, before, decisions, invalid, answers, result: r.result });
        before = r.result.world;
        break;
      }
      check(r.kind === 'decision', lane + '/' + week + ' ' + ('message' in r ? r.message : 'step'));
      const d: Decision = r.decision;
      answers = takeProposal(answers, d);
      if (d.kind === 'owner') {
        const reply = owner(lane, before, d.proposal);
        const bad = (v: Partial<OwnerDecisions>) => reject({ ...answers, owner: { ...reply, ...v } });
        if (lane === 'classic') {
          if (week === 40) bad({ eventBudget: { production: cents(before.promotion!.cash + 1), promotion: cents(0) } });
          if (week === 41) bad({ eventBudgetChange: { production: -120001, promotion: 0 } });
          if (week === 51) bad({ eventBudgetChange: { production: 1, promotion: 0 } });
        }
        if (lane === 'original' && week === 26) bad({ visitor: { id: 'C0032', counter: true } });
        if (lane === 'permission' && week === 25)
          bad({ visitor: { id: 'C0032', towns: [{ week: 25, townIndex: 1 }] } });
        if (lane === 'release' && week === 1) bad({ hire: 'C0011' });
        answers = { ...answers, owner: reply };
      }
      if (d.kind === 'cards' && week === 27 && lane === 'honor') {
        const ask = answers.owner!.visitor!,
          big = d.proposal.big!,
          local = ask.loss!.local;
        const matches = big.matches.map((m) =>
          m.wrestlers.includes(ask.id)
            ? { ...m, wrestlers: [local, ask.id] as const, plannedWinner: local, finish: 'clean' as const }
            : m,
        );
        answers = { ...answers, cards: { ...d.proposal, big: { ...big, matches } } };
      }
      if (d.kind === 'cards' && week === 27 && (lane === 'return' || lane === 'repeat')) {
        const ask = answers.owner!.visitor!,
          big = d.proposal.big!;
        const matches = big.matches.map((m) =>
          m.wrestlers.includes(ask.id)
            ? { ...m, finish: 'clean' as const, plannedWinner: m.wrestlers.find((p) => p !== ask.id)! }
            : m,
        );
        const changed = { ...answers, cards: { ...d.proposal, big: { ...big, matches } } };
        if (lane === 'return') answers = changed;
        else reject(changed);
      }
      decisions.push({ key: d.key, kind: d.kind, issue: recordView(d), after: answers });
    }
  }
  return frames;
}
