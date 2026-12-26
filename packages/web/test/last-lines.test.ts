/** The last of the paper's approved lines: the clippings for a feud's end and the notes about the crowd (I546). */
import { readFileSync } from 'node:fs';
import type { Reaction, SimEvent, TickResult, World } from '@payoff/engine';
import { describe, expect, it } from 'vitest';
import { CLIPPINGS, NOTES } from '../src/last-line-list';
import { clippingsFor, lastLines, notesFor, pickLine, printClipping, type Ended, type LastWeek } from '../src/last-lines';
import type { Told } from '../src/paper-choice';
import type { MatchLine, NightLine, WeekReport } from '../src/report';
import { packWeek, unpackWeek, archiveWeek } from '../src/year';

const TOWNS = [['Mon', 'Millbrook', 2500], ['Tue', 'Fairview', 1800], ['Wed', 'Cedar Falls', 1200], ['Thu', 'Lone Pine', 600]] as const;
type Bout = Partial<MatchLine> & { ids: [string, string] };
const bout = (a: string, b: string, winner: string | null, finish: MatchLine['finish'] = 'clean', more: Partial<MatchLine> = {}): Bout =>
  ({ ids: [a, b], a, b, winner, ...(winner ? { winnerId: winner } : {}), finish, minutes: 15, critic: 3, ...more });
const lines = (bouts: readonly Bout[]) => bouts.map((b, i) => ({ id: `M${i}`, slot: i === bouts.length - 1 ? 'main' : 'third', official: 3, broken: false, blowoff: false, ...b }));
/** A week on the road, one match a night, and a Saturday when it has one. */
function week(n: number, road: readonly Bout[], big?: readonly Bout[], sat: Partial<NightLine> = {}, more: Partial<WeekReport> = {}): WeekReport {
  const nights = road.map((b, k) => ({ day: TOWNS[k]![0], town: TOWNS[k]![1], capacity: TOWNS[k]![2], attendance: 1000, gate: 150_000, kind: 'loop', matches: lines([b]) }));
  if (big) nights.push({ day: 'Sat', town: 'Port Quinlan', capacity: 4000, attendance: 4000, gate: 600_000, kind: 'big', matches: lines(big), ...sat } as never);
  return { week: n, nights, cancelled: [], feudsEnded: [], items: [], ...more } as unknown as WeekReport;
}
const many = (n: number, b: Bout): Bout[] => Array.from({ length: n }, () => b);
/** Weeks from the first, four matches to each, of these matches in this order. */
function history(bouts: readonly Bout[]): WeekReport[] {
  return Array.from({ length: Math.ceil(bouts.length / 4) }, (_, k) => week(k + 1, bouts.slice(k * 4, k * 4 + 4)));
}
const HEELS = new Set(['Drake', 'Moss']);
const HE = { he: 'he', him: 'him', his: 'his' }, SHE = { he: 'she', him: 'her', his: 'her' };
const cast: LastWeek['cast'] = { name: (id) => id, side: (id) => id === 'Turner' ? null : HEELS.has(id) ? 'heel' : 'face', woman: (id) => id.startsWith('Ms'), pro: (id) => id.startsWith('Ms') ? SHE : HE };
/** What the paper could say when these two finished it on the Saturday after `before`. */
function ended(before: readonly Bout[], last: Bout, o: { others?: readonly Bout[]; under?: readonly Bout[]; sat?: Partial<NightLine>; since?: number; finished?: number } = {}) {
  const past = history(before), n = past.length + 1, rep = week(n, [], [...(o.under ?? []), { ...last, blowoff: true }, ...(o.others ?? [])], o.sat);
  const e: Ended = { a: last.ids[0], b: last.ids[1], how: 'blowoff', since: o.since ?? n - 7 };
  return clippingsFor({ rep, earlier: past, cast, classic: 'Lamplight Classic' }, e, o.finished ?? 1);
}
const C = (w: string | null, f: MatchLine['finish'] = 'clean', more: Partial<MatchLine> = {}) => bout('Cole', 'Drake', w, f, more);
const numbers = (xs: readonly { n: number }[]) => xs.map((x) => x.n);
const facts = (xs: ReturnType<typeof ended>, n: number) => xs.find((x) => x.n === n)?.v;

