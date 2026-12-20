import { loadPinnedConstants } from '@payoff/constants';
import {
  RngStream,
  reliabilityBelief,
  coopProbability,
  refusalLogit,
  doubleCrossLogit,
  contactAccount,
  trulyReliable,
  tieOf,
  suspensionEffects,
  traitValue,
  discloseFacts,
  factReaches,
  byDelivery,
  weekNights,
  type Role,
  type SimEvent,
} from '@payoff/engine';
import { equal, requireEvidence as check, type ShadowRun } from './capture';

// Explicit expectations from the pinned game. The recorder never uses this
// list to choose, populate, order or connect its evidence.
const order: Record<number, string[]> = {
  21: [
    'schedule',
    'plan',
    'checkRoll',
    'check',
    'refusalPolicy',
    'hold',
    'locked',
    'show',
    'gateRoll',
    'gate',
    'finish',
    'bout',
    'deviation',
    'incident',
    'callDraw',
    'call',
    'impacts',
    'recordChange',
  ],
  22: ['ownerPolicy', 'remedy', 'effect', 'term', 'components', 'charge', 'recovery', 'post'],
  26: ['end'],
};
const subject = 'C0034',
  victim = 'C0015',
  owner = 'C0001',
  booker = 'C0002',
  incident = 'W21-Sat/C21-B-1';
