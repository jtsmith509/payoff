import {
  affinityOf,
  coopOf,
  affinityMatchDelta,
  coopPrivate,
  resolveTitleMatch,
  titleIdOf,
  vacateTitle,
  type World,
  type MatchOutcome,
  type PhaseChoices,
} from '@payoff/engine';
import { check, same, pair, type Lane } from './scenarios';
import type { Recorded, Trace } from './observe';

// Allocate once at the boundary. Reverse every engine pair in the test
// namespace. This registry never changes engine aliases or relationship order.
export function people(w: World, lane: Lane) {
  const aliases = Object.keys(w.characters).sort();
  return aliases.map((alias, i) => ({
    alias,
    local: i + 1,
    key: lane + '/person/' + String(aliases.length - i).padStart(3, '0'),
    name: w.wrestlers[alias]?.name ?? w.characters[alias]!.name,
  }));
}
type Registry = ReturnType<typeof people>;
export function sentiments(w: World, ids: Registry) {
  const local = new Map(ids.map((x) => [x.alias, x.local])),
    lookup = new Map(ids.map((x) => [x.local, x.key]));
  check(
    local.size === ids.length && lookup.size === ids.length && new Set(lookup.values()).size === ids.length,
    'duplicate local identity',
  );
  const key = (alias: string) => {
    const v = lookup.get(local.get(alias)!);
    check(v, 'unknown subject');
    return v;
  };
  return w.relationships.map(({ a, b, ...state }) => {
    const record = { a, b, ...state };
    const values = [
      { holder: key(a), target: key(b), affinity: state.affinity.a, cooperation: state.coopMemory?.a ?? null },
      { holder: key(b), target: key(a), affinity: state.affinity.b, cooperation: state.coopMemory?.b ?? null },
    ];
    const [first, second] = [key(a), key(b)].sort((x, y) => Buffer.compare(Buffer.from(x), Buffer.from(y)));
    for (const alias of [a, b]) {
      const v = values.find((s) => s.holder === key(alias))!;
      same(
        [v.affinity, v.cooperation],
        [affinityOf(record, alias), record.coopMemory ? coopOf(record, alias) : null],
        'direction',
      );
    }
    return { week: w.week, engineKey: state.key, a, b, first: first!, second: second!, values };
  });
}
type Run = {
  id: string;
  start: number;
  members: string[];
  source: string;
  previous: string | null;
  host: string;
  pair: string;
  by: string;
};
type Beat = { id: string; week: number; run: string; seq: number; type: string; source: string; town: string | null };
type End = { week: number; run: string; source: string; reason: string; workedWeeks: number };
function memory(f: Recorded) {
  const actual = f.trace.bouts.filter((b) => b.sides.toSorted().join('|') === pair);
  same(
    f.trace.memory.map((m) => m.bout),
    actual.map((b) => b.event),
    'memory source',
  );
  for (const m of f.trace.memory) {
    const e = f.result.events.find((e) => e.id === m.bout)!;
    const choices = e.payload.choices as Record<string, PhaseChoices>;
    for (const who of ['W01', 'W08']) {
      const ci = choices[who]!,
        cj = choices[who === 'W01' ? 'W08' : 'W01']!;
      same(
        affinityOf(m.after, who),
        Math.max(0, Math.min(100, affinityOf(m.before, who) + affinityMatchDelta(ci, cj))),
        'match affinity',
      );
      same(coopOf(m.after, who), 0.9 * coopOf(m.before, who) + 0.1 * coopPrivate(cj), 'match memory');
    }
  }
  return actual;
}

export function programs(frames: Recorded[]) {
  const runs: Run[] = [],
    beats: Beat[] = [],
    ends: End[] = [];
  let active: Run | null = null,
    seq = 0;
  for (const f of frames) {
    const {
      trace: t,
      week,
      result: { world, events },
      lane,
    } = f;
    const d = t.feud;
    check(lane === 'league' && d, 'feud resolver');
    const ref = (id: string) => lane + '/' + id;
    const before = f.before.relationships.find((r) => r.key === pair)!.program;
    const after = world.relationships.find((r) => r.key === pair)!.program;
    same([d.before, d.after], [before, after], 'program state');
    same(active?.start ?? null, before?.startWeek ?? null, 'program opening');
    const relevant = events.filter((e) => e.payload.key === pair);
    const starts = relevant.filter((e) => e.type === 'program_start');
    const finishes = relevant.filter((e) => e.type === 'program_end');
    same([starts.length, finishes.length], [Number(d.start), Number(d.end !== null)], 'program boundaries');
    if (d.start) {
      const e = starts[0]!,
        dec = t.cards.feuds?.declare?.[0];
      check(!active && dec && [dec.a, dec.b].sort().join('|') === pair && dec.by === e.payload.by, 'declaration');
      active = {
        id: ref('run/' + e.id),
        start: week,
        source: ref(e.id),
        members: [dec.a, dec.b],
        pair,
        host: world.promotion!.id,
        previous: runs.at(-1)?.id ?? null,
        by: dec.by,
      };
      runs.push(active);
      seq = 0;
    }
    const bouts = memory(f);
    if (active) {
      const run = active.id;
      function beat(type: string, source: string, town: string | null = null) {
        beats.push({ id: run + '/beat/' + ++seq, run, week, seq, type, source, town });
      }
      if (d.start) beat('declared', active.source);
      if (!d.end) {
        same(d.paused, t.book.status === 'suspended', 'paused state');
        if (!bouts.length) beat(d.paused ? 'paused' : 'unbooked', ref('trace/' + week));
        for (const b of bouts) {
          const e = events.find((e) => e.id === b.event)!;
          same(b.sides.toSorted(), e.participants, 'actual sides');
          beat('bout', ref(e.id), e.townId);
        }
        for (const e of relevant.filter((e) => e.type === 'heat')) beat('heat', ref(e.id));
      } else {
        const e = finishes[0]!;
        check(e.payload.reason === d.end && e.payload.weeks === before?.weeks && !after, 'program end');
        if (d.end === 'dropped') check(t.cards.feuds?.drop?.length === 1, 'no drop');
        beat(d.end, ref(e.id));
        ends.push({ week, run, source: ref(e.id), reason: d.end, workedWeeks: before!.weeks });
        active = null;
      }
    }
    same(active?.start ?? null, after?.startWeek ?? null, 'program closing');
  }
  return { runs, beats, ends };
}