describe('the lines themselves', () => {
  const doc = readFileSync(new URL('../../../docs/writing/LAST-LINES.md', import.meta.url), 'utf8'), [clips, notes] = doc.split('## Eighty-four notes about the crowd') as [string, string];
  // Only the marked facts may differ from what was edited, and the wrestler's own pronoun.
  const plain = (s: string) => s.replace(/\{(he|him|his|He)(?::b)?\}/g, '$1').replace(/\{\*([nN])\}/g, '{$1} stars').replace(/\{[^}]+\}/g, '▢');
  const edited = (s: string) => s.replace(/\] star out/g, '] stars out').replace(/\[third from last\]/g, '▢ from last').replace(/\[[^\]]+\]/g, '▢');
  it('are the thirty edited clippings, word for word', () => {
    const want = [...clips.matchAll(/^\*\*\d+\. (.+?)\*\* *\n\*Runs when:\* .+?\n\n(.+?)\n/gm)].map((m) => [edited(m[1]!), edited(m[2]!)]);
    expect(want).toHaveLength(30);
    expect(CLIPPINGS.map(([h, t]) => [plain(h), plain(t)])).toEqual(want);
  });
  it('are the eighty-four edited notes, word for word', () => {
    const want = [...notes.matchAll(/^- \d+, (either|cheer|boo)\. (.+?)(?: \*\(Changed.+?\)\*)?$/gm)].map((m) => [m[1]!, edited(m[2]!)]);
    expect(want).toHaveLength(84);
    expect(NOTES.map(([, side, t]) => [side, plain(t)])).toEqual(want);
  });
});

