import { isDeepStrictEqual } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  stepWeek,
  takeProposal,
  firstChampionCommission,
  createDraftWorld,
  generateDraftPool,
  officeDraft,
  moveChoicesOf,
  ringStyleOf,
  type World,
  type Decision,
  type WeekAnswers,
  type StepResult,
  type TickResult,
  type MatchBooking,
  type WeekCards,
} from '@payoff/engine';
import { FIRST, PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { recordView } from '../television/scenarios';
export const C = loadPinnedConstants();
export function check(b: unknown, where: string): asserts b {
  if (!b) throw Error('Creative · ' + where);
}
export function same(actual: unknown, expected: unknown, where: string) {
  check(isDeepStrictEqual(actual, expected), where);
}
const creativePlans = {
  crown: 25,
  vacant: 25,
  skip: 25,
  retain: 25,
  release: 25,
  turn: 22,
  still: 9,
  feud: 17,
  combined: 17,
  revise: 17,
  routine: 17,
  try: 17,
  save: 17,
  switch: 25,
  back: 18,
  seed: 14,
  off: 14,
  locked: 1,
  earned: 8,
  men: 4,
  open: 4,
} as const;
// Keep the published Creative cohort unchanged. B01 adds two isolated weeks.
export const plans = { ...creativePlans, replacement: 14, incident: 21 } as const;
export type Lane = keyof typeof plans;
export const lanes = Object.keys(creativePlans) as Lane[];
type Owner = NonNullable<WeekAnswers['owner']>;
type Pause = { key: string; kind: Decision['kind']; issue: unknown; after: WeekAnswers; attempt: number };
export type Frame = {
  lane: Lane;
  week: number;
  before: World;
  decisions: Pause[];
  invalid: { attempt: WeekAnswers; result: Extract<StepResult, { kind: 'invalid' }>; call: number }[];
  superseded: { attempt: WeekAnswers; issue: unknown; call: number }[];
  answers: WeekAnswers;
  result: TickResult;
  calls: number;
};
function opening(lane: Lane) {
  if (lane === 'men' || lane === 'open') {
    const pool = generateDraftPool(FIRST.start(2, C).world.identity, C, { recipe: 3 });
    return createDraftWorld(pool, officeDraft(pool, 'booker'), C, { title: false });
  }
  if (lane === 'replacement' || lane === 'incident') {
    const seed = lane === 'replacement' ? 19693 : 19688;
    return warmUp(PROMOTION.start(seed, C, undefined, settings).world, plans[lane] - 1, false);
  }
  const promotion = ['locked', 'earned', 'turn', 'still'].includes(lane);
  const w = promotion
    ? PROMOTION.start(2, C, undefined, { ...settings, moves: true, career: lane === 'locked' ? [] : ['championships'] })
        .world
    : FIRST.start(2, C, undefined, lane === 'off' ? {} : { moves: true }).world;
  const cut = ['turn', 'still'].includes(lane)
    ? 7
    : promotion
      ? 0
      : lane === 'seed' || lane === 'off'
        ? 13
        : ['vacant', 'skip', 'retain', 'release'].includes(lane)
          ? 20
          : 16;
  return warmUp(w, cut, true);
}
function warmUp(w: World, cut: number, commission: boolean) {
  while (w.week < cut) {
    let a: WeekAnswers = {};
    for (;;) {
      const s = stepWeek(w, C, a);
      if (s.kind === 'done') {
        w = s.result.world;
        break;
      }
      check(s.kind === 'decision', 'warm-up');
      a = takeProposal(a, s.decision);
      if (commission && s.decision.kind === 'owner' && w.week === 16)
        a = { ...a, owner: { ...a.owner!, commission: firstChampionCommission() } };
    }
  }
  return w;
}
function bigEdit(c: WeekCards, edit: (m: MatchBooking, i: number) => MatchBooking): WeekCards {
  const big = c.big!;
  return { ...c, big: { ...big, matches: big.matches.map(edit) } };
}
function withoutTitle({ title: _title, ...m }: MatchBooking) {
  return m;
}
export function play(lane: Lane, step: typeof stepWeek = stepWeek, before = opening(lane)) {
  const frames: Frame[] = [];
  while (before.week < plans[lane]) {
    const week = before.week + 1;
    const decisions: Pause[] = [],
      invalid: Frame['invalid'] = [],
      superseded: Frame['superseded'] = [];
    let answers: WeekAnswers = {},
      calls = 0;
    function call(a: WeekAnswers) {
      check(++calls < 100, 'session');
      return step(before, C, a);
    }
    function reject(attempt: WeekAnswers, key: string) {
      const s = call(attempt);
      check(
        s.kind === 'invalid' && s.key === key,
        'expected rejection ' +
          lane +
          '/' +
          week +
          '/' +
          calls +
          ' ' +
          s.kind +
          ('message' in s ? ' ' + s.message : ''),
      );
      invalid.push({ call: calls, attempt, result: s });
    }
    for (;;) {
      const s = call(answers);
      if (s.kind === 'done') {
        frames.push({ lane, week, before, decisions, invalid, superseded, answers, result: s.result, calls });
        before = s.result.world;
        break;
      }
      check(s.kind === 'decision', lane + '/' + week + ' ' + ('message' in s ? s.message : ''));
      const d = s.decision,
        attempt = calls;
      answers = takeProposal(answers, d);
      if (d.kind === 'owner') {
        const change = (p: Partial<Owner>) => ({ ...answers, owner: { ...d.proposal, ...p } });
        const bad = (p: Partial<Owner>) => reject(change(p), 'owner');
        const flip = (id: string) => {
          const x = before.wrestlers[id]!,
            ch = before.characters[id]!;
          const choices =
            x.move?.choices ??
            moveChoicesOf(
              before.identity.seed,
              ch,
              ringStyleOf(before.identity.seed, ch, x.attraction?.kind === 'giant'),
            );
          return { id, move: choices.find((k) => k !== (x.move?.id ?? choices[0]))! };
        };
        const who = 'C0004',
          second = 'C0011',
          commission = firstChampionCommission();
        if (lane === 'crown' && week === 17) answers = change({ commission });
        if (lane === 'crown' && week === 18) bad({ commission });
        if (lane === 'release' && week === 22) answers = change({ release: before.promotion!.title!.holder! });
        if (lane === 'turn') {
          if (week === 10 || week === 21) bad({ turns: ['C0007'] });
          if (week === 9 || week === 22) answers = change({ turns: ['C0007'] });
        }
        if (lane === 'feud') answers = change({ turns: [who] });
        if (lane === 'combined' || lane === 'revise') {
          const both = { turns: [second, who], moves: [flip(who), flip(second)], commission };
          if (lane === 'combined') answers = change(both);
          else {
            bad({ turns: [who, who] });
            bad({ turns: ['missing'] });
            bad({ release: who, turns: [who] });
            bad({ moves: [flip(who), flip(who)] });
            bad({ moves: [{ id: who, move: before.wrestlers[who]!.move!.id }] });
            bad({ moves: [{ id: who, move: 'unknown' }] });
            bad({ release: who, moves: [flip(who)] });
            for (const p of [
              { name: ' ' },
              { name: 'X'.repeat(49) },
              { crowning: 17 },
              { crowning: 20 },
              { crowning: 21.5 },
              { division: 'unknown' as 'open' },
            ])
              bad({ ...both, commission: { ...commission, ...p } });
            const a = change(both),
              old = call(a);
            check(old.kind === 'decision' && old.decision.kind === 'cards', 'discarded proposal');
            superseded.push({ attempt: a, issue: recordView(old.decision), call: calls });
          }
        }
        if ((lane === 'switch' && week === 17) || lane === 'back' || lane === 'seed')
          answers = change({ moves: [flip(who)] });
        if (lane === 'off') bad({ moves: [flip(who)] });
        if (week === 1 && (lane === 'locked' || lane === 'earned')) {
          bad({ commission: { name: 'River County Crown', crowning: 4 } });
          if (lane === 'earned') answers = change({ commission: { name: 'River County Crown', crowning: 8 } });
        }
        if (week === 1 && (lane === 'men' || lane === 'open'))
          answers = change({ commission: { name: '  River County Crown  ', crowning: 4, division: lane } });
      }
      if (d.kind === 'cards') {
        const c = answers.cards!;
        const use = (cards: WeekCards) => ({ ...answers, cards });
        if (week === 17 && lane === 'crown')
          reject(use(bigEdit(c, (m, i) => (i === 0 ? { ...m, title: 'heavyweight' } : m))), 'cards');
        if (week === 21 && lane === 'crown') {
          reject(use(bigEdit(c, (m, i) => (i === 0 ? { ...m, title: 'heavyweight' } : m))), 'cards');
          reject(use(bigEdit(c, (m) => (m.title ? { ...m, title: 'missing' } : m))), 'cards');
        }
        if (week === 21 && lane === 'skip') answers = use(bigEdit(c, (m) => (m.title ? withoutTitle(m) : m)));
        if ((week === 21 && lane === 'vacant') || (week === 25 && lane === 'retain'))
          answers = use(bigEdit(c, (m) => (m.title ? { ...m, finish: 'dq' } : m)));
        if (week === 4 && (lane === 'men' || lane === 'open')) {
          const selected = use(
            bigEdit(c, (m) => (m.wrestlers.includes('C0029') ? { ...m, title: 'heavyweight' } : withoutTitle(m))),
          );
          if (lane === 'men') reject(selected, 'cards');
          else answers = selected;
        }
        if (lane === 'try' || lane === 'save')
          answers = use({
            ...c,
            loop: {
              ...c.loop,
              matches: c.loop.matches.map((m) =>
                m.wrestlers.includes('C0004') ? { ...m, moves: { C0004: lane } } : m,
              ),
            },
          });
      }
      decisions.push({ key: d.key, kind: d.kind, issue: recordView(d), after: answers, attempt });
    }
  }
  return frames;
}
