import { check, same } from './scenarios';
import type { Observed } from './observe';

// A path is a separate experiment. Engine event, ledger and signing IDs repeat across paths.
export function history(group: Observed[]) {
  const path = group[0]!.path,
    scope = (id: string) => path + '/' + id;
  const notices = new Map<string, string>(),
    origins = new Map<string, string>();
  const pending = new Map<string, { trigger: string; lastPay: number[] }>();
  let priorTitle: string | null = null;
  return group.map((f, i) => {
    const {
      before,
      result: { events, facts, world, ledger, summary },
      week,
      trace,
    } = f;
    same(f.path, path, 'mixed path');
    if (i) same(before, group[i - 1]!.result.world, 'continuity');
    same(summary.openingCash + ledger.reduce((s, l) => s + l.amount, 0), summary.closingCash, 'cash');
    const key = scope(String(week)),
      opening = before.promotion!.title!,
      close = world.promotion!.title!;
    const actions = events
      .filter((e) => e.type === 'deal')
      .map((e) => {
        const p = e.payload;
        check(typeof p.key === 'string', 'deal key');
        const id = scope(e.id),
          worker = e.participants[1]!,
          authority = scope(p.key);
        const from = before.wrestlers[worker]!.deal!,
          after = world.wrestlers[worker]!.deal!;
        same(p.key, from.key, 'old contract');
        const method = p.kind === 'ending' ? 'ending' : p.how;
        check(typeof method === 'string', 'missing method');
        const choice = f.decisions.find((d) =>
          method === 'raised' ? d.kind === 'owner' : d.renewal?.situation.deal.key === p.key,
        );
        const reply = choice?.renewal ?? null;
        const notice = notices.get(authority) ?? null;
        if (method === 'ending') notices.set(authority, id);
        else check(choice && (method === 'raised' || reply), 'missing resolution');
        let replacement = null;
        if (p.kind === 'renewed') {
          check(typeof p.newKey === 'string', 'new key');
          replacement = scope(p.newKey);
          same(
            after,
            { key: p.newKey, guarantee: p.guarantee, points: p.points, endsWeek: p.endsWeek, signedWeek: week },
            'signed terms',
          );
          check(!origins.has(replacement), 'duplicate signing');
          origins.set(replacement, id);
        } else same(after, from, 'changed unsigned deal');
        return {
          id,
          worker,
          authority,
          notice,
          method,
          decision: choice ? key + '/choice/' + choice.call : null,
          reply,
          heldAtOpen: opening.holder === worker,
          from,
          after,
          replacement,
          event: e,
        };
      });
    same(actions.length, trace.rounds.length + trace.raises.length + trace.notices.length, 'deal sources');
    const postings = trace.pay.map((p) => {
      const { worker, day, town, deal } = p,
        authority = scope(deal.key);
      const matches = events
        .filter(
          (e) => e.type === 'match_result' && e.day === day && e.townId === town && e.participants.includes(worker),
        )
        .map((e) => scope(e.id));
      same(matches.length > 0, p.account === 'payoff', 'worked night');
      const gateLine =
        day === null ? null : ledger.find((l) => l.account === 'gate' && l.day === day && l.townId === town)!.seq;
      return { ...p, authority, origin: origins.get(authority) ?? scope('opening'), matches, gateLine };
    });
    const exits = events
      .filter((e) => e.type === 'departure')
      .map((e) => {
        const worker = e.participants[0]!,
          x = trace.exits.find((t) => t.worker === worker)!;
        const prev = pending.get(worker);
        check(prev && before.wrestlers[worker]!.pendingDeparture, 'missing pending transition');
        same(x.leaving, e.payload.reason ?? null, 'exit reason');
        check(
          !world.promotion!.roster.includes(worker) && !postings.some((p) => p.worker === worker),
          'paid after departure',
        );
        pending.delete(worker);
        return { id: scope(e.id), worker, authority: scope(x.deal), ...prev, office: x.office, event: e };
      });
    same(exits.length, trace.exits.length, 'departure count');
    same(pending.size, 0, 'unresolved departure');
    const risks = trace.risk.map((r) => {
      const worker = r.worker,
        id = key + '/risk/' + worker,
        x = world.wrestlers[worker]!;
      const pressure = trace.pressure.find((v) => v.worker === worker)!;
      const decision = actions.find((a) => a.worker === worker && a.event.payload.kind === 'not_renewed');
      const trigger = x.pendingDeparture ? (decision?.id ?? id) : null;
      if (trigger)
        pending.set(worker, { trigger, lastPay: postings.filter((p) => p.worker === worker).map((p) => p.seq) });
      return {
        ...r,
        id,
        trigger,
        authority: scope(r.deal),
        pressure,
        previousPull: before.wrestlers[worker]?.payPull ?? 0,
        leaving: x.leaving ?? null,
        heldAtClose: close.holder === worker,
      };
    });
    const titles = events
      .filter((e) => e.type === 'title_change' || e.type === 'title_vacated')
      .map((e) => {
        const id = scope(e.id),
          prior = priorTitle;
        priorTitle = id;
        if (e.type === 'title_vacated') {
          const departure = exits.find((x) => x.worker === e.payload.holder);
          check(departure && e.payload.reason === 'departed', 'vacancy cause');
          return { id, prior, trigger: departure.id, holder: null, event: e };
        }
        const match = events.find(
          (m) => m.type === 'match_result' && m.payload.matchId === e.payload.matchId && m.showId === e.showId,
        );
        check(match, 'title match');
        return { id, prior, trigger: scope(match.id), holder: e.payload.winnerId, event: e };
      });
    const claims = trace.mail.map((m) => {
      const fact = facts.find((q) => q.id === m.factRef);
      check(fact && fact.eventRef === m.eventRef && fact.claim === m.claim, 'released fact');
      check(
        [...actions, ...exits, ...titles].some((a) => a.id === scope(fact.eventRef)),
        'claim origin',
      );
      return { ...m, source: scope(fact.eventRef), fact };
    });
    return { key, actions, postings, risks, exits, titles, claims, belt: { opening, close } };
  });
}
