import { discloseFacts, drawHit, type Card, type MatchBooking, type SimEvent } from '@payoff/engine';
import {
  check,
  equal,
  cases,
  hosts,
  scope,
  forCase,
  calendarTrial,
  validateSchedule,
  type Assignment,
  type Slot,
} from './schedule';
import type { Run } from './capture';
import type { Version } from './booking';

// Independent measurements of the ordinary control ticks. Counts alone never
// qualify a run. Check every link below, including same-named sources.
const measurements = [
  [71, 56, 102, 3789982, 30, 12, 5, 14],
  [70, 55, 103, 3987811, 30, 8, 6, 16],
  [53, 42, 88, 6428458, 25, 0, 5, 8],
  [71, 56, 102, 3789982, 30, 12, 5, 14],
  [73, 56, 102, 3789982, 30, 12, 5, 14],
];
function journal(x: Run, rows: Assignment[]) {
  const { plan, versions, decisions, settled, opening } = x;
  const lock = settled.events.filter((e) => e.type === 'cards_locked');
  const a = forCase(rows, plan);
  equal(lock.length, 1, 'lock event');
  equal(decisions.method, plan.branch === 'main' ? 'takeProposal' : 'studyEdit', 'controller');
  equal(
    [decisions.ownerOffer.key, decisions.owner.owner, decisions.offer.key],
    ['owner', decisions.ownerOffer.proposal, 'cards'],
    'decisions',
  );
  equal(decisions.answers.cards, settled.summary.cards, 'submission to lock');
  const extra =
    plan.branch === 'remade'
      ? ['delete', 'create']
      : plan.branch === 'edited'
        ? ['replace', 'reorder', 'opponents', 'terms']
        : [];
  equal(
    versions.map((v) => v.stage),
    ['proposal', 'proposal', ...extra, 'approved', 'approved', 'locked', 'locked'],
    'stages',
  );
  const latest = new Map<Slot, Version>();
  let count = 0;
  for (const [i, v] of versions.entries()) {
    const slot: Slot = [0, 2 + extra.length, 4 + extra.length].includes(i) ? 'loop' : 'big';
    const assignment = a[slot],
      prior = latest.get(slot);
    const offer = decisions.offer.proposal[slot]!;
    const fresh = v.stage === 'proposal' || v.stage === 'replace';
    const doc = fresh ? assignment.bill + '/doc' + (i + 1) : prior!.doc;
    equal(
      [v.bill, v.schedule, v.doc, v.id, v.prior, v.replaces],
      [
        assignment.bill,
        assignment.id,
        doc,
        doc + '/v' + (i + 1),
        fresh ? null : prior!.id,
        v.stage === 'replace' ? prior!.id : null,
      ],
      'document ancestry',
    );
    equal(
      [v.card.id, v.card.kind, v.actor, v.source, v.coverage],
      [
        offer.id,
        assignment.kind,
        v.stage === 'proposal' ? opening.promotion!.staff.booker.id : v.stage === 'locked' ? 'engine' : 'study',
        v.stage === 'locked' ? lock[0]!.id : v.stage === 'proposal' ? 'cards' : v.stage,
        v.stage === 'locked' ? assignment.dates.map((d) => d.key) : [],
      ],
      'revision provenance',
    );
    let expected: Card = prior?.card ?? offer;
    const initial = offer.matches;
    // Independently check each commanded transition against the original
    // source terms. No call into the recorder or the builder during validation.
    if (v.stage === 'delete')
      expected = { ...offer, matches: initial.slice(1).map((m, k) => ({ ...m, id: initial[k]!.id })) };
    if (v.stage === 'create' || v.stage === 'replace') expected = offer;
    if (['reorder', 'opponents', 'terms'].includes(v.stage)) {
      const swapped = initial.map((m, k): MatchBooking => {
        if (k !== 0 && k !== 2) return m;
        const original = initial[2 - k]!;
        return {
          ...original,
          id: m.id,
          wrestlers: [original.wrestlers[0], v.stage === 'reorder' ? original.wrestlers[1] : m.wrestlers[1]],
          minutes: original.minutes - (v.stage === 'terms' && k === 2 ? 1 : 0),
        };
      });
      expected = { ...offer, matches: swapped };
    }
    equal(v.card, expected, 'commanded terms');
    if (v.stage === 'locked') {
      equal(v.card, settled.summary.cards[slot], 'recorded lock');
      equal(v.card.id, lock[0]!.payload[slot], 'card alias');
    }
    const terms = [...v.card.matches, ...(v.card.segments ?? [])];
    equal(v.items.length, terms.length, 'item coverage');
    for (const [k, m] of terms.entries()) {
      const previousIndex =
        v.stage === 'delete'
          ? k + 1
          : v.stage === 'create'
            ? k - 1
            : v.stage === 'reorder' && (k === 0 || k === 2)
              ? 2 - k
              : k;
      const prev = fresh ? undefined : prior!.items[previousIndex];
      const key = prev?.key ?? doc + '/booking' + ++count;
      const persons = 'wrestlers' in m ? m.wrestlers : m.targetId ? [m.wrestlerId, m.targetId] : [m.wrestlerId];
      const billing = persons.map((person) => {
        const w = opening.wrestlers[person]!;
        return { person, name: w.ringName ?? w.name };
      });
      equal(
        v.items[k],
        {
          alias: m.id,
          key,
          id: key + '/v' + (i + 1),
          prior: prev?.id ?? null,
          kind: 'wrestlers' in m ? 'match' : 'segment',
          order: k,
          billing,
        },
        'booking continuity',
      );
    }
    equal(
      v.closed,
      v.stage === 'replace' ? prior!.items.map((m) => m.key) : v.stage === 'delete' ? [prior!.items[0]!.key] : [],
      'closure',
    );
    latest.set(slot, v);
  }
  return latest;
}
export function auditRun(rows: Assignment[], x: Run, index: number) {
  const { opening, plan, settled, trace: t, versions } = x;
  const { events, ledger, summary, world, facts } = settled;
  equal(plan, cases[index], 'case');
  equal(
    [opening.identity.seed, opening.week, world.week, summary.calendar.week, Object.keys(world.rng).length],
    [hosts[plan.host].seed, plan.week - 1, plan.week, plan.week, 12],
    'host boundary',
  );
  const locks = journal(x, rows);
  const a = forCase(rows, plan);
  equal(facts, discloseFacts(events), 'fact stream');
  equal(
    events.map((e) => [e.week, e.id]),
    events.map((_, i) => [plan.week, 'E' + (opening.nextEventSeq + i)]),
    'event sequence',
  );
  const shows = events.filter((e) => e.type === 'show');
  const days = [...a.loop.dates, ...a.big.dates];
  const published = world.history.at(-1)!.shows;
  equal([summary.nights.length, published.length, shows.length, t.shows.length], [5, 5, 5, 5], 'show coverage');
  const occurrences: Run['trace']['occurrences'] = [];
  const trials: { input: string; booking: string; show: string; person: string; hit: boolean }[] = [];
  for (const [i, date] of days.entries()) {
    const event = shows[i]!,
      n = summary.nights[i]!,
      v = locks.get(date.card)!;
    const id = date.key + '/show',
      town = opening.towns[date.townIndex]!.id;
    equal(
      t.shows[i],
      {
        id,
        alias: 'W' + plan.week + '-' + date.day,
        host: plan.host,
        day: date.day,
        town,
        bill: v.bill,
        date: date.key,
        schedule: v.schedule,
        lock: v.id,
        event: event.id,
      },
      'show owner',
    );
    equal(
      [
        event.showId,
        event.day,
        event.townId,
        event.payload.cardId,
        event.payload.kind,
        n.townId,
        n.cardId,
        n.day,
        published[i]!.townId,
      ],
      [t.shows[i]!.alias, date.day, town, v.card.id, v.card.kind, town, v.card.id, date.day, town],
      'native show',
    );
    const nightly = events.filter((e) => e.day === date.day);
    check(
      nightly.every((e) => e.showId === event.showId && e.townId === town),
      'show event',
    );
    const entries = nightly.filter((e) => e.type === 'match_result' || e.type === 'segment');
    equal(entries.length, v.items.length, 'complete coverage');
    const seen = new Set<string>();
    const ordinal = { match: 0, segment: 0 };
    for (const e of entries) {
      const p = e.payload,
        kind = e.type === 'match_result' ? 'match' : 'segment';
      const alias = kind === 'match' ? p.matchId : p.segmentId;
      const item = v.items.find((m) => m.alias === alias && m.kind === kind);
      check(item && !seen.has(item.key), 'unique show and booking');
      seen.add(item.key);
      const order = ordinal[kind]++;
      occurrences.push({
        id: id + '@' + item.key,
        booking: item.key,
        version: item.id,
        show: id,
        kind,
        alias: item.alias,
        event: e.id,
        index: order,
      });
      if (kind === 'segment') {
        equal(p.wrestlerId, item.billing[0]!.person, 'segment performer');
        continue;
      }
      const sides = item.billing.map((m) => m.person);
      equal(
        [p.cardId, p.index, e.participants, published[i]!.lineup[order]?.wrestlers],
        [v.card.id, item.order, [...sides].sort(), sides],
        'performed sides',
      );
      for (const move of (p.moves ?? []) as { id: string; hit: boolean }[]) {
        check(sides.includes(move.id), 'draw participant');
        trials.push({
          input: [plan.week, date.day, item.alias, move.id].join('/'),
          booking: item.key,
          show: id,
          person: move.id,
          hit: move.hit,
        });
      }
    }
    equal(ordinal.match, n.matches, 'night count');
    const cash = ledger.filter((l) => l.day === date.day);
    check(
      cash.every((l) => l.townId === town),
      'nightly posting town',
    );
    equal(
      cash.reduce((total, p) => total + p.amount, 0),
      n.net,
      'nightly balance',
    );
  }
  equal(t.occurrences, occurrences, 'occurrence origin and order');
  equal(t.draws.length, trials.length, 'move count');
  for (const [k, d] of t.draws.entries()) {
    equal(d, { ...trials[k], seed: opening.identity.seed, chance: d.chance }, 'original move key');
    check(d.chance >= 0 && d.chance <= 1 && drawHit(d.seed, d.input, d.chance) === d.hit, 'draw outcome');
  }
  function checkRef(e: SimEvent) {
    const version = versions.find((v) => v.stage === 'approved' && v.card.id === e.payload.cardId);
    const item = version?.items.find((m) => m.kind === 'match' && m.alias === e.payload.matchId);
    check(version && item, 'check address');
    equal(item.billing.map((m) => m.person).sort(), e.participants, 'checked sides');
    return { event: e.id, alias: item.alias, booking: item.key, version: item.id, schedule: version.schedule };
  }
  equal(t.checks, events.filter((e) => e.type === 'refusal_check').map(checkRef), 'refusal check lineage');
  equal(
    t.postings,
    ledger.map((row, k) => {
      equal([row.seq, row.week], [opening.nextLedgerSeq + k, plan.week], 'posting sequence');
      const show = row.day === null ? null : t.shows.find((s) => s.day === row.day)?.id;
      check(show !== undefined, 'show required');
      return { host: plan.host, book: scope(plan) + '/books', seq: row.seq, show };
    }),
    'host and book',
  );
  const closing = opening.promotion!.cash + ledger.reduce((n, l) => n + l.amount, 0);
  equal(
    [world.promotion!.cash, summary.openingCash, summary.closingCash],
    [closing, opening.promotion!.cash, closing],
    'cash',
  );
  const matches = occurrences.filter((r) => r.kind === 'match').length;
  equal(
    [
      events.length,
      facts.length,
      ledger.length,
      closing,
      matches,
      occurrences.length - matches,
      t.checks.length,
      t.draws.length,
    ],
    measurements[index],
    'control measurements',
  );
  return {
    scope: scope(plan),
    week: plan.week,
    host: plan.host,
    shows: shows.length,
    bookings: new Set(versions.flatMap((v) => v.items.map((m) => m.key))).size,
    matches,
    segments: occurrences.length - matches,
    checks: t.checks.length,
    draws: t.draws.length,
    postings: t.postings.length,
    opening: summary.openingCash,
    closing,
  };
}
export function audit(rows: Assignment[], runs: Run[]) {
  const latest = validateSchedule(rows);
  equal(
    [...rows].sort((a, b) => a.id.localeCompare(b.id)),
    calendarTrial().sort((a, b) => a.id.localeCompare(b.id)),
    'required history',
  );
  equal(
    runs.map((x) => x.plan),
    [...cases],
    'run inventory',
  );
  const results = runs.map((x, i) => auditRun(rows, x, i));
  const same = runs[0]!;
  equal(runs[3]!.settled, same.settled, 'recreation parity');
  equal(runs[3]!.opening, same.opening, 'remade opening');
  equal(runs[4]!.opening, same.opening, 'edited opening');
  const shows = runs.flatMap((x) => x.trace.shows);
  const occurrences = runs.flatMap((x) => x.trace.occurrences);
  for (const keys of [
    shows.map((x) => x.id),
    occurrences.map((x) => x.id),
    runs.flatMap((x) => x.versions.map((v) => v.id)),
  ])
    equal(new Set(keys).size, keys.length, 'global uniqueness');
  const unbooked = [...latest.values()]
    .filter((a) => a.branch === 'calendar')
    .map((a) => {
      const documents = runs.flatMap((r) => r.versions).filter((v) => v.bill === a.bill);
      const covered = shows.filter((s) => s.bill === a.bill).map((s) => s.id);
      const proof = {
        week: a.week,
        slot: a.slot,
        bill: a.bill,
        status: a.status,
        documents: documents.length,
        occurrences: occurrences.filter((o) => covered.includes(o.show)).length,
        checks: runs.flatMap((r) => r.trace.checks).filter((c) => c.schedule === a.id).length,
        postings: runs.flatMap((r) => r.trace.postings).filter((p) => p.show && covered.includes(p.show)).length,
      };
      equal(
        [proof.documents, covered.length, proof.occurrences, proof.checks, proof.postings],
        [0, 0, 0, 0, 0],
        'unbooked artifacts',
      );
      return proof;
    });
  const total = (k: 'shows' | 'matches' | 'segments' | 'checks' | 'draws' | 'postings') =>
    results.reduce((n, r) => n + r[k], 0);
  return {
    bills: latest.size,
    identities: new Set(rows.map((r) => r.identity)).size,
    revisions: rows.length,
    shows: total('shows'),
    matches: total('matches'),
    segments: total('segments'),
    checks: total('checks'),
    draws: total('draws'),
    postings: total('postings'),
    results,
    unbooked,
  };
}
