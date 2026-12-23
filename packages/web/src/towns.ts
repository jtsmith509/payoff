/**
 * A town remembers a feud, on the page (D182 release 2): what a pair's towns have seen, said before it costs. The
 * planner walks its weeks forward from what the towns remember now; the bout editor reads the bout as booked. Pure: no
 * DOM, tested directly.
 */
import { REPEAT_BEAT, beatKind, townWeek, wouldSee, type FinishType, type Meeting, type TownBeat } from '@payoff/engine';
import type { MatchLine } from './report';

/** A town that would see the same beat again, and how many times in a row it would have seen it, this one included. */
export interface TownSeen { townId: string; count: number }
export interface TownRepeat {
  seen: TownSeen[];
  /** The heat (exponent) the repeats would cost: REPEAT_BEAT × Σ (count − 1). */
  cost: number;
}

/** "once", "twice", "3 times". */
export const timesWord = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** The towns that would see the bout again (`count` ≥ 2), from what they remember as of `week`. */
export function boutRepeat(rel: { townBeats?: readonly TownBeat[] } | undefined, townIds: readonly string[], winner: string, finish: FinishType, week: number): TownRepeat | null {
  const seen = [...new Set(townIds)].map((townId) => ({ townId, count: wouldSee(rel, townId, winner, finish, week) })).filter((x) => x.count > 1);
  return seen.length ? { seen, cost: REPEAT_BEAT * seen.reduce((a, x) => a + x.count - 1, 0) } : null;
}

/** One planned week: the beat, whether it's the blowoff, and the towns that see it. */
export interface PlanWeekTowns { wk: number; winner: string; finish: FinishType; blowoff: boolean; townIds: readonly string[] }

/**
 * The planner's weeks walked forward (D182 release 2): each week's repeats if every week runs as planned, with no
 * interview between them (an interview in a town resets what it saw). A blowoff costs nothing and clears every town.
 */
export function planRepeats(prev: readonly TownBeat[] | undefined, weeks: readonly PlanWeekTowns[]): Map<number, TownRepeat> {
  const out = new Map<number, TownRepeat>();
  let mem = prev;
  for (const w of weeks) {
    const r = townWeek(mem, w.townIds.map((townId) => ({ townId, winner: w.winner, finish: w.finish, blowoff: w.blowoff, featured: true })), [], w.wk);
    if (r.seen.length) out.set(w.wk, { seen: r.seen.map((x) => ({ townId: x.townId, count: x.count })), cost: REPEAT_BEAT * r.repeats });
    mem = r.towns;
  }
  return out;
}

/** "Millbrook", "Millbrook and Ashby", "Millbrook, Ashby and Dover". */
const listWords = (xs: readonly string[]): string => (xs.length <= 1 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/**
 * What the towns have seen, in words, before it costs: "Millbrook has seen this escape twice", "Every loop town has seen
 * Radford win clean twice". `allTowns` is how many towns the card runs in (every one of them: "every loop town").
 */
export function seenWords(r: TownRepeat, townName: (id: string) => string, allTowns: number, winnerName: string, finish: FinishType): string {
  const most = Math.max(...r.seen.map((x) => x.count));
  const which = r.seen.filter((x) => x.count === most).map((x) => townName(x.townId));
  const who = which.length === allTowns && allTowns > 2 ? 'Every loop town' : listWords(which);
  const what = beatKind(finish) === 'escape' ? 'this escape' : `${winnerName} win clean`;
  return `${who} ${which.length === 1 || who === 'Every loop town' ? 'has' : 'have'} seen ${what} ${timesWord(most - 1)}`;
}

/** The booker's advice on a repeat: what it costs, and what resets it. */
export function repeatAdvice(r: TownRepeat, townName: (id: string) => string, allTowns: number, winnerName: string, finish: FinishType, showCost: boolean): string {
  const most = Math.max(...r.seen.map((x) => x.count));
  const one = r.seen.length === 1 ? townName(r.seen[0]!.townId) : null;
  const tired = one ? `${one}'s had enough of this finish` : 'the towns have had enough of this finish';
  return `${seenWords(r, townName, allTowns, winnerName, finish)}: ${tired}${showCost ? `, and seeing it a ${most === 2 ? 'second' : most === 3 ? 'third' : `${most}th`} time costs the feud ${r.cost.toFixed(2)} heat` : ''}. A different winner or ${beatKind(finish) === 'escape' ? 'a clean win' : 'an escape'} resets it, and so does an interview between them on the same card.`;
}

interface MeetingRecord {
  when: string;
  pair: readonly [string, string];
  nights: readonly { matches: readonly Pick<MatchLine, 'ids' | 'winnerId' | 'winner' | 'a' | 'b' | 'finish'>[] }[];
}

/** Count nights, not bookings. A broken finish or a different winner can split the run. */
function meetingCount(last: Meeting, { pair, nights }: MeetingRecord): string {
  const bouts = nights.flatMap(n => n.matches.find(m => m.ids?.includes(pair[0]) && m.ids.includes(pair[1])) ?? []);
  if (bouts.length < 2) return '';
  const same = bouts.filter(m => {
    const winner = m.winnerId ?? (m.winner === m.a ? m.ids?.[0] : m.winner === m.b ? m.ids?.[1] : null);
    return m.finish === last.finish && winner === last.winner;
  }).length;
  const count = (n: number) => ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][n] ?? String(n);
  if (!same) return '';
  if (same === bouts.length) return bouts.length === 2 ? ' on both nights' : ` on all ${count(same)} nights`;
  return ` on ${count(same)} of ${count(bouts.length)} nights`;
}