describe('which clippings are true when a feud is finished fair', () => {
  it('counts wins before the last match, and what they were won by', () => {
    // 1: level, nobody fair. 2: the winner led, nobody fair.
    const level = ended([...many(6, C('Cole', 'dirty')), ...many(6, C('Drake', 'dirty'))], C('Cole'));
    expect(facts(level, 1)).toMatchObject({ a: 'Cole', b: 'Drake', n: 6, d: 'Saturday' });
    expect(numbers(level)).not.toContain(9);
    const led = ended([...many(7, C('Cole', 'dirty')), ...many(5, C('Drake', 'dirty'))], C('Cole'));
    expect(facts(led, 2)).toMatchObject({ n: 7, m: 5 });
    expect(numbers(led)).not.toContain(1);
    // One fair win between them, and neither is true.
    const fair = numbers(ended([C('Drake'), ...many(6, C('Cole', 'dirty')), ...many(5, C('Drake', 'dirty'))], C('Cole')));
    expect(fair).toContain(9);
    expect(fair).not.toContain(1);
    // 3: at least ten by cheating, and nine in ten.
    expect(facts(ended([...many(11, C('Cole', 'dirty')), C('Cole', 'dq')], C('Cole')), 3)).toMatchObject({ k: 11, n: 12 });
    expect(numbers(ended([...many(11, C('Cole', 'dirty')), ...many(4, C('Cole', 'dq'))], C('Cole')))).not.toContain(3);
    // 4: the winner thrown out ten times; the other one being thrown out doesn't count.
    expect(facts(ended(many(12, C('Drake', 'dq')), C('Cole')), 4)).toMatchObject({ n: 12 });
    expect(numbers(ended(many(12, C('Cole', 'dq')), C('Cole')))).not.toContain(4);
    // 5: beaten fair ten times or more, and never once the other way.
    expect(facts(ended([...many(10, C('Drake')), ...many(2, C('Cole', 'dirty'))], C('Cole')), 5)).toMatchObject({ n: 10 });
    expect(numbers(ended([...many(10, C('Drake')), C('Cole')], C('Cole')))).not.toContain(5);
  });
  it('knows a first win, a losing run, and who’s still ahead', () => {
    const never = ended([...many(8, C('Drake', 'dirty')), ...many(4, C(null, 'draw'))], C('Cole'));
    expect(facts(never, 6)).toMatchObject({ n: 12, m: 13 });
    expect(numbers(never)).not.toContain(7);
    expect(facts(ended([C('Cole'), ...many(11, C('Drake', 'dirty'))], C('Cole')), 7)).toMatchObject({ n: 11 });
    expect(numbers(ended([...many(11, C('Drake', 'dirty')), C('Cole')], C('Cole')))).not.toContain(7);
    expect(facts(ended([...many(4, C('Cole')), ...many(16, C('Drake'))], C('Cole')), 8)).toMatchObject({ n: 5, m: 16 });
    expect(numbers(ended([...many(6, C('Cole')), ...many(14, C('Drake'))], C('Cole')))).not.toContain(8);
    expect(facts(ended([...many(6, C('Cole')), ...many(6, C('Drake'))], C('Cole')), 9)).toMatchObject({ n: 6, m: 7 });
    expect(facts(ended([...many(22, C('Cole')), ...many(2, C('Drake'))], C('Cole'), { sat: { attendance: 3898 } }), 10)).toMatchObject({ n: 22, m: 2, k: 3898 });
  });
  it('counts draws, and only claims neither won when draws are nearly all there was', () => {
    expect(facts(ended([...many(4, C('Drake')), ...many(20, C(null, 'draw'))], C('Cole')), 11)).toMatchObject({ n: 20 });
    expect(numbers(ended([...many(20, C(null, 'draw')), ...many(24, C('Drake'))], C('Cole')))).not.toContain(11);
    expect(facts(ended([...many(3, C('Drake')), ...many(9, C(null, 'draw'))], C('Cole')), 12)).toMatchObject({ n: 9 });
    expect(numbers(ended([...many(9, C(null, 'draw')), ...many(3, C('Drake'))], C('Cole')))).not.toContain(12);
    // A match nobody decided isn't a draw.
    expect(numbers(ended([...many(3, C('Drake')), ...many(8, C(null, 'draw')), C(null, 'no_contest', { broken: true })], C('Cole')))).not.toContain(12);
  });
  it('knows who the crowd is for', () => {
    const old = many(4, C('Drake'));
    expect(numbers(ended(old, C('Drake')))).toContain(13);
    expect(numbers(ended(old, C('Cole')))).not.toContain(13);
    expect(facts(ended(many(16, C('Drake', 'dirty')), C('Cole')), 14)).toMatchObject({ a: 'Cole', b: 'Drake', n: 16 });
    const two = (a: string, b: string) => numbers(ended([], bout(a, b, a)));
    expect(two('Cole', 'Tully')).toContain(15);
    expect(two('Drake', 'Moss')).toContain(16);
    // Somebody who changed sides this week belongs to neither.
    for (const n of [13, 15, 16]) expect(two('Cole', 'Turner')).not.toContain(n);
  });
  it('times the match and reads the critic', () => {
    const old = many(4, C('Drake'));
    expect(facts(ended(old, C('Cole', 'clean', { minutes: 8 }), { since: -4 }), 17)).toMatchObject({ m: 8, n: 7 });
    expect(numbers(ended(old, C('Cole', 'clean', { minutes: 8 }), { since: 0 }))).not.toContain(17);
    expect(facts(ended(old, C('Cole', 'clean', { minutes: 28 })), 18)).toMatchObject({ m: 28 });
    expect(facts(ended(old, C('Cole', 'clean', { critic: 4.5 })), 19)).toMatchObject({ n: 4.5 });
    expect(facts(ended(old, C('Cole', 'clean', { critic: 1.25 })), 20)).toMatchObject({ n: 1.25 });
    // Nobody rated it: that isn't a bad match.
    expect(numbers(ended(old, C('Cole', 'clean', { critic: null })))).not.toContain(20);
  });
  it('looks at the night around it', () => {
    const old = many(4, C('Drake')), other = bout('Mack', 'Tully', 'Mack');
    expect(facts(ended(old, C('Cole'), { others: [other, other] }), 21)).toMatchObject({ x: 'third', n: 8 });
    expect(numbers(ended(old, C('Cole'), { others: [other] }))).not.toContain(21);
    expect(facts(ended(old, C('Cole'), { sat: { attendance: 3487 } }), 22)).toMatchObject({ n: 513 });
    expect(numbers(ended(old, C('Cole'), { sat: { attendance: 3995 } }))).not.toContain(22);
    expect(facts(ended(old, C('Cole'), { finished: 3 }), 23)).toMatchObject({ n: 3 });
    expect(numbers(ended(old, C('Cole'), { finished: 2 }))).not.toContain(23);
  });
  it('knows how long it ran', () => {
    const old = many(4, C('Drake'));
    expect(facts(ended(old, C('Cole'), { since: -11 }), 24)).toMatchObject({ n: 14 });
    expect(facts(ended(many(90, C('Drake')), C('Cole')), 25)).toMatchObject({ n: 90, m: 91 });
    expect(facts(ended(old, C('Cole'), { since: -1 }), 26)).toMatchObject({ n: 4 });
    expect(numbers(ended(old, C('Cole'), { since: -2 }))).not.toContain(26);
  });
  it('never says “before” or “never” when the record starts partway', () => {
    const past = history([...many(6, C('Cole', 'dirty')), ...many(6, C('Drake', 'dirty'))]).map((r) => ({ ...r, week: r.week + 39 }));
    const rep = week(43, [], [{ ...C('Cole'), blowoff: true }]);
    const said = numbers(clippingsFor({ rep, earlier: past, cast, classic: '' }, { a: 'Cole', b: 'Drake', how: 'blowoff', since: 36 }, 1));
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 25]) expect(said).not.toContain(n);
  });
});

