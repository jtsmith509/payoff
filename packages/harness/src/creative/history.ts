import {
  canTurn,
  turnShare,
  settledCost,
  reopened,
  titleIdOf,
  titleEligible,
  commissionProblems,
  commissionTitle,
  vacateTitle,
  resolveTitleMatch,
  titleOpen,
  discloseFacts,
  factReaches,
  earliestCrowning,
  type Championship,
  type TitleMatchFacts,
  type BookerView,
} from '@payoff/engine';
import { C, same, check } from './scenarios';
import { performances, moveRecord } from './moves';
import type { Observed } from './observe';

function office(f: Observed) {
  const {
    week,
    before,
    attempts,
    trace: t,
    decisions,
    answers,
    invalid,
    superseded,
    result: { events, world },
  } = f;
  same(t.status, 'done', 'settled');
  same(f.calls, attempts.length + 1, 'call count');
  const order = [
    ...decisions.map((d) => [d.attempt, 'decision']),
    ...invalid.map((d) => [d.call, 'invalid']),
    ...superseded.map((d) => [d.call, 'decision']),
  ].sort((a, b) => Number(a[0]) - Number(b[0]));
  same(
    order,
    attempts.map((a, i) => [i + 1, a.status]),
    'attempt order',
  );
  same(answers, decisions.at(-1)!.after, 'settled choice');
  const roster = world.promotion!.roster;
  const offer = decisions.find((d) => d.kind === 'cards')!.issue as {
    view: Omit<BookerView, 'pairs'> & { pairs: { entries: [string, { settledCost?: number }][] } };
  };
  const v = offer.view;
  check(t.view, 'missing booker');
  same(
    t.view.roster,
    v.roster.map(({ id, alignment, turnShare }) => ({
      id,
      alignment,
      ...(turnShare !== undefined ? { turnShare } : {}),
    })),
    'booker input',
  );
  same(t.view.title, v.title ?? null, 'booking title');
  const ev = events.filter((e) => e.type === 'turn');
  same(
    t.turns.map((s) => s.event),
    ev.map((e) => e.id),
    'turn population',
  );
  same(
    t.turns.map((a) => a.id),
    answers.owner!.turns ?? [],
    'turn order',
  );
  const turns = t.turns.map((a, i) => {
    const old = before.wrestlers[a.id]!,
      actor = before.promotion!.staff.owner.id;
    same([a.from, a.prior], [old.alignment, old.turnedWeek ?? null], 'prior side');
    check(canTurn(old.turnedWeek, week, C) && roster.includes(a.id) && a.from !== a.to, 'turn gate');
    same(ev[i]!.payload, { wrestlerId: a.id, from: a.from, to: a.to }, 'turn event');
    same(ev[i]!.participants, [actor, a.id].sort(), 'turn authority');
    return { ...a, week, next: week + C.TURN_COOLDOWN_WEEKS };
  });
  const sides = roster.map((id) => {
    const old = before.wrestlers[id]!,
      x = world.wrestlers[id]!,
      change = turns.find((a) => a.id === id);
    same([x.alignment, x.turnedWeek], [change?.to ?? old.alignment, change ? week : old.turnedWeek], 'closing side');
    const share = turnShare(x.turnedWeek, week, C);
    const seen = v.roster.find((p) => p.id === id);
    if (seen)
      same(
        [seen.alignment, seen.turnShare],
        [x.alignment, x.turnedWeek === undefined ? undefined : share],
        'booking share',
      );
    return {
      id,
      alignment: x.alignment,
      since: x.turnedWeek ?? null,
      share,
      next: x.turnedWeek === undefined ? null : x.turnedWeek + C.TURN_COOLDOWN_WEEKS,
      active: !!seen,
    };
  });
  same(
    t.pairs.map((q) => q.key),
    v.pairs.entries.map(([key]) => key),
    'pair population',
  );
  const pairs = t.pairs
    .map((r, i) => {
      const rules = before.settledMemory,
        when = (id: string) => world.wrestlers[id]!.turnedWeek;
      same(
        r.cost,
        rules ? settledCost(r.settled ?? undefined, week, rules, r.pair, when, r.holder) : 0,
        'settled input',
      );
      same(r.cost, v.pairs.entries[i]![1].settledCost ?? 0, 'rematch cost');
      same(r.pair.join('|'), r.key, 'pair identity');
      if (r.settled) same(r.settled, before.relationships.find((p) => p.key === r.key)?.settled, 'settlement');
      return {
        ...r,
        reopened: r.settled ? reopened(r.settled, r.pair, when, r.holder) : null,
        sameSide: world.wrestlers[r.pair[0]]!.alignment === world.wrestlers[r.pair[1]]!.alignment,
      };
    })
    .filter((p) => p.settled || p.program || turns.some((a) => p.pair.includes(a.id)));
  return { turns, sides, pairs };
}

