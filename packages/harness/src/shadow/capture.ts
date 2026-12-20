import { isDeepStrictEqual } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  stepWeek,
  takeProposal,
  type InboxItem,
  type Decision,
  type TickResult,
  type WeekAnswers,
} from '@payoff/engine';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { Attempt, compileSession, TokenBook, type Session, type Sources } from './producer';

export const seed = 19688;
export const worldKey = 'promotion-19688/shadow-study';
export function requireEvidence(ok: unknown, what: string): asserts ok {
  if (!ok) throw Error('Unqualified Shadow record · ' + what);
}
export function equal(a: unknown, b: unknown, where: string) {
  requireEvidence(isDeepStrictEqual(a, b), where);
}
function start() {
  const constants = loadPinnedConstants();
  return { constants, world: PROMOTION.start(seed, constants, undefined, settings).world };
}
type Original = { offers: Decision[]; submitted: WeekAnswers[]; result: TickResult };
// Finish an independent reference career before attaching any observation.
// The native game is the oracle even when trial recording fails.
function control() {
  const initial = start();
  let w = initial.world;
  const weeks: Original[] = [];
  for (let week = 1; week <= 26; week++) {
    let a: WeekAnswers = {};
    const offers: Decision[] = [],
      submitted: WeekAnswers[] = [];
    for (;;) {
      const s = stepWeek(w, initial.constants, a);
      if (s.kind === 'done') {
        weeks.push({ offers, submitted, result: s.result });
        w = s.result.world;
        break;
      }
      requireEvidence(s.kind === 'decision' && offers.length < 50, 'reference step ' + week);
      offers.push(s.decision);
      a = takeProposal(a, s.decision);
      submitted.push(a);
    }
  }
  return { opening: initial.world, weeks };
}

export type Action = {
  id: string;
  kind: Decision['kind'];
  key: string;
  offer: Decision;
  method: 'takeProposal';
  answer: Decision['proposal'];
  actor: string;
  policy: string;
  policyAtIssue: Sources['ownerPolicy'] | Sources['refusalPolicy'] | null;
  controller: 'study';
  status: 'accepted';
  render: 'unobserved';
  issuedAttempt: number;
  appliedAttempt: number;
};
export type RecordedWeek = TickResult & {
  week: number;
  routes: InboxItem[];
  attempts: number;
  actions: Action[];
  answers: WeekAnswers;
  opening: number;
  closing: number;
  rngStreams: number;
  state: null | {
    deal: string | null;
    status: string;
    remaining: number;
    appearances: number;
    doBusiness: number;
    promoterLoyalty: number;
  };
  sources: Partial<Sources>;
  sourceOrder: string[];
};
function record(expected: ReturnType<typeof control>, session: Session) {
  const { world: opening, constants } = start();
  equal(opening, expected.opening, 'opening');
  let keys = new TokenBook();
  const weeks: RecordedWeek[] = [];
  let world = opening;
  for (const oracle of expected.weeks) {
    const week = world.week + 1;
    const replies = new Map<string, string>();
    const actions: Action[] = [];
    let answers: WeekAnswers = {};
    for (let attempt = 1; ; attempt++) {
      const probe = new Attempt(week, keys.fork(), replies);
      session.attach(probe);
      const s = session.stepWeek(world, constants, answers);
      session.attach(null);
      requireEvidence(s.kind === 'decision' || s.kind === 'done', 'trial step ' + week + '/' + attempt + ' ' + s.kind);
      if (s.kind === 'decision') {
        const d = s.decision;
        const reference = oracle.offers[attempt - 1];
        equal(d, reference, 'offer ' + week + '/' + attempt);
        if (d.kind === 'cards' && reference?.kind === 'cards')
          equal([...d.view.pairs], [...reference.view.pairs], 'offer order ' + week);
        const id = 'w' + week + '/reply/' + attempt;
        requireEvidence(!replies.has(d.key), 'unexpected revised offer');
        // Capture the issuance and invocation here. Identical output alone can
        // never establish whether a player clicked, delegated or saw the offer.
        const offer = structuredClone(d);
        answers = session.takeProposal(answers, d);
        equal(answers, oracle.submitted[attempt - 1], 'answers ' + week + '/' + attempt);
        if (d.kind === 'cards')
          for (const card of [answers.cards!.loop, answers.cards!.big]) {
            if (!card) continue;
            keys.bind(card, 'document');
            for (const m of card.matches) {
              keys.bind(m, 'booking');
              keys.bind(m, 'slot');
            }
          }
        replies.set(d.key, id);
        const staff = world.promotion!.staff;
        const booker = d.kind === 'cards' || d.kind === 'broadcast';
        actions.push({
          id,
          actor: booker ? staff.booker.id : staff.owner.id,
          policy: booker ? 'booker' : staff.owner.archetype,
          policyAtIssue: structuredClone(
            d.kind === 'refusal'
              ? (probe.data.refusalPolicy ?? null)
              : d.kind === 'recovery'
                ? (probe.data.ownerPolicy ?? null)
                : null,
          ),
          controller: 'study',
          status: 'accepted',
          kind: d.kind,
          key: d.key,
          offer,
          answer: structuredClone(d.proposal),
          method: 'takeProposal',
          render: 'unobserved',
          issuedAttempt: attempt,
          appliedAttempt: attempt + 1,
        });
        // No events, case tokens or charges from this tentative replay are published.
        continue;
      }
      equal(actions.length, oracle.offers.length, 'decision count ' + week);
      const r = s.result;
      for (const name of ['events', 'facts', 'ledger', 'summary', 'world'] as const)
        equal(r[name], oracle.result[name], name + ' ' + week);
      equal(r.world.rng, oracle.result.world.rng, 'stream positions ' + week);
      const begin = world.promotion!.cash,
        close = r.world.promotion!.cash;
      equal(begin + r.ledger.reduce((sum, x) => sum + x.amount, 0), close, 'cash ' + week);
      const x = r.world.wrestlers.C0034;
      requireEvidence(probe.routes, 'routing ' + week);
      weeks.push({
        ...r,
        routes: probe.routes,
        week,
        actions,
        attempts: attempt,
        answers,
        opening: begin,
        closing: close,
        rngStreams: Object.keys(r.world.rng).length,
        state: x
          ? {
              deal: x.deal?.key ?? null,
              status: x.status,
              remaining: x.suspendedWeeksLeft,
              appearances: r.summary.appearances.C0034 ?? 0,
              doBusiness: x.doBusiness,
              promoterLoyalty: x.promoterLoyalty,
            }
          : null,
        sources: probe.data,
        sourceOrder: Object.keys(probe.data),
      });
      keys = probe.keys;
      world = r.world;
      break;
    }
  }
  return { opening, weeks };
}
export async function runShadow() {
  const expected = control();
  const session = await compileSession();
  try {
    return record(expected, session);
  } finally {
    session.attach(null);
  }
}
export type ShadowRun = Awaited<ReturnType<typeof runShadow>>;
