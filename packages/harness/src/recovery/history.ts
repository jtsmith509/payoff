import {
  byDelivery,
  cents,
  hallFee,
  makeItRightCost,
  production,
  rent,
  travel,
  troubleScore,
  trulyReliable,
} from '@payoff/engine';
import { same, check, constants, plans } from './scenarios';
import type { Observed } from './observe';
import { observeWeek } from './evidence';

export function band(p: number) {
  return p < 0.7 ? 'Hit and miss' : p < 0.85 ? 'Right more often than not' : 'Usually right';
}
type Review = ReturnType<typeof observeWeek>;
function assignments(f: Observed, r: Review) {
  const { before, trace, week } = f,
    staff = before.promotion!.staff;
  const deferred = r.decisions.filter((d) => d.plan.verify);
  const subjects = deferred.flatMap((d) =>
    d.offenders.map((subject) => ({
      incident: d.incident,
      subject,
      booker: staff.booker.id,
      grade: staff.booker.grades.lockerRoomMgmt,
      owner: staff.owner.id,
      disposition: before.pendingRecoveries.find((p) => p.incident === d.incident)!.disposition[subject]!,
      due: week + 1,
    })),
  );
  same(trace.assigned, subjects, 'commission subjects');
  return deferred.map((d) => {
    const id = f.lane + '/commission/' + d.event;
    return {
      id,
      incident: d.incident,
      decision: d.decision,
      event: d.event,
      week,
      subjects: subjects
        .filter((s) => s.incident === d.incident)
        .map((s) => {
          const accuracy = 0.5 + (0.5 * s.grade) / 100,
            c = constants(f.lane);
          // Comparison identity only. The current engine draws at determination.
          const key = [before.identity.scenarioId, before.identity.seed, s.incident, s.subject, s.booker, 1].join('/');
          return {
            ...s,
            key,
            accuracy,
            trust: band(accuracy),
            score: troubleScore(s.disposition),
            line: c.RELIABILITY_TROUBLE_LINE,
            reliable: trulyReliable(s.disposition, c),
          };
        }),
    };
  });
}
type Commission = ReturnType<typeof assignments>[number];
function settlements(f: Observed, r: Review) {
  const {
      before,
      result: { world, events, summary, ledger },
      trace,
      week,
    } = f,
    c = constants(f.lane),
    office = before.promotion!;
  const folded = summary.closingCash < 0;
  same(
    [
      office.cash,
      office.cash + ledger.reduce((a, b) => a + b.amount, 0),
      world.promotion!.cash,
      summary.folded,
      world.status,
    ],
    [summary.openingCash, summary.closingCash, summary.closingCash, folded, folded ? 'folded' : 'running'],
    'closing balance',
  );
  same(
    ledger.map((l) => l.seq),
    ledger.map((_, i) => before.nextLedgerSeq + i),
    'posting order',
  );
  same(world.pendingRecoveries, folded ? [] : trace.pending, 'open obligations');
  const folds = events.filter((e) => e.type === 'fold');
  same(folds.length, Number(folded), 'fold count');
  const fold = folds[0];
  const ended = events.filter((e) => e.type === 'case_closed');
  same(
    ended.map((e) => e.payload.incident),
    folded ? trace.pending.map((p) => p.incident) : [],
    'closed queue',
  );
  if (fold) {
    same(fold.payload.cash, summary.closingCash, 'fold amount');
    same(
      events.slice(events.indexOf(fold) - 1, events.indexOf(fold) + ended.length + 2).map((e) => e.type),
      ['week_settled', 'fold', ...ended.map(() => 'case_closed'), 'year_end'],
      'terminal sequence',
    );
    check(summary.yearEnd?.folded && world.yearToDate === null, 'terminal year');
  }
  const closures = ended.map((e, i) => {
    const p = trace.pending[i]!;
    same(
      [e.phase, e.payload.reason, e.payload.matchId, e.payload.offenders],
      ['end_of_week', 'fold', p.matchId, p.offenders],
      'closure reason',
    );
    const notice = r.receipts.find((it) => it.eventRef === e.id && it.claim === 'case_closed')!;
    return {
      incident: p.incident,
      previous: p.verifying ? 'verifying' : 'opened',
      event: e.id,
      notice: notice.id,
      reason: 'fold',
      fold: fold!.id,
      due: p.decideWeek,
    };
  });
  const payments = ledger.filter((l) => l.account === 'make_it_right');
  same(trace.charges.length, payments.length, 'expense link');
  const resolved = r.decisions.filter((d) => !d.plan.verify);
  same(
    resolved.map((d) => d.event),
    events.filter((e) => e.type === 'recovery').map((e) => e.id),
    'answered once',
  );
  const bills = resolved.filter((d) => !d.plan.fire && d.plan.makeItRight);
  same(
    trace.charges.map((v) => v.incident),
    bills.map((d) => d.incident),
    'expense cause',
  );
  const remedies = resolved.map((d) => {
    const p = before.pendingRecoveries.find((p) => p.incident === d.incident)!,
      plan = d.plan;
    const e = events.find((e) => e.id === d.event)!;
    const popularity = plan.fire || plan.makeItRight ? 5 : -8;
    same(
      [
        e.payload.closed,
        e.payload.townId,
        e.payload.popularity,
        e.payload.fire,
        e.payload.suspendWeeks,
        e.payload.makeItRight,
        e.payload.storyAngle,
      ],
      [
        d.offenders.length ? undefined : 'offenders_gone',
        p.townId,
        popularity,
        plan.fire,
        plan.suspendWeeks,
        plan.makeItRight,
        plan.storyAngle,
      ],
      'town response',
    );
    const actions = events.filter(
      (v) => v.payload.incident === d.incident && ['release', 'suspension'].includes(v.type),
    );
    same(
      actions.map((v) => [v.type, v.payload.wrestlerId]),
      plan.fire || plan.suspendWeeks ? d.offenders.map((id) => [plan.fire ? 'release' : 'suspension', id]) : [],
      'personnel',
    );
    const i = bills.indexOf(d);
    function amount() {
      if (i < 0) return null;
      const l = payments[i]!,
        capacity = before.towns.find((t) => t.id === p.townId)!.capacity;
      const hall = hallFee(before.halls, capacity) ?? null,
        grade = office.staff.owner.grades.financialMgmt,
        dial = office.dials.production;
      const costs = {
        rent: rent(cents(0), c, hall ?? undefined),
        travel: travel(p.crew, grade, c),
        production: production(dial, c),
      };
      const charge = makeItRightCost(costs.rent, costs.travel, costs.production);
      const bound = { incident: p.incident, town: p.townId, crew: p.crew, seq: l.seq, amount: charge };
      same(trace.charges[i], bound, 'expense terms');
      same([l.amount, l.day, l.townId, l.week], [-charge, null, p.townId, week], 'restitution posting');
      return { ...bound, capacity, hall, grade, dial, costs, posting: f.lane + '/book/' + l.seq };
    }
    return {
      incident: p.incident,
      event: d.event,
      decision: d.decision,
      outcome: d.offenders.length ? 'answered' : 'offenders_gone',
      town: p.townId,
      popularity,
      cost: amount(),
      actions: actions.map((a) => ({
        event: a.id,
        subject: a.payload.wrestlerId,
        type: a.type,
        weeks: a.payload.weeks ?? null,
        returnWeek: a.payload.returnWeek ?? null,
      })),
    };
  });
  return {
    remedies,
    closures,
    terminal: fold
      ? { id: fold.id, closing: summary.closingCash, year: summary.yearEnd!.year, profit: summary.yearEnd!.profit }
      : null,
  };
}
export function history(frames: Observed[]) {
  const lane = frames[0]!.lane;
  const commissions = new Map<string, Commission>();
  const returns = new Map<string, { due: number; actions: string[] }>();
  same(frames[0]!.before.pendingRecoveries, [], 'opening queue');
  same(frames.at(-1)!.week, plans[lane], 'recording boundary');
  return frames.map((f, i) => {
    const {
      result: { world, events },
      trace,
      before,
      week,
    } = f;
    same([f.lane, before.week + 1, world.week, before.status], [lane, week, week, 'running'], 'clock');
    if (i) same(before, frames[i - 1]!.result.world, 'continuity');
    const r = observeWeek(f),
      issued = assignments(f, r),
      results = settlements(f, r);
    for (const a of issued) {
      check(!commissions.has(a.incident), 'duplicate commission');
      commissions.set(a.incident, a);
    }
    const resolutions = [...commissions.values()].flatMap((a) => {
      const fold = results.closures.find((e) => e.incident === a.incident);
      if (!fold && a.week + 1 !== week) return [];
      const review = r.decisions.find((d) => d.incident === a.incident);
      if (!fold) check(review?.phase === 'after_finding', 'due review');
      commissions.delete(a.incident);
      return a.subjects.map((s) => {
        const reported = !fold && review!.offenders.includes(s.subject);
        const matches = r.findings.filter((x) => x.incident === a.incident && x.subject === s.subject);
        same(matches.length, Number(reported), 'finding eligibility');
        const finding = matches[0] ?? null;
        if (finding)
          same(
            [finding.booker, finding.grade, finding.disposition],
            [s.booker, s.grade, s.disposition],
            'investigator and basis',
          );
        const exit = events.find(
          (e) => ['retirement', 'departure'].includes(e.type) && e.participants.includes(s.subject),
        );
        if (!reported && !fold) check(exit, 'lost eligibility');
        return {
          incident: a.incident,
          commission: a.id,
          key: s.key,
          subject: s.subject,
          status: fold ? 'fold' : reported ? 'reported' : 'ineligible',
          cause: fold?.event ?? finding?.event ?? exit!.id,
          finding,
        };
      });
    });
    same(
      resolutions.flatMap((v) => (v.finding ? [v.finding] : [])),
      r.findings,
      'investigation identity',
    );
    same(
      [...commissions.keys()],
      world.pendingRecoveries.filter((p) => p.verifying).map((p) => p.incident),
      'outstanding commissions',
    );
    const reinstated = events
      .filter((e) => e.type === 'suspension_end')
      .map((e) => {
        const subject = e.participants[0]!,
          record = returns.get(subject)!;
        same(record?.due, week, 'return date');
        returns.delete(subject);
        return {
          subject,
          actions: record.actions,
          event: e.id,
          appearances: events
            .filter((a) => a.type === 'match_result' && a.participants.includes(subject))
            .map((a) => a.id),
        };
      });
    for (const a of results.remedies.flatMap((d) => d.actions)) {
      if (a.type !== 'suspension') continue;
      const subject = String(a.subject),
        old = returns.get(subject);
      const due = Math.max(old?.due ?? 0, week + Number(a.weeks));
      same(a.returnWeek, due, 'later return');
      returns.set(subject, { due, actions: [...(old?.actions ?? []), a.event] });
    }
    for (const [id, x] of returns) {
      check(x.due > week && world.wrestlers[id]!.status === 'suspended', 'restriction');
      check(!events.some((e) => e.type === 'match_result' && e.participants.includes(id)), 'premature return');
    }
    const inbox = world.inbox.filter((it) => it.incident);
    const retained = before.inbox.filter(
      (it) =>
        it.incident && (it.deliveredWeek > week - 8 || world.pendingRecoveries.some((p) => p.incident === it.incident)),
    );
    same(inbox, [...retained, ...r.receipts].sort(byDelivery), 'inbox retention');
    return {
      lane,
      week,
      ...r,
      ...results,
      commissions: issued,
      resolutions,
      reinstated,
      room: trace.room,
      inbox: inbox.length,
      open: world.pendingRecoveries.map((p) => ({ incident: p.incident, due: p.decideWeek, verifying: p.verifying })),
    };
  });
}
// Developer-only reconstruction from received reports. Only a committed,
// delivered item through the end of the requested week can qualify.
export function ownerReports(rows: ReturnType<typeof history>, through: number) {
  return rows
    .filter((r) => r.week <= through)
    .flatMap((r) => r.receipts)
    .filter((it) => it.deliveredWeek <= through && ['outside_account', 'booker_finding'].includes(it.claim))
    .sort(byDelivery)
    .map((it) => ({
      kind: it.claim,
      incident: it.incident,
      subject: it.content.about,
      account: it.content.account,
      sender: it.sender,
      recipient: it.recipient,
      week: it.deliveredWeek,
      phase: it.deliveredPhase,
    }));
}