const deliveryIds = ['IE1291.1@C0001', 'IE1298.0@C0001', 'IE1291.0@C0001'];
function deliveries(run: ShadowRun) {
  return run.weeks[20]!.routes.filter((i) => i.incident === incident).sort(byDelivery);
}
const claims = ['E1251.0', 'E1291.0', 'E1291.1', 'E1298.0', 'E1310.0', 'E1311.0', 'E1541.0'];
export function caseFacts(run: ShadowRun) {
  return run.weeks.flatMap((w) => w.facts).filter((f) => claims.includes(f.id));
}
export function audit(run: ShadowRun) {
  const w = run.weeks;
  const counts = { weeks: w.length, attempts: 0, decisions: 0, events: 0, facts: 0, postings: 0 };
  let prev = run.opening;
  const events = new Map<string, SimEvent>();
  for (const [index, week] of w.entries()) {
    const n = index + 1;
    equal(
      [week.week, week.world.week, week.attempts, week.rngStreams],
      [n, n, week.actions.length + 1, 12],
      'boundary ' + n,
    );
    equal(week.sourceOrder, order[n] ?? [], 'producer order ' + n);
    equal(Object.keys(week.sources), week.sourceOrder, 'inventory ' + n);
    for (const k of week.sourceOrder) check(week.sources[k as keyof typeof week.sources], 'missing ' + k);
    for (const [j, a] of week.actions.entries()) {
      equal(
        [a.kind, a.key, a.issuedAttempt, a.appliedAttempt, a.id, a.method, a.controller, a.status, a.render],
        [
          a.offer.kind,
          a.offer.key,
          j + 1,
          j + 2,
          'w' + n + '/reply/' + (j + 1),
          'takeProposal',
          'study',
          'accepted',
          'unobserved',
        ],
        'action ' + n,
      );
      equal(
        a.policyAtIssue,
        a.kind === 'refusal' ? week.sources.refusalPolicy : a.kind === 'recovery' ? week.sources.ownerPolicy : null,
        'issuance ' + n,
      );
      equal(a.answer, a.offer.proposal, 'answer ' + n);
    }
    equal(week.opening, prev.promotion!.cash, 'opening ' + n);
    equal(week.closing, week.world.promotion!.cash, 'closing ' + n);
    equal(week.opening + week.ledger.reduce((sum, l) => sum + l.amount, 0), week.closing, 'reconciliation ' + n);
    let seq = prev.nextLedgerSeq,
      ev = prev.nextEventSeq;
    for (const line of week.ledger) equal([line.seq, line.week], [seq++, n], 'ledger sequence');
    for (const event of week.events) {
      equal([event.id, event.week], ['E' + ev++, n], 'event sequence');
      events.set(event.id, event);
    }
    equal([ev, seq], [week.world.nextEventSeq, week.world.nextLedgerSeq], 'next sequence');
    equal(week.facts, discloseFacts(week.events), 'disclosure ' + n);
    const previousIds = new Set(prev.inbox.map((i) => i.id));
    equal(
      week.routes,
      week.world.inbox.filter((i) => !previousIds.has(i.id)),
      'routing ' + n,
    );
    const person = week.world.wrestlers[subject];
    equal(
      week.state,
      person
        ? {
            deal: person.deal?.key ?? null,
            status: person.status,
            remaining: person.suspendedWeeksLeft,
            appearances: week.summary.appearances[subject] ?? 0,
            doBusiness: person.doBusiness,
            promoterLoyalty: person.promoterLoyalty,
          }
        : null,
      'roster ' + n,
    );
    counts.attempts += week.attempts;
    counts.decisions += week.actions.length;
    counts.events += week.events.length;
    counts.facts += week.facts.length;
    counts.postings += week.ledger.length;
    prev = week.world;
  }
  equal(
    counts,
    { weeks: 26, attempts: 83, decisions: 57, events: 1612, facts: 1340, postings: 2341 },
    'pinned inventory',
  );
  function requireEvent(id: string, kind: string, n: number) {
    const e = events.get(id);
    check(e && e.type === kind && e.week === n, 'source ' + id);
    return e;
  }
  const arrival = requireEvent('E650', 'arrival', 11),
    hire = requireEvent('E940', 'hire', 16);
  equal(
    [arrival.payload.wrestlerId, hire.payload.wrestlerId, requireEvent('E941', 'deal', 16).payload.key],
    [subject, subject, 'C0034/1'],
    'tenure',
  );
  const prior = w[19]!.world,
    a = w[20]!,
    b = w[21]!,
    end = w[25]!;
  const s = a.sources,
    t = b.sources;
  const plan = s.plan!,
    hold = s.hold!,
    gate = s.gate!,
    bout = s.bout!,
    inc = s.incident!,
    call = s.call!,
    remedy = t.remedy!,
    term = t.term!,
    charge = t.charge!;
  equal(
    [
      s.check!.event,
      hold.event,
      s.locked!.event,
      s.show!.event,
      gate.event,
      bout.event,
      s.deviation!.event,
      call.event,
      term.event,
      t.recovery!.event,
      end.sources.end!.event,
    ],
    ['E1250', 'E1251', 'E1256', 'E1289', 'E1290', 'E1291', 'E1292', 'E1298', 'E1310', 'E1311', 'E1541'],
    'source aliases',
  );
  equal(
    [s.schedule!.host, s.schedule!.town, s.schedule!.night],
    [prior.promotion!.id, 'T-A', weekNights(a.summary.calendar).find((n) => n.day === 'Sat')],
    'schedule',
  );
  equal(
    [plan.assignment, s.show!.assignment, s.show!.day, s.show!.town],
    [s.schedule!.assignment, s.schedule!.assignment, 'Sat', 'T-A'],
    'show assignment',
  );
  const planned = a.answers.cards!.big!.matches[plan.position]!;
  equal(
    [plan.card, planned.id, planned.wrestlers, planned.plannedWinner, planned.finish],
    ['C21-B', 'C21-B-1', [victim, subject], victim, 'clean'],
    'planned loser',
  );
  for (const m of [plan.match, s.locked!.match, bout.match, a.summary.cards.big!.matches[plan.position]])
    equal(m, planned, 'slot version');
  for (const k of [s.check!.booking, hold.booking, s.locked!.booking, gate.booking, bout.booking])
    equal(k, plan.booking, 'booking link');
  equal(
    [s.locked!.document, bout.slot, bout.occurrence, gate.hold],
    [plan.document, plan.slot, s.show!.occurrence, hold.hold],
    'gate and performance',
  );
  const keys = [
    plan.assignment,
    plan.document,
    plan.slot,
    plan.booking,
    hold.hold,
    bout.occurrence,
    bout.bout,
    inc.case,
    remedy.action,
    term.restriction,
    charge.charge,
  ];
  check(keys.every((k) => typeof k === 'string' && k.length > 0) && new Set(keys).size === keys.length, 'typed tokens');
  const decision = a.actions[2]!,
    response = b.actions[0]!;
  check(decision.offer.kind === 'refusal' && response.offer.kind === 'recovery', 'decision family');
  equal(
    [decision.actor, decision.policy, decision.id, decision.answer, hold.response],
    [owner, 'old_schooler', hold.answer, 'call_bluff', 'call_bluff'],
    'refusal action',
  );
  equal(plan.answer, a.actions[1]!.id, 'card decision');
  equal(
    s.refusalPolicy,
    { policy: decision.policy, record: hold.situation.doBusiness, threshold: 50, choice: decision.answer },
    'refusal policy',
  );
  check(s.refusalPolicy!.record >= s.refusalPolicy!.threshold, 'bluff threshold');
  equal([hold.payRoll, hold.threatRoll], [false, false], 'untaken responses');
  equal(hold.choices, ['change_finish', 'pay', 'threaten', 'call_bluff'], 'menu');
  equal(hold.situation, decision.offer.situation, 'original offer');
  equal(
    [hold.situation.expectedGate, hold.situation.payoffCost, hold.trailingPay, hold.gatePerShow, hold.nights],
    [255707.5, 55775, 27887.25, 255707.5, 1],
    'terms',
  );
  const game = loadPinnedConstants(),
    p = prior.wrestlers[subject]!,
    ego = traitValue(prior.characters[subject]!, 'ego');
  equal(
    s.checkRoll!.inputs,
    {
      doBusiness: p.doBusiness,
      ego,
      promoterLoyalty: p.promoterLoyalty,
      stakes: 1,
      biggerStar: p.starPower > prior.wrestlers[victim]!.starPower,
      precedent: p.refusalPrecedent + prior.promotion!.rosterPrecedent,
    },
    'private refusal inputs',
  );
  equal(s.gateRoll!.inputs, { doBusiness: p.doBusiness, ego, stakes: 1 }, 'private gate inputs');
  for (const [roll, logit, spread, id, kind] of [
    [s.checkRoll!, refusalLogit(s.checkRoll!.inputs, game), 0.5, s.check!.event, 'refusal_check'],
    [s.gateRoll!, doubleCrossLogit(s.gateRoll!.inputs, game), 0.8, gate.event, 'double_cross_decision'],
  ] as const) {
    const rng = new RngStream(roll.before);
    equal([rng.normal(), rng.nextFloat(), rng.snapshot()], [roll.noise, roll.sample, roll.after], 'private draw ' + id);
    equal(roll.p, 1 / (1 + Math.exp(-(logit + spread * roll.noise))), 'probability ' + id);
    const payload = requireEvent(id, kind, 21).payload;
    equal([payload.p, roll.sample < roll.p, payload.matchId], [roll.p, true, planned.id], 'threshold ' + id);
  }
  const selector = new RngStream(s.checkRoll!.after);
  equal(
    [selector.nextFloat(), hold.night, gate.cardNight, gate.scheduled, gate.decision],
    [hold.sample, 0, 0, 0, true],
    'selected night',
  );
  equal(s.gateRoll!.after, a.world.rng.refusal, 'gate stream');
  const finish = s.finish!;
  equal(finish.people, planned.wrestlers, 'finish direction');
  equal(
    finish.natural,
    finish.inputs.map((input, i) => finish.samples[i]! < coopProbability({ ...input, phase: 'finish' }, game)),
    'normal choices',
  );
  equal(
    [finish.natural, finish.forced],
    [[true, true], { wrestlerId: subject, cooperate: false }],
    'effective override',
  );
  const rollEvent = requireEvent(s.check!.event, 'refusal_check', 21);
  const refusal = requireEvent(hold.event, 'refusal', 21);
  const show = requireEvent(s.show!.event, 'show', 21);
  const cross = requireEvent(gate.event, 'double_cross_decision', 21);
  const deviation = requireEvent(s.deviation!.event, 'blown_finish', 21);
  equal(
    [
      rollEvent.payload.refused,
      rollEvent.payload.loser,
      rollEvent.payload.stakes,
      s.check!.setting,
      s.check!.personal,
      s.check!.roster,
      refusal.payload.response,
      refusal.payload.cost,
      refusal.payload.outcome,
    ],
    [true, subject, 1, 'big', p.refusalPrecedent, prior.promotion!.rosterPrecedent, hold.response, 0, 'bluff_called'],
    'refusal source',
  );
  equal(
    [requireEvent(s.locked!.event, 'cards_locked', 21).payload.big, show.payload.cardId, show.townId, show.day],
    [plan.card, plan.card, s.schedule!.town, s.show!.day],
    'show source',
  );
  equal(
    [cross.payload.doubleCross, cross.payload.wrestlerId, deviation.payload.offenders, deviation.payload.booked],
    [gate.decision, subject, s.deviation!.offenders, { winner: planned.plannedWinner, finish: planned.finish }],
    'deviation source',
  );
  const result = requireEvent(bout.event, 'match_result', 21);
  for (const e of [cross, result, deviation])
    equal(
      [e.showId, e.payload.matchId, e.townId, e.participants],
      [show.showId, planned.id, s.schedule!.town, planned.wrestlers],
      'same occurrence',
    );
  equal(
    [show.showId + '/' + planned.id, inc.pending.matchId, inc.pending.townId],
    [incident, planned.id, show.townId],
    'incident occurrence',
  );
  const outcomes = a.events.filter(
    (e) => e.type === 'match_result' && e.day === 'Sat' && e.payload.matchId === planned.id,
  );
  equal(outcomes, [result], 'single match');
  equal(
    [
      result.payload.choices,
      result.payload.minutes,
      result.payload.finish,
      result.payload.starsDisplay,
      result.payload.winnerId,
    ],
    [bout.outcome.choices, 8, 'no_contest', 1.25, null],
    'official result',
  );
  equal(
    [
      bout.outcome.finish,
      bout.outcome.minutes,
      bout.outcome.starsDisplay,
      bout.outcome.choices?.[subject]?.[3],
      bout.outcome.choices?.[victim]?.[3],
    ],
    ['no_contest', 8, 1.25, false, true],
    'decision to finish',
  );
  equal(
    [s.deviation!.bout, s.deviation!.offenders, inc.bout, inc.pending.incident, inc.pending.victim],
    [bout.bout, [subject], bout.bout, incident, victim],
    'offender and victim',
  );
  equal(a.world.pendingRecoveries, [inc.pending], 'open case');
  equal(b.world.pendingRecoveries, [], 'case closed');
  const impacts = s.impacts!;
  equal([impacts.bout, impacts.victim, impacts.offender], [bout.bout, victim, subject], 'affinity cause');
  equal(
    impacts.shifts.map((row) => [row.holder, row.other, row.delta]),
    [
      [victim, subject, -20],
      [booker, subject, -25],
      [owner, subject, -25],
    ],
    'directed impact',
  );
  for (const row of impacts.shifts)
    equal(row.after, Math.min(100, Math.max(0, row.prior + row.delta)), 'affinity change');
  equal(
    [s.recordChange!.bout, s.recordChange!.person, s.recordChange!.afterPenalty],
    [bout.bout, subject, s.recordChange!.ordinary - 35],
    'business penalty',
  );
  equal(s.recordChange!.afterPenalty, a.state!.doBusiness, 'public record');

  const tie = tieOf(a.world.contacts, subject),
    draw = s.callDraw!;
  check(tie, 'caller tie');
  equal(
    [call.case, call.contact, call.name, call.stake, draw.honesty],
    [inc.case, tie.contact.id, tie.contact.name, tie.stake, tie.contact.honesty],
    'outside office',
  );
  equal(
    [call.contact, call.stake, call.report.account, draw.truth],
    ['X1', 'grudge', 'reliable', 'reliable'],
    'pinned contact',
  );
  const phone = requireEvent(call.event, 'contact_call', 21);
  equal(
    [phone.payload.honest, phone.payload.stake, phone.payload.incident, phone.payload.account, phone.payload.about],
    [call.report.honest, call.stake, incident, call.report.account, subject],
    'phone source',
  );
  const disposition = inc.pending.disposition[subject]!;
  equal(draw.before, prior.rng.info, 'information origin');
  const info = new RngStream(draw.before);
  equal([info.nextFloat(), info.nextFloat(), info.snapshot()], [draw.u, draw.v, draw.after], 'caller draws');
  equal(draw.after, a.world.rng.info, 'information stream');
  equal(trulyReliable(disposition, game), draw.truth === 'reliable', 'private truth');
  equal(
    contactAccount({ disposition, honesty: draw.honesty, stake: tie.stake }, game, new RngStream(draw.before)),
    call.report,
    'caller report',
  );
  equal(
    [response.actor, response.policy, response.id, remedy.case, response.offer.incident.id],
    [owner, 'old_schooler', remedy.answer, inc.case, incident],
    'recovery authority',
  );
  equal(
    [term.answer, term.action, term.person, term.weeks, t.recovery!.answer, t.recovery!.action],
    [response.id, remedy.action, subject, 4, response.id, remedy.action],
    'discipline links',
  );
  const review = response.offer.incident;
  equal(
    [review.legal, review.findings, review.accounts, review.phase],
    [{ fire: true, suspendWeeks: [2, 8], storyAngle: true, verify: true }, {}, { [subject]: 'reliable' }, 'first'],
    'recovery options',
  );
  equal([remedy.findingRun, remedy.verifyRequested, review.canVerify], [false, false, true], 'verification skipped');
  const policy = t.ownerPolicy!;
  equal(
    [
      policy.policy,
      policy.fire,
      policy.canSideline,
      policy.canVerify,
      review.available - review.activeOffenders >= 2 * game.MIN_CARD_MATCHES,
    ],
    ['old_schooler', false, true, true, true],
    'recovery policy',
  );
  equal(
    policy.beliefs.map((v) => v.finding),
    ['reliable', 'unreliable', null],
    'policy order',
  );
  for (const row of policy.beliefs) {
    const input: typeof review = {
      ...review,
      findings: row.finding ? { [subject]: row.finding as 'reliable' | 'unreliable' } : {},
    };
    equal(
      [row.subject, row.prior, row.account, row.probability, row.probability >= 0.5],
      [subject, game.OWNER_PRIOR_RELIABLE_HIGH, call.report.account, reliabilityBelief(subject, input, game), true],
      'owner belief',
    );
  }
  equal(remedy.plan, { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, 'chosen plan');
  equal(response.answer, remedy.plan, 'applied recovery');
  const disciplinary = requireEvent(term.event, 'suspension', 22).payload;
  const fx = t.effect!,
    sr = new RngStream(fx.before);
  equal(
    [fx.before, sr.normal(), sr.normal(), sr.snapshot()],
    [a.world.rng.refusal, fx.z1, fx.z2, fx.after],
    'discipline draws',
  );
  equal(
    suspensionEffects(fx.loyalty, fx.ego, fx.z1, fx.z2),
    { doBusiness: disciplinary.doBusiness, promoterLoyalty: disciplinary.promoterLoyalty },
    'discipline effects',
  );
  equal(
    [
      disciplinary.incident,
      disciplinary.weeks,
      disciplinary.returnWeek,
      requireEvent(t.recovery!.event, 'recovery', 22).payload.popularity,
    ],
    [incident, 4, 26, 5],
    'discipline and town',
  );
  const cost = t.components!,
    { charge: chargeKey, ...line } = t.post!;
  equal(
    [charge.action, charge.case, charge.charge, charge.crew, charge.cost, charge.order, charge.townId],
    [remedy.action, inc.case, chargeKey, inc.pending.crew, 137154, 0, 'T-A'],
    'assessment link',
  );
  equal(
    [cost.rentBase, cost.travelC, cost.productionC, cost.rentBase + cost.travelC + cost.productionC],
    [108000, 19154, 10000, charge.cost],
    'charge components',
  );
  equal(
    [line.seq, line.amount, line.account, line.townId],
    [1972, -charge.cost, 'make_it_right', charge.townId],
    'debit',
  );
  equal(
    [...a.ledger, ...b.ledger].filter((l) => l.account === 'make_it_right' || l.account === 'refusal_payoff'),
    [line],
    'unpaid alternative and single posting',
  );
  equal(
    w.slice(21).map((x) => [x.state!.status, x.state!.remaining, x.state!.appearances, x.state!.deal]),
    [3, 2, 1, 0, 0].map((left, i) => [i === 4 ? 'active' : 'suspended', left, i === 4 ? 5 : 0, 'C0034/1']),
    'served term',
  );
  equal(
    end.sources.end,
    { event: 'E1541', scope: 'combined', person: subject, before: 0, status: 'active' },
    'scope of clearance',
  );
  equal(requireEvent('E1541', 'suspension_end', 26).participants, [subject], 'end subject');
  const appearances = end.events
    .filter((e) => e.type === 'match_result' && e.participants.includes(subject))
    .map((e) => e.id);
  equal(appearances, ['E1551', 'E1562', 'E1573', 'E1584', 'E1595'], 'later appearances');
  const received = deliveries(run);
  equal(
    received.map((it) => it.id),
    deliveryIds,
    'owner delivery',
  );
  equal(
    received.map((it) => [it.channel, it.deliveredWeek, it.deliveredPhase, it.sender, it.recipient]),
    [
      ['office_memo', 21, 'night', booker, owner],
      ['phone_call', 21, 'end_of_week', 'X1', owner],
      ['sports_page', 22, 'start_of_week', 'press:T-A', owner],
    ],
    'delivery cutoffs',
  );
  equal(remedy.items, deliveryIds, 'evidence order');
  equal(response.offer.items, received, 'recovery evidence');
  const facts = caseFacts(run);
  equal(
    facts.map((f) => f.id),
    claims,
    'case claims',
  );
  equal(
    facts.map((f) => f.audience),
    ['office', 'public', 'office', 'involved', 'office', 'office', 'office'],
    'disclosure classes',
  );
  equal(
    facts[0]!.content,
    { matchId: 'C21-B-1', cardId: 'C21-B', response: 'call_bluff', outcome: 'bluff_called', cost: 0 },
    'office answer',
  );
  equal(
    facts[2]!.content,
    {
      matchId: 'C21-B-1',
      booked: { winner: victim, finish: 'clean' },
      actual: { winner: null, finish: 'no_contest' },
      offenders: [subject],
    },
    'office claim',
  );
  equal(facts[3]!.content, { incident, about: subject, account: 'reliable', contactId: 'X1' }, 'account claim');
  equal(facts[4]!.content, { incident, weeks: 4, returnWeek: 26 }, 'term claim');
  equal(
    facts[5]!.content,
    {
      incident,
      matchId: 'C21-B-1',
      offenders: [subject],
      victim,
      storyAngle: false,
      suspendWeeks: 4,
      makeItRight: true,
      fire: false,
    },
    'recovery claim',
  );
  equal(facts[6]!.content, {}, 'status claim');
  equal(
    facts.map((f) => [f.week, f.phase, f.day]),
    [
      [21, 'start_of_week', null],
      [21, 'night', 'Sat'],
      [21, 'night', 'Sat'],
      [21, 'end_of_week', null],
      [22, 'start_of_week', null],
      [22, 'start_of_week', null],
      [26, 'start_of_week', null],
    ],
    'claim clock',
  );
  equal(facts[3]!.recipients, [owner], 'caller privacy');
  equal(
    facts[1]!.content,
    {
      matchId: 'C21-B-1',
      cardId: 'C21-B',
      cardKind: 'big',
      position: 'opener',
      winnerId: null,
      finish: 'no_contest',
      minutes: 8,
    },
    'public claim',
  );
  for (const it of received) equal(it.content, facts.find((f) => f.id === it.factRef)?.content, 'delivery origin');
  return {
    counts,
    arrival: arrival.id,
    hire: hire.id,
    deal: a.state!.deal,
    match: result.id,
    sequence: line.seq,
    end: end.sources.end!.event,
    firstReturn: appearances[0],
    appearances,
  };
}

export const cutoffs = ['refusal', 'saturday', 'phone', 'morning', 'discipline', 'week25', 'clearance'] as const;
export const roles = ['crowd', 'owner', 'booker', 'announcer', 'Shadow', 'Fenton'] as const;
const viewers: Record<(typeof roles)[number], { id: string; roles: Role[] }> = {
  crowd: { id: '', roles: [] },
  owner: { id: owner, roles: ['owner'] },
  booker: { id: booker, roles: ['booker'] },
  announcer: { id: 'C0003', roles: ['announcer'] },
  Shadow: { id: subject, roles: [] },
  Fenton: { id: victim, roles: [] },
};
// A role can qualify for a claim without having an inbox receipt. None
// of these outputs certifies that a human saw a screen or believed a report.
export function history(run: ShadowRun) {
  audit(run);
  const facts = structuredClone(caseFacts(run));
  const inbox = structuredClone(deliveries(run));
  const plan = structuredClone(run.weeks[20]!.sources.plan!.match);
  return (role: (typeof roles)[number], at: (typeof cutoffs)[number]) => {
    check(roles.includes(role) && cutoffs.includes(at), 'unsupported role or cutoff');
    const viewer = viewers[role],
      n = cutoffs.indexOf(at);
    const eligible = facts
      .filter((f) => cutoffs.indexOf(issued(f.id)) <= n && factReaches(f, viewer))
      .map((f) => ({ id: f.id, claim: f.claim, content: structuredClone(f.content) }));
    const received = inbox
      .filter(
        (it) =>
          it.recipient === viewer.id && n >= (it.deliveredWeek === 22 ? 3 : it.deliveredPhase === 'night' ? 1 : 2),
      )
      .map((it) => ({
        id: it.id,
        channel: it.channel,
        sender: it.sender,
        claim: it.factRef,
        week: it.deliveredWeek,
        phase: it.deliveredPhase,
      }));
    const participation: { kind: string; choice: unknown }[] = [];
    if (role === 'booker')
      participation.push({ kind: 'booking', choice: { winner: plan.plannedWinner, finish: plan.finish } });
    if (role === 'owner') {
      participation.push({ kind: 'refusal', choice: eligible.find((x) => x.claim === 'refusal')!.content.response });
      if (n >= 4)
        participation.push({ kind: 'recovery', choice: eligible.find((x) => x.claim === 'recovery')!.content });
    }
    return { role, at, eligible, received, participation };
  };
}
function issued(id: string): (typeof cutoffs)[number] {
  switch (id) {
    case 'E1251.0':
      return 'refusal';
    case 'E1291.0':
    case 'E1291.1':
      return 'saturday';
    case 'E1298.0':
      return 'phone';
    case 'E1310.0':
    case 'E1311.0':
      return 'discipline';
    case 'E1541.0':
      return 'clearance';
    default:
      throw Error('unknown claim');
  }
}
