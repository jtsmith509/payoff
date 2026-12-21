import {
  ageAt,
  divisionOf,
  traitValue,
  injuryChance,
  injuryDrop,
  stipInjuryMult,
  longevityWeek,
  RngStream,
  RETIREMENT_THRESHOLD as edge,
  vacateTitle,
  discloseFacts,
  routeFacts,
  type LongevityMatch,
} from '@payoff/engine';
import { C, play, check, same, plans, type Frame, type Path } from './scenarios';
import type { Trace, Observed } from './observe';
// The last talent draws in these weeks are the off-map departure tests. Count
// words from the independent opening to the final stream position, then replay
// just this suffix. Arrivals can take a variable number of words before it.
function departureDraws(f: Frame, count: number) {
  const start = f.before.rng.talent,
    end = f.result.world.rng.talent;
  const probe = new RngStream(start);
  while (probe.snapshot().some((v, i) => v !== end[i])) {
    check(probe.draws < 100000, 'unrecognized talent stream');
    probe.nextUint32();
  }
  const offset = probe.draws - 2 * count;
  check(offset >= 0, 'missing talent samples');
  const rng = new RngStream(start);
  while (rng.draws < offset) rng.nextUint32();
  const samples = Array.from({ length: count }, () => rng.nextFloat());
  same(rng.snapshot(), end, 'talent suffix');
  return samples;
}

export const relevant = [
  'injured_in_match',
  'injury_report',
  'retirement',
  'title_change',
  'title_vacated',
  'title_defense',
  'match_dropped',
  'program_end',
  'departure',
  'deal',
];

