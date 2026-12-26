/**
 * The Feuds tab in pictures (I532, backlog 225), pure: each week on a feud's road and how it ended, what the crowd wants,
 * the one thing to do about it this week, how a settled one went, and where the gauge and the road put it. Every line
 * rests on a result, a date or the booker's estimate. No DOM or storage; the page draws it (screens/feud-pictures).
 */
import { LETTER_BANDS, type FallScore, type FinishType, type PremiseKind } from '@payoff/engine';
import { keptFalls } from './finish-words';
import { numberWords } from './paper-tell';
import { pairKey } from './plans';
import type { MatchLine, WeekReport } from './report';
import { Cap } from './screens/formatters';

/** One week the pair met: the last night's result, and what the week did to the heat (the booker's estimate). */
export interface RoadWeek {
  week: number; winner: string | null; loser: string | null; finish: string; minutes: number; falls?: FallScore; stip?: MatchLine['stip']; broken: boolean; blowoff: boolean;
  /** Nights on the road they met, of how many there were, and whether each ended the way the last one did. */
  nights: number; loops: number; same: boolean;
  /** The last night: a big show, where and before how many. */
  big: boolean; town: string; day: string; attendance: number; stars: number | null; id?: string;
  from: number | null; heat: number | null;
}
export interface RoadPair { key: string; a: string; b: string; names: readonly [string, string] }

/** Every week the pair met since `start`, oldest first. An old report without IDs is read by the names it billed. */
export function roadWeeks(reports: readonly WeekReport[], start: number, pair: RoadPair): RoadWeek[] {
  const names = pairKey(...pair.names), out: RoadWeek[] = [];
  const winnerOf = (m: MatchLine): string | null => (m.winner === null ? null : m.winnerId ?? (m.winner === pair.names[0] ? pair.a : pair.b));
  for (const r of reports) {
    if (r.week < start) continue;
    const met = r.nights.flatMap((n) => n.matches.filter((m) => (m.ids ? pairKey(...m.ids) === pair.key : pairKey(m.a, m.b) === names)).map((m) => ({ m, n })));
    const last = met.at(-1);
    if (!last) continue;
    const { m, n } = last, heat = m.weekly?.heat, falls = keptFalls({ winner: m.winner, finish: m.finish as FinishType, ...(m.falls ? { falls: m.falls } : {}) });
    const winner = winnerOf(m);
    out.push({ week: r.week, winner, loser: winner === null ? null : winner === pair.a ? pair.b : pair.a, finish: m.finish, minutes: m.minutes, ...(falls ? { falls } : {}), ...(m.stip ? { stip: m.stip } : {}), broken: m.broken, blowoff: m.blowoff,
      nights: met.filter((x) => x.n.kind === 'loop').length, loops: r.nights.filter((x) => x.kind === 'loop').length, same: met.every((x) => winnerOf(x.m) === winnerOf(m) && x.m.finish === m.finish),
      big: n.kind !== 'loop', town: n.town, day: n.day, attendance: n.attendance, stars: m.critic, ...(m.id ? { id: m.id } : {}), from: heat?.[0] ?? null, heat: heat?.[1] ?? null });
  }
  return out;
}

type Short = (id: string) => string;
/** A short name inside a sentence: "the Gladiator", "Wade". */
export const saidName = (name: string, brief: string): string => (/^The /.test(name) ? `the ${brief}` : brief);
const HOW: Record<string, string> = { clean: 'clean', dirty: 'dirty', dq: 'by disqualification' };

