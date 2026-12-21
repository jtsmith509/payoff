import {
  RngStream,
  seedKeyedStream,
  payrollOf,
  marketOf,
  worthOf,
  dealFor,
  nextSigning,
  renewalRoom,
  counterChance,
  counterGap,
  counterPoints,
  counterProblem,
  offerablePoints,
  traitValue,
  gatePayoff,
  shortfall,
  isShort,
  underpayPull,
  departureProbability,
  jumpedForMoney,
  jumpOffice,
  routeFacts,
  discloseFacts,
  type Deal,
  type WeekAnswers,
  type Decision,
} from '@payoff/engine';
import { C, check, same, play, ranges, type Frame, type Path } from './scenarios';
import type { Observed, Trace, Round, Attempt } from './observe';

// The last talent draws in these weeks are the off-map departure tests. Count
// words from the independent opening to the final stream position, then replay
// just this suffix. Arrivals can take a variable number of words before it.
function departureDraws(f: Frame, count: number) {
  const start = f.before.rng.talent,
    end = f.result.world.rng.talent;
  const probe = new RngStream(start);
  while (probe.snapshot().some((v, i) => v !== end[i])) {
    check(probe.draws < 100000, 'unrecognized talent stream');
    probe.nextUint32();
  }
  const offset = probe.draws - 2 * count;
  check(offset >= 0, 'missing talent samples');
  const rng = new RngStream(start);
  while (rng.draws < offset) rng.nextUint32();
  const samples = Array.from({ length: count }, () => rng.nextFloat());
  same(rng.snapshot(), end, 'talent suffix');
  return samples;
}
export const relevant = ['deal', 'jumped', 'title_vacated', 'title_change'];
function witness(f: Frame): Observed {
  const {
    before,
    week,
    result: { world, events, facts, ledger },
  } = f;
  const seed = before.identity.seed,
    table = payrollOf(before.economy!, C),
    market = marketOf(before, table);
  const office = before.promotion!,
    roster = world.promotion!.roster;
  check(before.economy?.version === 2 && world.status === 'running', 'unqualified economy or terminal week');
  const askFor = (worker: string, from: Deal) =>
    dealFor(
      seed,
      before.wrestlers[worker]!,
      before.characters[worker]!,
      market,
      week,
      week + table.TERM,
      nextSigning(from),
      table,
    );
  const renewals = f.decisions.filter((d) => d.renewal);
  function rounds(answers: WeekAnswers): Round[] {
    const rows: Round[] = [];
    for (const d of renewals) {
      const answer = answers.renewals?.[d.key];
      if (!answer) break;
      const { situation: s, view } = d.issue as Extract<Decision, { kind: 'renewal' }>;
      const { wrestlerId: worker, deal: from, committed } = s,
        ask = askFor(worker, from);
      same(s.ask, { guarantee: ask.guarantee, points: ask.points }, 'recomputed ask');
      const room = renewalRoom(view, worker);
      const r: Round = { worker, from, ask, room, committed, market, answer, check: null };
      rows.push(r);
      if (answer.kind !== 'counter') continue;
      const points = counterPoints(ask, answer.points);
      if (counterProblem(ask, answer) || offerablePoints(answer.points) !== answer.points || points > room) break;
      const promoter = before.wrestlers[worker]!.promoterLoyalty,
        loyalty = traitValue(before.characters[worker]!, 'loyalty');
      const gap = counterGap(ask, { guarantee: answer.guarantee, points }, table);
      const p = counterChance({ promoterLoyalty: promoter, loyalty, gap }, table);
      const u = new RngStream(seedKeyedStream(seed, 'deal_counter', from.key)).nextFloat();
      r.check = { promoter, loyalty, gap, p, u, points };
    }
    return rows;
  }
  const attempts: Attempt[] = [];
  let prior: WeekAnswers = {};
  for (let call = 1; call < f.calls; call++) {
    const invalid = f.rejected.find((r) => r.call === call),
      preview = f.previews.find((r) => r.call === call),
      d = f.decisions.find((r) => r.call === call);
    check([invalid, preview, d].filter(Boolean).length === 1, 'attempt inventory');
    attempts.push({
      call,
      status: invalid ? 'invalid' : 'decision',
      rounds: rounds(invalid?.attempt ?? preview?.attempt ?? prior),
    });
    if (d) prior = d.after;
  }
  same(prior, f.answers, 'final submission');
  const trace: Trace = {
    notices: [],
    rounds: rounds(f.answers),
    raises: [],
    pay: [],
    pressure: [],
    risk: [],
    exits: [],
    mail: [],
  };
  for (const worker of office.roster) {
    const x = before.wrestlers[worker]!;
    if (x.pendingDeparture && !x.pendingRetirement) {
      trace.exits.push({ worker, leaving: x.leaving ?? null, deal: x.deal!.key, office: x.jumpedTo ?? null });
    } else if (x.deal?.endsWeek === week + 4 && x.status === 'active') {
      trace.notices.push({
        worker,
        deal: x.deal.key,
        ratio: worthOf(seed, x, before.characters[worker]!, market, table).guarantee / x.deal.guarantee,
        market,
      });
    }
  }
  for (const worker of f.answers.owner!.raises ?? []) {
    const from = before.wrestlers[worker]!.deal!;
    trace.raises.push({ worker, from, to: askFor(worker, from), market });
  }
  // Gate and payroll obligations are checked by worker and date, including
  // weeks with no appearance or no guarantee. Never search by amount.
  const eligible = roster.filter((id) => !['suspended', 'away'].includes(world.wrestlers[id]!.status));
  same(
    ledger.filter((l) => l.account === 'guarantee').map((l) => l.party),
    eligible,
    'guarantee inventory',
  );
  for (const row of ledger) {
    if (row.account !== 'payoff' && row.account !== 'guarantee') continue;
    const { party: worker, seq, account, day, townId: town, amount } = row;
    check(
      worker && roster.includes(worker) && (account === 'payoff' || eligible.includes(worker)),
      'ineligible payment',
    );
    const deal = world.wrestlers[worker]!.deal!;
    const gates = ledger.filter((l) => l.account === 'gate' && l.day === day && l.townId === town);
    const gate = account === 'payoff' ? gates[0]!.amount : null;
    same(gates.length, gate === null ? 0 : 1, 'one gate');
    same(amount, gate === null ? -deal.guarantee : -gatePayoff(gate, deal.points), 'terms at posting');
    trace.pay.push({ worker, seq, account, day, town, gate, amount, deal });
  }
  for (const worker of roster) {
    const x = world.wrestlers[worker]!,
      deal = x.deal!;
    // Underpay is assessed after match gains and before the weekly decay.
    const starPower = f.result.summary.starPower[worker]?.after ?? before.wrestlers[worker]!.starPower;
    same(x.starPower, starPower * (1 - 0.005), 'pre-decay rating');
    const u = shortfall(
      worthOf(seed, { id: worker, starPower }, world.characters[worker]!, market, table).guarantee,
      deal.guarantee,
    );
    const previous = f.answers.owner!.raises?.includes(worker) ? 0 : (before.wrestlers[worker]?.weeksShort ?? 0);
    const weeks = isShort(u, table) ? previous + 1 : 0;
    const pull = underpayPull(u, weeks, table),
      kept = (before.wrestlers[worker]?.payPull ?? 0) * (1 - table.UNDERPAY_FADE) + pull;
    same(
      [x.weeksShort ?? 0, x.payPull ?? 0],
      [weeks, kept > 1e-6 ? kept : 0],
      'pressure close ' + JSON.stringify({ worker, week, weeks, kept, actual: x.weeksShort, observed: x.payPull, u }),
    );
    trace.pressure.push({ worker, key: deal.key, u, weeks, pull, kept });
  }
  const tested = roster.filter(
    (id) => !world.wrestlers[id]!.pendingRetirement && world.wrestlers[id]!.status !== 'away',
  );
  const samples = departureDraws(f, tested.length);
  for (const [i, worker] of tested.entries()) {
    const x = world.wrestlers[worker]!,
      deal = x.deal!.key,
      loyalty = x.promoterLoyalty,
      longUnbooked = x.weeksUnbooked >= 3;
    const rate = (promoterLoyalty: number) =>
      departureProbability({ promoterLoyalty, bottomQuartilePay: false, longUnbooked }, C);
    const u = samples[i]!,
      p = rate(loyalty);
    const prior = events.some(
      (e) => e.type === 'deal' && e.payload.kind === 'not_renewed' && e.participants.includes(worker),
    )
      ? 'not_renewed'
      : null;
    const without = u < p && x.payPull && !prior ? rate(Math.min(100, loyalty + x.payPull)) : null;
    const jumped = without !== null && jumpedForMoney(u, p, without);
    const office = jumped ? (jumpOffice(world.contacts, seed, worker, deal)?.id ?? null) : null;
    same(
      [!!x.pendingDeparture, x.leaving ?? null, x.jumpedTo ?? null],
      [!!prior || u < p, jumped ? 'jumped' : prior, office],
      'departure disposition',
    );
    trace.risk.push({ worker, deal, u, p, loyalty, longUnbooked, prior, without, office });
  }
  same(discloseFacts(events), facts, 'disclosure');
  trace.mail = routeFacts(
    facts.filter((q) => relevant.includes(q.claim)),
    {
      id: office.staff.owner.id,
      roles: ['owner'],
      bookerId: office.staff.booker.id,
      incidents: new Set(),
      nameOf: (id) =>
        world.wrestlers[id]?.ringName ??
        world.characters[id]?.name ??
        before.characters[id]?.name ??
        world.contacts.find((c) => c.id === id)?.name,
    },
  ).filter((it) => !before.inbox.some((old) => old.id === it.id));
  for (const mail of trace.mail)
    same(
      world.inbox.find((x) => x.id === mail.id),
      mail,
      'issued item',
    );
  return { ...f, attempts, trace };
}

// Accept a pinned scenario selector only. A comparison must never use the
// candidate's World, decisions, ticks or traces to establish expected values.
export function source(path: Path) {
  check(Object.hasOwn(ranges, path), 'unknown script');
  return play(path).map(witness);
}
export function qualify(frames: Observed[]) {
  check(frames.length, 'missing path');
  const ref = source(frames[0]!.path);
  same(frames.length, ref.length, 'missing week');
  for (const [i, expected] of ref.entries()) {
    const { attempts, trace, ...actual } = frames[i]!;
    const { trace: expectedTrace, attempts: expectedAttempts, ...ordinary } = expected;
    const root = expected.path + '/' + expected.week + '/';
    same(actual, ordinary, root + 'session');
    same(attempts, expectedAttempts, root + 'attempts');
    same(Object.keys(trace), Object.keys(expectedTrace), root + 'families');
    for (const k of Object.keys(expectedTrace) as (keyof Trace)[]) same(trace[k], expectedTrace[k], root + k);
  }
  return ref;
}
