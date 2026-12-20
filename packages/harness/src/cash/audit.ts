import { loadPinnedConstants } from '@payoff/constants';
import {
  cents,
  discloseFacts,
  gatePayoff,
  hallFee,
  overhead,
  production,
  promotionSpend,
  rent,
  showRevenue,
  staffSalaries,
  travel,
  refusalKey,
  recoveryKey,
  type LedgerEntry,
} from '@payoff/engine';
import { cases, type Trial } from './capture';
import { check, equal, type Charge, type Trace } from './observe';

// Independent uninstrumented control totals. Attribution still has to pass
// the decision, admission and discharge checks for each individual item.
const controls = [
  [89, 62, 48, 3827044],
  [90, 61, 52, 3742229],
  [90, 59, 46, 3771269],
  [90, 62, 48, 2869754],
  [89, 68, 52, 3827044],
  [91, 65, 55, 3559181],
  [90, 65, 55, 3696335],
  [89, 70, 60, 3835268],
  [91, 65, 55, 3559181],
];
function charges(x: Trial) {
  const { name, opening: w, decisions, answers, result, trace } = x;
  const promo = w.promotion!,
    c = loadPinnedConstants();
  const events = result.events.filter((e) => e.type === 'refusal' || e.type === 'recovery');
  const uses = decisions.map((x) => x.offer).filter((d) => d.kind === 'refusal' || d.kind === 'recovery');
  const actions: Trace['actions'] = [],
    due: Charge[] = [];
  equal(uses.length, events.length, 'uses');
  for (const [i, d] of uses.entries()) {
    const e = events[i]!,
      p = e.payload,
      key = d.key,
      action = name + '/action/' + key,
      use = name + '/use/' + key;
    const base = {
      id: name + '/charge/' + key,
      issuer: promo.id,
      week: w.week + 1,
      action,
      use,
      status: 'assessed',
      currency: 'USD',
    } as const;
    if (d.kind === 'refusal') {
      const s = d.situation,
        party = s.wrestlerId,
        answer = answers.refusals?.[key];
      const card = s.cardKind === 'loop' ? answers.cards?.loop : answers.cards?.big;
      const m = card?.matches.find((m) => m.id === s.matchId);
      check(answer && m && card, 'missing response or booking');
      const pay = w.history.slice(-4).map((h) => h.pay[party] ?? 0);
      equal(pay.length, 4, 'pay history');
      const average = pay.reduce<number>((a, b) => a + b, 0) / 4,
        quoted = Math.round(2 * Math.max(0, average));
      equal(
        [e.type, p.matchId, p.cardId, p.wrestlerId, p.response, p.cost, key, s.payoffCost, m.plannedWinner, m.finish],
        [
          'refusal',
          m.id,
          card.id,
          party,
          answer,
          answer === 'pay' ? quoted : 0,
          refusalKey(s),
          quoted,
          s.opponentId,
          s.finish,
        ],
        'paid refusal source',
      );
      check(m.wrestlers.includes(party) && party !== s.opponentId, 'refuser');
      actions.push({
        id: action,
        use,
        key,
        event: e.id,
        incident: null,
        match: m.id,
        answer,
        quoted,
        outcome: String(p.outcome),
      });
      if (answer === 'pay')
        due.push({
          ...base,
          amount: -quoted,
          incident: null,
          account: 'refusal_payoff',
          party,
          town: null,
          inputs: { rule: 'payoffCost', pay, average, opponent: s.opponentId, cardKind: s.cardKind, finish: s.finish },
        });
    } else {
      const incident = d.incident.id,
        prior = w.pendingRecoveries.find((r) => r.incident === incident);
      const answer = answers.recoveries?.[key];
      check(prior && answer && !answer.verify, 'missing recovery use');
      equal(
        [e.type, key, p.incident, p.matchId, p.townId, p.makeItRight, p.fire, p.suspendWeeks, p.storyAngle],
        [
          'recovery',
          recoveryKey(d.incident),
          incident,
          prior.matchId,
          prior.townId,
          answer.makeItRight,
          answer.fire,
          answer.suspendWeeks,
          answer.storyAngle,
        ],
        'remedy source',
      );
      const outcome = answer.fire ? 'free' : answer.makeItRight ? 'restitution' : 'declined';
      actions.push({
        id: action,
        use,
        key,
        event: e.id,
        incident,
        match: prior.matchId,
        answer,
        quoted: null,
        outcome,
      });
      if (outcome !== 'restitution') continue;
      const town = prior.townId,
        capacity = w.towns.find((r) => r.id === town)!.capacity;
      const hall = hallFee(w.halls, capacity),
        crew = prior.crew,
        financialMgmt = promo.staff.owner.grades.financialMgmt,
        dial = promo.dials.production;
      const inputs = {
        rule: 'makeItRightCost',
        crew,
        capacity,
        hall: hall ?? null,
        financialMgmt,
        dial,
        rent: rent(cents(0), c, hall),
        travel: travel(crew, financialMgmt, c),
        production: production(dial, c),
      };
      due.push({
        ...base,
        incident,
        account: 'make_it_right',
        amount: -(inputs.rent + inputs.travel + inputs.production),
        party: null,
        town,
        inputs,
      });
    }
  }
  equal(trace.actions, actions, 'decision to event');
  equal(trace.admissions, due, 'admission inventory');
  return due;
}
type Term = { id: string; rule: string; inputs: unknown };
export function verify(x: Trial) {
  const { name, opening: w, result, trace: t } = x;
  const { ledger, world, summary, events, facts } = result;
  const c = loadPinnedConstants(),
    week = w.week + 1,
    host = w.promotion!,
    staff = host.staff,
    financialMgmt = staff.owner.grades.financialMgmt;
  const due = charges(x),
    terms: Term[] = [],
    book = name + '/books',
    history = world.history.at(-1)!;
  equal(
    [ledger.length, events.length, facts.length, summary.closingCash],
    controls[cases.indexOf(name)],
    'control totals',
  );
  equal([world.week, week, summary.calendar.week, history.week], [week, week, week, week], 'period');
  equal(facts, discloseFacts(events), 'facts');
  const discharges: Trace['discharges'] = [],
    movements: Trace['movements'] = [];
  let cash = Number(host.cash);
  function post(
    account: LedgerEntry['account'],
    amount: number,
    inputs: unknown,
    party: string | null = null,
    night: (typeof summary.nights)[number] | null = null,
    q?: Charge,
  ) {
    const seq = w.nextLedgerSeq + movements.length,
      id = book + '/' + seq,
      day = night?.day ?? null,
      townId = night?.townId ?? q?.town ?? null;
    const direct = q ? null : [name, 'terms', day ?? 'week', account, party ?? 'office'].join('/');
    if (q) discharges.push({ charge: q.id, action: q.action, use: q.use, posting: id, seq });
    else terms.push({ id: direct!, rule: account, inputs });
    check(Number.isSafeInteger(amount) && Number.isSafeInteger(cash + amount), 'exact cents');
    const line = { seq, week, day, townId, account, amount: cents(amount), party };
    movements.push({
      id,
      book,
      host: host.id,
      charge: q?.id ?? null,
      direct,
      line,
      currency: 'USD',
      before: cash,
      after: cash + amount,
    });
    cash += amount;
  }
  equal([summary.nights.length, history.shows.length, t.nights.length], [5, 5, 5], 'five held dates');
  for (const [i, n] of summary.nights.entries()) {
    const pub = history.shows[i]!,
      before = cash;
    const members = pub.lineup.flatMap((m) => m.wrestlers).map((id) => ({ id, deal: world.wrestlers[id]!.deal! }));
    const recipients = members.map(({ id, deal }) => ({ id, points: deal.points }));
    equal(
      t.nights[i],
      { day: n.day, town: n.townId, attendance: n.attendance, price: n.price, recipients },
      'participants and prices',
    );
    equal([pub.week, pub.attendance, pub.price, pub.townId], [week, n.attendance, n.price, n.townId], 'night');
    const input = { attendance: n.attendance, ticketPrice: n.price };
    const { gate, concessions } = showRevenue(input, c);
    post('gate', gate, input, null, n);
    post('concessions', concessions, input, null, n);
    let pool = 0;
    for (const { id, deal } of members.sort((a, b) => a.id.localeCompare(b.id))) {
      const payment = gatePayoff(gate, deal.points);
      pool += payment;
      post('payoff', -payment, { gate, deal }, id, n);
    }
    const hall = hallFee(w.halls, pub.capacity),
      crew = members.length + 2;
    const costs = [rent(gate, c, hall), travel(crew, financialMgmt, c), production(host.dials.production, c)] as const;
    post('rent', -costs[0], { gate, hall: hall ?? null, capacity: pub.capacity }, null, n);
    post('travel', -costs[1], { crew, financialMgmt }, null, n);
    post('production', -costs[2], { dial: host.dials.production }, null, n);
    equal(
      [n.gate, n.concessions, n.payoffPool, n.rent, n.travel, n.production, n.net],
      [gate, concessions, pool, ...costs, cash - before],
      'night close',
    );
  }
  const payroll: Trace['payroll'] = [];
  let guarantees = 0;
  for (const id of [...world.promotion!.roster].sort()) {
    const { status, deal } = world.wrestlers[id]!;
    if (status === 'away' || status === 'suspended' || !deal) continue;
    payroll.push({ id, status, deal });
    guarantees += deal.guarantee;
    post('guarantee', -deal.guarantee, { deal, status }, id);
  }
  equal(t.payroll, payroll, 'payroll producer');
  const salaries = staffSalaries(c);
  post('staff_booker', -salaries.booker, { weekly: c.STAFF_BOOKER_WEEKLY }, staff.booker.id);
  post('staff_announcer', -salaries.announcer, { weekly: c.STAFF_ANNOUNCER_WEEKLY }, staff.announcer.id);
  post('promotion', -promotionSpend(host.dials.promotion, c), { dial: host.dials.promotion });
  post('overhead', -overhead(financialMgmt, c), { financialMgmt });
  // Separate queues discharge in the engine's specified order. Test the
  // recorded object-to-post link against this inventory, never fill it in.
  for (const account of ['refusal_payoff', 'make_it_right']) {
    for (const q of due.filter((x) => x.account === account)) post(q.account, q.amount, null, q.party, null, q);
  }
  equal(t.discharges, discharges, 'discharge inventory');
  equal(t.movements, movements, 'posting links');
  equal(
    ledger,
    movements.map((m) => m.line),
    'ledger',
  );
  const outflow = ledger.reduce((n, l) => n - Math.min(l.amount, 0), 0);
  equal(
    [
      summary.openingCash,
      summary.closingCash,
      world.promotion!.cash,
      world.nextLedgerSeq,
      history.net,
      history.outflow,
      history.guarantees,
    ],
    [host.cash, cash, cash, w.nextLedgerSeq + ledger.length, cash - host.cash, outflow, guarantees],
    'week close',
  );
  equal(
    events.filter((e) => e.type === 'week_settled').map((e) => e.payload),
    [{ openingCash: host.cash, closingCash: cash }],
    'week event',
  );
  return {
    terms,
    report: {
      name,
      week,
      opening: host.cash,
      closing: cash,
      net: cash - host.cash,
      postings: ledger.length,
      actions: t.actions.length,
      assessments: due.length,
      debited: -due.reduce((n, q) => n + q.amount, 0),
      shows: t.nights.length,
    },
  };
}
export function audit(trials: Trial[]) {
  equal(
    trials.map((x) => x.name),
    [...cases],
    'coverage',
  );
  const results = trials.map((x) => verify(x).report);
  equal(trials[1]!.opening, trials[0]!.result.world, 'Shadow origin');
  equal(trials[2]!.opening, trials[0]!.opening, 'alternate response');
  const pair = trials[4]!.result.world;
  for (const i of [5, 6, 7]) equal(trials[i]!.opening, pair, 'case lineage');
  equal(trials[8]!.opening, { ...pair, pendingRecoveries: [...pair.pendingRecoveries].reverse() }, 'reordered origin');
  equal(trials[8]!.result.ledger, trials[5]!.result.ledger, 'identical ledger');
  equal(trials[8]!.result.world, trials[5]!.result.world, 'identical world');
  const total = (k: 'shows' | 'postings' | 'actions' | 'assessments' | 'debited') =>
    results.reduce((n, r) => n + r[k], 0);
  return {
    results,
    shows: total('shows'),
    postings: total('postings'),
    actions: total('actions'),
    assessments: total('assessments'),
    debited: total('debited'),
  };
}
