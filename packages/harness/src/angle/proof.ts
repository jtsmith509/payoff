import {
  contactAccount,
  bookerFinding,
  tieOf,
  rollDoubleCross,
  stepWeek,
  DEFAULT_HOOKS,
  RngStream,
  pairKey,
  fHype,
  cardAppeals,
  buildup,
  finishBuild,
  premiseFactor,
  cents,
  makeItRightCost,
  rent,
  hallFee,
  travel,
  production,
  type ActualFinish,
  type PremiseVerdict,
} from '@payoff/engine';
import { plans, rules, check, same, play, type Frame, type Path } from './scenarios';
import type { Trace, Observed } from './observe';

// In these windows the finish rolls and reports are the final uses of
// their respective streams. Fail on a shifted suffix or an unexpected cause.
function suffix(f: Frame, kind: 'info' | 'refusal', words: number) {
  const start = f.before.rng[kind],
    end = f.result.world.rng[kind];
  const scan = new RngStream(start);
  while (scan.snapshot().some((x, i) => x !== end[i])) {
    check(scan.draws < 100000, 'unrecognized stream');
    scan.nextUint32();
  }
  check(scan.draws >= words, 'short stream');
  const replay = new RngStream(start);
  while (replay.draws < scan.draws - words) replay.nextUint32();
  return replay;
}
function samples(f: Frame, t: Trace) {
  const {
      before,
      path,
      result: { events, world },
    } = f,
    c = rules(path);
  const crosses = events.filter((e) => e.type === 'double_cross_decision'),
    rng = suffix(f, 'refusal', crosses.length * 6);
  for (const e of crosses) {
    const r = t.checks.find((q) => q.worker === e.payload.wrestlerId && q.match === e.payload.matchId && q.refused)!;
    const { doBusiness, ego, stakes } = r.input,
      input = { doBusiness, ego, stakes };
    const expected = rollDoubleCross(input, c, new RngStream(rng.snapshot()));
    same([expected.p, expected.doubleCross], [e.payload.p, e.payload.doubleCross], 'called bluff');
    t.crosses.push({ input, z: rng.normal(), u: rng.nextFloat(), p: expected.p, doubleCross: expected.doubleCross });
  }
  const eventsInfo = events.filter((e) => e.type === 'contact_call' || e.type === 'booker_finding');
  const info = suffix(
    f,
    'info',
    eventsInfo.reduce((n, e) => n + (e.type === 'contact_call' ? 4 : 2), 0),
  );
  for (const e of eventsInfo) {
    const incident = String(e.payload.incident),
      worker = String(e.payload.about),
      fork = new RngStream(info.snapshot()),
      u = info.nextFloat();
    if (e.type === 'contact_call') {
      const tie = tieOf(world.contacts, worker)!;
      const disposition = world.pendingRecoveries.find((p) => p.incident === incident)!.disposition[worker]!;
      const r = contactAccount({ disposition, honesty: tie.contact.honesty, stake: tie.stake }, c, fork);
      t.reports.push({
        type: e.type,
        incident,
        worker,
        source: tie.contact.id,
        u,
        v: info.nextFloat(),
        account: r.account,
        correct: r.honest,
      });
    } else {
      const booker = before.promotion!.staff.booker;
      const disposition = before.pendingRecoveries.find((p) => p.incident === incident)!.disposition[worker]!;
      const r = bookerFinding({ disposition, lockerRoomMgmt: booker.grades.lockerRoomMgmt }, c, fork);
      t.reports.push({
        type: 'booker_finding',
        incident,
        worker,
        source: booker.id,
        u,
        v: null,
        account: r.account,
        correct: r.correct,
      });
    }
    const q = t.reports.at(-1)!;
    same(
      [q.source, q.account, q.correct],
      [e.payload.contactId ?? e.payload.bookerId, e.payload.account, e.payload.honest ?? e.payload.correct],
      'report origin',
    );
  }
}
function account(f: Frame, t: Trace) {
  const {
      before,
      path,
      result: { events, ledger },
    } = f,
    office = before.promotion!,
    c = rules(path);
  const rel = before.relationships.find((r) => r.key === t.pair);
  let left = Math.max(0, (rel?.storyAngleWeeksLeft ?? 0) - 1);
  let roster = office.rosterPrecedent;
  const personal = new Map<string, number>();
  const bills = ledger.filter((l) => l.account === 'make_it_right');
  const decisions = events.filter((e) => e.type === 'recovery');
  same(
    decisions.map((e) => e.payload.incident),
    f.reviews.filter((q) => !q.reply.verify).map((q) => q.incident.id),
    'settled order',
  );
  for (const decision of decisions) {
    const d = decision.payload,
      incident = String(d.incident);
    const p = before.pendingRecoveries.find((p) => p.incident === incident)!;
    if (d.storyAngle) {
      check(typeof d.victim === 'string' && Array.isArray(d.offenders), 'pair required');
      for (const worker of d.offenders) {
        const pair = pairKey(worker, d.victim);
        same(pair, t.pair, 'fixture pair');
        check(rel, 'missing prior relationship');
        personal.set(worker, (personal.get(worker) ?? before.wrestlers[worker]!.refusalPrecedent) + 0.8);
        roster += 0.2;
        t.applied.push({ incident, worker, victim: d.victim, pair, personal: personal.get(worker)!, roster });
        t.assignments.push({ pair, prior: left, set: c.STORY_ANGLE_WEEKS });
        left = c.STORY_ANGLE_WEEKS;
      }
    }
    if (d.makeItRight && !d.fire) {
      const town = before.towns.find((x) => x.id === p.townId)!;
      const amount = cents(
        makeItRightCost(
          rent(cents(0), c, hallFee(before.halls, town.capacity)),
          travel(p.crew, office.staff.owner.grades.financialMgmt, c),
          production(office.dials.production, c),
        ),
      );
      const l = bills[t.charges.length]!;
      same([l.amount, l.townId], [-amount, p.townId], 'posted remedy');
      t.charges.push({ incident, crew: p.crew, town: p.townId, seq: l.seq, amount });
    }
  }
  same(t.charges.length, bills.length, 'unbound bill');
  // These focus chapters have no new premise or return bonus. Reconstruct
  // what reached buildup from final finishes, verdict and the emitted chapter.
  const event = events.find((e) => e.type === 'heat' && e.payload.key === t.pair);
  if (!event) return;
  const x = event.payload;
  check(!x.opened && typeof x.chapter === 'number' && rel?.heat, 'unexpected chapter');
  const matches = events.filter((e) => e.type === 'match_result' && e.participants.slice().sort().join('|') === t.pair);
  const blow = events.some((e) => e.type === 'blowoff' && e.payload.key === t.pair);
  const fb =
    blow || !matches.length
      ? 1
      : matches.reduce((s, m) => s + finishBuild(m.payload.finish as ActualFinish, c), 0) / matches.length;
  const pf = x.verdict ? premiseFactor(x.verdict as PremiseVerdict) : 1;
  const input = {
    exponent: rel.heat.exponent,
    chapter: x.chapter * fb * pf,
    longTermPlanning: office.staff.booker.grades.longTermPlanning,
    storyAngle: rel.storyAngleWeeksLeft > 0,
  };
  t.growth.push({ ...input, built: buildup(input, c) });
}

