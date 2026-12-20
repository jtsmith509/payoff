import { isDeepStrictEqual } from 'node:util';
import {
  autoWeek,
  cardMinutes,
  showMinutes,
  stepWeek,
  takeProposal,
  type Card,
  type Decision,
  type SegmentBooking,
  type StepResult,
  type TickResult,
  type WeekAnswers,
  type WeekCards,
  type World,
} from '@payoff/engine';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { C } from '../contracts/scenarios';
import { recordView } from '../television/scenarios';
export { C };
export function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw Error('Opener · ' + why);
}
export function same(a: unknown, b: unknown, why: string) {
  check(isDeepStrictEqual(a, b), why);
}
const plan = (seed = 3, week = 11, start = week, end = week) => ({ seed, week, start, end });
export const plans = {
  booker: plan(3, 11, 10, 12),
  single: plan(),
  neutral: plan(),
  legacy: plan(),
  plain: plan(),
  after: plan(),
  second: plan(),
  loose: plan(),
  duet: plan(),
  self: plan(),
  edit: plan(),
  absent: plan(10, 7, 6),
  stays: plan(10, 7),
  target: plan(10, 7),
  drop: plan(34, 23, 22),
  short: plan(14, 25),
  shadow: plan(19688, 21, 20),
  cap: plan(20, 21, 20),
};
export type Path = keyof typeof plans;
export const paths = Object.keys(plans) as Path[];
export type Frame = {
  path: Path;
  week: number;
  before: World;
  answers: WeekAnswers;
  calls: number;
  choices: {
    key: string;
    kind: Decision['kind'];
    call: number;
    issue: unknown;
    method: 'script' | 'proposal';
    after: WeekAnswers;
  }[];
  attempts: { call: number; answers: WeekAnswers; answer: StepResult }[];
  result: TickResult;
};
const roots = new Map<string, World>();
export function opening(path: Path) {
  const { seed, start } = plans[path],
    key = seed + '/' + start;
  if (!roots.has(key)) {
    let w = PROMOTION.start(seed, C, undefined, settings).world;
    while (w.week < start - 1) w = autoWeek(w, C).world;
    roots.set(key, w);
  }
  const w = structuredClone(roots.get(key)!);
  if (path === 'neutral') return { ...w, promoEnds: { version: 1, opener: 1 } } satisfies World;
  if (path === 'legacy') {
    const { promoEnds: _ends, ...old } = w;
    return { ...old, towns: old.towns.map(({ closerLift: _lift, ...town }) => town) };
  }
  return w;
}
export function assertUnique(cards: WeekCards) {
  const seen = new Set<string>();
  for (const card of [cards.loop, cards.big])
    for (const s of card?.segments ?? []) {
      const key = card!.id + '/' + s.id;
      check(!seen.has(key), 'ambiguous promo alias ' + key);
      seen.add(key);
    }
}
// All edits are booking inputs. The normal match, injury, substitute,
// attendance and refusal systems run without any intervention.
function edit(card: Card, mode: Path | 'duplicate' | 'badAnchor' | 'badSpeaker') {
  const [first, next] = card.matches,
    anchor = mode === 'second' ? next! : first!;
  const [a, b] = anchor.wrestlers;
  const speaker = mode === 'stays' ? b : mode === 'target' ? next!.wrestlers[0] : a;
  const target = mode === 'stays' || mode === 'target' ? a : b;
  const s: SegmentBooking = {
    id: 'promo',
    wrestlerId: speaker,
    targetId: target,
    focus: mode === 'self' ? 'self' : 'match',
    tone: 'heat',
    ...(mode === 'loose'
      ? {}
      : { at: mode === 'after' ? { after: anchor.id } : { before: mode === 'badAnchor' ? 'unknown' : anchor.id } }),
  };
  const segments: SegmentBooking[] = mode === 'plain' ? [] : [s];
  if (mode === 'duet' || mode === 'duplicate' || mode === 'badSpeaker')
    segments.push({
      ...s,
      id: mode === 'duplicate' ? s.id : 'other',
      wrestlerId: mode === 'badSpeaker' ? a : b,
      targetId: mode === 'badSpeaker' ? b : a,
    });
  if (mode === 'drop')
    segments.push({
      ...s,
      id: 'other',
      wrestlerId: next!.wrestlers[0],
      targetId: next!.wrestlers[1],
      at: { before: next!.id },
    });
  const { segments: _old, ...rest } = card;
  const matches = card.matches.map((m) => ({ ...m }));
  // As in the engine's promo-ends fixture, trim only trailing minutes needed
  // to fit the submitted card. Record both proposal and final duration.
  const over = () => cardMinutes({ matches, segments }, C) - showMinutes(card.kind, C);
  for (let k = matches.length - 1; over() > 0 && k > 0; k--)
    matches[k]!.minutes = Math.max(5, matches[k]!.minutes - over());
  const allocation =
    mode === 'cap'
      ? matches.map((_, k) => ({ focus: k ? 0 : 1, production: k ? 0 : 1, hype: k ? 0 : 1 }))
      : card.allocation;
  return { ...rest, matches, ...(segments.length ? { segments } : {}), ...(allocation ? { allocation } : {}) };
}
function submit(p: Path | 'duplicate', cards: WeekCards): WeekCards {
  if (p === 'cap') return { ...cards, big: edit(cards.big!, p) };
  if (p === 'shadow') return { ...cards, loop: edit(cards.loop, p), big: edit(cards.big!, p) };
  return { ...cards, loop: edit(cards.loop, p === 'edit' ? 'after' : p) };
}
function sessions(mode: Path | 'duplicate', step: typeof stepWeek, from: World) {
  const path = mode === 'duplicate' ? 'duet' : mode,
    frames: Frame[] = [];
  let before = from;
  while (before.week < plans[path].end) {
    const week = before.week + 1,
      choices: Frame['choices'] = [],
      attempts: Frame['attempts'] = [];
    let answers: WeekAnswers = {},
      calls = 0;
    function call(a: WeekAnswers) {
      check(++calls < 60, 'session limit');
      return step(before, C, a);
    }
    for (;;) {
      const r = call(answers);
      if (r.kind === 'done') {
        frames.push({ path, week, before, answers, calls, choices, attempts, result: r.result });
        before = r.result.world;
        break;
      }
      check(r.kind === 'decision', path + '/' + week + ' ' + ('message' in r ? r.message : 'error'));
      const d = r.decision,
        at = calls;
      const change = d.kind === 'cards' && week === plans[path].week && path !== 'booker' && path !== 'short';
      if (change && mode === 'edit') {
        for (const option of ['badAnchor', 'badSpeaker', 'single'] as const) {
          const trial = { ...answers, cards: { ...d.proposal, loop: edit(d.proposal.loop, option) } };
          const answer = call(trial);
          same(answer.kind, option === 'single' ? 'done' : 'invalid', 'trial status');
          attempts.push({ call: calls, answers: trial, answer });
        }
      }
      answers = change ? { ...answers, cards: submit(mode, d.proposal) } : takeProposal(answers, d);
      choices.push({
        key: d.key,
        kind: d.kind,
        call: at,
        issue: recordView(d),
        after: answers,
        method: change ? 'script' : 'proposal',
      });
    }
  }
  return frames;
}
export function play(path: Path, step: typeof stepWeek = stepWeek, from: World = opening(path)) {
  const frames = sessions(path, step, from);
  for (const f of frames) {
    assertUnique(f.answers.cards!);
    assertUnique(f.result.summary.cards);
  }
  return frames;
}
// Negative diagnostic only. Never admit the ambiguous native result.
export function collision() {
  return sessions('duplicate', stepWeek, opening('duet'))[0]!.result;
}
