/**
 * The paper's last approved lines at work (I546): a clipping for each feud that ended this week, and a note for each crowd
 * that turned. Every line has its own condition, checked against the career's own record; of the true ones the one used
 * longest ago runs. The report keeps the words and the numbers, so a paper that has run always reads the same.
 */
import { HOME_TOWN, pairKey, pronounsOf, type Reaction, type TickResult, type World } from '@payoff/engine';
import { paperName } from '@payoff/media';
import { dateFull, morningAfter } from './civil';
import { CLIPPINGS, NOTES } from './last-line-list';
import { dayOf, Memory, runOf, wins, type Row } from './paper-memory';
import type { Told } from './paper-choice';
import type { PaperWeek } from './paper-rules';
import { fill, ordinal, tellAs, type Facts } from './paper-tell';
import { castOf } from './paper-week';
import { feudEndOf, type FeudEndHow } from './plans';
import { asMail, crowdLines, nameIn, townList, type WeekReport } from './report';

export type Pronouns = Pick<ReturnType<typeof pronounsOf>, 'he' | 'him' | 'his'>;
export interface LastWeek extends PaperWeek { cast: PaperWeek['cast'] & { pro(id: string): Pronouns } }
/** A feud that ended this week. `since` is the week it began, when the game knows. */
export interface Ended { a: string; b: string; how: FeudEndHow; since?: number }
export interface Clipping { n: number; v: Facts }

/** The night two people's last match was on, by its place in the week; -1 without one. */
const nightOf = (rep: Pick<WeekReport, 'nights'>, key: string): number => rep.nights.findIndex((n) => n.matches.some((m) => m.blowoff && m.ids && pairKey(...m.ids) === key));