type Reign = {
  id: string;
  title: string;
  number: number;
  holder: string;
  billed: string;
  week: number;
  source: string;
  bout: string;
  previous: string | null;
};
type Action = {
  id: string;
  title: string;
  week: number;
  kind: NonNullable<Trace['title']>['kind'];
  source: string;
  label: string;
  previous: string | null;
  resulting: string | null;
  defense: number | null;
  bout: string | null;
  cause: string | null;
  before: number;
  after: number;
};
export function championship(frames: Recorded[]) {
  const reigns: Reign[] = [],
    actions: Action[] = [];
  let current: Reign | null = null;
  for (const f of frames) {
    const {
      week,
      lane,
      trace,
      result: { world, events },
    } = f;
    const prior = f.before.promotion!.title!,
      next = world.promotion!.title!;
    const title = lane + '/' + world.promotion!.id + '/' + titleIdOf(prior);
    const t = trace.title;
    const ref = (id: string) => lane + '/' + id;
    same(prior.holder, current?.holder ?? null, 'reign opening');
    if (!t) {
      same(next, prior, 'unrecorded title action');
      continue;
    }
    same([t.before, t.after], [prior, next], 'belt continuity');
    const e = events.find((v) => v.id === t.event)!;
    check(
      e.payload.titleId === titleIdOf(prior) && (t.kind === 'vacated' || e.payload.prestige === next.prestige),
      'title event',
    );
    const previous: string | null = current?.id ?? null;
    let cause: string | null = null;
    if (t.kind === 'vacated') {
      const releases = events.filter((v) => v.type === 'release' && v.payload.wrestlerId === prior.holder);
      check(
        releases.length === 1 && trace.release === prior.holder && events.indexOf(releases[0]!) < events.indexOf(e),
        'vacancy source',
      );
      check(current && e.type === 'title_vacated' && e.payload.reason === 'released' && !t.bout, 'vacancy');
      same(next, vacateTitle(prior, week, 'released'), 'vacated lineage');
      cause = ref(releases[0]!.id);
      current = null;
    } else {
      const bout = trace.bouts.find((b) => b.event === t.bout);
      const m = events.find((v) => v.id === t.bout);
      check(
        bout?.title &&
          m?.day &&
          m.townId &&
          m.type === 'match_result' &&
          m.payload.matchId === e.payload.matchId &&
          m.showId === e.showId,
        'title bout',
      );
      same(bout.sides.toSorted(), m.participants, 'contenders');
      const { winnerId, finish, starsRaw } = m.payload as Pick<MatchOutcome, 'winnerId' | 'finish' | 'starsRaw'>;
      const truth = resolveTitleMatch(prior, {
        wrestlers: bout.sides,
        winnerId,
        finish,
        starsRaw,
        week,
        day: m.day,
        townId: m.townId,
      });
      same([t.kind, next], [truth.result.kind, truth.title], 'title verdict');
      if (t.kind === 'changed' || t.kind === 'crowned') {
        const holder = next.holder!;
        check(e.type === 'title_change' && e.payload.to === holder && e.payload.from === prior.holder, 'recognition');
        current = {
          id: ref('reign/' + e.id),
          title,
          number: reigns.length + 1,
          holder,
          billed: world.wrestlers[holder]!.name,
          week,
          source: ref(e.id),
          bout: ref(m.id),
          previous: reigns.at(-1)?.id ?? null,
        };
        reigns.push(current);
      } else check(e.type === 'title_defense' && e.payload.holder === prior.holder, 'defense');
    }
    same(current?.holder ?? null, next.holder, 'recognized holder');
    same(
      reigns.map((r) => [r.holder, r.week]),
      next.lineage.map((r) => [r.holder, r.won]),
      'reign register',
    );
    actions.push({
      id: ref('title/' + e.id),
      title,
      week,
      kind: t.kind,
      source: ref(e.id),
      label: e.type,
      previous,
      resulting: current?.id ?? null,
      bout: t.bout ? ref(t.bout) : null,
      cause,
      before: prior.prestige,
      after: next.prestige,
      defense: t.kind === 'defended' ? next.lineage.at(-1)!.defenses : null,
    });
  }
  return { reigns, actions };
}
