import { isDeepStrictEqual } from 'node:util';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  generateWorld,
  withTvMarket,
  startTelevisionBids,
  stepWeek,
  takeProposal,
  tick,
  DEFAULT_HOOKS,
  type World,
  type Decision,
  type StepResult,
  type WeekAnswers,
  type TickResult,
  type BidsDecision,
} from '@payoff/engine';

export const c = loadPinnedConstants();
export const plans = {
  renewal: 40,
  pass: 27,
  cancel: 21,
  decline: 13,
  silence: 13,
  earlier: 47,
  original: 47,
  refused: 47,
  fee: 43,
  station: 42,
  weeks: 42,
  empty: 41,
  local: 42,
  deadline: 42,
} as const;
export type Lane = keyof typeof plans;
export const lanes = Object.keys(plans) as Lane[];
export function check(v: unknown, reason: string): asserts v {
  if (!v) throw Error('TV · ' + reason);
}
export function same(a: unknown, b: unknown, reason: string) {
  check(isDeepStrictEqual(a, b), reason);
}
export function open(lane: Lane) {
  const seed = lane === 'pass' ? 12 : 2;
  const id = {
    seed,
    scenarioId: STANDARD_SCENARIO,
    engineVersion: ENGINE_VERSION,
    rulesetVersion: RULESET_VERSION,
    constantsHash: constantsHash(c),
  };
  if (plans[lane] >= 41) return startTelevisionBids(id, c, { presence: true, economy: { version: 1 } }).world;
  let w = withTvMarket(generateWorld(id, c));
  while (w.week < 10) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
  return w;
}
// Engine views include ordered Maps and optional members. Fail on unknown representations.
export function recordView(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (_, v) => {
      if (v === undefined) return { $tv: 'undefined' };
      if (v instanceof Map) return { $tv: 'map', entries: [...v] };
      if (v instanceof Set) return { $tv: 'set', entries: [...v] };
      if (Object.is(v, -0)) return { $tv: '-0' };
      if (v && typeof v === 'object')
        check(
          !('$tv' in v) && (Array.isArray(v) || [Object.prototype, null].includes(Object.getPrototypeOf(v))),
          'view object',
        );
      check(
        !['function', 'symbol', 'bigint'].includes(typeof v) && (typeof v !== 'number' || Number.isFinite(v)),
        'view scalar',
      );
      return v;
    }),
  );
}
function bid(lane: Lane, week: number): BidsDecision | undefined {
  if (lane === 'original' && week === 41) return { accept: 'network', market: 46 };
  if (lane === 'local' && week === 41) return { accept: 'local' };
  if (lane === 'empty' && week === 40) return { accept: 'challenger' };
  if (lane === 'earlier' || lane === 'refused' || lane === 'weeks') {
    if (week === 40) return { counter: { offer: 'network', term: lane === 'weeks' ? 'weeks' : 'slot' } };
    if (week === 41) return lane === 'weeks' ? { accept: 'network' } : { accept: 'network', market: 46 };
  }
  if (lane === 'fee' || lane === 'station') {
    if (week === 40) return { counter: { offer: 'challenger', term: lane } };
    if (week === 41) return { accept: 'challenger' };
  }
  return undefined;
}
function reply(lane: Lane, week: number, d: Decision, answers: WeekAnswers) {
  const kept = takeProposal(answers, d);
  if (d.kind === 'owner') {
    const bids = bid(lane, week);
    const television =
      week === 12 && lane !== 'silence'
        ? lane === 'decline'
          ? 'decline'
          : 'accept'
        : week === 20 && lane === 'cancel'
          ? 'off'
          : undefined;
    if (television || bids)
      return {
        ...kept,
        owner: { ...d.proposal, ...(television ? { television } : {}), ...(bids ? { bids } : {}) },
      } as WeekAnswers;
  }
  if (d.kind === 'broadcast') {
    if (lane === 'empty' && week === 41)
      return { ...kept, broadcast: { ...d.proposal, second: null, interview: null } };
    if (week === 40 && (lane === 'original' || bid(lane, week)?.counter) && lane !== 'refused')
      return { ...kept, broadcast: { ...d.proposal, matchId: d.card.matches.at(-1)!.id } };
  }
  return kept;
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
// Drive the ordinary session interface. No browser or human render is implied.
export function play(lane: Lane, start: World, step: typeof stepWeek = stepWeek) {
  const frames: Frame[] = [];
  let before = start;
  while (before.week < plans[lane]) {
    const week = before.week + 1;
    let answers: WeekAnswers = {};
    const decisions: Frame['decisions'] = [],
      invalid: Invalid[] = [];
    function reject(attempt: WeekAnswers) {
      const r = step(before, c, attempt);
      check(r.kind === 'invalid', 'expected rejection ' + lane + '/' + week);
      invalid.push({ attempt, result: r });
    }
    for (;;) {
      check(decisions.length < 100, 'stuck decision');
      const r = step(before, c, answers);
      if (r.kind === 'done') {
        frames.push({ lane, week, before, decisions, invalid, answers, result: r.result });
        before = r.result.world;
        break;
      }
      check(r.kind === 'decision', lane + '/' + week + ' ' + ('message' in r ? r.message : 'unexpected step'));
      const d = r.decision;
      answers = reply(lane, week, d, answers);
      if (d.kind === 'owner' && week === 41 && lane === 'local')
        reject({ ...answers, owner: { ...d.proposal, bids: { counter: { offer: 'network', term: 'slot' } } } });
      if (d.kind === 'owner' && week === 40 && lane === 'empty')
        reject({ ...answers, owner: { ...d.proposal, bids: { accept: 'challenger', market: 46 } } });
      if (d.kind === 'broadcast' && week === 41 && lane === 'empty')
        reject({ ...answers, broadcast: { ...d.proposal, second: d.proposal.matchId } });
      decisions.push({ key: d.key, kind: d.kind, issue: recordView(d), after: answers });
    }
  }
  return frames;
}