/** A result in a few words, for the road: who won it and how, or that nobody did. */
export function resultSaid(r: RoadWeek, short: Short): string {
  if (r.winner === null) return r.finish === 'no_contest' ? 'it ended with no winner' : `nobody won in ${r.minutes} minutes${r.falls === '1-1' ? ', a fall apiece' : ''}`;
  const who = short(r.winner);
  if (r.broken) return `${who} won, and not the way it was booked`;
  if (r.falls === '2-0') return `${who} won in straight falls`;
  return `${who} won ${r.falls === '2-1' ? 'two falls to one' : HOW[r.finish] ?? ''}${r.falls === '2-1' && r.finish !== 'clean' ? `, the last one ${HOW[r.finish] ?? ''}` : ''}`;
}
/** Where a week was, when every night ended alike; null when only the last night can be spoken for. */
function whereOf(r: RoadWeek): string | null {
  if (!r.same) return null;
  return r.nights === r.loops && r.nights > 1 ? `in all ${numberWords(r.nights)} towns` : r.nights > 1 ? `in ${numberWords(r.nights)} towns` : `in ${r.town}`;
}
/** The week under the road, after its date: "in all five towns: Wade won clean". */
export const weekSaid = (r: RoadWeek, short: Short): string => `${r.big ? `at the big show in ${r.town}` : whereOf(r) ?? `on the last night, in ${r.town}`}: ${resultSaid(r, short)}`;

/** What happened last, as somebody would tell it; then whatever the whole run has in common. */
export function lastTime(weeks: readonly RoadWeek[], now: number, short: Short): string {
  const r = weeks.at(-1);
  if (!r) return '';
  const ago = now - r.week, all = weeks.length >= 3;
  const winners = all && weeks.every((x) => x.winner !== null && x.winner === r.winner);
  if (winners && weeks.every((x) => x.finish === 'clean')) return `${Cap(short(r.winner!))} has won every week, and every time clean.`;
  const loser = r.loser === null ? '' : short(r.loser);
  const took = r.winner === null ? (r.finish === 'no_contest' ? 'they had no winner' : r.falls === '1-1' ? `they went ${r.minutes} minutes for a fall apiece` : `they went the ${r.minutes}-minute limit`)
    : r.broken ? `${short(r.winner)} beat ${loser}, and not the way it was booked,` : r.falls === '2-1' ? `${short(r.winner)} took it two falls to one` : r.falls === '2-0' ? `${short(r.winner)} took it in straight falls` : `${short(r.winner)} beat ${loser} ${HOW[r.finish] ?? ''}`.trim();
  const end = !r.broken && r.falls === '2-1' && r.finish !== 'clean' ? `, the third one ${HOW[r.finish] ?? ''}` : '';
  const where = r.big ? (ago === 1 ? ' at the big show' : ` in ${r.town}`) : ` ${whereOf(r) ?? `in ${r.town}`}`;
  const run = all && weeks.every((x) => x.winner === null) ? ` Nobody has won in ${numberWords(weeks.length)} weeks.` : winners ? ` ${Cap(short(r.winner!))} has won every week.` : '';
  if (ago <= 1) return `Last week ${took}${where}${end}.${run}`;
  return `${Cap(took)} ${numberWords(ago)} weeks ago${where}${end}. They haven't met since.${run}`;
}

/** What the crowd is waiting for: the win somebody's owed, or a clean one by either. `him`: the other man, in a word. */
export function wantSaid(p: { kind: PremiseKind; favoured: string } | null, short: Short, him: string): string {
  return !p ? '' : p.kind === 'lastWord' ? 'A clean finish settles it, whoever wins.' : `The crowd wants to see ${short(p.favoured)} beat ${him} clean.`;
}

const PLACE: Record<string, string> = { main: 'main event', semi: 'semi-final', '3rd': 'third match', '4th': 'fourth match', '5th': 'fifth match', opener: 'opener' };
/** Where they're booked this week, from the boards' own slots ("Loop main", "Sat semi"). */
export function bookedSaid(slots: readonly string[], cards: StepFacts['cards']): string {
  const at = (which: string) => slots.filter((x) => x.startsWith(which)).map((x) => PLACE[x.slice(which.length + 1)] ?? 'a match')[0], road = at('Loop'), sat = at('Sat');
  if (!road && !sat) return cards === 'before' ? 'Not booked yet this week' : 'Not booked this week';
  return Cap(road && sat ? (road === sat ? `${road} all week and on Saturday` : `${road} all week, ${sat} on Saturday`) : road ? `${road} all week` : `${sat!} on Saturday`);
}

