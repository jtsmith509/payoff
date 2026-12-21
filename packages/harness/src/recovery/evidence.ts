import {
  RngStream,
  byDelivery,
  deliveredByStartOf,
  contactAccount,
  tieOf,
  bookerFinding,
  rawDealChance,
  recoveryKey,
  recoveryLegal,
  reliabilityBand,
  checkRecoveryPlan,
  type PendingRecovery,
} from '@payoff/engine';
import { constants, same, check, type Issue } from './scenarios';
import type { Observed } from './observe';

function draws(state: Observed['before']['rng']['info'], offset: number) {
  check(Number.isInteger(offset) && offset >= 0 && offset < 10000, 'draw index');
  const rng = new RngStream(state);
  for (let i = 0; i < offset; i++) rng.nextUint32();
  return rng;
}
export function observeWeek(f: Observed) {
  const {
    trace: t,
    before,
    week,
    result: { world, events, facts },
    attempts,
  } = f;
  const staff = before.promotion!.staff,
    booker = staff.booker,
    c = constants(f.lane);
  const prior = before.pendingRecoveries;
  const starts = events.filter((e) => e.type === 'blown_finish');
  same(t.opened.length, starts.length, 'incident population');
  const openings = t.opened.map((p, i) => {
    const e = starts[i]!,
      bout = events.filter(
        (m) => m.type === 'match_result' && m.showId === e.showId && m.payload.matchId === p.matchId,
      );
    same(bout.length, 1, 'unique performance');
    same(
      [p.incident, p.matchId, p.day, p.week, p.townId, p.offenders, p.verifying, p.decideWeek],
      [e.showId + '/' + p.matchId, e.payload.matchId, e.day, week, e.townId, e.payload.offenders, false, week + 1],
      'incident source',
    );
    for (const id of p.offenders) same(p.record[id], p.disposition[id]!.doBusiness, 'frozen record');
    return { incident: p.incident, match: bout[0]!.id, breach: e.id, case: p };
  });
  const outside = events.filter((e) => e.type === 'contact_call');
  same(t.calls.length, outside.length, 'outside calls');
  const calls = t.calls.map((v, i) => {
    const p = t.opened.find((p) => p.incident === v.incident)!,
      tie = tieOf(world.contacts, v.subject)!;
    same([v.contact, v.stake, v.honesty], [tie.contact.id, tie.stake, tie.contact.honesty], 'outside basis');
    const sample = draws(before.rng.info, v.offset);
    same([v.u, v.v], [sample.nextFloat(), sample.nextFloat()], 'contact samples');
    const r = contactAccount(
      { disposition: p.disposition[v.subject]!, stake: tie.stake, honesty: v.honesty },
      c,
      draws(before.rng.info, v.offset),
    );
    const e = outside[i]!;
    same(
      [
        v.account,
        v.honest,
        e.payload.incident,
        e.payload.about,
        e.payload.contactId,
        e.payload.account,
        e.payload.honest,
      ],
      [r.account, r.honest, p.incident, v.subject, v.contact, v.account, v.honest],
      'outside report',
    );
    return { ...v, event: e.id };
  });
  const receipts = world.inbox.filter((it) => it.incident && !before.inbox.some((old) => old.id === it.id));
  same(t.deliveries, receipts, 'new deliveries');
  for (const it of receipts) {
    const fact = facts.find((a) => a.id === it.factRef)!;
    same(
      [it.recipient, it.eventRef, it.content, it.claim, it.incident],
      [staff.owner.id, fact.eventRef, fact.content, fact.claim, fact.matchOccurrence ?? fact.content.incident],
      'fact delivery',
    );
    if (it.claim === 'booker_finding' || it.claim === 'outside_account') {
      same([it.sender, it.subjects], [fact.source, [it.content.about]], 'attribution');
      same(
        Object.keys(it.content).sort(),
        it.claim === 'booker_finding'
          ? ['about', 'account', 'incident']
          : ['about', 'account', 'contactId', 'incident'],
        'private fields',
      );
    }
  }
  same(
    receipts.filter((it) => it.claim === 'outside_account').map((i) => i.eventRef),
    calls.map((x) => x.event),
    'outside delivery',
  );
  const due = prior.filter((p) => p.decideWeek === week);
  const issues = f.decisions.filter((d) => d.kind === 'recovery');
  same([t.reviews.length, issues.length, t.plans.length], [due.length, due.length, due.length], 'review population');
  same(
    attempts.map((a) => a.status),
    Array.from({ length: f.calls - 1 }, (_, i) => (f.invalid.some((v) => v.call === i + 1) ? 'invalid' : 'decision')),
    'attempt order',
  );
  same(
    [...f.invalid.map((a) => a.call), ...f.superseded.map((a) => a.call), ...f.decisions.map((a) => a.attempt)].sort(
      (a, b) => a - b,
    ),
    attempts.map((_, i) => i + 1),
    'call identity',
  );
  const decisions = due.map((p, i) => {
    const d = issues[i]!,
      issue = d.issue as Issue,
      view = t.reviews[i]!,
      inc = view.incident;
    const prompt = attempts[d.attempt - 1]!.reviews.at(-1);
    same(prompt, view, 'issue evidence');
    same([issue.incident, issue.items, issue.key], [inc, view.items, recoveryKey(inc)], 'offer');
    const eligible = p.offenders.filter((id) => view.roster.includes(id));
    same(
      [inc.id, inc.week, inc.phase, inc.offenders, inc.townId, inc.matchId, view.booker, view.grade],
      [
        p.incident,
        week,
        p.verifying ? 'after_finding' : 'first',
        eligible,
        p.townId,
        p.matchId,
        booker.id,
        booker.grades.lockerRoomMgmt,
      ],
      'review subjects',
    );
    // Only the new finding has arrived at this point. The deferral and
    // personnel memos share its phase but are created after the reply.
    const items = [...before.inbox, ...receipts.filter((it) => it.claim === 'booker_finding')]
      .filter((v) => v.incident === p.incident && deliveredByStartOf(v, week))
      .sort(byDelivery);
    same(view.items, items, 'delivered evidence');
    const claims = (claim: string) =>
      Object.fromEntries(
        items
          .filter((v) => v.claim === claim && eligible.includes(String(v.content.about)))
          .map((v) => [v.content.about, v.content.account]),
      );
    same(
      [inc.accounts, inc.findings, inc.reliability],
      [
        claims('outside_account'),
        claims('booker_finding'),
        Object.fromEntries(eligible.map((id) => [id, reliabilityBand(p.record[id]!, c)])),
      ],
      'decision inputs',
    );
    same(inc.canVerify, !p.verifying && !!Object.keys(inc.accounts).length, 'eligibility');
    same(inc.legal, recoveryLegal(inc, c), 'legal actions');
    const plan = f.answers.recoveries![d.key]!;
    same(
      [d.after.recoveries![d.key], t.plans[i], checkRecoveryPlan(inc.legal, plan)],
      [plan, { incident: p.incident, plan }, null],
      'accepted reply',
    );
    const action = events.filter(
      (e) => e.payload.incident === p.incident && (e.type === 'recovery' || e.type === 'recovery_deferred'),
    );
    same(
      action.map((e) => [e.type, e.phase, e.payload.offenders]),
      [[plan.verify ? 'recovery_deferred' : 'recovery', 'start_of_week', eligible]],
      'answer count',
    );
    return {
      incident: p.incident,
      decision: d.key,
      issued: d.attempt,
      used: f.calls,
      phase: inc.phase,
      offenders: eligible,
      items: items.map((it) => it.id),
      proposal: issue.proposal,
      plan,
      event: action[0]!.id,
    };
  });
  for (const a of f.invalid) {
    const d = issues.find((d) => d.key === a.result.key)!;
    const bad = a.attempt.recoveries![d.key]!;
    const msg = checkRecoveryPlan((d.issue as Issue).incident.legal, bad);
    check(msg && a.result.message.endsWith(msg), 'rejected response');
    same(attempts[a.call - 1]!.plans.at(-1)!.plan, bad, 'rejected use');
  }
  const discarded = f.superseded.map((a) => {
    const attempt = attempts[a.call - 1]!,
      old = a.issue,
      probe = attempt.findings.at(-1)!;
    same(
      [attempt.reviews.at(-1)!.incident, probe.incident, probe.account],
      [old.incident, old.incident.id, old.incident.findings[probe.subject]],
      'discarded issue',
    );
    same(draws(before.rng.info, probe.offset).nextFloat(), probe.sample, 'preview sample');
    return {
      incident: probe.incident,
      subject: probe.subject,
      call: a.call,
      account: probe.account,
      reissued: issues.find((d) => d.key === old.key)!.attempt,
    };
  });
  const fired = events.filter((e) => e.type === 'release' && e.payload.incident);
  const people = fired.flatMap((e) =>
    t.reviews.find((v) => v.incident.id === e.payload.incident)!.roster.filter((id) => id !== e.payload.wrestlerId),
  );
  same(
    t.room.map((v) => v.id),
    people,
    'locker room',
  );
  for (const v of t.room) same(draws(before.rng.info, v.offset).nextFloat(), v.sample, 'reaction sample');
  for (const e of fired) {
    const group = t.room.filter((v) => v.firedId === e.payload.wrestlerId),
      votes = group.filter((v) => v.sample < rawDealChance(v.unjust, v.aff, c)).length;
    const reaction = events.filter(
      (r) => r.type === 'locker_room_reaction' && r.payload.incident === e.payload.incident,
    );
    same(
      reaction.map((r) => [r.payload.rawDeal, r.payload.of]),
      votes * 2 >= group.length && group.length ? [[votes, group.length]] : [],
      'dressing room tally',
    );
  }
  const native = events.filter((e) => e.type === 'booker_finding');
  same(t.findings.length, native.length, 'finding population');
  const findings = t.findings.map((v, i) => {
    const e = native[i]!,
      p = due.find((p) => p.incident === v.incident)!;
    check(p.verifying, 'uncommissioned report');
    const input = { disposition: p.disposition[v.subject]!, lockerRoomMgmt: booker.grades.lockerRoomMgmt };
    same(draws(before.rng.info, v.offset).nextFloat(), v.sample, 'finding sample');
    const r = bookerFinding(input, c, draws(before.rng.info, v.offset));
    same(
      [v.booker, v.grade, v.disposition, v.account, v.correct],
      [booker.id, input.lockerRoomMgmt, input.disposition, r.account, r.correct],
      'determination',
    );
    same(e.payload, { incident: v.incident, bookerId: v.booker, about: v.subject, ...r }, 'finding source');
    const delivery = receipts.find((it) => it.eventRef === e.id)!;
    return { ...v, event: e.id, delivery: delivery.id };
  });
  const carried: PendingRecovery[] = prior.flatMap((p) =>
    p.decideWeek !== week
      ? [p]
      : decisions.find((d) => d.incident === p.incident)!.plan.verify
        ? [{ ...p, decideWeek: week + 1, verifying: true }]
        : [],
  );
  same(t.pending, [...carried, ...t.opened], 'pre-fold queue');
  return { openings, calls, receipts, decisions, findings, discarded };
}
