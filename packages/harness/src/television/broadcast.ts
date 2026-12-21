import {
  nextRecognition,
  nextExposure,
  type Television,
  type Episode,
  type EpisodeBout,
  type Decision,
} from '@payoff/engine';
import { check, same } from './scenarios';
import type { Observed } from './observe';

export function broadcast(x: Observed, terms: string | null) {
  const { lane, week, before, result, trace: t } = x;
  const tv = before.tv,
    w = result.world,
    air = t.air;
  const ended = t.taken ? w.bids?.left : w.tv;
  const on =
    !!tv &&
    week >= tv.from &&
    ((tv.status === 'pilot' && week <= tv.decide) || (tv.status === 'renewed' && week <= tv.until));
  const found = result.events.filter((e) => e.type === 'tv_episode');
  const lines = result.ledger.filter((l) => l.account.startsWith('tv_'));
  const issued = x.decisions.filter((d) => d.kind === 'broadcast');
  const eps = ended?.episodes.filter((e) => e.week === week) ?? [];
  same(
    [found.length, eps.length, issued.length, !!air, !!t.audience, !!x.answers.broadcast],
    [+on, +on, +on, on, on, on],
    'airing opportunity',
  );
  const ep = eps[0];
  if (tv && week >= tv.from) {
    same(ended?.recognition, nextRecognition(tv, ep ?? null), 'recognition state');
    if (tv.presence) same(ended?.presence?.exposure, nextExposure(tv, on), 'town exposure');
  }
  if (!on) {
    same([t.charges, lines, t.gains], [[], [], []], 'unexpected charge or gain');
    return null;
  }
  check(tv && air && ep && terms && t.audience, 'on air inputs');
  const issue = issued[0]!.issue as Extract<Decision, { kind: 'broadcast' }>;
  same(air.card, result.summary.cards.loop, 'locked loop');
  same(air.card, issue.card, 'issued loop');
  same(air.pick, x.answers.broadcast, 'selection');
  const kept =
    issue.proposal.matchId === air.pick.matchId &&
    issue.proposal.interview === air.pick.interview &&
    (issue.proposal.second ?? null) === (air.pick.second ?? null);
  same([air.pickedBy, ep.pickedBy], kept ? ['booker', 'booker'] : ['owner', 'owner'], 'credit');
  const root = lane + '/';
  const event = found[0]!;
  const id = root + event.id;
  const show = result.events.find((e) => e.type === 'show' && e.payload.cardId === air.card.id);
  check(show && show.day === ep.day && show.townId === ep.townId, 'first loop occurrence');
  const rights = tv.status === 'pilot' ? tv.pilotFee : tv.fee;
  const { week: at, ...payload } = ep;
  same(
    [at, event.payload],
    [week, { station: tv.station.name, ...payload, production: tv.production, rights }],
    'aired payload',
  );
  same(
    lines.map((l) => [l.account, l.amount]),
    [['tv_production', -tv.production], ...(rights ? [['tv_rights', rights]] : [])],
    'money due',
  );
  same(
    t.charges,
    lines.map((l) => ({ ...l, source: tv.network?.id ?? 'local', from: tv.from, status: tv.status })),
    'charge source',
  );
  const charges = lines.map((line) => ({ id: root + 'book/' + line.seq, broadcast: id, terms, line }));
  const two = tv.network?.slot.bouts === 2;
  same(Object.hasOwn(ep, 'second'), two, 'slot count');
  function bout(position: number, slot: string | null, b: EpisodeBout | null) {
    const row = slot
      ? result.events.find(
          (e) =>
            e.type === 'match_result' &&
            e.showId === show!.showId &&
            e.payload.cardId === air!.card.id &&
            e.payload.matchId === slot,
        )
      : undefined;
    same(!!row, !!b, 'bout occurrence');
    if (b && row) {
      same(
        [b.matchId, b.wrestlers.toSorted(), b.winnerId, b.finish, b.starsRaw],
        [slot, row.participants, row.payload.winnerId, row.payload.finish, row.payload.starsRaw],
        'aired result',
      );
    }
    return {
      position,
      kind: 'match',
      selected: slot,
      bout: row ? root + row.id : null,
      aired: !!b,
      faces: b ? b.wrestlers.map((person, i) => ({ person, presence: b.presence?.[i] ?? null })) : [],
    };
  }
  const voice = ep.interview;
  same(voice?.wrestlerId ?? null, air.pick.interview, 'interview selection');
  const items = [
    bout(1, air.pick.matchId, ep.bout),
    ...(two ? [bout(2, air.pick.second ?? null, ep.second ?? null)] : []),
    {
      position: two ? 3 : 2,
      kind: 'interview',
      selected: air.pick.interview,
      bout: null,
      aired: !!voice,
      faces: voice ? [{ person: voice.wrestlerId, presence: voice.presence ?? null }] : [],
    },
  ];
  const people = items.flatMap((i) => i.faces.map((f) => f.person));
  same(t.audience.faces, people, 'ordered faces');
  same(event.participants, [...new Set(people)].sort(), 'audience participants');
  same(Math.round(t.audience.raw * 100) / 100, ep.audience, 'rating');
  const gains = exposure(tv, ep, t.gains, items);
  return {
    id,
    terms,
    show: root + show.id,
    occurrence: show.showId,
    selection: root + week + '/broadcast',
    card: air.card.id,
    kept,
    pickedBy: ep.pickedBy,
    items,
    episode: ep,
    inputs: t.audience,
    gains,
    rights,
    production: tv.production,
    charges,
  };
}
// An interview can feature someone who was in a bout. Repeat the gain in
// source order even if the public participants contain that person only once.
function exposure(
  tv: Television,
  ep: Episode,
  gains: Observed['trace']['gains'],
  items: { position: number; faces: { person: string; presence: number | null }[] }[],
) {
  const expected = [];
  const seen = new Map<string, number>();
  for (const i of items)
    for (const p of i.faces) {
      const b = i.position === 1 ? ep.bout : i.position === 2 ? ep.second : null;
      const mult = p.presence === null ? 1 : 0.5 + Math.min(100, Math.max(0, p.presence)) / 100;
      const gain = b
        ? 0.22 *
          Math.min(1.25, Math.max(0, (b.starsRaw ?? 0) / 4)) *
          mult *
          (b.winnerId === null ? 1 : b.winnerId === p.person ? 1.25 : 0.75)
        : 0.2 * ep.interview!.talk * mult;
      for (const [town, reach] of Object.entries(tv.station.reach)) {
        if (reach <= 0) continue;
        const key = p.person + '/' + town;
        const faded = (tv.recognition[p.person]?.[town] ?? 0) * 0.95;
        const before = seen.get(key) ?? (faded >= 0.005 ? faded : 0);
        const teach = tv.network?.slot.teach ?? 1;
        const after = before + (1 - before) * Math.min(1, gain * teach * reach);
        seen.set(key, after);
        expected.push({ position: i.position, id: p.person, town, before, after, reach, teach, gain });
      }
    }
  same(
    gains,
    expected.map(({ id, town, before, after, reach, teach, gain }) => ({
      id,
      town,
      before,
      after,
      reach,
      teach,
      gain,
    })),
    'exposure gains',
  );
  return expected;
}