/** What the page knows about a feud when it says what to do with it. */
export interface StepFacts {
  now: number;
  /** This week has a big show. */ bigNow: boolean;
  /** Who can't work this week, in words. */ hold: string | null;
  /** Dropped on this week's cards. */ dropped: boolean;
  /** Why the player's own storyline slipped. */ off: string | null;
  /** Why no big show fits. */ limit: string | null;
  /** What it's sold on; null with none, in a career that has stories (`stories`). */ story: PremiseKind | null; stories: boolean;
  /** The story was picked this week, and opens with it. */ opening: boolean;
  canDrop: boolean;
  weeks: number; minWeeks: number; /** Matches still to run before it can be settled. */ owed: number;
  /** The first show it could be settled at, and the big show after that. */ next: number | null; after: number | null;
  /** The show to settle it at and the heat by then: the player's own (`mine`), else the booker's. */ date: number | null; heat: number | null; mine: boolean;
  /** The first week it cools by being booked. */ stale: number | null;
  booked: 'road' | 'big' | 'both' | null; cards: 'before' | 'open' | 'past';
  /** The booker gave them a promo this week in place of a match, since they met last week. */ rested: boolean;
  /** The one whose clean win is the finish. */ owedTo: string | null;
  booker: string;
}
/** What its button does: opens the story, the match, Saturday's match, the card with them on it, or the Office first. */
export type StepAct = 'story' | 'match' | 'big' | 'book' | 'office' | 'undo' | 'reschedule' | 'drop' | null;
/** The one thing: a headline, why, the booker's figure for it (never on Champion), and what the button does. */
export interface Step { head: string; body: string; more?: string; act: StepAct; alt?: 'drop' }

const COOLS = 'It\'s past its peak, and it cools every week it runs.';
/**
 * The one thing to do about a feud this week: what stops it, then the night it should end, then what it lacks. The first
 * that's true is said, and nothing else.
 */
export function nextStep(f: StepFacts, day: (week: number) => string, monday: (week: number) => string): Step {
  const drop = f.canDrop ? { alt: 'drop' as const } : {};
  if (f.dropped) return { head: 'It\'s over', body: 'It ends when the week runs.', act: 'undo' };
  if (f.off) return { head: 'Get it back on track', body: `${f.off} Nothing more is booked for it until you do.`, act: 'reschedule', ...drop };
  if (f.hold) return { head: `Wait for ${f.hold}`, body: 'It can\'t build until they can both work.', act: null };
  if (f.next === null || f.date === null) return { head: 'There\'s no night left for it', body: f.limit ?? 'No big show is left that it could be settled at.', act: f.canDrop ? 'drop' : null };
  const act: StepAct = f.booked ? 'match' : f.cards === 'before' ? 'office' : f.cards === 'open' ? 'book' : null;
  const past = f.stale !== null && f.stale <= f.now, ready = f.weeks >= f.minWeeks && f.owed <= 0, tonight = f.bigNow && f.next === f.now;
  // The last good night comes before everything: a story can't open on the night a feud ends.
  const last = past || (f.stale !== null && f.after !== null && f.stale <= f.after);
  if (tonight && (last || f.date === f.now)) return { head: 'Settle it Saturday', act: f.booked === 'big' || f.booked === 'both' ? 'big' : act,
    body: past ? COOLS : f.mine && f.date === f.now ? 'It\'s the night you picked.' : last ? `The crowd tires of it the week of ${monday(f.stale!)}. The big show after this one is ${day(f.after!)}.` : 'It won\'t be any hotter by the next one.' };
  if (f.stories && !f.story) return { head: 'Say what it\'s about', body: f.canDrop ? 'It has heat and no story. Give it one, or let it go.' : 'It has heat and no story yet.', act: 'story', ...drop };
  if (!f.booked && f.cards === 'past') return { head: 'They have the week off', body: 'They aren\'t on this week\'s cards.', act: null };
  if (!f.booked && f.cards === 'open' && f.rested) return { head: `${f.booker} is resting them`, body: 'They met last week, so it\'s a promo between them this week.', act: 'book' };
  if (!f.booked && f.cards === 'open') return { head: 'Put them back on the card', act: 'book',
    body: f.story === 'lastWord' ? 'They aren\'t booked this week. An argument needs a promo between them most weeks.' : 'They aren\'t booked this week, and a feud cools when nobody\'s fighting it.' };
  if (past) return { head: `Settle it ${day(f.next)}`, body: `${COOLS} That's the next big show.`, act };
  const more = f.heat === null ? {} : { more: `${f.booker} has it at about ${f.heat.toFixed(2)} by then.` };
  if (f.story === 'oldGuard' && f.owedTo) return { head: `Keep ${f.owedTo} waiting`, act,
    ...(ready ? { body: `A clean win for ${f.owedTo} is the finish. Save it for ${day(f.date)}.`, ...more } : { body: `A clean win for ${f.owedTo} is the finish. The first night it could come is ${day(f.next)}.` }) };
  const need = f.minWeeks - f.weeks;
  if (need > 0) return { head: need === 1 ? 'Give it one more week' : `Give it ${numberWords(need)} more weeks`, act, body: `${Cap(numberWords(f.minWeeks))} weeks together and it's ready to settle. This one has had ${f.weeks ? numberWords(f.weeks) : 'none'}.` };
  if (f.owed > 0) return { head: f.owed === 1 ? 'Give them one more match' : `Give them ${numberWords(f.owed)} more matches`, act, body: `It's had its weeks. They have to meet ${f.owed === 1 ? 'once' : f.owed === 2 ? 'twice' : `${numberWords(f.owed)} times`} more before it can be settled.` };
  const until = f.story === 'lastWord' ? 'keep them arguing' : 'nobody wins clean';
  return { head: `Save it for ${day(f.date)}`, act, ...more,
    body: f.mine ? `That's the night you picked. Until then, ${until}.` : `${tonight ? 'It\'s still climbing.' : 'It\'s ready now, and still climbing.'} Until that night, ${until}.` };
}

