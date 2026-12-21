import { isDeepStrictEqual } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  stepWeek,
  takeProposal,
  bookerRefusalAdvice,
  type Decision,
  type WeekAnswers,
  type World,
} from '@payoff/engine';
import {
  C,
  fixtureWorld,
  WRESTLERS,
  PROMOTION as fixture,
  card,
  WEEK23_ROWS,
} from '../../../engine/test/fixtures/territory';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
export { C };
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error('WH06 rejected · ' + message);
}
export function equal(a: unknown, b: unknown, message: string) {
  check(isDeepStrictEqual(a, b), message);
}
export type Grade = 49 | 51;
export type Mode = 'manual' | 'delegate' | 'ahead' | 'pause';
type Refusal = Extract<Decision, { kind: 'refusal' }>;
function offer(world: World, c: typeof C, answers: WeekAnswers): Refusal {
  const s = stepWeek(world, c, answers);
  check(s.kind === 'decision' && s.decision.kind === 'refusal', 'refusal required');
  return s.decision;
}
// Both worlds use the same controlled input except W08's willingness.
export function prepare(grade: Grade) {
  const world = fixtureWorld({
    seed: 1950,
    promotion: { staff: { ...fixture.staff, owner: { ...fixture.staff.owner, archetype: 'old_schooler' } } },
    wrestlers: WRESTLERS.map((w) => (w.id === 'W08' ? { ...w, doBusiness: grade, refusalPrecedent: 15 } : w)),
  });
  const first = stepWeek(world, C, {});
  check(first.kind === 'decision' && first.decision.kind === 'owner', 'office');
  const office = takeProposal({}, first.decision);
  const next = stepWeek(world, C, office);
  check(next.kind === 'decision' && next.decision.kind === 'cards', 'booking');
  const answers: WeekAnswers = {
    ...office,
    cards: { ...next.decision.proposal, loop: card('C23-L', 'loop', WEEK23_ROWS) },
  };
  const decision = offer(world, C, answers);
  const { doBusiness, ...terms } = decision.situation;
  equal(doBusiness, grade, 'private input');
  return { world, answers, decision, terms, advice: bookerRefusalAdvice(decision.situation, C) };
}
export type Opening = Omit<ReturnType<typeof prepare>, 'advice'> & {
  advice: ReturnType<typeof bookerRefusalAdvice> | null;
};
export function sameOffer(a: { key: string; terms: unknown }, b: { key: string; terms: unknown }) {
  return a.key === b.key && isDeepStrictEqual(a.terms, b.terms);
}
export function native(p: Opening, mode: Exclude<Mode, 'pause'>) {
  const response = mode === 'manual' ? 'threaten' : p.decision.proposal;
  const answers = { ...p.answers, refusals: { [p.decision.key]: response } };
  const s = stepWeek(p.world, C, answers);
  check(s.kind === 'done', 'settlement required');
  const events = s.result.events.filter((e) => e.type === 'refusal');
  check(events.length === 1 && events[0]!.payload.response === response, 'one result');
  return { response, answers, result: s.result, event: events[0]! };
}
// Separate stale-reply probe with the real pinned Promotion scenario. Never
// put this diagnostic week into the accepted WH06 inventory.
export function shadowEdit() {
  const c = loadPinnedConstants();
  let { world } = PROMOTION.start(19688, c, undefined, settings);
  let a: WeekAnswers = {};
  for (;;) {
    const s = stepWeek(world, c, a);
    if (s.kind === 'done') {
      check(s.result.world.week < 21, 'Shadow missing');
      world = s.result.world;
      a = {};
      continue;
    }
    check(s.kind === 'decision', 'Shadow input');
    if (world.week === 20 && s.decision.kind === 'refusal') break;
    a = takeProposal(a, s.decision);
  }
  const before = offer(world, c, a);
  const big = a.cards!.big!;
  const matches = big.matches.map((m, i) =>
    i === 0
      ? { ...m, wrestlers: ['C0031', 'C0034'] as const, plannedWinner: 'C0031', finish: 'dirty' as const }
      : i === 1
        ? { ...m, wrestlers: ['C0017', 'C0015'] as const, plannedWinner: 'C0015' }
        : m,
  );
  const revised = { ...a, cards: { ...a.cards!, big: { ...big, matches } } };
  const after = offer(world, c, revised);
  const retained = stepWeek(world, c, { ...revised, refusals: { [before.key]: 'pay' } });
  check(retained.kind === 'done', 'retained native answer');
  const debits = retained.result.ledger.filter((l) => l.account === 'refusal_payoff');
  check(
    debits.length === 1 && before.key === after.key && before.situation.opponentId !== after.situation.opponentId,
    'changed terms',
  );
  function scope(d: Refusal) {
    const { doBusiness, ...terms } = d.situation;
    check(Number.isFinite(doBusiness), 'protected willingness');
    return { key: d.key, terms: { ...terms, currency: 'USD' } };
  }
  const disposition = sameOffer(scope(before), scope(after)) ? 'eligible' : 'requires-new-reply';
  check(disposition === 'requires-new-reply', 'stale answer cannot carry');
  return { before, after, debit: debits[0]!, disposition };
}
