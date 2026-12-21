import { PROMO_SHOWUP_SP, placeOf, promoLifts, starsDisplay, type PromoEffect } from '@payoff/engine';
import { check, same, assertUnique } from './scenarios';
import type { Observed } from './observe';

// Trial event IDs are path scoped. A repeated booking becomes a distinct
// occurrence on each dated show, even when it no longer runs.
export function history(group: Observed[]) {
  check(group.length > 0, 'empty path');
  const path = group[0]!.path,
    scope = (id: string) => path + '/' + id;
  const carry = new Map<string, { lift: number; source: string }>();
  for (const t of group[0]!.before.towns)
    if (t.closerLift !== undefined) carry.set(t.id, { lift: t.closerLift, source: scope('opening') });
  return group.map((f, i) => {
    const {
      week,
      before,
      trace,
      result: { world, events, facts, ledger, summary },
    } = f;
    const key = scope(String(week)),
      cards = summary.cards;
    same(f.path, path, 'scope');
    if (i) same(before, group[i - 1]!.result.world, 'boundary');
    same(f.calls, f.choices.length + 1 + f.attempts.length, 'call count');
    same(summary.openingCash + ledger.reduce((n, r) => n + r.amount, 0), summary.closingCash, 'weekly cash');
    assertUnique(cards);
    const held = events.filter((e) => e.type === 'match_result');
    const runs = events.filter((e) => e.type === 'segment');
    same(trace.segments.length, runs.length, 'dated attempts');
    const slots = [cards.loop, ...(cards.big ? [cards.big] : [])].flatMap((card) =>
      (card.segments ?? []).map((seg, index) => ({
        slot: key + '/slot/' + card.id + '/' + seg.id,
        card: card.id,
        segment: seg.id,
        index,
        booking: seg,
      })),
    );
    const bouts = trace.ratings.map((r, n) => {
      const e = held[n]!,
        p = e.payload,
        booked = p.booked as { winner: string; minutes: number; finish: string };
      const show = trace.shows.find((s) => s.day === r.day)!,
        m = show.effective[r.index]!;
      same(
        [e.day, p.cardId, p.index, p.matchId, booked.winner, p.starsRaw, p.mOut],
        [r.day, show.card, r.index, r.match, r.winner, r.stars, r.mOut],
        'dated bout',
      );
      same(
        [m.id, m.plannedWinner, m.minutes, m.finish],
        [r.match, r.winner, booked.minutes, booked.finish],
        'effective booking',
      );
      const openedBy = trace.credits.filter((c) => c.day === r.day && c.match === r.match);
      same(openedBy.length > 0, r.opener !== null, 'lift has sources');
      for (const c of openedBy.slice(1))
        same([c.bare, c.added], [openedBy[0]!.bare, openedBy[0]!.added], 'one lift per bout');
      const capped = (p.offenders as string[]).length > 0;
      const bare = openedBy[0]?.bare ?? null,
        base = bare === null ? null : capped ? Math.min(2, bare) : bare;
      if (base !== null) same(r.stars - base, openedBy[0]!.added, 'attribution');
      same(starsDisplay(r.stars), p.starsDisplay, 'rounded display');
      return {
        ...r,
        event: scope(e.id),
        show: e.showId,
        card: show.card,
        town: show.town,
        participants: e.participants,
        booked,
        actual: p.winnerId,
        finish: p.finish,
        capped,
        base,
        display: p.starsDisplay,
        baseDisplay: base === null ? null : starsDisplay(base),
        added: openedBy[0]?.added ?? null,
        openedBy: openedBy.map((c) => key + '/slot/' + c.key),
      };
    });
    const occurrences = trace.segments.map((s, n) => {
      const event = runs[n]!,
        payload = event.payload,
        show = trace.shows.find((q) => q.day === s.day)!;
      const slot = slots.find((v) => v.slot === key + '/slot/' + s.key)!;
      const { wrestlerId: speaker, targetId } = slot.booking;
      const planned = placeOf(slot.booking)?.matchId ?? null;
      same(
        [event.day, payload.segmentId, payload.wrestlerId, payload.targetId, payload.anchorId],
        [s.day, slot.segment, speaker, targetId ?? null, planned],
        'performed slot',
      );
      const claim = facts.filter((q) => q.eventRef === event.id);
      same(claim.length, s.ran ? 1 : 0, 'observed speech');
      if (claim.length) {
        const q = claim[0]!;
        same(
          [q.audience, q.crowd, q.subjects, q.content],
          [
            'public',
            true,
            event.participants,
            { segmentId: slot.segment, wrestlerId: speaker, targetId: targetId ?? null },
          ],
          'actual disclosure',
        );
      }
      const anchor = bouts.find((b) => b.show === event.showId && b.match === s.anchor);
      const credit = trace.credits.find((c) => c.key === s.key && c.day === s.day) ?? null;
      const exposure = trace.exposure.find((c) => c.day === s.day && c.key === s.key) ?? null;
      same([!!credit, !!exposure, !!anchor], [s.opened, s.ran, s.anchor !== null], 'dated cause');
      const changes = events
        .slice(0, events.indexOf(event))
        .filter((v) => ['injury', 'substitution', 'match_dropped'].includes(v.type) && v.payload.matchId === planned)
        .map((v) => scope(v.id));
      return {
        ...s,
        slot: slot.slot,
        event: scope(event.id),
        show: event.showId,
        town: show.town,
        speaker,
        plannedTarget: targetId ?? null,
        planned,
        bout: anchor?.event ?? null,
        changes,
        credit,
        exposure,
        claim: claim[0] ?? null,
        pay: ledger.filter((p) => p.day === s.day && p.party === speaker && p.account === 'payoff').map((p) => p.seq),
      };
    });
    const emitted = events.filter((e) => e.type === 'promo_effect');
    same(emitted.length, slots.length, 'one effect per slot');
    const effects = slots.map((slot) => {
      const event = emitted.find((e) => e.payload.cardId === slot.card && e.payload.segmentId === slot.segment)!;
      const raw = event.payload as unknown as PromoEffect;
      const rows = occurrences.filter((v) => v.slot === slot.slot);
      const counted = rows.filter((v) => v.credit !== null);
      const count = counted.length,
        sum = counted.reduce((n, v) => n + v.credit!.added, 0);
      same(rows.length, trace.shows.filter((s) => s.card === slot.card).length, 'complete run');
      same(
        [raw.ran, raw.placed, raw.nights],
        [rows.some((v) => v.ran), rows.some((v) => v.placed), rows.filter((v) => v.ran).length],
        'run totals',
      );
      same(Object.hasOwn(raw, 'opened'), count > 0, 'opening presence');
      if (count) same(raw.opened, sum / count, 'mean over lifted nights');
      const towns = [...new Set(rows.filter((v) => v.closed).map((v) => v.town))];
      same(raw.closed, towns.length ? { lift: promoLifts(before)!.closer, towns } : undefined, 'closing towns');
      const total = (k: 'amount' | 'face' | 'heel') => rows.reduce((n, v) => n + (v.exposure?.[k] ?? 0), 0);
      const loss = rows.reduce((n, v) => n - (v.exposure?.rival ? PROMO_SHOWUP_SP * v.exposure.amount : 0), 0);
      same(
        [raw.starPower, raw.targetStarPower, raw.face, raw.heel],
        [total('amount'), loss, total('face'), total('heel')],
        'promo consequences',
      );
      same(
        facts.filter((q) => q.eventRef === event.id),
        [],
        'private aggregate',
      );
      return {
        event: scope(event.id),
        slot: slot.slot,
        raw,
        count,
        sum,
        occurrences: rows.map((v) => v.event),
        contributions: counted.map((v) => v.bout),
        towns,
      };
    });
    const shows = trace.shows.map((q) => {
      const e = events.find((v) => v.type === 'show' && v.day === q.day)!;
      const incoming = carry.get(q.town);
      same(
        [q.crowd, e.payload.closerLift ?? null, q.attendance],
        [incoming?.lift ?? null, q.crowd, e.payload.attendance],
        'crowd cause',
      );
      carry.delete(q.town);
      const closers = occurrences.filter((v) => v.day === q.day && v.closed);
      for (const row of closers) {
        const eff = effects.find((v) => v.slot === row.slot)!;
        carry.set(q.town, { lift: eff.raw.closed!.lift, source: eff.event });
      }
      const b = bouts.find((v) => v.show === e.showId && v.index === 0)!;
      return {
        show: e.showId,
        day: q.day,
        town: q.town,
        card: q.card,
        first: b.match,
        bout: b.event,
        attendance: q.attendance,
        carriedFrom: incoming?.source ?? null,
        crowd: q.crowd,
        closing: closers.map((v) => v.event),
        opener: b.opener,
        heat: b.heat,
        sources: b.openedBy,
        stars: b.stars,
        display: b.display,
        base: b.base,
        added: b.added,
      };
    });
    for (const t of world.towns) same(t.closerLift, carry.get(t.id)?.lift, 'next visit');
    return { key, path, week, slots, bouts, occurrences, effects, shows };
  });
}