/** How a settled feud ended, said of its winner, from the night itself and what the weeks before it have in common. */
export function settledSaid(end: RoadWeek, before: readonly RoadWeek[], pair: { a: string; b: string }, short: Short): string {
  const loser = short(end.winner === pair.a ? pair.b : end.winner === pair.b ? pair.a : pair.b);
  if (end.winner === null) return `Went ${end.minutes} minutes with ${loser}, and nobody won.`;
  if (end.stip === 'llt' && !end.broken) return `Ran ${loser} out of town in ${end.minutes} minutes.`;
  const how = end.broken ? '' : end.falls ? (end.falls === '2-0' ? ' in straight falls' : ' two falls to one') : ` ${HOW[end.finish] ?? ''}`, n = before.length;
  if (n >= 2 && before.every((x) => x.winner === null)) return `Beat ${loser}${how} after ${numberWords(n)} weeks of draws.`;
  if (n >= 2 && before.every((x) => x.winner !== null && x.winner !== end.winner)) return `Beat ${loser}${how} after losing for ${numberWords(n)} weeks.`;
  return `Beat ${loser}${how}${end.stip === 'cage' && !end.broken ? ' in the cage' : !end.falls && end.minutes >= 25 ? ` in ${end.minutes} minutes` : ''}.`;
}

/** The weeks straight before the last one, with none missed: what a settled feud can be said to have been. */
export function straightBefore(weeks: readonly RoadWeek[]): RoadWeek[] {
  let i = weeks.length - 1;
  while (i > 0 && weeks[i]!.week - weeks[i - 1]!.week === 1) i--;
  return weeks.slice(i, -1);
}

/** Heat on the dial, 0 to 100: the letters' own scale, 1 at the foot and 6 at the top (`feudGrade`). */
export const heatPlace = (heat: number): number => Math.min(100, (100 * Math.log(Math.max(1, heat))) / Math.log(6));
/** The middle of a heat's letter: all Champion is told, on the dial and along the road. */
export function snapHeat(heat: number): number {
  const wide = 100 / LETTER_BANDS.length;
  return Math.exp((Math.log(6) * (Math.min(LETTER_BANDS.length - 1, Math.floor(heatPlace(heat) / wide)) + 0.5) * wide) / 100);
}
/** A point on the dial, `r` out from the middle of a 120-wide face. */
export const dialAt = (place: number, r: number): [string, string] => { const t = ((place * 2.7 - 135) * Math.PI) / 180; return [(60 + r * Math.sin(t)).toFixed(1), (60 - r * Math.cos(t)).toFixed(1)]; };
export const dialArc = (from: number, to: number, r: number): string => `M${dialAt(from, r).join(' ')} A${r} ${r} 0 ${(to - from) * 2.7 > 180 ? 1 : 0} 1 ${dialAt(to, r).join(' ')}`;

