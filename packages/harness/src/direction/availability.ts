import { type World } from '@payoff/engine';
import { tickPin, type Recorded } from './observe';
import { check, same, type Lane } from './scenarios';

type Restriction = {
  id: string;
  lane: Lane;
  person: string;
  scope: string;
  origin: 'imposed' | 'inherited';
  from: number;
  incident: string | null;
  baseline: string | null;
  imposed: string | null;
  weeks: number | null;
  nominal: number | null;
  projected: number;
};
type Coverage = {
  id: string;
  lane: Lane;
  week: number;
  rule: string;
  person: string;
  scope: string;
  overrides: string[] | null;
  actions: string[];
  clock: string;
  members: boolean;
  left: number;
  status: string;
};
type End = { restriction: string; week: number; basis: 'rule_proved'; rule: string; source: string; proof: string[] };
type Reason = { restriction: string; status: 'blocking' | 'ended' | 'aggregate_released' | 'superseded' | 'unknown' };
type Assessment = {
  id: string;
  week: number;
  opening: string;
  eligibleBefore: boolean;
  eligible: boolean;
  status: string;
  left: number;
  projected: number | null;
  reasons: Reason[];
  aggregateEvent: string | null;
  appearances: string[];
};
type Worker = World['wrestlers'][string];
const person = 'W08';
const state = (x: Worker) => [x.status, x.suspendedWeeksLeft];

// O94 counts the imposition week. O97 extends the aggregate only. A fully
// observed week includes the opening exceptions, decisions AND closing cut.
// This proof is deliberately limited to this pinned suspension-only fixture.
export function prove(term: Restriction, checks: Coverage[]): End | null {
  if (term.origin !== 'imposed' || !term.imposed || !term.weeks || term.nominal !== term.from + term.weeks) return null;
  const proof: string[] = [];
  for (let w = term.from; w <= term.nominal; w++) {
    const candidates = checks.filter(
      (c) => c.week === w && c.lane === term.lane && c.person === term.person && c.scope === term.scope,
    );
    const c = candidates[0];
    if (candidates.length !== 1 || !c || c.rule !== tickPin || c.overrides?.length !== 0 || !c.members) return null;
    if (w === term.from && !c.actions.includes(term.imposed)) return null;
    if (w < term.nominal && (c.status !== 'suspended' || w + c.left + 1 < term.nominal)) return null;
    if (w === term.nominal && c.clock !== (w === term.projected ? 'active' : 'suspended')) return null;
    proof.push(c.id);
  }
  return {
    restriction: term.id,
    week: term.nominal,
    basis: 'rule_proved',
    rule: 'O94/O97',
    source: proof.at(-1)!,
    proof,
  };
}

