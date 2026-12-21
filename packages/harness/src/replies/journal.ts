import { referenceVersion } from '../history-trial/baseline';
import { createHash } from 'node:crypto';

import type { RefusalResponse, TickResult, WeekAnswers } from '@payoff/engine';
import { check, equal, sameOffer, prepare, type Grade, type Mode, type Opening } from './reference';
export const modes = ['manual', 'delegate', 'ahead', 'pause'] as const;
export const grades = [49, 51] as const;
const options: RefusalResponse[] = ['pay', 'change_finish', 'threaten', 'call_bluff'];
export function digest(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}
export function version(id: string, p: Opening, manual = true) {
  const terms = {
    ...p.terms,
    currency: 'USD',
    options: [...options],
    week: p.world.week + 1,
    host: p.world.promotion!.id,
    difficulty: 'standard',
    rules: referenceVersion,
    advice: manual ? p.advice : null,
    booking: p.answers.cards!.loop.matches.at(-1)!,
  };
  const context = {
    situation: p.decision.situation,
    proposal: p.decision.proposal,
    policy: p.world.promotion!.staff.owner.archetype,
  };
  return { id: id + '/v1', key: p.decision.key, terms, context, visible: digest(terms), trusted: digest(context) };
}
type Version = ReturnType<typeof version>;
export function revalidate(a: Version, b: Version, mode: Mode) {
  if (a.id !== b.id || !sameOffer(a, b)) return 'reissue';
  return mode === 'manual' ? 'carry' : 'recheck-policy';
}
// A design comparison only. This function receives no true willingness or
// live policy proposal and is never used to answer the native simulation.
export function referenceRule({ reliability }: Pick<Version['terms'], 'reliability'>) {
  return reliability === 'reliable' ? 'call_bluff' : 'threaten';
}
type Button = { id: string; label: string; enabled: boolean; recommended: boolean };
export type Copy = { html: string; text: string; buttons: Button[]; target: string | null; pause: boolean | null };
type Issue = { id: string; at: number; version: string; recipient: string; copy: Copy };
export type Confirmation = {
  issue: string;
  at: number;
  recipient: string;
  version: string;
  visible: string;
  buttons: Button[];
};
export type Input = {
  trace: Record<string, unknown>[];
  click: { issue: string; button: string; trusted: boolean };
  answers: WeekAnswers;
  stop: string | null;
};
export type Ready = {
  html: string;
  visible: string;
  label: string;
  rows: { key: string; what: string; detail: string; mine: boolean }[];
};
export type Session = {
  id: string;
  grade: Grade;
  mode: Mode;
  opening: Opening;
  offer: Version;
  issues: Issue[];
  confirm: Confirmation | null;
  input: Input | null;
  binding: ReturnType<typeof bind> | null;
  ready: Ready | null;
  carry: { from: string; issue: string; version: string; trusted: string; restored: string } | null;
  result: TickResult | null;
};
export function makeCase(mode: Mode, grade: Grade): Session {
  const source = prepare(grade),
    opening = { ...source, advice: mode === 'manual' ? source.advice : null },
    id = mode + '-' + grade;
  return {
    id,
    mode,
    grade,
    opening,
    offer: version(id, opening, mode === 'manual'),
    issues: [],
    confirm: null,
    input: null,
    binding: null,
    ready: null,
    carry: null,
    result: null,
  };
}
export function issue(x: Session, copy: Copy, at: 2 | 4): Issue {
  return { id: x.id + (at === 2 ? '/A' : '/B'), at, recipient: 'Player', version: x.offer.id, copy };
}
export function bind(x: Session) {
  const { id, mode, input, confirm, issues, offer } = x;
  check(confirm && input, 'no confirmed click');
  const manual = mode === 'manual',
    key = offer.key;
  equal(issues.length, manual ? 2 : 1, 'issue inventory');
  for (const [i, r] of issues.entries()) equal(r, issue(x, r.copy, i ? 4 : 2), 'issue owner or version');
  const source = issues.find((r) => r.id === input.click.issue);
  check(source && input.click.trusted, 'explicit reply required');
  equal(
    [confirm.recipient, confirm.issue, confirm.version, confirm.at],
    ['Player', source.id, source.version, 3],
    'confirmation binding',
  );
  check(source.at < confirm.at && confirm.visible.length > 0, 'issue order');
  equal(confirm.buttons, source.copy.buttons, 'actual controls');
  const button = confirm.buttons.find((b) => b.id === input.click.button);
  check(button?.enabled, 'enabled input');
  const actor = x.opening.world.promotion!.staff.owner;
  const response = input.answers.refusals?.[key];
  const policy = { site: 'wh06:policy', key, proposal: x.opening.decision.proposal };
  const handoff = manual
    ? null
    : {
        id: id + '/handoff',
        inReplyTo: source.id,
        from: 'Player',
        to: actor.id,
        policy: 'old_schooler',
        rules: referenceVersion,
        scope: mode === 'delegate' ? 'rest-of-week' : 'until-week-24',
        pause: mode === 'pause',
        button: button.id,
      };
  if (manual) {
    check(x.opening.advice, 'no booker advice in reference fixture');
    equal(
      confirm.buttons.map((b) => b.id),
      options.map((s) => 'refusal-' + s),
      'option order',
    );
    equal(
      confirm.buttons.filter((b) => b.recommended).map((b) => b.id),
      ['refusal-' + x.opening.advice.suggests],
      'visible advice',
    );
    equal(input.trace, [{ site: 'wh06:manual', key }], 'manual method');
    equal(button.id, 'refusal-' + response, 'actual choice');
  } else {
    const delegate = mode === 'delegate';
    equal(button.id, delegate ? 'accept-rest' : 'play-go', 'handoff click');
    equal([source.copy.target, source.copy.pause], delegate ? [null, null] : ['24', mode === 'pause'], 'handoff scope');
    const start = delegate
      ? { site: 'wh06:delegate', run: false }
      : { site: 'wh06:ahead', target: 24, pause: mode === 'pause' };
    equal(input.trace, mode === 'pause' ? [start] : [start, policy], 'office action');
    check(!confirm.buttons.some((b) => b.id.startsWith('refusal-') || b.recommended), 'unshown choices');
    if (mode === 'pause') {
      check(input.stop?.startsWith('Paused in Week 23') && !response, 'no policy on pause');
      equal(input.answers, x.opening.answers, 'paused answers');
      return { handoff, submission: null };
    }
    equal(response, policy.proposal, 'real policy proposal');
  }
  check(response && input.stop === null, 'submission required');
  equal(input.answers, { ...x.opening.answers, refusals: { [key]: response } }, 'submitted answers');
  return {
    handoff,
    submission: {
      id: id + '/reply',
      version: offer.id,
      method: mode,
      controller: manual ? 'Player' : mode === 'delegate' ? 'Office' : 'System',
      actor: actor.id,
      authority: handoff?.id ?? null,
      response,
      inReplyTo: manual ? source.id : null,
      acceptedAdvice: false,
    },
  };
}
export function carry(x: Session, p: Opening) {
  const b = bind(x).submission;
  check(b?.inReplyTo && x.mode === 'manual', 'no inherited reply');
  const v = version(x.id, p);
  equal(revalidate(x.offer, v, x.mode), 'carry', 'changed context');
  return { from: b.id, issue: b.inReplyTo, version: v.id, trusted: v.trusted, restored: x.id + '/resumed' };
}
export function project(x: Session) {
  const sub = x.binding?.submission;
  if (!sub || !x.result) return null;
  const src = x.issues.find((i) => i.id === sub.inReplyTo);
  check(!sub.inReplyTo || (src && x.confirm?.issue === src.id), 'unknown reply context');
  return {
    controller: sub.controller,
    method: sub.method,
    response: sub.response,
    visibility: src ? 'confirmed' : 'unshown',
    options: options.map((r) => ({
      choice: r,
      displayed: !!src,
      recommended: src?.copy.buttons.some((b) => b.id === 'refusal-' + r && b.recommended) ?? false,
    })),
  };
}