/** Every clipping that's true of this ending. The winner is `a`. `finished` is how many feuds were settled the same night. */
export function clippingsFor(x: LastWeek, e: Ended, finished: number): Clipping[] {
  const M = new Memory(x.earlier, x.rep), all = M.pair(e.a, e.b), { week } = x.rep, { side } = x.cast, out: Clipping[] = [];
  if (e.how !== 'blowoff') {
    const gone = [e.a, e.b].filter((id) => x.rep.rosterEvents?.some((y) => y.id === id && (y.kind === 'release' || y.kind === 'departure' || y.kind === 'retirement')));
    if (e.how === 'left') return M.whole && gone.length === 1 && all.length > 1 ? [{ n: 27, v: { a: gone[0]!, b: gone[0] === e.a ? e.b : e.a, n: all.length } }] : [];
    const { since } = e, met = since !== undefined && M.since(since) ? all.filter((r) => r.week >= since) : [], weeks = met.length ? met.at(-1)!.week - since! + 1 : 0;
    return met.length > 1 && weeks > 1 && met.at(-1)!.week < week ? [{ n: 28, v: { a: e.a, b: e.b, n: met.length, m: weeks } }] : [];
  }
  const at = nightOf(x.rep, pairKey(e.a, e.b));
  const night = x.rep.nights[at], k = night?.matches.findIndex((m) => m.blowoff && m.ids && pairKey(...m.ids) === pairKey(e.a, e.b)) ?? -1;
  const end = all.find((r) => r.week === week && r.at === at);
  if (!night || !end) return [];
  const d = dayOf(end), weeks = e.since === undefined ? undefined : week - e.since + 1;
  if (end.f === 'draw') return weeks !== undefined && weeks > 1 ? [{ n: 29, v: { a: end.a, b: end.b, d, n: weeks, m: end.min } }] : [];
  if (!end.w) return [];
  const a = end.w, b = a === end.a ? end.b : end.a;
  const say = (n: number, v: Record<string, string | number> = {}) => { out.push({ n, v: { a, b, d, ...v } }); };
  if (end.f === 'dirty') say(30);
  if (end.f !== 'clean') return out;
  if (M.whole) {
    const was = all.slice(0, all.indexOf(end)), won = wins(was, a), lost = wins(was, b), crooked = wins(was, a, 'dirty'), fair = wins(was, a, 'clean'), beaten = wins(was, b, 'clean');
    const draws = was.filter((r) => r.f === 'draw').length, slide = runOf(was, a, -1), straight = drawsRunning(was), outs = was.filter((r) => r.f === 'dq' && r.w === b).length;
    const nobody = !fair && !beaten;
    if (nobody && won === lost && won) say(1, { n: won });
    if (nobody && won > lost) say(2, { n: won, m: lost });
    if (crooked >= 10 && crooked >= won * 0.9) say(3, { k: crooked, n: won });
    if (outs >= 10) say(4, { n: outs });
    if (beaten >= 10 && !fair) say(5, { n: beaten });
    if (was.length >= 10 && !won) say(6, { n: was.length, m: was.length + 1 });
    if (slide >= 9) say(7, { n: slide });
    if (lost >= won + 11) say(8, { n: won + 1, m: lost });
    if (!nobody && won === lost) say(9, { n: won, m: won + 1 });
    if (won >= lost + 20) say(10, { n: won, m: lost, k: end.att });
    // "Neither one win" is only fair to say when next to nothing else happened.
    if (draws >= 20 && won + lost <= draws / 4) say(11, { n: draws });
    if (straight >= 9) say(12, { n: straight });
    if (side(a) === 'face' && side(b) === 'heel' && wins(was, b, 'dirty') >= 15) say(14, { n: wins(was, b, 'dirty') });
    if (was.length >= 90) say(25, { n: was.length, m: was.length + 1 });
  }
  if (side(a) === 'heel' && side(b) === 'face') say(13);
  if (side(a) === 'face' && side(b) === 'face') say(15);
  if (side(a) === 'heel' && side(b) === 'heel') say(16);
  if (weeks !== undefined && weeks >= 5 && end.min < 10) say(17, { m: end.min, n: weeks });
  if (end.min >= 28) say(18, { m: end.min });
  if (end.stars >= 4.5) say(19, { n: end.stars });
  if (end.stars >= 0 && end.stars <= 1.25) say(20, { n: end.stars });
  const after = night.matches.length - 1 - k, empty = end.cap - end.att;
  if (after >= 2 && weeks !== undefined && weeks > 1) say(21, { n: weeks, x: ordinal(after + 1) });
  if (empty >= 10) say(22, { n: empty });
  if (finished >= 3) say(23, { n: finished });
  if (weeks !== undefined && weeks >= 14) say(24, { n: weeks });
  if (weeks !== undefined && weeks > 1 && weeks <= 4) say(26, { n: weeks });
  return out;
}
/** Draws in a row at the end of these. A match nobody decided isn't one. */
function drawsRunning(rs: readonly Row[]): number {
  let n = 0;
  for (let k = rs.length - 1; k >= 0 && rs[k]!.f === 'draw'; k--) n++;
  return n;
}

const pronouns = (text: string, a: Pronouns, b: Pronouns): string => text.replace(/\{(he|him|his|He)(:b)?\}/g, (_, key: string, other?: string) => {
  const said = (other ? b : a)[key.toLowerCase() as keyof Pronouns];
  return key === 'He' ? said[0]!.toUpperCase() + said.slice(1) : said;
});
/** A clipping as it's set in type. */
export function printClipping(n: number, v: Facts, a: Pronouns, b: Pronouns): { headline: string; body: string } {
  const [head, text] = CLIPPINGS[n - 1]!, { headline, story } = tellAs([pronouns(head, a, b), pronouns(text, a, b)], v);
  return { headline, body: story };
}

/** What a run has to come to before a note may say it: "the month", "both hands", "weeks ago". */
const RUN: Readonly<Record<number, readonly [number, number]>> = { 57: [20, Infinity], 61: [11, 20], 62: [15, Infinity], 63: [15, Infinity] };
const WARM = ['classic', 'upset', 'home', 'signature', 'back', 'wins'];
/** The notes that fit what a crowd did. `both`: they took to the two of them for the one match. */
export function notesFor(r: { reason: string; run: number; tail: 'hot' | 'cold' | null }, both: boolean, side: 'face' | 'heel' | null): number[] {
  if (r.tail !== (WARM.includes(r.reason) ? 'hot' : 'cold')) return [];
  const kind = both ? 'both' : r.reason, like = side === 'face' ? 'cheer' : side === 'heel' ? 'boo' : '';
  return NOTES.flatMap(([why, who], i) => why === kind && (who === 'either' || who === like) && (!RUN[i + 1] || (r.run >= RUN[i + 1]![0] && r.run <= RUN[i + 1]![1])) ? [i + 1] : []);
}

