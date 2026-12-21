import type { Observed } from './observe';
import { same, check } from './scenarios';
import { post } from './books';

// Each of these worlds has at most one visiting deal, already in the opening.
export function visitors(open: Observed) {
  const { before, lane } = open;
  const candidates = before.promotion!.roster.filter((id) => before.wrestlers[id]!.attraction?.deal);
  check(candidates.length <= 1, 'unmapped visit');
  const id = candidates[0],
    start = id ? before.wrestlers[id]!.attraction : null;
  const visit = lane + '/visit/' + id;
  let terms = visit + '/original';
  const seen = new Map<string, string>();
  const revisions = new Map<number, string>();
  return (x: Observed) => {
    const {
      week,
      result: { world, events, summary, ledger },
      trace,
    } = x;
    const request = x.answers.owner!.visitor ?? null;
    const actions = events.filter((e) => e.type === 'visitor'),
      action = actions[0];
    same(actions.length, request ? 1 : 0, 'request count');
    const payment = ledger.filter((l) => l.account === 'attraction_fee');
    if (!id || !start) {
      same([actions, payment, trace.fees, trace.checks, trace.ask], [[], [], [], [], undefined], 'unmapped visitor');
      return null;
    }
    const a = x.before.wrestlers[id]!.attraction!,
      b = world.wrestlers[id]!.attraction!;
    const departure = events.find((e) => e.type === 'departure' && e.participants.includes(id));
    const departed = !!departure;
    const source = action ? lane + '/' + action.id : null;
    if (request)
      same(
        [request.id, action!.payload.wrestlerId, action!.payload.towns],
        [id, id, request.towns],
        'visitor instruction',
      );
    const previous = terms;
    if (request?.counter) {
      terms = source!;
      same([action!.payload.counter, action!.payload.deal], [true, a.counter], 'counteroffer');
    }
    const deal = (request?.counter ? a.counter : a.deal)!;
    same(b.deal, deal, 'active deal');
    const dates = (x.before.saturdays ?? []).map((d) => {
      const assignment = lane + '/sat/' + d.week,
        old = revisions.get(d.week) ?? assignment + '/opening';
      const edit = request?.towns?.find((t) => t.week === d.week);
      const index = edit?.townIndex ?? d.townIndex,
        town = x.before.towns[index]!.id;
      const revision = edit ? assignment + '/' + source : old;
      revisions.set(d.week, revision);
      if (week === d.week) same(summary.nights.find((n) => n.day === 'Sat')?.townId, town, 'scheduled town');
      return {
        assignment,
        revision,
        previous: edit ? old : null,
        week: d.week,
        index,
        town,
        inside: d.week >= a.from && d.week <= a.to,
      };
    });
    same(
      dates.map((d) => ({ week: d.week, townIndex: d.index })),
      world.saturdays ?? [],
      'market instruction',
    );
    const local = request?.loss?.local ?? null,
      first = a.met?.find((m) => m.id === local) ?? null;
    const left = a.dates! - (a.worked?.length ?? 0);
    same(
      trace.ask,
      local ? { local, datesLeft: left, askedBefore: !!a.lossAsked, bars: a.manager, first } : undefined,
      'manager basis',
    );
    const reference = local ? (seen.get(local) ?? null) : null;
    same(!!first, !!reference, 'first match link');
    const refusal = !local
      ? null
      : a.lossAsked
        ? 'asked_before'
        : left !== 1
          ? 'not_last_date'
          : !first
            ? 'never_met'
            : first.house < a.manager!.house
              ? 'drew_poorly'
              : first.stars < a.manager!.stars
                ? 'poor_match'
                : null;
    const agreed = !!local && !refusal,
      bonus = agreed ? a.manager!.fee : 0;
    if (local)
      same(
        [action!.payload.local, action!.payload.agreed, action!.payload.reason, action!.payload.fee],
        [local, agreed, refusal ?? undefined, agreed ? bonus : undefined],
        'permission',
      );
    same(b.lossAgreed, agreed ? { week, fee: bonus } : a.lossAgreed, 'loss agreement');
    const met = [...(a.met ?? [])];
    const matches = events
      .filter((e) => e.type === 'match_result' && e.participants.includes(id))
      .map((e) => {
        const opponent = e.participants.find((p) => p !== id)!,
          show = lane + '/' + e.showId;
        const house = summary.nights.find((n) => n.day === e.day)!.attendance,
          stars = Number(e.payload.starsRaw);
        const key = lane + '/' + e.id;
        const initial = !seen.has(opponent);
        if (initial) {
          seen.set(opponent, key);
          met.push({ id: opponent, week, house, stars });
        }
        const card = [summary.cards.big, summary.cards.loop].find((c) => c?.id === e.payload.cardId)!;
        const plan = card.matches.find((m) => m.id === e.payload.matchId)!;
        return {
          id: key,
          show,
          day: e.day,
          town: e.townId,
          opponent,
          house,
          stars,
          initial,
          reference: seen.get(opponent)!,
          booking: plan.id,
          planned: plan.plannedWinner,
          winner: String(e.payload.winnerId),
        };
      });
    same(b.met ?? [], met, 'first meeting record');
    const worked = matches.length > 0;
    same(b.worked ?? [], [...(a.worked ?? []), ...(worked ? [week] : [])], 'dates counted');
    const answer = local
      ? {
          local,
          first: reference,
          basis: trace.ask!,
          agreed,
          reason: refusal,
          bonus,
          delivered: agreed ? matches.some((m) => m.opponent === local && m.winner === local) : null,
        }
      : null;
    let paid = false;
    const checks = matches.map((m) => {
      const defer = summary.calendar.isBigShowWeek && m.day !== 'Sat';
      const row = { id, day: m.day, town: m.town, worked: true, paid, defer };
      if (!defer) paid = true;
      return row;
    });
    same(trace.checks, checks, 'fee checks');
    same(payment.length, paid ? 1 : 0, 'payment count');
    const date = visit + '/' + week;
    function calculate() {
      const eligible = checks.findIndex((t) => !t.paid && !t.defer);
      if (eligible === -1) {
        same(trace.fees, [], 'fee basis');
        return null;
      }
      const m = matches[eligible]!,
        night = summary.nights.find((n) => n.day === m.day)!,
        gate = night.gate;
      const share = Math.round(deal.share * Math.max(0, gate - deal.over)),
        total = deal.guarantee + share + bonus;
      const line = payment[0]!;
      same(trace.fees, [{ id, day: m.day, town: m.town, seq: line.seq, gate, deal, bonus, fee: total }], 'fee basis');
      same([line.party, line.townId, line.day, line.amount], [id, m.town, m.day, -total], 'fee posting');
      return {
        id: date + '/due',
        debtor: before.promotion!.id,
        beneficiary: id,
        terms,
        consent: agreed ? source : null,
        match: m.id,
        show: m.show,
        gate,
        guarantee: deal.guarantee,
        share,
        bonus,
        total,
        posting: post(x, line.seq),
      };
    }
    const fee = calculate();
    if (departed) same([departure.payload.reason, worked, fee], ['tour_ended', false, null], 'visit end');
    return {
      id: visit,
      worker: id,
      opening: week === open.week ? start : null,
      terms,
      previous: terms === previous ? null : previous,
      deal,
      source,
      request,
      dates,
      answer,
      worked,
      used: b.worked ?? [],
      date: week >= a.from && week <= a.to ? date : null,
      matches,
      checks,
      fee,
      departed,
      departure: departure ? lane + '/' + departure.id : null,
    };
  };
}