describe('which clippings are true when it ends some other way', () => {
  it('knows a draw and a crooked win at the end from a fair one', () => {
    const old = many(12, C('Drake', 'dirty')), draw = ended(old, C(null, 'draw', { minutes: 19 }));
    expect(facts(draw, 29)).toMatchObject({ n: 8, m: 19 });
    expect(numbers(draw)).toEqual([29]);
    expect(numbers(ended(old, C('Drake', 'dirty')))).toEqual([30]);
    // Thrown out, or never decided: neither was a finish the paper has words for.
    expect(ended(old, C('Drake', 'dq'))).toEqual([]);
    expect(ended(old, C(null, 'no_contest', { broken: true }))).toEqual([]);
  });
  it('says who left, and counts what they had', () => {
    const past = history(many(12, C('Drake'))), gone = (...ids: string[]) => week(4, [], undefined, {}, { rosterEvents: ids.map((id) => ({ id, kind: 'departure' })) } as never);
    const said = (rep: WeekReport) => clippingsFor({ rep, earlier: past, cast, classic: '' }, { a: 'Cole', b: 'Drake', how: 'left', since: 1 }, 0);
    expect(said(gone('Drake'))).toEqual([{ n: 27, v: { a: 'Drake', b: 'Cole', n: 12 } }]);
    expect(said(gone('Drake', 'Cole'))).toEqual([]);
  });
  it('lets a dropped feud go only when they didn’t meet this week', () => {
    const past = history(many(12, C('Drake'))), e: Ended = { a: 'Cole', b: 'Drake', how: 'dropped', since: 2 };
    const say = (rep: WeekReport) => clippingsFor({ rep, earlier: past, cast, classic: '' }, e, 0);
    expect(say(week(4, [bout('Mack', 'Tully', 'Mack')]))).toEqual([{ n: 28, v: { a: 'Cole', b: 'Drake', n: 8, m: 2 } }]);
    expect(say(week(4, [C('Drake')]))).toEqual([]);
  });
});

describe('how a clipping reads', () => {
  it('fills in the facts in the paper’s own words', () => {
    expect(printClipping(11, { a: 'Tom Webb', b: 'Sid Shea', n: 34, d: 'Saturday' }, HE, HE)).toEqual({ headline: 'Thirty-four draws, then Webb',
      body: 'Tom Webb and Sid Shea had thirty-four draws before Webb beat Shea fair on Saturday to wrap it up. Folks kept coming back to watch neither one win, until one of them spoiled it.' });
    expect(printClipping(20, { a: 'The Crimson Stranger', b: 'The Vulture', n: 1.25, d: 'Saturday' }, HE, HE).headline).toBe('The Stranger beats the Vulture');
    expect(printClipping(20, { a: 'Ann Cole', b: 'Bea Drake', n: 1.25, d: 'Saturday' }, SHE, SHE).body).toContain('gave the match a star and a quarter out of five.');
    expect(printClipping(19, { a: 'Ann Cole', b: 'Bea Drake', n: 4.5, d: 'Saturday' }, SHE, SHE)).toMatchObject({ headline: 'Four and a half stars for Cole' });
    expect(printClipping(2, { a: 'Ann Cole', b: 'Bea Drake', n: 7, m: 0, d: 'Saturday' }, SHE, SHE).body).toBe("Ann Cole already led Bea Drake seven to nothing, and neither had won one fair. On Saturday Cole did, and they're through. She didn't need an honest one to finish ahead, only to make it look decent.");
    expect(printClipping(14, { a: 'Ann Cole', b: 'Bea Drake', n: 16, d: 'Saturday' }, SHE, SHE).body).toContain('On Saturday Cole beat her fair');
  });
});

