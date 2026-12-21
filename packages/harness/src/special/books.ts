import { eventAdjustRates, retainer, staffSalaries, promotionSpend, overhead, chargeFor } from '@payoff/engine';
import { c, same, check } from './scenarios';
import type { Observed } from './observe';

export const post = (x: Observed, seq: number) => x.lane + '/book/' + seq;
export function cash(x: Observed) {
  const {
    result: { world, ledger, summary },
    trace,
    before,
  } = x;
  same(trace.lines, ledger, 'posting stream');
  let amount = Number(before.promotion!.cash),
    seq = before.nextLedgerSeq;
  const opening = amount;
  const postings = ledger.map((line) => {
    same([line.week, line.seq], [x.week, seq++], 'sequence');
    const start = amount;
    amount += line.amount;
    check(Number.isSafeInteger(amount), 'cash precision');
    return { id: post(x, line.seq), line, start, end: amount };
  });
  same(
    [summary.openingCash, summary.closingCash, world.promotion!.cash, world.nextLedgerSeq],
    [opening, amount, amount, seq],
    'cash bridge',
  );
  return { postings, opening, closing: amount };
}
export function budgetBook() {
  let paid = 0,
    returned = 0,
    latest: string | null = null,
    season = 0;
  return (x: Observed) => {
    const {
        before,
        answers,
        trace,
        result: { summary, events, ledger, world },
      } = x,
      cal = summary.calendar,
      year = cal.year;
    if (season !== year) {
      season = year;
      paid = 0;
      returned = 0;
      latest = null;
    }
    const old = before.promotion!.eventBudget,
      base = old?.year === year ? old : null;
    const boundary = { before: base, cash: before.promotion!.cash, seq: before.nextLedgerSeq };
    same(trace.budget, boundary, 'commitment boundary');
    const request = answers.owner!.eventBudget ?? null,
      delta = answers.owner!.eventBudgetChange ?? null;
    const changed = delta && (delta.production !== 0 || delta.promotion !== 0) ? delta : null;
    const rates = changed ? eventAdjustRates(cal, c) : null;
    same(trace.adjust, rates ? { rates, cash: boundary.cash, seq: boundary.seq } : undefined, 'adjustment rates');
    const parts = changed ?? request ?? { production: 0, promotion: 0 };
    const cost = Math.max(parts.production, 0) + Math.max(parts.promotion, 0);
    const refund = Math.round((Math.max(-parts.production, 0) + Math.max(-parts.promotion, 0)) * (rates?.refund ?? 0));
    const effectOf = (p: 'production' | 'promotion') =>
      (base?.[p] ?? 0) + (parts[p] > 0 ? Math.round(parts[p] * (rates?.raise ?? 1)) : parts[p]);
    const next =
      changed || cost ? { year, production: effectOf('production'), promotion: effectOf('promotion') } : base;
    same(world.promotion!.eventBudget ?? null, next, 'budget carry');
    const revisions = events.filter((e) => e.type === 'event_budget'),
      e = revisions[0];
    same(
      revisions.map((r) => r.payload),
      changed || cost ? [{ ...next, ...(changed ? { change: changed, paid: cost, refund } : {}) }] : [],
      'budget event',
    );
    const lines = ledger.filter((l) => l.account === 'event_budget');
    same(
      lines.map((l) => [l.seq, l.amount, l.party, l.day, l.townId]),
      [-cost, refund].filter(Boolean).map((v, i) => [boundary.seq + i, v, null, null, null]),
      'gross budget postings',
    );
    const rec = world.history.at(-1)!;
    same([rec.oneTime, rec.oneTimeIn], [cost, refund || undefined], 'gross history');
    const revision = e
      ? {
          id: x.lane + '/' + e.id,
          previous: latest,
          decision: x.lane + '/' + x.week + '/owner',
          request,
          changed,
          rates,
          base,
          next,
          paid: cost,
          refund,
          posts: lines.map((l) => post(x, l.seq)),
        }
      : null;
    if (revision) latest = revision.id;
    paid += cost;
    returned += refund;
    return {
      year,
      revision,
      latest,
      paid,
      returned,
      net: paid - returned,
      effect: (next?.production ?? 0) + (next?.promotion ?? 0),
      current: next,
    };
  };
}
export function dues(x: Observed) {
  const {
      before,
      trace,
      result: { world, ledger },
    } = x,
    p = before.promotion!,
    boss = p.staff.owner.grades;
  const roster = world.promotion!.roster.map((id) => {
    const w = world.wrestlers[id]!;
    return { id, status: w.status, guarantee: w.deal?.guarantee ?? null, visitor: !!w.attraction?.deal };
  });
  same(trace.payroll, roster, 'payroll population');
  const expected: { party: string | null; account: string; amount: number; basis: unknown }[] = [];
  for (const person of roster) {
    const { id, status, guarantee, visitor } = person;
    if (['suspended', 'away'].includes(status)) continue;
    if (before.economy) {
      if (guarantee !== null)
        expected.push({ party: id, account: 'guarantee', amount: guarantee, basis: world.wrestlers[id]!.deal });
    } else if (!visitor)
      expected.push({ party: id, account: 'retainer', amount: retainer(boss.negotiation, c), basis: boss.negotiation });
  }
  const staff = staffSalaries(c);
  expected.push(
    { party: p.staff.booker.id, account: 'staff_booker', amount: staff.booker, basis: 'staffSalaries' },
    { party: p.staff.announcer.id, account: 'staff_announcer', amount: staff.announcer, basis: 'staffSalaries' },
    { party: null, account: 'promotion', amount: promotionSpend(p.dials.promotion, c), basis: p.dials.promotion },
    { party: null, account: 'overhead', amount: overhead(boss.financialMgmt, c), basis: boss.financialMgmt },
  );
  const weekly = ledger.filter((l) => !l.day && l.account !== 'event_budget');
  same(
    weekly.map((l) => [l.party, l.account, l.amount, l.townId]),
    expected.map((v) => [v.party, v.account, -v.amount, null]),
    'weekly obligations',
  );
  return expected.map((row, i) => ({
    ...row,
    id: x.lane + '/' + x.week + '/due/' + i,
    debtor: p.id,
    week: x.week,
    posting: post(x, weekly[i]!.seq),
  }));
}
export function allowance(x: Observed) {
  const {
      before,
      trace,
      week,
      lane,
      result: { world, events },
    } = x,
    old = before.promotion!.allowance;
  const a = old && old.until >= week ? old : null;
  const charged = { ...a?.charged };
  let left = Number(a?.left ?? 0);
  const exits = events.filter((e) => e.type === 'retirement' || e.type === 'departure');
  same(
    trace.exits,
    exits.map((e) => {
      const id = e.participants[0]!,
        leaving = before.wrestlers[id]!.leaving ?? null;
      return {
        id,
        leaving,
        charge: charged[id] ?? null,
        why: e.type === 'retirement' ? 'retired' : leaving === 'jumped' ? 'jumped' : 'departed',
      };
    }),
    'exit review',
  );
  const moves: { id: string; worker: string; cause: string; reason: string; delta: number; remaining: number }[] = [];
  for (const [i, v] of trace.exits.entries()) {
    if (v.charge === null || v.leaving === 'not_renewed' || v.leaving === 'tour_ended') continue;
    left += v.charge;
    delete charged[v.id];
    const exit = exits[i]!,
      refund = events[events.indexOf(exit) + 1]!;
    same(
      [
        refund.type,
        refund.payload.wrestlerId,
        refund.payload.charge,
        refund.payload.left,
        refund.payload.why,
        refund.payload.until,
      ],
      ['allowance_refund', v.id, v.charge, left, v.why, a!.until],
      'allowance refund',
    );
    moves.push({
      id: lane + '/' + refund.id,
      worker: v.id,
      cause: lane + '/' + exit.id,
      reason: v.why,
      delta: v.charge,
      remaining: left,
    });
  }
  same(moves.length, events.filter((e) => e.type === 'allowance_refund').length, 'refund count');
  same(trace.hiring, a ? { ...a, left, charged } : null, 'hiring balance');
  const view = (
    x.decisions.find((d) => d.kind === 'owner')!.issue as {
      view: { allowance?: { left: number; charges: Record<string, number> } };
    }
  ).view.allowance;
  same(view?.left, a ? left : undefined, 'offered allowance');
  for (const e of events.filter((e) => e.type === 'hire' && a)) {
    const worker = String(e.payload.wrestlerId),
      price = chargeFor(before.wrestlers[worker]!, a!);
    same([e.payload.charge, view!.charges[worker], x.answers.owner!.hire], [price, price, worker], 'hiring price');
    left -= price;
    charged[worker] = price;
    check(left >= 0, 'overdrawn');
    moves.push({
      id: lane + '/' + e.id,
      worker,
      cause: lane + '/' + week + '/owner',
      reason: 'hire',
      delta: -price,
      remaining: left,
    });
  }
  const survives = a && week < a.until;
  same(world.promotion!.allowance ?? null, survives ? { ...a, left, charged } : null, 'remaining allowance');
  return {
    opening: a?.left ?? null,
    until: a?.until ?? null,
    exits: trace.exits,
    available: trace.hiring?.left ?? null,
    moves,
    closing: survives ? left : null,
    expired: !!a && !survives,
    release: x.answers.owner!.release ?? null,
  };
}