/** Of the true lines, the one used longest ago; then the one the player's other careers have shown least; then by `rank`. Null when each has run within `rest` weeks. */
export function pickLine(true_: readonly number[], used: ReadonlyMap<number, number>, week: number, rest: number, read: ReadonlyMap<number, number>, rank: (n: number) => number = (n) => n): number | null {
  const last = (n: number) => used.get(n) ?? -Infinity, met = (n: number) => read.get(n) ?? 0;
  return true_.filter((n) => week - last(n) >= rest).sort((x, y) => (last(x) === last(y) ? 0 : last(x) - last(y)) || met(x) - met(y) || rank(x) - rank(y))[0] ?? null;
}

/** Weeks before a line may run again: a clipping half a year, a note two months. */
const CLIP_REST = 26, NOTE_REST = 8;
/** Where the browser's memory of what other careers have shown keeps these (paper-read.ts), beside the stories' own numbers. */
const CLIP_READ = 1000, NOTE_READ = 2000;
/** The front page's own stories about a feud's end: the same paper doesn't tell one twice. */
const LEADS = new Set([9, 10, 11, 12, 54, 55, 62, 63, 99, 100]);
/** Its other stories about two people, and the clippings that would tell the same thing about them again: they were level, he'd never won a fair one, he'd been losing, how long it took. */
const TELLS: readonly (readonly [stories: readonly number[], clippings: readonly number[]])[] = [
  [[24, 25, 70, 71, 72, 130], [1, 9]], [[119, 120], [1, 2, 3]], [[121], [1, 2, 3, 8]], [[28], [3]], [[113, 114, 115], [7]], [[133, 175], [5, 6, 7]], [[22, 127, 128], [14]],
  [[29, 74, 75, 141, 153], [13]], [[101, 102, 103], [18]], [[31, 81], [17, 18]], [[66, 79, 80, 82], [17]], [[116, 117, 122, 123, 124, 155], [19, 20]], [[76, 77, 78], [22]],
  [[32, 33, 34, 43, 83, 95], [24, 25]],
];
const toldBy = (n: number): readonly number[] => TELLS.find(([stories]) => stories.includes(n))?.[1] ?? [];
/** The lines a week's paper showed, for the browser to remember. */
export const linesIn = (r: Pick<WeekReport, 'feudsEnded' | 'notes'>): number[] =>
  [...r.feudsEnded.flatMap((f) => f.clip ? [CLIP_READ + f.clip] : []), ...(r.notes ?? []).map((n) => NOTE_READ + n)];

/** The cause, in plain words. A note about a run gives the count itself, so the line under it doesn't say it again. */
const WHY: Readonly<Record<string, (r: Reaction, name: (id: string) => string) => string>> = {
  classic: () => 'the match beat the booker’s forecast', upset: (r, name) => `the upset of ${name(r.opponent)}`, home: () => 'home ground', signature: () => 'the signature finish',
  back: () => 'the return to the ring',
};

/**
 * Sets this week's clippings and crowd notes into its report. `start` is the career's first week: the crowd's memory of
 * four busy weeks reaches back before the player's first. `led` is the story the front page leads with, and `read` counts
 * the player's other careers that have shown each line.
 */