/** The last actual decision, independent of the winner currently highlighted. */
export function meetingWords(last: Meeting | undefined, name: (id: string) => string, townMemory: boolean, record?: MeetingRecord): string | null {
  if (!last) return null;
  const when = record ? record.when + ' · ' : 'Last time ';
  const count = record ? meetingCount(last, record) : '';
  if (!last.winner) return when + (last.finish === 'draw' ? 'they went to a draw' : 'it was a no contest') + count + '.';
  const who = name(last.winner);
  const how = last.finish === 'dq' ? 'by DQ' : last.finish;
  const escape = townMemory && beatKind(last.finish) === 'escape'
    ? ` Another dirty win or DQ by ${who} is the same escape to a crowd that remembers it.` : '';
  return `${when}${who} won ${how}${count}.${escape}`;
}

/** A night as the reports keep it: enough to find a town's last road show. */
interface HeldNight { readonly town: string; readonly kind: string; readonly day: string; readonly capacity: number }
/** A town's last road show, and whether a big Saturday has been on there since. */
export interface RoadVisit<R, N> { readonly r: R; readonly n: N; readonly since: boolean }
/**
 * The town's last road show before a week. Road houses are compared with road houses, so a big Saturday in between is
 * passed over; `since` says so, because the road show is then not the last time the town was visited.
 */
export function lastRoadShow<R extends { readonly week: number; readonly nights: readonly HeldNight[] }>(reports: readonly R[], town: string, before: number): RoadVisit<R, R['nights'][number]> | null {
  let since = false;
  for (const r of [...reports].reverse()) {
    if (r.week >= before) continue;
    since ||= r.nights.some((x) => x.kind !== 'loop' && x.town === town && x.capacity > 0);
    const n = r.nights.find((x) => x.kind === 'loop' && x.town === town && x.capacity > 0);
    if (n) return { r, n, since };
  }
  return null;
}
const DAYS: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
/** What to call it: "last visit", or "last Monday show" once a Saturday has been on there since (the towns playtest). */
export const visitName = (v: { readonly n: { readonly day: string }; readonly since: boolean }): string => (v.since ? `last ${DAYS[v.n.day]} show` : 'last visit');

/** Compare ticket counts. No claim about which part of the bill sold them. */
export function paidChange(now: number, then: number, level: 'easy' | 'standard' | 'hard'): string {
  const delta = now - then;
  if (delta === 0) return 'same paid house';
  if (level !== 'easy') return delta > 0 ? 'more paid' : 'fewer paid';
  return `${delta > 0 ? '+' : '−'}${Math.abs(delta).toLocaleString('en-US')} paid`;
}
