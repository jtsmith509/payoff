/**
 * Play Ahead's notes for each week it played (Version 225): what broke, ended or changed hands as before, and now what the
 * television did (what aired, how it drew, a station's review) and the networks', the visitor's and the town's lines,
 * which the week's report held and the recap left out. Pure, so the words can be tested on their own.
 */
import type { WeekTv } from './report';

/** The parts of a week's report the notes read. */
export interface RecapWeek {
  nights: ReadonlyArray<{ day: string; matches: ReadonlyArray<{ a: string; b: string; broken?: boolean }> }>;
  feudsEnded: ReadonlyArray<{ a: string; b: string; how: string }>;
  cancelled: readonly string[];
  title?: readonly string[];
  plans?: ReadonlyArray<{ met: boolean; why: string }>;
  tv?: WeekTv;
  bids?: readonly string[];
  visitor?: readonly string[];
  town?: readonly string[];
}

const two = (x: number): string => x.toFixed(2);
const pair = (b: { a: string; b: string } | null | undefined): string | null => (b ? `${b.a} vs ${b.b}` : null);
// A closing full stop goes; the one that ends "p.m." or "a.m." stays (the Version 225 review).
const bare = (s: string): string => s.replace(/(?<![ap]\.m)\.\s*$/, '');

/**
 * The audience with one decimal, or as many more as it takes for the figure to read on the same side of the bar as the
 * audience is (the Version 225 review: 20.46 read "20.5, under the 20.50").
 */
export function audienceText(a: number, bar: number): string {
  let d = 1;
  while (d < 4 && (Number(a.toFixed(d)) >= bar) !== (a >= bar)) d++;
  return a.toFixed(d);
}

/** What aired, and its audience against the station's bar (a network has none). */
function airedNote(t: WeekTv, bar: number): string | null {
  const e = t.episode;
  if (!e) return null;
  const bouts = [pair(e.bout), pair(e.second)].filter((x): x is string => !!x);
  const what = bouts.length ? bouts.join(' and ') : e.interview ? `an interview with ${e.interview.name}` : 'no bout';
  const against = t.network ? '' : `, ${e.audience >= bar ? 'over' : 'under'} the ${two(bar)} it wants`;
  return `${t.station} aired ${what}: audience ${t.network ? e.audience.toFixed(1) : audienceText(e.audience, bar)}${against}`;
}

/** The notes for one week, in the order a reader wants them. `bar` is the station's audience bar (RENEW_BAR). */
export function recapNotes(rep: RecapWeek, bar: number): string[] {
  const t = rep.tv, rv = t?.review;
  return [
    ...rep.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => `${n.day}: ${m.a} vs ${m.b}, broken finish`)),
    ...rep.feudsEnded.map((f) => `${f.a} vs ${f.b} ${f.how === 'blowoff' ? 'blown off' : 'ended'}`),
    ...rep.cancelled.map((c) => `cancelled: ${c}`),
    ...(rep.title ?? []),
    ...(rep.plans ?? []).map((p) => `your plan ${p.met ? 'kept' : 'missed'}: ${p.why}`),
    ...(t ? [airedNote(t, bar)] : []),
    ...(t && rv ? [`${t.station}'s ${rv.kind}: ${two(rv.score)} against the ${two(rv.bar)} it wants, ${rv.ok ? 'met' : 'missed'}`] : []),
    ...[...(rep.bids ?? []), ...(rep.visitor ?? []), ...(rep.town ?? [])].map(bare),
  ].filter((x): x is string => !!x);
}
