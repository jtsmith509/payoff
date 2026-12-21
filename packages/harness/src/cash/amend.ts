import { createHash } from 'node:crypto';
import { verify } from './audit';
import type { Trial } from './capture';
import { check, equal } from './observe';

// These are hypothetical obligation books, isolated from every native result.
// The second-only trial supplies a verified single debit and two distinct cases.
// Version 247 creates no outstanding obligation A in that trial.
export const routes = ['link', 'cleared', 'blocked', 'reverse'] as const;
export type Route = (typeof routes)[number];
type Account = 'A' | 'B';
type State = { A: 'open' | 'cleared'; B: 'open' | 'cleared'; cash: number; boundary: number };
type Seal = {
  key: string;
  claim: Account;
  state: State;
  scope: 'isolated' | 'unverified';
  payment: string;
  amount: number;
  earlierDecision: string;
};
type Step = { n: number; id: string; kind: string; proof: string; [field: string]: unknown };
export type History = { route: Route; seal: Seal; steps: Step[] };
const rule = 'wh05-integrity-v1',
  authority = 'study-integrity',
  controller = 'simulated-controller';
function digest(x: unknown) {
  return createHash('sha256').update(JSON.stringify(x)).digest('hex');
}
function evidence(t: Trial) {
  check(t.name === 'second', 'single payment source');
  verify(t);
  const [a, b] = t.trace.actions,
    charge = t.trace.admissions[0]!,
    receipt = t.trace.discharges[0]!;
  const movement = t.trace.movements.find((m) => m.id === receipt.posting)!;
  equal(
    [a?.outcome, b?.outcome, a?.incident, b?.incident, charge.action, charge.amount, t.trace.admissions.length],
    ['declined', 'restitution', 'W21-Sat/C21-B-2', 'W21-Sat/C21-B-3', b?.id, -137154, 1],
    'proof scope',
  );
  return {
    proof: digest([a, b, charge, receipt, movement]),
    movement,
    charge,
    receipt,
    A: a!.incident!,
    B: b!.incident!,
  };
}
type Evidence = ReturnType<typeof evidence>;
function original(route: Route, e: Evidence): Seal {
  const wrong = route === 'cleared' || route === 'blocked';
  return {
    key: 'control/' + route + '/posting/1',
    claim: route === 'reverse' ? 'B' : 'A',
    payment: e.movement.id,
    amount: e.charge.amount,
    scope: route === 'blocked' ? 'unverified' : 'isolated',
    state: { A: wrong ? 'cleared' : 'open', B: wrong ? 'open' : 'cleared', cash: e.movement.after, boundary: 1 },
    earlierDecision: route === 'reverse' ? 'recorded B' : 'recorded A',
  };
}
function instructions(route: Route, e: Evidence, seal: Seal) {
  const base = { rule, authority, proof: e.proof, target: seal.key };
  const find = {
    ...base,
    n: 11,
    id: route + '/finding',
    kind: 'finding',
    cases: [e.A, e.B],
    payment: e.receipt.posting,
    charge: e.charge.id,
    sourceUse: e.charge.use,
    discharge: e.receipt.seq,
    scope: seal.scope,
    reason: route === 'reverse' ? 'controlled refund request' : 'original token belongs to B',
  };
  const change = {
    ...base,
    path: 'posting.obligation',
    from: 'A',
    to: 'B',
    prior: null,
    replacement: route + '/v2',
    reason: 'discharge evidence',
  };
  const confirm = {
    ...base,
    n: 12,
    id: route + '/consent',
    kind: 'confirm',
    actor: controller,
    operation: route === 'reverse' ? 'reverse' : 'compensate',
    backup: digest(seal),
    boundary: seal.state.boundary,
    amount: route === 'reverse' ? -seal.amount : 0,
  };
  const advance = { ...base, n: 13, id: route + '/boundary2', confirmation: confirm.id, before: seal.state };
  const fix = {
    ...change,
    ...advance,
    kind: 'compensate',
    after: { ...seal.state, A: 'open', B: 'cleared', boundary: 2 },
  };
  const reverse = {
    ...advance,
    kind: 'reverse',
    reverses: seal.key,
    posting: route + '/posting/2',
    seq: 2,
    currency: e.movement.currency,
    host: e.movement.host,
    account: e.charge.account,
    town: e.charge.town,
    amount: -seal.amount,
    after: { ...seal.state, B: 'open', boundary: 2, cash: seal.state.cash - seal.amount },
  };
  const amend = { ...change, n: 12, id: route + '/correction', kind: 'link' };
  const contain = {
    ...base,
    n: 12,
    id: route + '/hold',
    kind: 'contain',
    reason: 'dependent consequences cannot be isolated',
  };
  return { find, amend, confirm, fix, reverse, contain };
}
export function histories(t: Trial): Record<Route, History> {
  const e = evidence(t);
  function make(route: Route): History {
    const seal = original(route, e),
      s = instructions(route, e, seal);
    const steps =
      route === 'blocked'
        ? [s.find, s.contain]
        : route === 'link'
          ? [s.find, s.amend]
          : [s.find, s.confirm, route === 'reverse' ? s.reverse : s.fix];
    return { route, seal, steps };
  }
  return { link: make('link'), cleared: make('cleared'), blocked: make('blocked'), reverse: make('reverse') };
}
// No expression of a correction can override an unverified consequence.
// The sealed claim is immutable. Its effective interpretation is a separate read.
export function readAt(t: Trial, h: History, cutoff: number) {
  check(Number.isInteger(cutoff) && cutoff >= 10 && cutoff <= 13 && routes.includes(h.route), 'history cutoff');
  const { route, seal } = h,
    e = evidence(t);
  equal(seal, original(route, e), 'original evidence');
  const s = instructions(route, e, seal);
  let link: Account | null = seal.claim,
    status = 'sealed',
    state = structuredClone(seal.state),
    count = 1,
    net = seal.amount;
  const steps = h.steps.filter((x) => x.n <= cutoff);
  const exact = seal.scope === 'isolated';
  const last = route === 'link' || route === 'blocked' ? 12 : 13;
  equal(steps.length, Math.min(cutoff, last) - 10, 'missing or extra actions');
  for (const [i, step] of steps.entries()) {
    equal(
      [step.n, step.proof, step.target, step.rule, step.authority],
      [11 + i, e.proof, seal.key, rule, authority],
      'authority, time and proof',
    );
    switch (step.kind) {
      case 'finding':
        equal(step, s.find, 'target and evidence');
        status = 'investigating';
        break;
      case 'contain':
        check(status === 'investigating' && !exact, 'containment');
        equal(step, s.contain, 'unverified effects');
        link = null;
        status = 'contained';
        break;
      case 'link':
        check(
          status === 'investigating' && exact && link === 'A' && state.A === 'open' && state.B === 'cleared',
          'state would change',
        );
        equal(step, s.amend, 'prior field version');
        link = 'B';
        status = 'corrected';
        break;
      case 'confirm':
        check(
          status === 'investigating' && exact && ((link === 'A' && state.A === 'cleared') || link === 'B'),
          'authority required',
        );
        equal(step, s.confirm, 'scoped recovery confirmation');
        status = 'confirmed';
        break;
      case 'compensate':
        check(
          status === 'confirmed' && exact && link === 'A' && state.A === 'cleared' && state.B === 'open',
          'wrong obligation',
        );
        equal(step, s.fix, 'compensation boundary');
        state = { ...state, A: 'open', B: 'cleared', boundary: state.boundary + 1 };
        link = 'B';
        status = 'compensated';
        break;
      case 'reverse':
        check(status === 'confirmed' && exact && link === 'B' && state.B === 'cleared' && count === 1, 'reversal');
        equal(step, s.reverse, 'opposite posting');
        state = { ...state, B: 'open', cash: state.cash - seal.amount, boundary: state.boundary + 1 };
        net -= seal.amount;
        count++;
        status = 'reversed';
        break;
      default:
        check(false, 'unsupported recovery');
    }
  }
  equal(state.cash, e.movement.before + net, 'reconciled controlled balance');
  return { route, cutoff, status, recorded: seal.claim, link, count, net, state };
}