// No probes, candidate worlds or captured draws are inputs to this replay.
function witness(f: Frame): Observed {
  const {
    week,
    before,
    result: { events, facts, summary, world },
  } = f;
  const office = before.promotion!,
    roster = world.promotion!.roster;
  const trace: Trace = {
    nights: [],
    searches: [],
    rolls: [],
    drift: [],
    gates: [],
    exits: [],
    vacancies: [],
    mail: [],
  };
  check(world.status === 'running' && !events.some((e) => e.type === 'substitution'), 'outside tested card rules');
  for (const worker of office.roster) {
    const x = before.wrestlers[worker]!;
    if (x.pendingDeparture || x.pendingRetirement) {
      trace.exits.push({
        worker,
        retirement: x.pendingRetirement,
        departure: x.pendingDeparture,
        leaving: x.leaving ?? null,
      });
      const expected = x.pendingRetirement ? 'retirement' : 'departure';
      same(
        events
          .filter((e) => ['retirement', 'departure'].includes(e.type) && e.participants.includes(worker))
          .map((e) => e.type),
        [expected],
        'exit priority',
      );
      if (office.title!.holder === worker) {
        const after = vacateTitle(office.title!, week, x.pendingRetirement ? 'retired' : 'departed');
        trace.vacancies.push({ before: office.title!, after });
        const end = after.lineage.at(-1)!;
        same(world.promotion!.title!.lineage[after.lineage.length - 1], end, 'end of reign');
      }
    }
  }
  same(trace.vacancies.length, events.filter((e) => e.type === 'title_vacated').length, 'vacancy inventory');
  const rng = new RngStream(before.rng.longevity);
  const out = new Set<string>(),
    dropped = new Set<string>(),
    due = new Set<string>();
  const rating = new Map<string, number>(),
    matches = new Map<string, LongevityMatch[]>();
  for (const id of roster) rating.set(id, before.wrestlers[id]!.longevity);
  const hits = events.filter((e) => e.type === 'injury');
  let index = 0;
  // These schedules contain only held matches and permanent drops. Rebuild the
  // active card from the lock and the earlier injury tests, before reading results.
  for (const n of summary.nights) {
    const day = n.day,
      card = summary.cards.loop.id === n.cardId ? summary.cards.loop : summary.cards.big!;
    same(card.id, n.cardId, 'night identity');
    const prior = card.matches.filter((m) => dropped.has(m.id)).map((m) => m.id);
    const live = card.matches.filter((m) => !dropped.has(m.id));
    const reserved = new Set(live.flatMap((m) => m.wrestlers));
    for (const m of live) {
      const injured = m.wrestlers.find((x) => out.has(x));
      if (!injured) continue;
      const candidates = roster.filter(
        (id) =>
          !out.has(id) &&
          !reserved.has(id) &&
          !world.wrestlers[id]!.attraction &&
          world.wrestlers[id]!.status === 'active' &&
          divisionOf(world.characters[id]) === divisionOf(world.characters[injured]),
      );
      same(candidates, [], 'unmodeled substitute');
      trace.searches.push({ day, match: m.id, out: injured, kept: null, candidates });
      dropped.add(m.id);
    }
    const effective = live.filter((m) => !dropped.has(m.id));
    trace.nights.push({ day, card: card.id, prior, effective });
    const actual = events.filter((e) => e.type === 'match_result' && e.day === day && e.townId === n.townId);
    same(
      actual.map((e) => e.payload.matchId),
      effective.map((m) => m.id),
      'dated matches',
    );
    for (const [k, m] of effective.entries()) {
      const e = actual[k]!,
        p = e.payload;
      same(e.participants, m.wrestlers, 'sides');
      same((p.booked as { winner: string }).winner, m.plannedWinner, 'planned winner ' + e.id);
      for (const [side, worker] of m.wrestlers.entries()) {
        const x = before.wrestlers[worker]!;
        const recent = x.recentNights.reduce((a, b) => a + b, 0),
          constitution = traitValue(world.characters[worker]!, 'constitution');
        const multiplier = stipInjuryMult(m),
          chance = Math.min(1, injuryChance(recent, constitution, C) * multiplier);
        const u = rng.nextFloat(),
          v = rng.nextFloat(),
          drop = u < chance ? injuryDrop(v) : null;
        trace.rolls.push({ day, match: m.id, worker, recent, constitution, multiplier, chance, u, v, drop });
        const other = m.wrestlers[1 - side]!;
        const choices = (p.choices as Record<string, boolean[]> | null)?.[other];
        const list = matches.get(worker) ?? [];
        check(typeof p.minutes === 'number', 'minutes');
        list.push({ minutes: p.minutes, opponentCompetedPhases: choices?.filter((v) => !v).length ?? 0 });
        matches.set(worker, list);
        if (drop === null) continue;
        const a = rating.get(worker)!,
          b = Math.max(0, a - drop),
          hit = hits[index++]!;
        rating.set(worker, b);
        if (b < edge) due.add(worker);
        if (drop >= C.INJURY_UNAVAILABLE_THRESHOLD) out.add(worker);
        same(
          [hit.showId, hit.participants, hit.payload],
          [
            e.showId,
            [worker],
            {
              matchId: m.id,
              drop,
              longevityBefore: a,
              longevityAfter: b,
              unavailableRestOfWeek: out.has(worker),
              retiresNextWeek: due.has(worker),
            },
          ],
          'injury input',
        );
      }
    }
  }
  same(index, hits.length, 'positive injury count');
  same(
    events.filter((e) => e.type === 'match_dropped').map((e) => [e.day, e.payload.matchId]),
    trace.searches.map((s) => [s.day, s.match]),
    'drop decisions',
  );
  for (const worker of roster) {
    const x = world.wrestlers[worker]!,
      longevity = rating.get(worker)!;
    const input = {
      longevity,
      longevityStart: x.longevityStart,
      ageYears: ageAt(world.characters[worker]!, week),
      physicality: x.grades.physicality.value,
      matches: matches.get(worker) ?? [],
      nightsWorked: summary.appearances[worker] ?? 0,
    };
    const z = rng.normal(),
      result = longevityWeek(input, z, C),
      pendingBefore = due.has(worker);
    const close = Math.max(0, Math.min(100, longevity + (result.next - longevity)));
    if (close < edge) due.add(worker);
    const pendingAfter = due.has(worker);
    trace.drift.push({ worker, input, z, result, pendingBefore, pendingAfter });
    same(
      [x.longevity, x.pendingRetirement],
      [close, pendingAfter],
      'weekly retirement ' + f.path + '/' + week + '/' + worker,
    );
    if (office.roster.includes(worker))
      same(
        summary.longevity[worker],
        { injury: before.wrestlers[worker]!.longevity - longevity, drift: close - longevity },
        'single charge',
      );
  }
  same(rng.snapshot(), world.rng.longevity, 'longevity stream');
  const draws = departureDraws(f, roster.filter((id) => !due.has(id) && world.wrestlers[id]!.status !== 'away').length);
  for (const worker of roster) {
    const reason = due.has(worker) ? 'retirement' : world.wrestlers[worker]!.status === 'away' ? 'away' : 'tested';
    trace.gates.push({ worker, reason, draw: reason === 'tested' ? draws.shift()! : null });
  }
  same(discloseFacts(events), facts, 'disclosure');
  trace.mail = routeFacts(
    facts.filter((q) => relevant.includes(q.claim)),
    {
      id: office.staff.owner.id,
      roles: ['owner'],
      bookerId: office.staff.booker.id,
      incidents: new Set(),
      nameOf: (id) =>
        world.wrestlers[id]?.ringName ??
        world.characters[id]?.name ??
        before.characters[id]?.name ??
        world.contacts.find((c) => c.id === id)?.name,
    },
  ).filter((it) => !before.inbox.some((old) => old.id === it.id));
  for (const mail of trace.mail)
    same(
      world.inbox.find((x) => x.id === mail.id),
      mail,
      'issued item',
    );

  return { ...f, trace };
}
export function source(path: Path) {
  check(Object.hasOwn(plans, path), 'unknown scenario');
  return play(path).map(witness);
}
export function qualify(g: Observed[]) {
  check(g.length, 'missing path');
  const ref = source(g[0]!.path);
  same(g.length, ref.length, 'missing week');
  for (const [i, r] of ref.entries()) {
    const { trace, ...plain } = r,
      { trace: actual, ...candidate } = g[i]!,
      key = r.path + '/' + r.week + '/';
    same(candidate, plain, key + 'session');
    same(Object.keys(actual), Object.keys(trace), key + 'families');
    for (const k of Object.keys(trace) as (keyof Trace)[]) same(actual[k], trace[k], key + k);
  }
  return ref;
}
