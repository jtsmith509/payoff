/**
 * What a town saw last (D182 release 2): a finish it would see again, and the words for a visit and a meeting. What a
 * pair's repeats cost, and what clears them, is in `pair-wear.ts` (I475). Pure: no DOM, tested directly.
 */
import { beatKind, wouldSee, type FinishType, type Meeting, type TownBeat } from '@payoff/engine';
import type { MatchLine } from './report';

/** "once", "twice", "3 times". */
export const timesWord = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** Would any of these towns see the same finish again, from what they remember as of `week`? */
export const boutRepeat = (rel: { townBeats?: readonly TownBeat[] } | undefined, townIds: readonly string[], winner: string, finish: FinishType, week: number): boolean =>
  townIds.some((townId) => wouldSee(rel, townId, winner, finish, week) > 1);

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