// No instrumented build, archived inputs or observer declarations enter this
// replay. Fork the refusal stream without advancing it. Use the ordinary hooks
// to witness the dated card and the real match independently of the probe.
export function source(path: Path): Observed[] {
  check(Object.hasOwn(plans, path), 'unknown scenario');
  const traces: Trace[] = [];
  const frames = play(path, (w, c, a) => {
    const pair = plans[path].pair,
      t: Trace = {
        pair,
        crosses: [],
        reports: [],
        applied: [],
        assignments: [],
        charges: [],
        checks: [],
        bouts: [],
        growth: [],
      };
    const result = stepWeek(w, c, a, {
      ...DEFAULT_HOOKS,
      refusalCheck(ctx) {
        const fork = new RngStream((ctx.rng as RngStream).snapshot());
        const z = fork.normal(),
          u = fork.nextFloat(),
          r = DEFAULT_HOOKS.refusalCheck(ctx);
        same(u < r.p!, r.refused, 'refusal test');
        t.checks.push({
          card: ctx.card.id,
          match: ctx.match.id,
          worker: ctx.wrestlerId,
          opponent: ctx.opponentId,
          input: ctx.wrestler,
          z,
          u,
          p: r.p!,
          refused: r.refused,
        });
        return r;
      },
      attendance(ctx) {
        const { night, card, shares, frozen } = ctx;
        const appeals = cardAppeals({
          ...ctx,
          townId: ctx.town.id,
          tentpole: night.cardKind === 'tentpole',
          cardKind: night.cardKind,
        });
        card.forEach((m, k) => {
          if (pairKey(...m.wrestlers) !== pair) return;
          const enabled = frozen.relationships.get(pair)!.storyAngle,
            share = shares[k]!.hype,
            count = card.length;
          t.bouts.push({
            day: night.day,
            match: m.id,
            plannedWinner: m.plannedWinner,
            share,
            count,
            enabled,
            appeal: appeals[k]!,
            drawHype: fHype(share, count, enabled),
            matchHype: null,
          });
        });
        return DEFAULT_HOOKS.attendance(ctx);
      },
      resolveMatch(ctx) {
        if (pairKey(...ctx.match.wrestlers) === pair) {
          const b = t.bouts.at(-1)!;
          same([ctx.match.id, ctx.match.plannedWinner], [b.match, b.plannedWinner], 'effective plan');
          b.matchHype = fHype(ctx.shares.hype, ctx.matchCount, ctx.frozen.relationships.get(pair)!.storyAngle);
        }
        return DEFAULT_HOOKS.resolveMatch(ctx);
      },
    });
    if (result.kind === 'done') traces.push(t);
    return result;
  });
  return frames.map((f, i) => {
    const trace = traces[i]!;
    samples(f, trace);
    account(f, trace);
    return { ...f, trace };
  });
}
export function qualify(g: Observed[]) {
  check(g.length, 'missing path');
  const ref = source(g[0]!.path);
  same(g.length, ref.length, 'missing week');
  for (const [i, r] of ref.entries()) {
    const { trace, ...plain } = r,
      { trace: actual, ...candidate } = g[i]!,
      key = r.path + '/' + r.week + '/';
    same(candidate, plain, key + 'session');
    same(Object.keys(actual), Object.keys(trace), key + 'families');
    for (const k of Object.keys(trace) as (keyof Trace)[]) same(actual[k], trace[k], key + k);
  }
  return ref;
}