export function lastLines(rep: WeekReport, earlier: readonly WeekReport[], before: World, result: Pick<TickResult, 'world' | 'events' | 'summary'>, o: { start: number; led?: Told | undefined; read?: ReadonlyMap<number, number> }): void {
  const { world: w } = result, { week } = rep, cast = { ...castOf(w, week), pro: (id: string) => pronounsOf(w.characters[id]) }, x: LastWeek = { rep, earlier, cast, classic: '' };
  const seen = (base: number) => new Map([...(o.read ?? [])].flatMap(([n, times]) => n > base && n < base + 1000 ? [[n - base, times] as const] : []));
  // The same career always prints the same lines; another with the same week may print others.
  const draw = (n: number) => ((w.identity.seed + 1) * 7919 + week * 104729 + n * 1299709) % 1009;

  const clips = new Map<number, number>(), notes = new Map<number, number>();
  for (const r of earlier) { for (const f of r.feudsEnded) if (f.clip) clips.set(f.clip, r.week); for (const n of r.notes ?? []) notes.set(n, r.week); }
  const ends = result.events.flatMap((e) => ((how) => how ? [{ e, how }] : [])(feudEndOf(e))), masthead = paperName(w.towns[0]?.name ?? HOME_TOWN), read = seen(CLIP_READ);
  for (const [i, { e, how }] of ends.entries()) {
    const [a, b] = e.participants as [string, string], key = pairKey(a, b), f = rep.feudsEnded[i], old = `premise-${week}-${key}`;
    if (!f) continue;
    const theirs = o.led && [o.led.v.a, o.led.v.b].every((name) => name === nameIn(w, a) || name === nameIn(w, b)) ? o.led.n : 0, led = LEADS.has(theirs), told = toldBy(theirs);
    const since = before.relationships.find((r) => r.key === key)?.program?.startWeek;
    const settled = ends.filter((y) => y.how === 'blowoff' && nightOf(rep, pairKey(y.e.participants[0]!, y.e.participants[1]!)) === nightOf(rep, key)).length;
    const fits = led ? [] : clippingsFor(x, { a, b, how, ...(since !== undefined ? { since } : {}) }, settled).filter((c) => !told.includes(c.n)), n = pickLine(fits.map((c) => c.n), clips, week, CLIP_REST, read, draw);
    if (n === null && !led) continue;
    rep.items = rep.items.filter((it) => it.id !== old);
    if (n === null) continue;
    const { v } = fits.find((c) => c.n === n)!, named = { ...v, a: nameIn(w, String(v.a)), b: nameIn(w, String(v.b)) }, text = printClipping(n, named, cast.pro(String(v.a)), cast.pro(String(v.b)));
    rep.items.push(asMail(`ended-${week}-${key}`, 'sports_page', [a, b], { kind: 'clipping', date: dateFull(morningAfter(week)), subject: text.headline, from: masthead, paper: masthead, headline: text.headline, story: [text.body] }));
    f.clip = n;
    clips.set(n, week);
  }

  // What a feud was about has only two or three wordings to a clipping: one the paper ran in the last two months rests, and so does the clipping.
  const lately = new Set(earlier.flatMap((r) => week - r.week < NOTE_REST ? (r.premises ?? []).map((p) => p.said) : []));
  for (const p of rep.premises ?? []) {
    if (!p.said) continue;
    const id = `premise-${week}-${pairKey(...p.ids)}`;
    if (lately.has(p.said)) rep.items = rep.items.filter((it) => it.id !== id);
    if (!rep.items.some((it) => it.id === id)) delete p.said;
  }

  const shown = seen(NOTE_READ), ran: number[] = [];
  const said = crowdLines(result.summary.reactions ?? [], rep.nights);
  for (const [i, line] of (rep.crowd ?? []).entries()) {
    const about = said[i];
    if (!about || about.line !== line.line) continue;
    const { of: r, both, towns } = about, reason = r.swing!.reason, run = Number(/after (\d+) straight/.exec(r.swing!.line)?.[1] ?? 0);
    const n = pickLine(notesFor({ reason, run, tail: r.tail }, both, cast.side(r.id)), notes, week, NOTE_REST, shown, draw);
    if (n === null) continue;
    const name = (id: string) => nameIn(w, id), who = both ? `${name(r.id)} and ${name(r.opponent)}` : name(r.id);
    const cause = reason === 'stale' ? week < o.start + 4 ? 'heavy bookings from before you took over' : 'four weeks of heavy bookings' : WHY[reason]?.(r, name);
    const pro = cast.pro(r.id), v = { a: name(r.id), b: name(r.opponent), t: towns[0]!, n: run };
    // Names stay as billed: the pairing is printed above the note, and the page shortens them after it.
    line.line = fill(pronouns(NOTES[n - 1]![2], pro, pro), v);
    line.why = `${townList(towns)} ${r.tail === 'hot' ? 'warmed to' : 'cooled on'} ${who}${cause ? `: ${cause}` : ''}.`;
    notes.set(n, week);
    ran.push(n);
  }
  if (ran.length) rep.notes = ran;
}
