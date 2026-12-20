import { loadPinnedConstants } from '@payoff/constants';
import { stepWeek, takeProposal, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { PROMOTION } from '../../../web/src/scenarios';
import { settings } from '../history-trial/reference';
import { check, equal, forCase, hosts, cases, type Assignment, type Case } from './schedule';
import { Probe, observe, type Game } from './instrument';
import { Journal, submit, type Version } from './booking';

const native = { stepWeek, takeProposal };
export const options = { ...settings, moves: true };
function prefix() {
  const sources = new Map<string, World>();
  for (const host of ['A', 'B'] as const) {
    const c = loadPinnedConstants();
    let { world } = PROMOTION.start(hosts[host].seed, c, undefined, options);
    while (world.week <= (host === 'A' ? 50 : 3)) {
      if (world.week === 3 || world.week === 50) sources.set(host + (world.week + 1), world);
      if (world.week === (host === 'A' ? 50 : 3)) break;
      let answers: WeekAnswers = {};
      for (;;) {
        const s = stepWeek(world, c, answers);
        if (s.kind === 'done') {
          world = s.result.world;
          break;
        }
        check(s.kind === 'decision', 'unqualified prefix');
        answers = takeProposal(answers, s.decision);
      }
    }
  }
  return sources;
}
function prepare(game: Game, world: World, plan: Case, book?: Journal) {
  const c = loadPinnedConstants();
  const first = game.stepWeek(world, c, {});
  check(first.kind === 'decision' && first.decision.kind === 'owner', 'owner offer');
  const owner = game.takeProposal({}, first.decision);
  const next = game.stepWeek(world, c, owner);
  check(next.kind === 'decision' && next.decision.kind === 'cards', 'card offer');
  const d = next.decision;
  check(d.view.pairs instanceof Map, 'booker pairs');
  const offer = structuredClone({ ...d, view: { ...d.view, pairs: [...d.view.pairs] } });
  const answers = game.takeProposal(owner, d);
  const cards = submit(d.proposal, plan.branch, book);
  return {
    ownerOffer: first.decision,
    owner,
    offer,
    method: plan.branch === 'main' ? 'takeProposal' : 'studyEdit',
    answers: { ...answers, cards },
  };
}
export type Working = { plan: Case; opening: World; decisions: ReturnType<typeof prepare>; versions: Version[] };
export type Run = Working & { settled: TickResult; trace: ReturnType<Probe['finish']> };
type Persist = { approved: (draft: Working) => Promise<void>; settled: (run: Run) => Promise<void> };
function settle(game: Game, w: World, d: ReturnType<typeof prepare>) {
  const r = game.stepWeek(w, loadPinnedConstants(), d.answers);
  check(r.kind === 'done', 'unqualified settlement ' + r.kind + ('message' in r ? ' ' + r.message.slice(0, 92) : ''));
  return r.result;
}
export async function capture(rows: Assignment[], persist?: Persist) {
  // The ordinary source runs complete before the instrumented module exists.
  const source = prefix();
  const controls = cases.map((plan) => {
    const w = source.get(plan.host + plan.week)!;
    const decisions = prepare(native, w, plan);
    return { decisions, result: settle(native, w, decisions) };
  });
  const fresh = prefix();
  equal(fresh, source, 'opening worlds');
  const game = await observe();
  const runs: Run[] = [];
  for (const [i, plan] of cases.entries()) {
    const w = fresh.get(plan.host + plan.week)!;
    const opening = structuredClone(w);
    const book = new Journal(forCase(rows, plan), w);
    const decisions = prepare(game, w, plan, book);
    equal(decisions, controls[i]!.decisions, 'offers, pair order and submitted answers');
    await persist?.approved(structuredClone({ plan, opening, decisions, versions: book.versions }));
    const probe = new Probe(plan, book);
    game.attach?.(probe);
    let settled: TickResult;
    try {
      settled = settle(game, w, decisions);
    } finally {
      game.attach?.(null);
    }
    equal(w, opening, 'opening mutation');
    equal(settled.world.rng, controls[i]!.result.world.rng, 'streams');
    equal(settled, controls[i]!.result, 'all events, facts, ledger, summary and world');
    const run = { plan, opening, decisions, versions: book.versions, settled, trace: probe.finish() };
    await persist?.settled(run);
    runs.push(run);
  }
  return runs;
}
