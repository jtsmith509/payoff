import { it, expect } from 'vitest';
import {
  makeCase,
  bind,
  project,
  version,
  revalidate,
  referenceRule,
  type Copy,
  type Session,
} from '../../src/replies/journal';
import { prepare } from '../../src/replies/reference';
function manual(): Session {
  const h = makeCase('manual', 49);
  const copy: Copy = {
    html: 'copy',
    text: 'text',
    target: null,
    pause: null,
    buttons: ['pay', 'change_finish', 'threaten', 'call_bluff'].map((id) => ({
      id: 'refusal-' + id,
      label: id,
      enabled: true,
      recommended: id === 'threaten',
    })),
  };
  h.issues = ['A', 'B'].map((k, i) => ({
    id: h.id + '/' + k,
    version: h.offer.id,
    recipient: 'Player',
    copy,
    at: i ? 4 : 2,
  }));
  h.confirm = {
    issue: h.id + '/A',
    version: h.offer.id,
    recipient: 'Player',
    at: 3,
    visible: 'text',
    buttons: copy.buttons,
  };
  h.input = {
    click: { issue: h.id + '/A', button: 'refusal-threaten', trusted: true },
    trace: [{ site: 'wh06:manual', key: h.opening.decision.key }],
    stop: null,
    answers: { ...h.opening.answers, refusals: { [h.opening.decision.key]: 'threaten' } },
  };
  return h;
}
it('binds the actual issue only and distinguishes choice, recommendation, controller and use', () => {
  const x = manual(),
    b = bind(x);
  expect(x.offer.terms.rules).toBe(255);
  expect(b.submission).toMatchObject({
    controller: 'Player',
    method: 'manual',
    inReplyTo: x.id + '/A',
    response: 'threaten',
    acceptedAdvice: false,
  });
  expect(project(x)).toBeNull();
  expect(b.handoff).toBeNull();
});
it('will not guess from a later issue, a matching answer, a hidden proposal, another recipient or another version', () => {
  for (const edit of [
    (x: Session) => {
      x.confirm = null;
    },
    (x: Session) => {
      x.confirm!.issue = x.id + '/B';
    },
    (x: Session) => {
      x.issues[0]!.recipient = 'Other';
    },
    (x: Session) => {
      x.input!.click.issue = x.id + '/B';
    },
    (x: Session) => {
      x.input!.click.issue = '';
    },
    (x: Session) => {
      x.issues[0]!.version = 'older';
    },
    (x: Session) => {
      x.input!.trace = [];
    },
    (x: Session) => {
      x.input!.click.trusted = false;
    },
    (x: Session) => {
      x.input!.click.button = 'refusal-pay';
    },
    (x: Session) => {
      x.issues[0]!.copy.buttons[2]!.enabled = false;
    },
    (x: Session) => {
      x.confirm!.at = 1;
    },
    (x: Session) => {
      x.issues[1]!.id = x.issues[0]!.id;
    },
  ]) {
    const x = manual();
    edit(x);
    expect(() => bind(x)).toThrow(/WH06 rejected/);
  }
});
it('separates a private recheck from changed authorization and keeps unknown context unknown', () => {
  const x = manual(),
    p = prepare(51),
    a = x.offer,
    b = version(x.id, p);
  expect(a.visible).toEqual(b.visible);
  expect(a.trusted).not.toBe(b.trusted);
  expect(revalidate(a, b, 'manual')).toBe('carry');
  expect(revalidate(a, b, 'delegate')).toBe('recheck-policy');
  for (const delta of [
    { opponentId: 'W02' },
    { finish: 'dirty' },
    { payoffCost: 15001 },
    { currency: 'CAD' },
    { reliability: 'trouble' },
  ]) {
    expect(revalidate(a, { ...b, terms: { ...b.terms, ...delta } } as typeof b, 'manual')).toBe('reissue');
  }
  expect([referenceRule(a.terms), referenceRule(b.terms)]).toEqual(['threaten', 'threaten']);
  expect(project(makeCase('delegate', 49))).toBeNull();
});
it('never attaches unissued booker advice to a policy choice', () => {
  const automatic = makeCase('delegate', 51);
  expect(automatic.opening.advice).toBeNull();
  expect(automatic.offer.terms.advice).toBeNull();
});
