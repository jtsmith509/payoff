import { same, check, plans } from './scenarios';
import type { Observed } from './observe';
import { allowance, dues, budgetBook, cash, post } from './books';
import { visitors } from './visits';

function performances(x: Observed, budget: ReturnType<ReturnType<typeof budgetBook>>) {
  const {
    lane,
    trace,
    result: { summary, ledger, events },
  } = x;
  const outcomes = events.filter((e) => e.type === 'night_settled' || e.type === 'show_cancelled');
  same(trace.shows.length, outcomes.length, 'show population');
  const included: number[] = [];
  const rows = trace.shows.map((s, i) => {
    const end = outcomes[i]!,
      cancelled = end.type === 'show_cancelled',
      id = lane + '/' + end.showId;
    same([end.day, end.townId, cancelled], [s.day, s.town, s.actual.length === 0], 'outcome');
    const card = [summary.cards.loop, summary.cards.big].find((a) => a?.id === s.card)!;
    same([s.kind, s.planned], [card.kind, card.matches.map((m) => m.id)], 'locked booking');
    const here = events.filter((e) => e.showId === end.showId);
    const matches = here.filter((e) => e.type === 'match_result'),
      dropped = here.filter((e) => e.type === 'match_dropped');
    same(
      matches.map((m) => m.payload.matchId),
      s.actual,
      'performance',
    );
    const town = summary.towns.find((t) => t.townId === s.town)!;
    const occurrence = trace.shows.slice(0, i).filter((t) => t.town === s.town).length;
    const promise = town.promises[occurrence]!;
    same(
      [promise.spend, promise.advertisedAppeal, promise.cancelled],
      [s.promise.spend, s.advertised.reduce((sum, k) => sum + s.lockedAppeals[k]!, 0), cancelled],
      'advertised promise',
    );
    const lines = ledger.filter((l) => l.day === s.day && l.townId === s.town);
    included.push(...lines.map((l) => l.seq));
    const special = s.kind === 'tentpole';
    const night = summary.nights.find((n) => n.day === s.day);
    if (cancelled) {
      const lost = special ? budget.effect : 0;
      same(s.prepaid, lost, 'prepaid');
      same(
        [lines, night, end.payload.prepaidEventBudget, promise.delivered, dropped.map((m) => m.payload.matchId)],
        [[], undefined, lost || undefined, 0, s.planned],
        'cancelled evidence',
      );
    } else {
      check(night && night.cardId === card.id && night.townId === s.town, 'settlement');
      const total = (account: string) => lines.reduce((a, l) => a + (l.account === account ? l.amount : 0), 0);
      same(
        [
          total('gate'),
          total('concessions'),
          -total('payoff'),
          -total('rent'),
          -total('travel'),
          -total('production'),
          total('attraction_fee') || 0,
          lines.reduce((a, l) => a + l.amount, 0),
        ],
        [
          night.gate,
          night.concessions,
          night.payoffPool,
          night.rent,
          night.travel,
          night.production,
          -Number(end.payload.attractionFee ?? 0) || 0,
          night.net,
        ],
        'night ledger',
      );
      same(end.payload.net, night.net, 'night net');
    }
    return {
      id,
      day: s.day,
      town: s.town,
      card: s.card,
      kind: s.kind,
      planned: s.planned,
      advertised: s.advertised.map((k) => s.planned[k]!),
      performed: matches.map((e) => lane + '/' + e.id),
      drops: dropped.map((e) => lane + '/' + e.id),
      outcome: lane + '/' + end.id,
      cancelled,
      promise,
      repBefore: town.reputationBefore,
      repAfter: town.reputationAfter,
      revision: special ? budget.latest : null,
      prepaid: s.prepaid ?? null,
      house: night?.attendance ?? null,
      gate: night?.gate ?? null,
      net: night?.net ?? null,
      posts: lines.map((l) => post(x, l.seq)),
    };
  });
  same(
    included,
    ledger.filter((l) => l.day).map((l) => l.seq),
    'night ownership',
  );
  return rows;
}
export function history(frames: Observed[]) {
  const lane = frames[0]!.lane,
    account = budgetBook(),
    visitBook = visitors(frames[0]!);
  check(frames.at(-1)!.week === plans[lane], 'truncated path');
  return frames.map((x, i) => {
    same([x.lane, x.week, x.result.world.week], [lane, x.before.week + 1, x.week], 'clock');
    if (i) same(x.before, frames[i - 1]!.result.world, 'discontinuity');
    const { postings, opening, closing } = cash(x),
      budget = account(x),
      weekly = dues(x),
      shows = performances(x, budget),
      visit = visitBook(x);
    const origins = new Map<string, string>();
    function link(p: string, source: string) {
      check(!origins.has(p), 'duplicate payment');
      origins.set(p, source);
    }
    for (const d of weekly) link(d.posting, d.id);
    if (budget.revision) for (const p of budget.revision.posts) link(p, budget.revision.id);
    for (const show of shows)
      for (const p of show.posts) link(p, p === visit?.fee?.posting ? visit.fee.id : show.outcome);
    same(origins.size, postings.length, 'unbound spending');
    const book = postings.map((p) => {
      const cause = origins.get(p.id);
      check(cause, 'missing cause');
      return { ...p, cause };
    });
    return {
      lane,
      week: x.week,
      opening,
      closing,
      book,
      budget,
      shows,
      visit,
      dues: weekly,
      allowance: allowance(x),
      yearEnd: x.result.summary.yearEnd ?? null,
    };
  });
}