export function availability(frames: Recorded[]) {
  const { lane, before } = frames[0]!;
  const scope = before.promotion!.id;
  const days: Assessment[] = [],
    checks: Coverage[] = [],
    restrictions: Restriction[] = [],
    clearances: End[] = [];
  const cases = new Map<
    string,
    { id: string; week: number; trigger: string | null; broken: string | null; incident: string }
  >();
  const opening = before.wrestlers[person]!;
  if (lane === 'import') {
    check(opening.status === 'suspended' && before.pendingRecoveries.length === 1, 'inherited state');
    const p = before.pendingRecoveries[0]!;
    cases.set(p.incident, {
      id: lane + '/inherited-case',
      incident: p.incident,
      week: before.week,
      trigger: null,
      broken: null,
    });
    restrictions.push({
      id: lane + '/aggregate',
      lane,
      person,
      scope,
      origin: 'inherited',
      from: before.week,
      imposed: null,
      baseline: lane + '/opening',
      incident: null,
      weeks: null,
      nominal: null,
      projected: before.week + opening.suspendedWeeksLeft + 1,
    });
  } else check(opening.status === 'active' && !before.pendingRecoveries.length, 'unexpected baseline');
  let prior = before;
  for (const f of frames) {
    const {
      week,
      trace: t,
      result: { events, world },
    } = f;
    check(f.lane === lane && week === prior.week + 1 && scope === world.promotion?.id, 'discontinuous coverage');
    same(prior, f.before, 'opening state');
    prior = world;
    const key = (id: string) => lane + '/' + id;
    const find = (id: string) => {
      const e = events.find((e) => e.id === id);
      check(e, 'event ' + id);
      return e;
    };
    const opening = f.before.wrestlers[person]!;
    const closing = world.wrestlers[person]!;
    check(
      !opening.pendingDeparture && !opening.pendingRetirement && !opening.attraction && !opening.awayWeeksLeft,
      'unsupported opening exception',
    );
    const was = opening.status === 'suspended',
      left = opening.suspendedWeeksLeft;
    const expires = was && left === 0;
    same(state(t.clock), [expires ? 'active' : opening.status, Math.max(left - 1, 0)], 'clock');
    const releases = events.filter((e) => e.type === 'suspension_end' && e.participants.includes(person));
    same(releases.length, Number(expires), 'aggregate event');
    const overrides = events
      .filter(
        (e) =>
          ['retirement', 'departure', 'release', 'injury', 'returned'].includes(e.type) &&
          e.participants.includes(person),
      )
      .map((e) => key(e.id));
    same(
      t.cases.map((x) => x.incident),
      world.pendingRecoveries.map((p) => p.incident),
      'case inventory',
    );
    for (const x of t.cases) {
      const p = world.pendingRecoveries.find((p) => p.incident === x.incident)!;
      const m = find(x.bout),
        b = find(x.broken);
      check(!cases.has(x.incident) && m.type === 'match_result' && b.type === 'blown_finish', 'case origin');
      for (const e of [m, b])
        same(
          [e.day, e.townId, e.payload.matchId, e.payload.offenders],
          [p.day, p.townId, p.matchId, p.offenders],
          'case bout',
        );
      cases.set(x.incident, {
        id: key('case/' + x.broken),
        incident: p.incident,
        week,
        trigger: key(x.bout),
        broken: key(x.broken),
      });
    }
    let worker = t.clock;
    same(
      t.actions.map((a) => a.incident.id),
      f.before.pendingRecoveries.map((p) => p.incident),
      'case order',
    );
    for (const a of t.actions) {
      const event = find(a.event),
        p = event.payload,
        action = key(a.event),
        c = cases.get(a.incident.id);
      check(
        c && a.incident.id === p.incident && p.wrestlerId === person && a.before.id === person && a.after.id === person,
        'case action',
      );
      same(state(worker), state(a.before), 'sanction continuity');
      const recovery = events.filter((e) => e.type === 'recovery' && e.payload.incident === p.incident);
      same(recovery.length, 1, 'recovery summary');
      same(
        [recovery[0]!.payload.suspendWeeks, recovery[0]!.payload.fire],
        [a.plan.suspendWeeks, a.plan.fire],
        'decision',
      );
      check(events.indexOf(recovery[0]!) > events.indexOf(event), 'premature summary');
      if (a.plan.fire) {
        check(event.type === 'release' && overrides.includes(action), 'missing override');
        same(state(a.after), ['released', 0], 'firing');
      } else {
        const weeks = a.plan.suspendWeeks;
        const remaining = Math.max(weeks - 1, a.before.suspendedWeeksLeft);
        check(event.type === 'suspension' && weeks === p.weeks && p.returnWeek === week + remaining + 1, 'term');
        same(state(a.after), ['suspended', remaining], 'sanction counter');
        restrictions.push({
          id: key('term/' + a.event),
          lane,
          scope,
          person,
          origin: 'imposed',
          from: week,
          incident: c.id,
          imposed: action,
          baseline: null,
          weeks,
          nominal: week + weeks,
          projected: week + remaining + 1,
        });
      }
      worker = a.after;
    }
    const members = t.members.includes(person),
      eligible = t.active.includes(person);
    same(
      overrides,
      t.actions.filter((a) => a.plan.fire).map((a) => key(a.event)),
      'unsupported override',
    );
    same(state(t.book), state(worker), 'booker state');
    same(state(closing), state(t.book), 'closing exception');
    same(members, world.promotion!.roster.includes(person), 'membership');
    same(eligible, members && closing.status === 'active', 'active roster');
    const appearances = events
      .filter((e) => e.type === 'match_result' && e.participants.includes(person))
      .map((e) => key(e.id));
    check(eligible || !appearances.length, 'appearance while blocked');
    checks.push({
      id: key('coverage/' + week),
      rule: tickPin,
      lane,
      person,
      scope,
      week,
      overrides,
      actions: t.actions.map((a) => key(a.event)),
      clock: t.clock.status,
      members,
      left: closing.suspendedWeeksLeft,
      status: closing.status,
    });
    const reasons = restrictions.map((term): Reason => {
      const restriction = term.id;
      if (term.nominal === week) {
        const end = prove(term, checks);
        if (end) clearances.push(end);
      }
      if (clearances.some((e) => e.restriction === restriction)) return { restriction, status: 'ended' };
      if (!members) return { restriction, status: 'superseded' };
      if (term.origin === 'inherited' && releases.length) return { restriction, status: 'aggregate_released' };
      if (term.nominal !== null && week >= term.nominal) return { restriction, status: 'unknown' };
      return { restriction, status: 'blocking' };
    });
    const projected = closing.status === 'suspended' ? week + closing.suspendedWeeksLeft + 1 : null;
    same(
      reasons.some((r) => r.status === 'blocking'),
      projected !== null,
      'remaining blockers',
    );
    days.push({
      id: key('availability/' + week),
      week,
      opening: opening.status,
      eligibleBefore: opening.status === 'active' && f.before.promotion!.roster.includes(person),
      eligible,
      status: closing.status,
      left: closing.suspendedWeeksLeft,
      projected,
      reasons,
      aggregateEvent: releases.length ? key(releases[0]!.id) : null,
      appearances,
    });
  }
  return { cases: [...cases.values()], restrictions, checks, days, clearances };
}
