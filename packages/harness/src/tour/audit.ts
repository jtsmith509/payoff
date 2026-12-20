import { weekNights, discloseFacts, positionLabel, type SimEvent } from '@payoff/engine';
import { equal, scenarios, scope, seed, type Trial } from './capture';
import { need, type Resolution } from './recorder';
import { examiner } from './eligibility';

// Pinned measurements from running the direct session. This narrow validator
// refuses unknown cases. No counts or event IDs are used by the recorder.
const measured = {
  reference: [63, 54, 85, 3523660, 21, 1, 1],
  carry: [48, 43, 79, 3599643, 20, 0, 2],
  double: [51, 47, 79, 3590660, 20, 0, 2],
  release: [52, 49, 71, 3544578, 16, 1, 4],
  stop: [63, 54, 81, 3591900, 21, 1, 1],
};
function boundary(x: Trial) {
  const {
    opening,
    settled: { events, facts, ledger, world, summary },
    calls,
    trace: t,
    mode,
  } = x;
  need(Object.hasOwn(measured, mode), 'unsupported scope');
  equal(
    [opening.identity.seed, opening.week, world.week, summary.calendar.week, Object.keys(world.rng).length],
    [seed, 6, 7, 7, 12],
    'week',
  );
  equal(x.scenario, scenarios[mode], 'intervention');
  equal([t.bill, t.host, t.lock.card, t.lock.answer], [scope(mode), opening.promotion!.id, 'C7-L', 'cards'], 'scope');
  const days = weekNights(summary.calendar);
  equal(
    days.map((d) => d.day),
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    'five dates',
  );
  equal(
    t.dates,
    days.map((d, i) => ({ ...d, town: opening.towns[d.townIndex]!.id, id: t.bill + '/engagement/' + (i + 1) })),
    'schedule',
  );
  const issue = calls[1]!;
  need(calls.length === 2 && calls[0]!.offer.kind === 'owner' && issue.offer.kind === 'cards', 'decisions');
  equal(calls[0]!.answers, { owner: calls[0]!.offer.proposal }, 'owner submission');
  equal(
    [calls[0]!.method, issue.method, issue.offer.key],
    ['takeProposal', x.scenario.four ? 'controlled-four' : 'takeProposal', 'cards'],
    'method',
  );
  const proposed = issue.offer.proposal.loop;
  const expected = x.scenario.four
    ? { id: proposed.id, kind: 'loop', matches: proposed.matches.slice(0, 4) }
    : proposed;
  equal(issue.answers, { ...calls[0]!.answers, cards: { loop: expected } }, 'issued and applied');
  equal(issue.answers.cards, summary.cards, 'locked card');
  equal(
    t.lock.bookings,
    expected.matches.map((plan, i) => {
      const id = t.bill + '/proposal/' + (i + 1);
      return { id, slot: id + '/slot', version: id + '/lock', plan };
    }),
    'booking keys',
  );
  equal(
    events.filter((e) => e.type === 'cards_locked').map((e) => [e.id, e.payload.loop]),
    [[t.lock.event, t.lock.card]],
    'card lock',
  );
  equal(
    events.map((e) => [e.id, e.week]),
    events.map((_, i) => ['E' + (opening.nextEventSeq + i), 7]),
    'event order',
  );
  equal(
    ledger.map((l) => [l.seq, l.week]),
    ledger.map((_, i) => [opening.nextLedgerSeq + i, 7]),
    'posting order',
  );
  equal(
    [world.nextLedgerSeq, world.nextEventSeq],
    [opening.nextLedgerSeq + ledger.length, opening.nextEventSeq + events.length],
    'stream lengths',
  );
  const closing = opening.promotion!.cash + ledger.reduce((a, l) => a + l.amount, 0);
  equal(
    [summary.openingCash, summary.closingCash, world.promotion!.cash],
    [opening.promotion!.cash, closing, closing],
    'cash',
  );
  equal(facts, discloseFacts(events), 'disclosure');
  if (mode === 'reference') {
    equal(t.lock.event, 'E401', 'reference lock');
    const [z, f] = t.lock.bookings[4]!.plan.wrestlers;
    equal(
      [z, f, opening.wrestlers[z]!.ringName, opening.wrestlers[f]!.ringName],
      ['C0006', 'C0015', 'Pyotr Zaitsev', 'Stan Fenton'],
      'bill names',
    );
    equal(
      events
        .filter((e) => e.payload.matchId === 'C7-L-5' && e.type !== 'refusal_check')
        .map((e) => [e.id, e.type, e.day]),
      [
        ['E409', 'match_result', 'Mon'],
        ['E411', 'injury', 'Mon'],
        ['E413', 'match_dropped', 'Tue'],
      ],
      'reference history',
    );
    equal(
      [events.find((e) => e.id === 'E409')!.payload.winnerId, events.find((e) => e.id === 'E411')!.participants],
      ['C0015', ['C0015']],
      'reference winner and injury',
    );
  }
}
const families = ['show', 'match_result', 'injury', 'match_dropped', 'substitution'];
export function audit(x: Trial) {
  boundary(x);
  const {
    opening,
    settled: { events, summary, world, ledger, facts },
    trace: t,
  } = x;
  const verify = examiner(x);
  const removed = new Set<string>();
  const credits = new Map<string, number>();
  const published = world.history.at(-1)!.shows;
  equal([published.length, t.nights.length, summary.nights.length], [5, 5, 5], 'held dates');
  const stream = events.filter((e) => families.includes(e.type));
  let pos = 0,
    cursor = 0,
    played = 0,
    searches = 0,
    released = 0,
    skipped = 0,
    retained = 0,
    rejected = 0,
    valuations = 0;
  for (const [i, date] of t.dates.entries()) {
    const night = t.nights[i]!;
    const scheduled = t.lock.bookings.filter((b) => !removed.has(b.id));
    equal([night.date, night.live], [date.id, scheduled.map((b) => b.id)], 'live coverage');
    const take = (type: SimEvent['type'], alias?: string) => {
      const e = stream[pos++];
      need(
        e && e.type === type && e.day === date.day && e.townId === date.town && e.showId === 'W7-' + date.day,
        'event ' + type,
      );
      if (alias) equal(e.payload.matchId, alias, 'booking event');
      return e;
    };
    verify.start(scheduled.map((b) => b.plan));
    const lineup: Resolution[] = [];
    for (const b of scheduled) {
      const r = t.resolutions[cursor++];
      const id = date.id + '@' + b.id;
      need(r && r.booking === b.id && r.id === id && r.date === date.id && r.alias === b.plan.id, 'resolution');
      const { sides, failed, effective } = verify.resolve(b.id, id, b.plan);
      for (const s of sides) {
        if (s.search) {
          searches++;
          for (const tier of s.search.tiers) valuations += tier.scores.length;
        }
        if (s.carry) {
          if (s.carry.eligible) retained++;
          else rejected++;
        }
        if (s.use === 'skipped') skipped++;
        if (s.use === 'released') released++;
        if (s.use === 'confirmed') {
          const event = take('substitution', r.alias);
          s.change = event.id;
          equal(
            [event.payload.out, event.payload.in, event.payload.continuing],
            [s.original, s.selection, !!s.carry?.eligible],
            'substitution',
          );
        }
      }
      equal(r.sides, sides, 'reached tests, searches and usage ' + r.alias + ' ' + date.day);
      if (failed) {
        const event = take('match_dropped', r.alias);
        equal(
          [event.payload.cardId, event.payload.reason, event.participants],
          [t.lock.card, 'no legal substitute', [...b.plan.wrestlers].sort()],
          'drop cause',
        );
        equal(
          r.removal,
          {
            event: event.id,
            through: t.dates.at(-1)!.id,
            side: failed.side,
            person: failed.original,
            failedSearch: failed.search!.id,
            cause: failed.cause,
          },
          'scope of removal',
        );
        need(!r.effective && !r.performance, 'dropped match credited');
        removed.add(b.id);
      } else {
        need(!r.removal, 'unexpected removal');
        equal(r.effective, effective, 'effective plan');
        lineup.push(r);
      }
    }
    const show = take('show');
    const day = summary.nights[i]!;
    equal(
      [night.held, show.payload.cardId, show.payload.matches, day.matches, day.day, day.townId, published[i]!.townId],
      [show.id, t.lock.card, lineup.length, lineup.length, date.day, date.town, date.town],
      'show inventory',
    );
    equal(
      published[i]!.lineup,
      lineup.map((r, k) => ({ label: positionLabel(k, lineup.length), wrestlers: r.effective!.wrestlers })),
      'published order',
    );
    for (const [index, r] of lineup.entries()) {
      played++;
      const result = take('match_result', r.alias);
      const p = r.performance,
        m = r.effective!;
      need(p && p.event === result.id && p.position === index, 'performance');
      equal(
        [
          result.payload.cardId,
          result.payload.index,
          result.payload.matchCount,
          result.payload.position,
          result.participants,
        ],
        [t.lock.card, index, lineup.length, positionLabel(index, lineup.length), [...m.wrestlers].sort()],
        'actual sides',
      );
      equal(
        result.payload.booked,
        { winner: m.plannedWinner, finish: m.finish, minutes: m.minutes, blowoff: m.blowoff === true },
        'applied finish',
      );
      need(
        result.payload.winnerId === null || m.wrestlers.includes(String(result.payload.winnerId)),
        'uncredited winner',
      );
      equal(
        p.credits,
        m.wrestlers.map((person, k) => {
          const n = (credits.get(person) ?? 0) + 1;
          credits.set(person, n);
          const w = opening.wrestlers[person]!;
          return { person, side: k + 1, career: w.careerMatches + n, lifetime: w.lifetimeAppearances + n };
        }),
        'appearance credits',
      );
      const injuries: string[] = [];
      while (stream[pos]?.type === 'injury') {
        const injury = take('injury', r.alias);
        const person = injury.participants[0]!;
        need(m.wrestlers.includes(person) && injury.payload.unavailableRestOfWeek === true, 'unavailability');
        injuries.push(injury.id);
        verify.injury(person, injury.id);
      }
      equal(p.injuries, injuries, 'injury link');
    }
  }
  equal([pos, cursor], [stream.length, t.resolutions.length], 'unconsumed observations');
  equal(Object.fromEntries(credits), summary.appearances, 'summary credits');
  for (const person of world.promotion!.roster) {
    const a = opening.wrestlers[person]!,
      b = world.wrestlers[person]!;
    equal(
      [b.careerMatches - a.careerMatches, b.lifetimeAppearances - a.lifetimeAppearances],
      [credits.get(person) ?? 0, credits.get(person) ?? 0],
      'career credits',
    );
  }
  equal(
    [events.length, facts.length, ledger.length, world.promotion!.cash, played, removed.size, searches],
    measured[x.mode],
    'pinned totals',
  );
  const covered = t.dates.length * t.lock.bookings.length;
  return {
    covered,
    played,
    credits: [...credits.values()].reduce((a, b) => a + b, 0),
    removed: removed.size,
    omitted: covered - cursor,
    searches,
    retained,
    rejected,
    released,
    skipped,
    valuations,
  };
}