describe('notes about the crowd', () => {
  const of = (reason: string, run = 0) => ({ reason, run, tail: 'hot' as const });
  const words = (ns: readonly number[]) => [...new Set(ns.map((n) => NOTES[n - 1]![1]))].sort();
  it('fit what the crowd did, and who it did it for', () => {
    expect(notesFor(of('classic'), true, 'face')).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(notesFor(of('classic'), false, 'face')).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(words(notesFor(of('upset'), false, 'heel'))).toEqual(['boo', 'either']);
    expect(words(notesFor(of('signature'), false, null))).toEqual(['either']);
    // A cold return has no note, and neither has anything nobody can explain.
    expect(notesFor({ reason: 'back', run: 0, tail: 'cold' }, false, 'face')).toEqual([]);
    expect(notesFor({ reason: 'classic', run: 0, tail: 'cold' }, false, 'face')).toEqual([]);
    expect(notesFor({ reason: 'stale', run: 0, tail: 'cold' }, false, 'heel')).toEqual([39, 40, 41, 42, 43, 44, 45]);
    expect(notesFor({ reason: 'upset', run: 0, tail: null }, false, 'face')).toEqual([]);
  });
  it('don’t claim more than a run is worth', () => {
    expect(notesFor(of('wins', 6), false, 'face')).toEqual([58, 59, 60]);
    expect(notesFor(of('wins', 12), false, 'face')).toEqual([58, 59, 60, 61]);
    expect(notesFor(of('wins', 25), false, 'face')).toEqual([57, 58, 59, 60, 62, 63]);
    expect(notesFor(of('wins', 25), false, 'heel')).toEqual([57, 58, 59, 60, 64, 65]);
  });
});

describe('which line runs', () => {
  it('is the one used longest ago, then the one read in the fewest other careers', () => {
    const used = new Map([[1, 10], [2, 30], [3, 20]]);
    expect(pickLine([1, 2, 3], used, 60, 26, new Map())).toBe(1);
    expect(pickLine([1, 2, 3, 4], used, 60, 26, new Map())).toBe(4);
    expect(pickLine([4, 5, 6], used, 60, 26, new Map([[4, 2], [6, 1]]))).toBe(5);
    // Nothing runs again before it has rested.
    expect(pickLine([2, 3], used, 45, 26, new Map())).toBeNull();
    expect(pickLine([2, 3], used, 46, 26, new Map())).toBe(3);
    expect(pickLine([], used, 60, 26, new Map())).toBeNull();
  });
});

