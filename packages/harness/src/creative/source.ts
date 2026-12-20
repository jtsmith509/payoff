import {
  DEFAULT_HOOKS,
  stepWeek,
  type MatchBooking,
  type NightPlan,
  type TickResult,
  type WeekAnswers,
} from '@payoff/engine';
import { check, same, play, plans, type Lane } from './scenarios';
import type { Observed, Trace } from './observe';
import type { TrialRequest } from '../history-trial/protocol';

// An independent ordinary session. The lane selects a pinned opening and script.
// No candidate world, input, event, trace, digest or stored row enters this run.
type Resolution = { day: NightPlan['day']; card: NightPlan['card']; town: string; match: MatchBooking };
export function booked(m: MatchBooking) {
  return {
    winner: m.plannedWinner,
    finish: m.finish,
    minutes: m.minutes,
    blowoff: m.blowoff === true,
    ...(m.stip ? { stip: m.stip } : {}),
    ...(m.falls ? { falls: m.falls } : {}),
  };
}

export function source(lane: Lane) {
  check(Object.hasOwn(plans, lane), 'B01 unknown scenario');
  const settled: Resolution[][] = [];
  const control = play(lane, (world, constants, answers) => {
    const dates: Resolution[] = [];
    const r = stepWeek(world, constants, answers, {
      ...DEFAULT_HOOKS,
      resolveMatch(ctx) {
        dates.push({ day: ctx.night.day, card: ctx.night.card, town: ctx.town.id, match: structuredClone(ctx.match) });
        return DEFAULT_HOOKS.resolveMatch(ctx);
      },
    });
    // A replay that stops at a decision has no official performances.
    if (r.kind === 'done') settled.push(dates);
    return r;
  });
  same(settled.length, control.length, 'B01 settlement count');
  return control.map((frame, i) => {
    const key = lane + '/' + frame.week;
    const events = frame.result.events.filter((e) => e.type === 'match_result');
    same(settled[i]!.length, events.length, 'B01 ' + key + ' resolver count');
    const seen = new Set<string>();
    const matches = settled[i]!.map(({ day, town, card, match }, j) => {
      const e = events[j]!;
      const id = key + '/' + e.id;
      const onCard = frame.answers.cards![card]!;
      const locked = frame.result.summary.cards[card]!;
      const submitted = onCard.matches.filter((m) => m.id === match.id);
      const after = locked.matches.filter((m) => m.id === match.id);
      const occurrence = e.showId + '/' + match.id;
      check(e.showId && !seen.has(occurrence), 'B01 ' + id + ' duplicate occurrence');
      seen.add(occurrence);
      same(
        [e.day, e.townId, e.payload.matchId, e.payload.cardId, e.participants],
        [day, town, match.id, onCard.id, [...match.wrestlers].sort()],
        'B01 ' + id + ' resolver identity',
      );
      same([submitted.length, after.length, locked.id], [1, 1, onCard.id], 'B01 ' + id + ' booking');
      // The event describes the effective plan, even on a no contest.
      same(e.payload.booked, booked(match), 'B01 ' + id + ' resolver vs event');
      return {
        id,
        event: e.id,
        occurrence,
        day,
        town,
        submitted: submitted[0]!,
        locked: after[0]!,
        match,
        actual: { winner: e.payload.winnerId, finish: e.payload.finish, minutes: e.payload.minutes },
      };
    });
    return { key, frame, matches };
  });
}
export type SourceWeek = ReturnType<typeof source>[number];

function checkMatches(ref: SourceWeek, trace: Trace, result: TickResult) {
  const events = result.events.filter((e) => e.type === 'match_result');
  const ids = ref.matches.map((b) => b.event);
  same(
    trace.matches.map((m) => m.event),
    ids,
    'held population',
  );
  same(
    events.map((e) => e.id),
    ids,
    'B01 ' + ref.key + ' result population',
  );
  for (const [i, { id, day, town, match }] of ref.matches.entries()) {
    const t = trace.matches[i]!;
    const where = 'B01 ' + id + ' ';
    same([t.day, t.town, t.m.id], [day, town, match.id], where + 'occurrence');
    for (const k of ['plannedWinner', 'finish', 'minutes'] as const) same(t.m[k], match[k], where + 'trace.' + k);
    same(t.m, match, where + 'trace.match');
    same(events[i]!.payload.booked, booked(match), where + 'event.booked');
  }
}

export function qualify(frames: Observed[]) {
  check(frames.length, 'B01 empty scenario');
  const expected = source(frames[0]!.lane);
  same(frames.length, expected.length, 'B01 scenario length');
  for (const [i, { trace, attempts: _attempts, ...frame }] of frames.entries()) {
    const ref = expected[i]!;
    checkMatches(ref, trace, frame.result);
    // Includes the untouched opening, each answer, the post-refusal lock,
    // settlement, cash, disclosures, complete world and stream positions.
    same(frame, ref.frame, 'B01 ' + ref.key + ' ordinary session');
  }
  return expected;
}

// Exercise the same independent authority at the SQLite transaction boundary.
export function checkPacket(ref: SourceWeek, r: TrialRequest) {
  const find = (kind: string) => {
    const rows = r.items.filter((x) => x.key === ref.key + '/' + kind && x.kind === kind);
    same(rows.length, 1, 'B01 ' + ref.key + ' ' + kind);
    return rows[0]!.value;
  };
  const result = find('result') as TickResult;
  checkMatches(ref, find('trace') as Trace, result);
  same((find('session') as { answers: WeekAnswers }).answers, ref.frame.answers, 'B01 ' + ref.key + ' submitted');
  same(result, ref.frame.result, 'B01 ' + ref.key + ' settlement');
}
