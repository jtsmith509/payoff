import { bookerViewOf, buildup, fHype, PRECEDENT_WEEKLY_DECAY as decay } from '@payoff/engine';
import { origin, plans, rules, same, check } from './scenarios';
import type { Observed } from './observe';

// Native IDs repeat across trial paths. A loop slot alone cannot identify
// a performance. Resolve it within the career, date and held show.
export function history(group: Observed[]) {
  check(group.length > 0, 'empty path');
  const path = group[0]!.path,
    { offender: worker, pair, parent } = plans[path],
    c = rules(path);
  const scope = (id: string) => path + '/' + id;
  const root = parent === 'shadowNow' ? group[0]!.result : origin(path).result;
  const prior = new Map<string, string>();
  let causes: string[] = [];
  return group.map((f, i) => {
    const {
        week,
        before,
        trace,
        result: { events, world, facts, summary, ledger },
      } = f,
      key = scope(String(week));
    same(f.path, path, 'scope');
    if (i) same(before, group[i - 1]!.result.world, 'continuity');
    same(summary.openingCash + ledger.reduce((s, l) => s + l.amount, 0), summary.closingCash, 'cash');
    same(f.calls, f.choices.length + f.rejected.length + f.previews.length + 1, 'all calls');
    const rulings = f.reviews.map((q) => {
      const incident = q.incident.id,
        pending = before.pendingRecoveries.find((p) => p.incident === incident)!;
      const dated = root.events.filter((e) => e.showId + '/' + e.payload.matchId === incident);
      const deviation = dated.find((e) => e.type === 'blown_finish')!,
        bout = dated.find((e) => e.type === 'match_result')!;
      same(
        [deviation.payload.offenders, dated.filter((e) => e.type === 'match_result').length],
        [pending.offenders, 1],
        'incident',
      );
      const checkRoll = dated.find((e) => e.type === 'double_cross_decision');
      const refusal = root.events.find(
        (e) =>
          e.type === 'refusal' &&
          e.payload.matchId === pending.matchId &&
          e.payload.wrestlerId === checkRoll?.payload.wrestlerId,
      );
      const actual = events.filter(
        (e) => e.payload.incident === incident && (e.type === 'recovery' || e.type === 'recovery_deferred'),
      );
      same(actual.length, 1, 'single ruling');
      const e = actual[0]!,
        v = e.payload,
        deferred = e.type === 'recovery_deferred',
        previous = prior.get(incident) ?? null;
      same([deferred, previous !== null, pending.decideWeek], [!!q.reply.verify, pending.verifying, week], 'stage');
      if (deferred) prior.set(incident, scope(e.id));
      else prior.delete(incident);
      same(
        world.pendingRecoveries.some((x) => x.incident === incident && x.verifying),
        deferred,
        'open case',
      );
      const office = facts.find((x) => x.eventRef === e.id && x.claim === e.type)!;
      same(office.audience, 'office', 'disclosure');
      const receipts = world.inbox.filter((m) => m.factRef === office.id);
      const bill = trace.charges.find((l) => l.incident === incident) ?? null;
      const posting = bill ? ledger.find((l) => l.seq === bill.seq)! : null;
      const effects = events.filter(
        (x) =>
          x.payload.incident === incident &&
          ['suspension', 'release', 'locker_room_reaction', 'booker_finding'].includes(x.type),
      );
      if (!deferred) {
        same(
          [v.storyAngle, v.makeItRight, v.suspendWeeks, v.fire],
          [q.reply.storyAngle, q.reply.makeItRight, q.reply.suspendWeeks, q.reply.fire],
          'imposed terms',
        );
        same(v.popularity, q.reply.fire || q.reply.makeItRight ? 5 : -8, 'town response');
        same(!!bill, q.reply.makeItRight && !q.reply.fire, 'expense');
      } else same([bill, effects], [null, []], 'commission alone');
      const assignment = trace.applied.findIndex((a) => a.incident === incident);
      same(assignment >= 0, !!v.storyAngle, 'applied recovery');
      return {
        incident,
        prior: previous,
        pending,
        refusal: refusal ? scope(refusal.id) : null,
        finish: checkRoll ? scope(checkRoll.id) : null,
        bout: scope(bout.id),
        deviation: scope(deviation.id),
        choice: key + '/choice/' + q.call,
        items: q.items,
        actor: before.promotion!.staff.owner.id,
        authority: 'study script',
        phase: q.incident.phase,
        legal: q.incident.legal,
        proposal: q.proposal,
        advice: q.advice,
        method: q.method,
        reply: q.reply,
        event: scope(e.id),
        recovery: deferred ? null : scope(e.id),
        imposed: v,
        popularity: v.popularity ?? null,
        office,
        receipts,
        bill,
        posting,
        effects,
        applied: trace.applied[assignment] ?? null,
        assignment: trace.assignments[assignment] ?? null,
      };
    });
    const initial = before.relationships.find((r) => r.key === pair),
      final = world.relationships.find((r) => r.key === pair);
    const opening = initial?.storyAngleWeeksLeft ?? 0,
      closing = final?.storyAngleWeeksLeft ?? null;
    const enabled = opening > 0,
      sources = causes;
    const grants = rulings.filter((q) => q.applied).map((q) => q.event);
    const live = !!final;
    if (live) same(closing, grants.length ? c.STORY_ANGLE_WEEKS : Math.max(0, opening - 1), 'pair clock');
    same(sources.length > 0, enabled, 'source period');
    causes = !closing ? [] : grants.length ? grants : sources;
    const transition = grants.length
      ? !live
        ? 'discarded'
        : enabled
          ? 'renewed'
          : 'granted'
      : enabled
        ? !live
          ? 'removed'
          : closing
            ? 'running'
            : 'expired'
        : 'none';
    const x = world.wrestlers[worker]!,
      office = world.promotion!,
      old = before.wrestlers[worker]!;
    const personalBefore = old.refusalPrecedent,
      rosterBefore = before.promotion!.rosterPrecedent;
    const personalClose = x.refusalPrecedent,
      rosterClose = office.rosterPrecedent;
    const last = trace.applied.at(-1),
      rosterNow = last?.roster ?? rosterBefore,
      personalNow = last?.personal ?? personalBefore;
    same(rosterClose, rosterNow * decay, 'roster carry');
    same(personalClose, office.roster.includes(worker) ? personalNow * decay : personalNow, 'personal carry');
    const rolls = events.filter((e) => e.type === 'refusal_check');
    same(rolls.length, trace.checks.length, 'refusal population');
    const checks = trace.checks.map((v, i) => {
      const e = rolls[i]!,
        d = e.payload;
      same([d.cardId, d.matchId, d.loser, d.p, d.refused], [v.card, v.match, v.worker, v.p, v.refused], 'real check');
      return { ...v, event: scope(e.id), rosterNow, grants };
    });
    const matches = events.filter((e) => e.type === 'match_result' && e.participants.slice().sort().join('|') === pair);
    same(matches.length, trace.bouts.length, 'served dates');
    const work = trace.bouts.map((b, i) => {
      const e = matches[i]!,
        p = e.payload,
        booked = p.booked as { winner: string | null };
      same(
        [b.enabled, b.match, b.day, b.plannedWinner, b.matchHype],
        [enabled, p.matchId, e.day, booked.winner, b.drawHype],
        'dated plan',
      );
      const show = events.find((s) => s.type === 'show' && s.showId === e.showId)!;
      return {
        ...b,
        sources,
        bout: scope(e.id),
        show: e.showId,
        town: e.townId,
        winner: p.winnerId,
        finish: p.finish,
        stars: p.starsRaw,
        attendance: show.payload.attendance,
        baseHype: fHype(b.share, b.count, false),
      };
    });
    const reading = events.find((e) => e.type === 'heat' && e.payload.key === pair),
      g = trace.growth[0];
    const growth =
      g && reading
        ? {
            ...g,
            sources,
            event: scope(reading.id),
            unboosted: buildup({ ...g, storyAngle: false }, c),
            rawChapter: reading.payload.chapter,
            reset: Number(reading.payload.reset),
            townCost: Number(reading.payload.townCost ?? 0),
            after: reading.payload.exponentAfter,
          }
        : null;
    if (growth) same(growth.built * (1 - growth.reset) - growth.townCost, growth.after, 'post-spend heat');
    // Compare the pre-session helper with what the actual cards decision
    // carried. Neither value establishes a render or a player's observation.
    const forecast = bookerViewOf(before, c)?.pairs.get(pair)?.storyAngle === true;
    const cards = f.choices.find((q) => q.kind === 'cards')!.issue as {
      view: { pairs: { entries: [string, { storyAngle?: boolean }][] } };
    };
    const entry = cards.view.pairs.entries.find(([k]) => k === pair);
    const offered = !entry ? 'no pair' : entry[1].storyAngle === undefined ? 'absent' : String(entry[1].storyAngle);
    const focus = {
      worker,
      pair,
      status: x.status,
      opening,
      enabled,
      closing,
      sources,
      grants,
      transition,
      forecast,
      offered,
      personalBefore,
      personalNow,
      personalClose,
      rosterBefore,
      rosterNow,
      rosterClose,
      heatBefore: initial?.heat?.exponent ?? null,
      heatClose: final?.heat?.exponent ?? null,
      dates: work.length,
      suspended: x.suspendedWeeksLeft,
      cost: trace.charges.reduce((s, m) => s + m.amount, 0),
    };
    return { path, week, key, focus, rulings, checks, work, growth };
  });
}