describe('a week’s paper', () => {
  const reaction = (id: string, opponent: string, reason: string, tail: 'hot' | 'cold', line: string, more: Partial<Reaction> = {}): Reaction =>
    ({ id, opponent, week: 4, matchId: 'M0', day: 'Mon', base: 0, gain: 1, lump: 5, expected: 0, expectedGain: 0, won: true, goodLoss: false, tail, swing: { direction: tail, reason, line, size: 5 }, ...more }) as unknown as Reaction;
  const people = Object.fromEntries(['Cole', 'Drake', 'Mack', 'Tully', 'The Bison'].map((id) => [id, { id, alignment: HEELS.has(id) ? 'heel' : 'face', name: id }]));
  const world = { identity: { seed: 3 }, towns: [{ id: 'T-A', name: 'Port Quinlan' }], wrestlers: people,
    characters: Object.fromEntries(Object.keys(people).map((id) => [id, { id, billedName: id, division: 'men' }])) } as unknown as World;
  const before = { ...world, relationships: [{ key: 'Cole|Drake', a: 'Cole', b: 'Drake', program: { startWeek: 1, weeks: 4 } }] } as unknown as World;
  const blowoff = { type: 'blowoff', week: 4, participants: ['Cole', 'Drake'], payload: {} } as unknown as SimEvent;
  const result = (events: readonly SimEvent[], reactions: readonly Reaction[] = []) => ({ world, events, summary: { reactions } }) as unknown as TickResult;
  const past = history(many(12, C('Drake', 'dirty')));
  const finished = () => week(4, [bout('Mack', 'Tully', 'Mack')], [{ ...C('Cole'), blowoff: true }], {}, { feudsEnded: [{ a: 'Cole', b: 'Drake', how: 'blowoff' }] });

  it('runs one clipping for each feud that ended, and the report remembers which', () => {
    const rep = finished();
    lastLines(rep, past, before, result([blowoff]), { start: 1 });
    expect(rep.items).toHaveLength(1);
    const n = rep.feudsEnded[0]!.clip!, clip = rep.items[0]!;
    expect(clip).toMatchObject({ channel: 'sports_page', subjects: ['Cole', 'Drake'], paper: { kind: 'clipping', paper: 'The Port Quinlan Courier' } });
    expect(CLIPPINGS[n - 1]).toBeDefined();
    expect(clip.body).toContain('Saturday');
    // Half a year on, it can run again; before that, another one does.
    const next = finished(), kept = { ...rep, week: 4 };
    lastLines(next, [...past.slice(0, 2), { ...past[2]!, feudsEnded: kept.feudsEnded }], before, result([blowoff]), { start: 1 });
    expect(next.feudsEnded[0]!.clip).not.toBe(n);
  });
  it('doesn’t tell the story its own front page is telling', () => {
    const rep = finished();
    lastLines(rep, past, before, result([blowoff]), { start: 1, led: { n: 63, v: { a: 'Cole', b: 'Drake' } } });
    expect(rep.items).toEqual([]);
    expect(rep.feudsEnded[0]!.clip).toBeUndefined();
    // A story about somebody else leaves it alone, and so does one about something else.
    for (const led of [{ n: 63, v: { a: 'Mack', b: 'Tully' } }, { n: 16, v: { t: 'Port Quinlan' } }] as Told[]) {
      const other = finished();
      lastLines(other, past, before, result([blowoff]), { start: 1, led });
      expect(other.items).toHaveLength(1);
    }
  });
  it('picks another clipping when the front page has just told the same thing about the two of them', () => {
    // Everything but the losing run has been read elsewhere, so that's the one that would run.
    const read = new Map(CLIPPINGS.flatMap((_, k) => k + 1 === 7 ? [] : [[1001 + k, 1] as const]));
    const clip = (led?: Told) => { const rep = finished(); lastLines(rep, past, before, result([blowoff]), { start: 1, read, ...(led ? { led } : {}) }); return rep.feudsEnded[0]!.clip; };
    expect(clip()).toBe(7);
    // "Cole ends it at twelve": how long he'd been losing has been told.
    const told = clip({ n: 113, v: { a: 'Cole', b: 'Drake', n: 12 } });
    expect(told).toBeDefined();
    expect(told).not.toBe(7);
    // The same story about somebody else, or another about these two, leaves it alone.
    expect(clip({ n: 113, v: { a: 'Mack', b: 'Tully', n: 12 } })).toBe(7);
    expect(clip({ n: 74, v: { a: 'Cole', b: 'Drake' } })).toBe(7);
  });
  it('takes the place of the clipping about the premise, unless it has nothing to say', () => {
    const old = { id: 'premise-4-Cole|Drake', channel: 'sports_page', subjects: ['Cole', 'Drake'], masthead: '', headline: 'Old', body: 'Old.' } as never;
    const rep = finished();
    rep.items.push(old);
    lastLines(rep, past, before, result([blowoff]), { start: 1 });
    expect(rep.items.map((it) => it.headline)).not.toContain('Old');
    expect(rep.items).toHaveLength(1);
    const thrown = week(4, [], [{ ...C('Drake', 'dq'), blowoff: true }], {}, { feudsEnded: [{ a: 'Cole', b: 'Drake', how: 'blowoff' }], items: [old] });
    lastLines(thrown, past, before, result([blowoff]), { start: 1 });
    expect(thrown.items.map((it) => it.headline)).toEqual(['Old']);
  });
  it('leaves out a stalled feud’s clipping when its wording ran in the last two months', () => {
    const item = (n: number) => ({ id: `premise-${n}-Mack|Tully`, channel: 'sports_page', subjects: ['Mack', 'Tully'], masthead: '', headline: 'H', body: 'B' });
    const stalled = (n: number, said: string) => week(n, [bout('Mack', 'Tully', 'Mack')], undefined, {}, { items: [item(n)], premises: [{ a: 'Mack', b: 'Tully', ids: ['Mack', 'Tully'], kind: 'size', verdict: 'stall', said }] } as never);
    const run = (n: number, said: string) => { const rep = stalled(n, said); lastLines(rep, [stalled(4, 'size/stall/1')], before, result([]), { start: 1 }); return rep; };
    expect(run(9, 'size/stall/1').items).toEqual([]);
    // It didn't run, so it isn't one the next paper has to avoid.
    expect(run(9, 'size/stall/1').premises![0]!.said).toBeUndefined();
    expect(run(9, 'size/stall/2').items).toHaveLength(1);
    expect(run(12, 'size/stall/1').items).toHaveLength(1);
  });
  it('prints a note at ringside, and says plainly what the crowd did and why', () => {
    const r = reaction('Mack', 'Tully', 'upset', 'hot', 'Millbrook cheered Mack after the upset of Tully.');
    const rep = week(4, [bout('Mack', 'Tully', 'Mack')], undefined, {}, { crowd: [{ day: 'Mon', matchId: 'M0', line: r.swing!.line }] } as never);
    lastLines(rep, past, before, result([], [r]), { start: 1 });
    expect(rep.notes).toHaveLength(1);
    expect(NOTES[rep.notes![0]! - 1]![0]).toBe('upset');
    expect(rep.crowd![0]).toMatchObject({ why: 'Millbrook warmed to Mack: the upset of Tully.' });
    expect(rep.crowd![0]!.line).toContain('Mack');
    expect(rep.crowd![0]!.line).not.toContain('{');
  });
  it('keeps a name as billed, since the page shortens it under the pairing', () => {
    const r = reaction('The Bison', 'Tully', 'upset', 'hot', 'Millbrook cheered The Bison after the upset of Tully.');
    const rep = week(4, [bout('The Bison', 'Tully', 'The Bison')], undefined, {}, { crowd: [{ day: 'Mon', matchId: 'M0', line: r.swing!.line }] } as never);
    lastLines(rep, past, before, result([], [r]), { start: 1 });
    expect(rep.notes).toHaveLength(1);
    expect(rep.crowd![0]!.line).toContain('The Bison');
    expect(rep.crowd![0]!.line).not.toContain('the Bison');
  });
  it('leaves a plain line alone when no note is true', () => {
    const r = reaction('Mack', 'Tully', 'back', 'cold', 'Millbrook went quiet for Mack on the return to the ring.');
    const rep = week(4, [bout('Mack', 'Tully', 'Mack')], undefined, {}, { crowd: [{ day: 'Mon', matchId: 'M0', line: r.swing!.line }] } as never);
    lastLines(rep, past, before, result([], [r]), { start: 1 });
    expect(rep.crowd).toEqual([{ day: 'Mon', matchId: 'M0', line: r.swing!.line }]);
    expect(rep.notes).toBeUndefined();
  });
  it('says whose bookings wore a crowd out, and leaves a run’s length to the note that gives it', () => {
    const say = (r: Reaction, start: number) => {
      const rep = week(4, [bout('Mack', 'Tully', 'Mack')], undefined, {}, { crowd: [{ day: 'Mon', matchId: 'M0', line: r.swing!.line }] } as never);
      lastLines(rep, past, before, result([], [r]), { start });
      return rep.crowd![0]!.why;
    };
    const tired = reaction('Mack', 'Tully', 'stale', 'cold', 'Millbrook went quiet for Mack after four weeks of heavy bookings.');
    expect(say(tired, 1)).toBe('Millbrook cooled on Mack: heavy bookings from before you took over.');
    expect(say(tired, -10)).toBe('Millbrook cooled on Mack: four weeks of heavy bookings.');
    expect(say(reaction('Mack', 'Tully', 'losses', 'cold', 'Millbrook went quiet for Mack after 14 straight losses.'), 1)).toBe('Millbrook cooled on Mack.');
    // Every note about a run gives the count itself.
    expect(NOTES.filter(([g]) => g === 'wins' || g === 'losses').filter(([, , text]) => !/\{n\}/i.test(text))).toEqual([]);
  });
  it('keeps what ran when a week is put away in short', () => {
    const rep = { ...finished(), label: 'Week 4', cashBefore: 0, cashAfter: 0, budget: null, folded: false, notes: [12, 61] } as unknown as WeekReport;
    rep.feudsEnded[0]!.clip = 6;
    const back = unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(rep)))) as never);
    expect(back.notes).toEqual([12, 61]);
    expect(back.feudsEnded[0]!.clip).toBe(6);
  });
});