/** What last week did to it, to the figure the page prints. */
export function trendOf(heat: number, prev: number | null): { dir: 'up' | 'down' | 'flat'; by: number } {
  const by = prev === null ? 0 : Math.round((heat - prev) * 100) / 100;
  return { dir: by > 0 ? 'up' : by < 0 ? 'down' : 'flat', by: Math.abs(by) };
}

/** The word where nothing moved: a feud in its first week is new, and one with no figure for last week says nothing. */
export const trendStill = (prev: number | null, weeks: number): 'new' | 'holding' | null => (prev !== null ? 'holding' : weeks <= 1 ? 'new' : null);

export interface RoadInput {
  weeks: readonly Pick<RoadWeek, 'week' | 'heat' | 'from'>[];
  now: number; stale: number | null;
  /** The big shows, any week. */ shows: readonly number[];
  date: { week: number; heat: number } | null;
  /** Its heat now, for a career begun before it was kept week by week. */ today?: number | null;
}
/** The road's scale, in hundredths of its box: the weeks it's run, now, the shows ahead and the week the crowd tires of it. */
export function roadPlot({ weeks, now, stale, shows, date, today = null }: RoadInput): { x(week: number): number; y(heat: number): number; points: [number, number][]; shows: number[]; span: number; /** Some week's heat is on file, so there's a past to draw. */ kept: boolean } {
  const first = Math.min(weeks[0]?.week ?? now, now), dates = date?.week ?? now;
  const beyond = stale === null ? undefined : shows.find((s) => s > stale - 1);
  const end = Math.max(now + 1, dates + 0.6, ...(stale === null ? [] : [stale + 0.9]), ...(beyond === undefined ? [] : [beyond + 0.4])), span = end - first + 0.5;
  // A week without an estimate stands level with the one after it, or before.
  const known = (i: number): number => weeks[i]!.heat ?? weeks.slice(i + 1).map((w) => w.from ?? w.heat).find((h) => h !== null) ?? weeks.slice(0, i).reverse().map((w) => w.heat).find((h) => h !== null) ?? today ?? 1;
  const points: [number, number][] = [];
  weeks.forEach((w, i) => {
    if (i && w.week - weeks[i - 1]!.week > 1 && w.from !== null) points.push([w.week - 1, w.from]);
    points.push([w.week, known(i)]);
  });
  const top = Math.max(1.4, date?.heat ?? 1, ...points.map((p) => p[1])) + 0.1, round = (v: number) => Math.round(10 * v) / 10;
  return { x: (week) => round((100 * (week - first + 0.5)) / span), y: (heat) => round(92 - (82 * (Math.max(1, heat) - 1)) / (top - 1)), points, shows: shows.filter((s) => s >= now && s < end), span, kept: weeks.some((w) => w.heat !== null) };
}

/** How far apart two dates under the road must stand, in hundredths of its width: on a wide page, and on a phone. */
const FLAG_GAP = 13, PHONE_GAP = 30;
/** The dates written under the road: the night it ends always, then the soonest, with none that would run into another. `wide` ones are left off a phone. */
export function roadFlags(shows: readonly number[], date: number | null, x: (week: number) => number): { week: number; wide: boolean }[] {
  const kept: { week: number; wide: boolean }[] = [], clear = (w: number, gap: number, of: typeof kept) => of.every((k) => Math.abs(x(k.week) - x(w)) >= gap);
  for (const w of [...shows].sort((a, b) => Number(b === date) - Number(a === date) || a - b)) if (clear(w, FLAG_GAP, kept)) kept.push({ week: w, wide: !clear(w, PHONE_GAP, kept.filter((k) => !k.wide)) });
  return kept.sort((a, b) => a.week - b.week);
}