function championship(f: Observed, bouts: ReturnType<typeof performances>) {
  const {
    week,
    lane,
    before,
    answers,
    trace: t,
    result: { events, world },
  } = f;
  const native = events.filter((e) => e.type.startsWith('title_'));
  const id = (b: Championship) => lane + '/' + before.promotion!.id + '/title/' + titleIdOf(b);
  const reign = (b: Championship) => (b.holder === null ? null : id(b) + '/reign/' + b.lineage.length);
  let current = before.promotion!.title;
  const titles: {
    key: string;
    kind: string;
    from: string | null;
    to: string | null;
    event: string;
    occurrence: string | null;
    before: Championship | null;
    after: Championship;
  }[] = [];
  function action(event: string, kind: string, after: Championship, occurrence: string | null = null) {
    const e = native[titles.length]!;
    same([e.id, e.payload.titleId, e.payload.title], [event, titleIdOf(after), after.name], 'title identity');
    titles.push({
      key: id(after),
      kind,
      from: current ? reign(current) : null,
      to: reign(after),
      event,
      occurrence,
      before: current ?? null,
      after,
    });
    current = after;
  }
  const vacancies = native.filter((e) => e.type === 'title_vacated');
  same(Number(!!t.vacancy), vacancies.length, 'vacancy population');
  if (t.vacancy) {
    const q = vacancies[0]!;
    check(current?.holder && answers.owner?.release === current.holder, 'release source');
    same([q.payload.holder, q.payload.reason], [current.holder, 'released'], 'departure');
    same(t.vacancy.after, vacateTitle(current, week, 'released'), 'vacated reign');
    action(t.vacancy.event, 'vacated', t.vacancy.after);
  }
  const a = answers.owner!.commission;
  same(t.gate?.input, a, 'commission gate');
  same(t.belt?.event, native.find((e) => e.type === 'title_commissioned')?.id, 'commission population');
  if (a) {
    check(t.gate && t.belt, 'accepted title');
    same(t.gate.existing, current ?? null, 'existing title');
    same(t.gate.problems, [], 'authorization');
    same(commissionProblems(a, week, current, before.career), [], 'commission rules');
    const b = commissionTitle(a);
    same(t.belt.after, b, 'new title');
    same(native[0]!.payload.crowning, a.crowning, 'announcement date');
    action(t.belt.event, 'commissioned', b);
  }
  const v = t.view!.title;
  same(
    v && [v.id, v.holder, v.crowning],
    current ? [titleIdOf(current), current.holder, current.crowning] : null,
    'title view',
  );
  const eligible = current
    ? t
        .view!.roster.filter(
          (p) => titleEligible(current!, world.characters[p.id]) && !world.wrestlers[p.id]!.attraction?.deal,
        )
        .map((p) => p.id)
    : [];
  same(v?.eligible ?? [], eligible, 'division');
  const proposal = (f.decisions.find((d) => d.kind === 'cards')!.issue as { proposal: typeof answers.cards }).proposal!;
  const flagged = (c: typeof proposal) =>
    [...c.loop.matches, ...(c.big?.matches ?? [])].filter((m) => m.title).map((m) => m.id);
  const offered = flagged(proposal),
    chosen = flagged(answers.cards!);
  const attempts = bouts.filter((b) => b.title);
  same(
    chosen,
    attempts.map((b) => b.match),
    'title occurrence',
  );
  same(
    t.resolutions.map((r) => r.match),
    attempts.map((b) => b.event),
    'resolution population',
  );
  for (const [i, m] of attempts.entries()) {
    check(current && titleOpen(current, week) && m.workers.every((id) => eligible.includes(id)), 'contenders');
    const obs = t.resolutions[i]!,
      p = events.find((e) => e.id === m.event)!.payload;
    const data = {
      week,
      day: m.day,
      townId: m.town,
      wrestlers: m.workers,
      winnerId: p.winnerId,
      finish: p.finish,
      starsRaw: p.starsRaw,
    } as TitleMatchFacts;
    const expected = resolveTitleMatch(current, data);
    same(obs, { match: m.event, before: current, after: expected.title, result: expected.result }, 'title verdict');
    const q = native[titles.length]!,
      kind = obs.result.kind;
    same(
      [q.type, q.showId, q.payload.matchId, q.payload.winnerId, q.payload.finish, q.payload.prestige],
      [
        kind === 'crowned' || kind === 'changed' ? 'title_change' : 'title_defense',
        m.key.split('/')[1],
        m.match,
        p.winnerId,
        p.finish,
        obs.after.prestige,
      ],
      'title outcome',
    );
    if (kind === 'still_vacant' || kind === 'defended') same(q.payload.holder, obs.after.holder, 'retained holder');
    else same([q.payload.from, q.payload.to], [current.holder, obs.after.holder], 'change holder');
    action(q.id, kind, obs.after, m.key);
  }
  same(titles.length, native.length, 'title events');
  same(current, world.promotion!.title, 'closing history');
  return {
    titles,
    title: {
      key: current ? id(current) : null,
      holder: current?.holder ?? null,
      reign: current ? reign(current) : null,
      division: current?.division ?? null,
      eligible,
      offered,
      chosen,
      open: !!current && titleOpen(current, week),
      crowning: current?.crowning ?? null,
      career: before.career?.features.includes('championships') ?? null,
      earliest: before.career ? earliestCrowning(week) : null,
    },
  };
}
const notices = new Set([
  'turn',
  'move_change',
  'title_commissioned',
  'move_town',
  'title_change',
  'title_vacated',
  'title_defense',
]);
export function history(frames: Observed[]) {
  const stints = new Map<string, string>();
  return frames.map((f, i) => {
    const { result, week, before, lane } = f;
    if (i) same(before, frames[i - 1]!.result.world, 'week continuity');
    same([before.week + 1, result.world.week], [week, week], 'dates');
    same(discloseFacts(result.events), result.facts, 'disclosure');
    const claims = result.facts.filter((q) => notices.has(q.claim));
    for (const q of claims) {
      const hidden = q.claim === 'move_change' || q.claim === 'move_town';
      same(factReaches(q, { id: 'unconnected', roles: [] }), !hidden, 'audience');
      if (q.claim === 'move_change')
        check(
          factReaches(q, { id: q.subjects[0]!, roles: [] }) && q.witnesses.includes(before.promotion!.staff.owner.id),
          'move witnesses',
        );
    }
    const team = office(f);
    const bouts = performances(f);
    const moves = moveRecord(f, bouts, stints);
    const belts = championship(f, bouts);
    const source = result.events.filter((e) => ['turn', 'move_change', 'title_commissioned'].includes(e.type));
    same(
      source.map((e) => e.id),
      [...team.turns, ...moves.switches, ...belts.titles.filter((b) => b.kind === 'commissioned')].map((a) => a.event),
      'ordered changes',
    );
    const actions = source.map((e, index) => ({
      index,
      event: e.id,
      kind: e.type,
      actor: before.promotion!.staff.owner.id,
      decision: lane + '/' + week + '/owner',
      fact: claims.find((q) => q.eventRef === e.id)!.id,
    }));
    return { week, actions, claims, ...team, bouts, ...moves, ...belts };
  });
}
// A research check of public announcements and ringside verdicts only.
export function publicFacts(rows: ReturnType<typeof history>, through: number) {
  return rows
    .filter((r) => r.week <= through)
    .flatMap((r) =>
      r.claims
        .filter((q) => q.audience === 'public')
        .map((q) => ({ week: q.week, claim: q.claim, subjects: q.subjects, content: q.content })),
    );
}
