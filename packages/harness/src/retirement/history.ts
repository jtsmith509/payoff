import { gatePayoff, RETIREMENT_THRESHOLD as edge } from '@payoff/engine';
import { plans, check, same } from './scenarios';
import { relevant } from './proof';
import type { Observed } from './observe';

// Resolve causes within a single simulated path. Repeated native IDs from a
// different career, or repeated loop bookings, cannot identify a held bout.
export function history(group: Observed[]) {
  const path = group[0]!.path,
    scope = (id: string) => path + '/' + id,
    subject = plans[path].worker;
  const pending = new Map<
    string,
    { trigger: string; competing: string | null; lastWork: string | null; lastPay: number[] }
  >();
  let vacant: string | null = null;
  const worked = new Map<string, string>();
  return group.map((f, i) => {
    const {
        week,
        before,
        trace,
        result: { events, facts, ledger, world, summary },
      } = f,
      key = scope(String(week));
    if (i) same(before, group[i - 1]!.result.world, 'continuity');
    same(f.path, path, 'path');
    same(summary.openingCash + ledger.reduce((n, p) => n + p.amount, 0), summary.closingCash, 'cash');
    const bouts = events.filter((e) => e.type === 'match_result');
    const checks = trace.rolls.map((roll, n) => {
      const e = bouts[Math.floor(n / 2)]!;
      same([roll.day, roll.match, roll.worker], [e.day, e.payload.matchId, e.participants[n % 2]], 'original check');
      return { ...roll, bout: scope(e.id), show: e.showId, side: n % 2 };
    });
    const hits = events
      .filter((e) => e.type === 'injury')
      .map((event) => {
        const worker = event.participants[0]!,
          p = event.payload;
        const test = checks.find((r) => r.worker === worker && r.match === p.matchId && r.show === event.showId);
        check(test && test.drop === p.drop, 'missing positive evaluation');
        const lost = Number(p.longevityBefore) - Number(p.longevityAfter);
        const drop = events.find(
          (e) => e.type === 'match_dropped' && e.payload.matchId === test.match && e.participants.includes(worker),
        );
        const index = trace.nights.findIndex((n) => n.day === event.day);
        const later = trace.nights.slice(index + 1).map((n) => n.day);
        const laterWork = bouts
          .filter((e) => e.participants.includes(worker) && later.includes(e.day!))
          .map((e) => scope(e.id));
        if (p.unavailableRestOfWeek) same(laterWork, [], 'worked while out');
        return {
          worker,
          id: scope(event.id),
          bout: test.bout,
          event,
          applied: lost,
          dropEvent: drop ? scope(drop.id) : null,
          later,
          laterWork,
        };
      });
    same(hits.length, checks.filter((q) => q.drop !== null).length, 'positive count');
    const exits = trace.exits.map((v) => {
      const { worker } = v,
        from = before.wrestlers[worker]!,
        to = world.wrestlers[worker]!,
        link = pending.get(worker);
      const event = events.find(
        (e) => e.type === (v.retirement ? 'retirement' : 'departure') && e.participants.includes(worker),
      );
      check(event && link, 'unexplained exit');
      pending.delete(worker);
      same(
        [to.status, to.pendingRetirement, to.pendingDeparture],
        [v.retirement ? 'retired' : 'departed', false, false],
        'status',
      );
      check(
        !world.promotion!.roster.includes(worker) &&
          !bouts.some((e) => e.participants.includes(worker)) &&
          !ledger.some((p) => p.party === worker),
        'work after exit',
      );
      same(before.characters[worker]!.traits, world.characters[worker]!.traits, 'retained traits');
      const about = (x: { key: string }) => x.key.split('|')[1]!.split('&').includes(worker);
      same(world.estimates.filter(about), [], 'current estimates still active');
      const programs = events
        .filter((e) => e.type === 'program_end' && e.participants.includes(worker) && e.payload.reason === 'left')
        .map((e) => scope(e.id));
      return {
        ...v,
        ...link,
        id: scope(event.id),
        kind: event.type,
        event,
        programs,
        priorStatus: from.status,
        status: to.status,
        retainedLeaving: to.leaving ?? null,
        archivedEstimates: before.estimates.filter(about),
      };
    });
    same(pending.size, 0, 'pending exit not resolved');
    for (const m of bouts) for (const id of m.participants) worked.set(id, scope(m.id));
    const careers = trace.drift.map((d) => {
      const { worker } = d,
        x = world.wrestlers[worker]!,
        g = trace.gates.find((v) => v.worker === worker)!;
      const hit = hits.find((e) => e.worker === worker && e.event.payload.retiresNextWeek);
      const deal = events.find(
        (e) => e.type === 'deal' && e.participants.includes(worker) && e.payload.kind === 'not_renewed',
      );
      const reason = d.pendingAfter
        ? hit
          ? 'injury'
          : 'drift'
        : x.pendingDeparture
          ? deal
            ? 'nonrenewal'
            : 'departure'
          : null;
      const trigger = d.pendingAfter
        ? (hit?.id ?? key + '/drift/' + worker)
        : x.pendingDeparture
          ? deal
            ? scope(deal.id)
            : key + '/gate/' + worker
          : null;
      if (d.pendingAfter)
        check((hit || x.longevity < edge) && g.reason === 'retirement' && g.draw === null, 'wrong crossing');
      if (trigger)
        pending.set(worker, {
          trigger,
          competing: deal && d.pendingAfter ? scope(deal.id) : null,
          lastWork: worked.get(worker) ?? null,
          lastPay: ledger.filter((l) => l.party === worker).map((l) => l.seq),
        });
      return {
        worker,
        reason,
        trigger,
        start: before.wrestlers[worker]!.longevity,
        close: x.longevity,
        injury: summary.longevity[worker]?.injury ?? 0,
        drift: x.longevity - d.input.longevity,
        gate: g,
        decision: d,
      };
    });
    const titles = events
      .filter((e) => ['title_change', 'title_vacated', 'title_defense'].includes(e.type))
      .map((event) => {
        const id = scope(event.id),
          previousVacancy = vacant;
        if (event.type === 'title_vacated') {
          const exit = exits.find((x) => x.worker === event.payload.holder);
          check(exit && exit.status === event.payload.reason, 'vacancy attribution');
          vacant = id;
          return { id, previousVacancy, event, trigger: exit.id, transition: trace.vacancies[0]! };
        }
        const m = bouts.find((e) => e.payload.matchId === event.payload.matchId && e.showId === event.showId);
        check(m, 'missing title match');
        if (event.type === 'title_change') vacant = null;
        return { id, previousVacancy, event, trigger: scope(m.id), transition: null };
      });
    const claims = facts
      .filter((q) => relevant.includes(q.claim))
      .map((fact) => {
        const documents = trace.mail.filter((m) => m.factRef === fact.id);
        if (fact.claim === 'retirement') same(Object.keys(fact.content), ['age'], 'retirement disclosure');
        if (fact.claim === 'injury_report' || fact.claim === 'injured_in_match' || fact.claim === 'title_vacated')
          check(
            !['longevity', 'longevityAfter', 'drop', 'retiresNextWeek', 'noise'].some((k) => k in fact.content),
            'private disclosure',
          );
        return { fact, documents, source: scope(fact.eventRef) };
      });
    same(claims.flatMap((q) => q.documents).length, trace.mail.length, 'unlinked delivery');
    const x = world.wrestlers[subject]!,
      c = careers.find((r) => r.worker === subject);
    const pay = ledger
      .filter((p) => p.party === subject)
      .map((l) => {
        const m = bouts.find((e) => e.day === l.day && e.townId === l.townId && e.participants.includes(subject));
        const gate = ledger.find((p) => p.account === 'gate' && p.day === l.day && p.townId === l.townId);
        check(l.account === 'guarantee' || (l.account === 'payoff' && gate && m), 'unexpected champion payment');
        same(
          l.amount,
          l.account === 'guarantee' ? -x.deal!.guarantee : -gatePayoff(gate!.amount, x.deal!.points),
          'champion terms',
        );
        return { ...l, bout: m ? scope(m.id) : null, gate: gate?.seq ?? null, authority: scope(x.deal!.key) };
      });
    const work = bouts.filter((e) => e.participants.includes(subject)).map((e) => scope(e.id));
    same(
      pay.flatMap((p) => (p.bout ? [p.bout] : [])),
      work,
      'paid appearances',
    );
    const onRoster = world.promotion!.roster.includes(subject);
    same(pay.filter((p) => p.account === 'guarantee').length, onRoster ? 1 : 0, 'guarantee');
    const focus = {
      worker: subject,
      name: x.ringName ?? x.name,
      status: x.status,
      opening: before.wrestlers[subject]!.longevity,
      close: x.longevity,
      onRoster,
      reason: c?.reason ?? null,
      trigger: c?.trigger ?? null,
      retirement: x.pendingRetirement,
      departure: x.pendingDeparture,
      deal: x.deal!,
      work,
      pay,
      earned: pay.reduce((n, p) => n - p.amount, 0),
    };
    return {
      path,
      key,
      week,
      focus,
      hits,
      checks,
      careers,
      exits,
      titles,
      claims,
      belt: { opening: before.promotion!.title!, close: world.promotion!.title! },
    };
  });
}
