import { MARKET_INDEX, type Television, type Episode, type NetworkOffer, type SimEvent } from '@payoff/engine';
import { check, same, plans } from './scenarios';
import { broadcast } from './broadcast';
import type { Observed } from './observe';

const mean = (pool: readonly Episode[]) =>
  pool.length ? Math.round((pool.reduce((s, e) => s + e.audience, 0) / pool.length) * 100) / 100 : 0;
function contract(tv: Television) {
  return {
    station: tv.station,
    status: tv.status,
    offered: tv.offered,
    from: tv.from,
    review: tv.review,
    decide: tv.decide,
    until: tv.until,
    production: tv.production,
    pilotFee: tv.pilotFee,
    fee: tv.fee,
    rolling: tv.rolling ?? false,
    network: tv.network ?? null,
  };
}
type Offer = { id: string; parent: string | null; terms: NetworkOffer | ReturnType<typeof contract>; state: string };
function station(x: Observed) {
  const { week, result, trace } = x,
    w = result.world,
    m = w.tvMarket;
  if (!m) {
    same(trace.due, undefined, 'unexpected station check');
    return null;
  }
  // A new offer enters the closing World after the station checks eligibility.
  const tv = w.tv?.offered === week + 1 ? x.before.tv : w.tv;
  const active =
    tv && (tv.status === 'offered' || tv.status === 'pilot' || (tv.status === 'renewed' && tv.until >= week + 1));
  const home = Object.entries(m.station.reach).sort((a, b) => b[1] - a[1])[0]![0];
  const shows = w.history.flatMap((h) => h.shows.filter((s) => s.townId === home && s.capacity > 0));
  const seats = shows.reduce((n, s) => n + s.capacity, 0),
    sales = shows.reduce((n, s) => n + s.attendance, 0);
  const cash = w.promotion!.cash;
  const due = week + 1 >= m.next && !active && shows.length >= 2 && sales / seats >= 0.6 && cash >= 13 * m.production;
  const test = { week: week + 1, cash, next: m.next, due };
  same(trace.due, test, 'station check');
  same(result.events.filter((e) => e.type === 'tv_offer').length, +due, 'station opportunity');
  return { ...test, active: !!active, home, seats, sales, shows: shows.length };
}
function verdict(x: Observed, tv: Television | undefined, terms: string | null) {
  const { before, week, result, trace } = x;
  const old = before.tv;
  const kind =
    old?.status === 'pilot' && old.review === week
      ? 'review'
      : (old?.status === 'pilot' && old.decide === week) ||
          (old?.status === 'renewed' && old.rolling && old.until === week)
        ? 'renewal'
        : null;
  const event = result.events.find((e) => e.type === 'tv_review' || e.type === 'tv_renewal');
  if (!kind || x.answers.owner?.television === 'off') {
    same([trace.window, event], [undefined, undefined], 'spurious review');
    return null;
  }
  check(tv && old && terms && event, 'missing review');
  const by = old.status === 'pilot' ? old.decide : old.until;
  const first = by - 5;
  const after =
    old.status === 'pilot'
      ? old.from - 1
      : (old.reviews.filter((r) => r.kind === 'renewal').at(-1)?.week ?? old.decide);
  const season = tv.episodes.filter((e) => e.week > after && e.week <= week);
  const counted = season.filter((e) => e.week >= first && e.week <= by);
  const pool = kind === 'review' && !counted.length ? season : counted;
  const score = mean(pool),
    ok = score >= 20.5;
  const actual = {
    week,
    kind,
    first,
    by,
    episodes: season.length,
    counted: counted.length,
    bar: 20.5,
    score,
    ok,
    early: mean(season.slice(0, Math.max(1, Math.min(6, Math.floor(season.length / 2))))),
    late: mean(season.slice(-6)),
  };
  same(trace.window, { weeks: pool.map((e) => e.week), kind }, 'review pool');
  same(tv.reviews.at(-1), actual, 'verdict');
  if (kind === 'renewal')
    same(
      [tv.status, tv.until],
      [ok ? 'renewed' : 'passed', old.until + (ok && old.status === 'renewed' ? 13 : 0)],
      'renewal',
    );
  return {
    event: x.lane + '/' + event.id,
    terms,
    verdict: actual,
    counted: counted.map((e) => e.week),
    used: pool.map((e) => e.week),
  };
}
function port(x: Observed, schedule: string | null, terms: string | null) {
  const { before, week, trace, result, lane } = x;
  const market = before.market;
  if (!market || before.bids?.market?.week !== week) {
    same(trace.market, undefined, 'market timing');
    return null;
  }
  const m = trace.market;
  check(schedule && terms && m && !before.admission, 'market input');
  const show = result.events.find((e) => e.type === 'show' && e.townId === market.id && e.day === 'Sat');
  check(show && before.saturdays?.some((s) => s.week === week && s.townIndex === MARKET_INDEX), 'market Saturday');
  const matches = result.events.filter((e) => e.type === 'match_result' && e.showId === show.showId);
  same(
    m.card.map((c) => c.wrestlers.toSorted()),
    matches.map((e) => e.participants),
    'market card',
  );
  const draws = m.card.slice(-2).flatMap((c, i) =>
    c.wrestlers.map((person) => ({
      person,
      known: before.tv!.recognition[person]?.[market.id] ?? 0,
      weight: i === 0 ? 0.5 : 1,
    })),
  );
  const interest = 0.15 + 0.5 * draws.reduce((n, d) => n + d.weight * d.known, 0);
  const attendance = Math.round(market.capacity * Math.min(1, interest));
  same(
    [m.town, m.capacity, m.attendance, show.payload.attendance],
    [market.id, market.capacity, attendance, attendance],
    'market house',
  );
  const gate = attendance * Number(show.payload.price);
  const lines = result.ledger.filter((l) => l.day === 'Sat' && l.townId === market.id && l.account === 'gate');
  same(
    lines.map((l) => l.amount),
    [gate],
    'market money',
  );
  return {
    scheduledBy: schedule,
    terms,
    show: lane + '/' + show.id,
    town: m.town,
    draws,
    attendance,
    gate,
    posting: lane + '/book/' + lines[0]!.seq,
  };
}
export function history(frames: Observed[]) {
  const lane = frames[0]!.lane,
    root = lane + '/',
    base = root + 'offer/',
    local = base + 'local';
  let chosen = local,
    terms: string | null = null,
    scheduled: string | null = null;
  const offersById = new Map<string, Offer>();
  const initial = frames[0]!.before;
  same(frames.length, plans[lane] - initial.week, 'career length');
  return frames.map((x, i) => {
    const { result, week, before, answers, trace } = x,
      w = result.world;
    check(x.lane === lane && week === initial.week + 1 + i && w.week === week, 'calendar');
    if (i) same(before, frames[i - 1]!.result.world, 'week continuity');
    const id = (e: SimEvent) => root + e.id;
    const tv = before.tv,
      after = w.tv;
    check(after, 'station');
    const oldEnd = trace.taken ? w.bids!.left : after;
    const events = result.events.filter((e) => e.type.startsWith('tv_'));
    const offers: Offer[] = [];
    const add = (id: string, parent: string | null, terms: Offer['terms'], state: string) => {
      check(!offersById.has(id) && (!parent || offersById.has(parent)), 'offer identity');
      const o = { id, parent, terms, state };
      offersById.set(id, o);
      offers.push(o);
    };
    const opening =
      i === 0 && tv ? { id: root + 'terms/inherited', offer: local, terms: contract(tv), previous: null } : null;
    if (opening) {
      terms = opening.id;
      add(local, null, opening.terms, 'inherited');
      for (const o of before.bids!.offers) add(base + o.id, null, o, 'letter');
    }
    if (events.some((e) => e.type === 'tv_offer')) add(local, null, contract(after), 'letter');
    const active = terms;
    const aired = broadcast(x, active);
    const review = verdict(x, oldEnd, active);
    const word = answers.owner?.bids;
    const counter = word?.counter,
      b = before.bids;
    const sent = events.find((e) => e.type === 'tv_bid_counter');
    const response = events.find((e) => e.type === 'tv_bid_answer');
    same([!!sent, !!response, !!trace.counter], [!!counter, !!counter, !!counter], 'counter inventory');
    if (counter) {
      const offer = b!.offers.find((o) => o.id === counter.offer)!;
      const option = offer.counters.find((k) => k.id === counter.term)!;
      const pool = oldEnd!.episodes.filter((e) => e.week >= b!.letters && e.week <= week);
      const score = mean(pool),
        agreed = score >= 22.5;
      same(
        trace.counter,
        pool.map((e) => e.week),
        'counter window',
      );
      same(response!.payload, { ...counter, score, bar: 22.5, agreed }, 'counter resolution');
      add(base + offer.id + '/counter', base + offer.id, { ...offer, ...option.terms }, agreed ? 'agreed' : 'refused');
    }
    const choice = events.find((e) => e.type === 'tv_bid_choice');
    const signed = word?.accept && word.accept !== 'local' ? word.accept : null;
    const deadline = b && !b.chosen && week === b.deadline && !word?.accept;
    same(!!choice, !!word?.accept || !!deadline, 'choice opportunity');
    if (choice)
      same([choice.payload.offer, choice.payload.answered], [word?.accept ?? 'local', !!word?.accept], 'authorship');
    same(!!trace.taken, !!signed, 'agreement timing');
    if (signed) {
      const amended = base + signed + '/counter';
      chosen = offersById.get(amended)?.state === 'agreed' ? amended : base + signed;
      const expected = offersById.get(chosen)!.terms as NetworkOffer;
      same(trace.taken, expected, 'selected version');
      same(
        [after.from, after.until, after.fee, after.production, after.network?.slot, after.network?.stations],
        [week + 1, week + expected.weeks, expected.fee, expected.production, expected.slot, expected.stations],
        'activated terms',
      );
      same(after.recognition, oldEnd!.recognition, 'recognition carry');
      same(after.presence?.exposure, oldEnd!.presence?.exposure, 'exposure carry');
    }
    const marketEvent = events.find((e) => e.type === 'tv_bid_market');
    if (marketEvent) {
      same(marketEvent.payload, { week: word?.market, townId: w.market!.id }, 'scheduled town');
      scheduled = id(marketEvent);
    }
    const change = events.find(
      (e) => ['tv_renewal', 'tv_answer', 'tv_cancelled'].includes(e.type) || (e.type === 'tv_bid_choice' && !!signed),
    );
    const next = change
      ? {
          id: root + 'terms/' + change.id,
          previous: active,
          offer: chosen,
          terms: contract(after),
          cause: id(change),
          effective: after.status === 'pilot' || signed ? after.from : week + 1,
        }
      : null;
    if (next) terms = next.id;
    const answer = events.find((e) => e.type === 'tv_answer');
    const reply = answers.owner?.television;
    if (answer)
      same([answer.payload.answered, answer.payload.accepted], [!!reply, reply === 'accept'], 'letter answer');
    if (reply === 'off') check(after.status === 'cancelled' && !!aired, 'cancellation');
    const actions = events.map((e) => {
      const offer =
        e.type === 'tv_bid_counter' || e.type === 'tv_bid_answer'
          ? base + counter!.offer + '/counter'
          : e.type === 'tv_episode'
            ? null
            : chosen;
      if (offer) check(offersById.has(offer), 'action offer');
      const decision =
        ['tv_bid_counter', 'tv_bid_market', 'tv_answer', 'tv_cancelled', 'tv_bid_choice'].includes(e.type) &&
        e.payload.answered !== false;
      return {
        id: id(e),
        event: e.type,
        offer,
        decision: decision ? root + week + '/owner' : null,
        // The added Saturday uses the new deal even though this week's
        // broadcast still belongs to the preceding one.
        terms: e === marketEvent ? terms : e === change ? next!.id : e.type === 'tv_offer' ? null : active,
        payload: e.payload,
      };
    });
    same(
      result.ledger.reduce((a, l) => a + l.amount, before.promotion!.cash as number),
      w.promotion!.cash,
      'books',
    );
    return {
      lane,
      week,
      opening,
      offers,
      terms: next,
      actions,
      station: station(x),
      review,
      broadcast: aired,
      market: port(x, scheduled, active),
    };
  });
}
export type Entry = ReturnType<typeof history>[number];