// Pure reads. Omitted dates are derived only after proving the held schedule
// and reach of each earlier removal. They have no event, search or credit.
export function project(x: Trial) {
  const totals = audit(x);
  const { trace: t, settled } = x;
  const events = new Map(settled.events.map((e) => [e.id, e]));
  const rows = t.dates.flatMap((date, i) =>
    t.lock.bookings.map((b) => {
      const history = t.resolutions.filter((r) => r.booking === b.id);
      const r = history.find((r) => r.date === date.id);
      const event = r?.performance ? events.get(r.performance.event)! : undefined;
      const drop = history.find((q) => q.removal);
      const status = event ? 'performed' : r ? 'removed' : 'omitted';
      const origin = event ? null : drop!.removal!.event;
      return {
        date: date.id,
        day: date.day,
        town: date.town,
        show: t.nights[i]!.held,
        booking: b.id,
        alias: b.plan.id,
        status,
        origin,
        resolution: r?.id ?? null,
        result: event?.id ?? null,
        credits: (r?.performance?.credits ?? []).map((c) => ({
          person: c.person,
          result:
            event!.payload.winnerId === null
              ? event!.payload.finish
              : event!.payload.winnerId === c.person
                ? 'win'
                : 'loss',
        })),
      };
    }),
  );
  const publicFacts = settled.facts
    .filter(
      (f) =>
        f.audience === 'public' &&
        ['match_result', 'injured_in_match', 'substitution', 'match_dropped'].includes(f.claim),
    )
    .map(({ id, day, claim, subjects, content }) => ({ id, day, claim, subjects, content: structuredClone(content) }));
  return { totals, rows, publicFacts };
}
