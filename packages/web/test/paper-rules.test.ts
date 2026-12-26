import { describe, expect, it } from 'vitest';
import type { MatchLine, NightLine, WeekReport } from '../src/report';
import { bigShowOf, chooseStory, mustLead, readEditions, readTold, saysWho, tellsNews, type Told } from '../src/paper-choice';
import { storiesFor, type Fit, type PaperWeek } from '../src/paper-rules';
import { tell } from '../src/paper-tell';

/** Made-up weeks: people are their own names, each night has one match unless told otherwise. */
type Bout = Partial<MatchLine> & { ids: [string, string] };
const bout = (a: string, b: string, winner: string | null, finish: MatchLine['finish'] = 'clean', more: Partial<MatchLine> = {}): Bout =>
  ({ ids: [a, b], a, b, winner, ...(winner ? { winnerId: winner } : {}), finish, minutes: 15, critic: 3, ...more });
const ROAD = [['Mon', 'Millbrook', 2500], ['Tue', 'Fairview', 1800], ['Wed', 'Cedar Falls', 1200], ['Thu', 'Lone Pine', 600]] as const;
const night = (k: number, bouts: readonly Bout[], more: Partial<NightLine> = {}): NightLine => {
  const [day, town, capacity] = ROAD[k]!;
  return { day, town, capacity, attendance: Math.round(capacity * 0.7), gate: Math.round(capacity * 0.7) * 150, kind: 'loop', ...more,
    matches: bouts.map((b, i) => ({ slot: i === bouts.length - 1 ? 'main' : 'third', official: 3, broken: false, blowoff: false, ...b })) } as unknown as NightLine;
};
const saturday = (bouts: readonly Bout[], more: Partial<NightLine> = {}): NightLine => night(0, bouts, { day: 'Sat', town: 'Port Quinlan', capacity: 4000, attendance: 2800, gate: 420_000, kind: 'big', ...more });
/** The same main event in all four towns. */
const loop = (b: Bout, more: Partial<NightLine> = {}): NightLine[] => ROAD.map((_, k) => night(k, [b], more));
const week = (n: number, nights: readonly NightLine[], more: Partial<WeekReport> = {}): WeekReport => ({ week: n, nights, cancelled: [], feudsEnded: [], ...more }) as unknown as WeekReport;
const HEELS = new Set(['Drake', 'Moss']);
const cast: PaperWeek['cast'] = { name: (id) => id, side: (id) => HEELS.has(id) ? 'heel' : 'face', woman: (id) => id.startsWith('Ms') };
const fits = (weeks: readonly WeekReport[], more: Partial<PaperWeek> = {}): Fit[] => storiesFor({ rep: weeks.at(-1)!, earlier: weeks.slice(0, -1), cast, classic: 'Lamplight Classic', ...more });
const numbers = (f: readonly Fit[]) => f.map((x) => x.n);
const facts = (f: readonly Fit[], n: number) => f.find((x) => x.n === n)?.v;

describe('what the paper may say (I522)', () => {
  it('never calls a disqualification win a beating', () => {
    const wins = loop(bout('Cole', 'Drake', 'Cole')), thrown = loop(bout('Cole', 'Drake', 'Cole', 'dq'));
    expect(numbers(fits([week(1, wins), week(2, wins)]))).toContain(49);
    const mixed = numbers(fits([week(1, wins), week(2, thrown)]));
    expect(mixed).toContain(50);
    expect(mixed).not.toContain(49);
    // Turned about: thrown out all last week, beaten all this week. Neither story is true.
    expect(numbers(fits([week(1, thrown), week(2, wins)])).filter((n) => n === 49 || n === 50)).toEqual([]);
  });

  it('ends a run at a draw, and at a match nobody won', () => {
    const lost = (n: number) => Array.from({ length: n }, (_, k) => week(k + 1, loop(bout('Cole', 'Drake', 'Drake'))));
    // Twelve losses in a row, then a clean win.
    const wins = week(4, [night(0, [bout('Cole', 'Drake', 'Cole')])]);
    expect(facts(fits([...lost(3), wins]), 113)).toMatchObject({ a: 'Cole', b: 'Drake', n: 12, t: 'Millbrook', d: 'Monday' });
    for (const none of [bout('Cole', 'Drake', null, 'draw'), bout('Cole', 'Drake', null, 'no_contest', { broken: true }), bout('Cole', 'Drake', 'Drake', 'clean', { broken: true })]) {
      const drew = [...lost(2), week(3, [...ROAD.keys()].map((k) => night(k, [k === 3 ? none : bout('Cole', 'Drake', 'Drake')]))), wins];
      expect(numbers(fits(drew))).not.toContain(113);
    }
    // A win because the other man was thrown out has its own story, and a stolen one another.
    expect(numbers(fits([...lost(3), week(4, [night(0, [bout('Cole', 'Drake', 'Cole', 'dq')])])]))).toContain(115);
    expect(numbers(fits([...lost(3), week(4, [night(0, [bout('Cole', 'Drake', 'Cole', 'dirty')])])]))).toContain(114);
  });

  it('tells a first win over somebody apart from getting even with him (I546)', () => {
    const lost = (n: number) => week(n, loop(bout('Cole', 'Drake', 'Drake')));
    const back = week(4, [night(0, [bout('Cole', 'Drake', 'Cole', 'dirty')]), ...[1, 2, 3].map((k) => night(k, [bout('Cole', 'Drake', 'Cole')]))]);
    const first = fits([lost(1), lost(2), lost(3), back]);
    expect(facts(first, 175)).toMatchObject({ a: 'Cole', b: 'Drake', n: 12, m: 4, k: 1, d: 'Monday' });
    // The story is about Monday, so the photograph is Monday's.
    expect(first.find((f) => f.n === 175)!.at).toBe(0);
    expect(numbers(first).filter((n) => n === 127 || n === 128)).toEqual([]);
    expect(tell(175, facts(first, 175)!).story).toBe('Before Monday, Cole had met Drake twelve times and never won. This week he won in all four towns, cheating in one of them. I asked him what had changed, and he said it was Monday.');
    // He'd won before: that's getting even.
    const again = fits([week(1, loop(bout('Cole', 'Drake', 'Cole'))), lost(2), lost(3), back]);
    expect(numbers(again)).toContain(127);
    expect(numbers(again)).not.toContain(175);
  });

  it('gives a month only when it isn’t this one, with the year once a year has gone round', () => {
    const lose = (n: number) => week(n, loop(bout('Drake', 'Cole', 'Drake')));
    const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => lose(from + k));
    const won = week(1, loop(bout('Drake', 'Cole', 'Cole')));
    // Week 5's shows end on Thursday, January 31, 1952, and week 6 is February.
    expect(numbers(fits([won, ...run(2, 5)]))).not.toContain(125);
    expect(facts(fits([won, week(2, won.nights), ...run(3, 6)]), 125)).toMatchObject({ a: 'Cole', n: 16, g: 'January' });
    const quiet = Array.from({ length: 48 }, (_, k) => week(k + 2, loop(bout('Mack', 'Tully', 'Mack'))));
    expect(facts(fits([won, ...quiet, ...run(50, 53)]), 125)).toMatchObject({ g: 'January 1952' });
  });

  it('says nothing about a whole career when a week of it is missing', () => {
    const steal = loop(bout('Drake', 'Cole', 'Drake', 'dirty')), all = [1, 2, 3].map((n) => week(n, steal));
    expect(facts(fits(all), 1)).toEqual({ a: 'Drake', b: 'Cole', n: 12 });
    expect(facts(fits(all), 97)).toMatchObject({ n: 8 });
    // Without the first week the count can't be trusted, but the last two weeks still can.
    const late = numbers(fits([2, 3, 4].map((n) => week(n, steal))));
    expect(late).not.toContain(1);
    expect(late).toContain(97);
    // A saved match with nobody's record attached counts as missing too.
    const old = { ...steal[0]!, matches: [{ ...steal[0]!.matches[0]!, ids: undefined }] } as unknown as NightLine;
    expect(numbers(fits([week(1, [old, ...steal.slice(1)]), all[1]!, all[2]!]))).not.toContain(1);
  });

  it('keeps the stories written about a man away from the women', () => {
    const thrice = (a: string, b: string) => [1, 2, 3].map((n) => week(n, loop(bout(a, b, b))));
    const men = fits([...thrice('Cole', 'Drake'), week(4, [night(0, [bout('Cole', 'Drake', 'Cole')])])]);
    const women = fits([...thrice('Ms Cole', 'Drake'), week(4, [night(0, [bout('Ms Cole', 'Drake', 'Ms Cole')])])]);
    expect(numbers(men)).toContain(113);
    expect(numbers(women)).not.toContain(113);
    for (const f of women.filter((x) => Object.values(x.v).includes('Ms Cole'))) {
      const { headline, story } = tell(f.n, f.v);
      expect(`${headline} ${story}`).not.toMatch(/\b(?:he|him|his|himself|man)\b/i);
    }
  });

  it('calls nobody a villain in the week he changed sides', () => {
    const all = [1, 2, 3].map((n) => week(n, loop(bout('Drake', 'Cole', 'Drake', 'dirty'))));
    expect(numbers(fits(all))).toEqual(expect.arrayContaining([1, 60]));
    const turned = numbers(fits(all, { cast: { ...cast, side: (id) => id === 'Drake' ? null : cast.side(id) } }));
    for (const n of [1, 2, 60, 61]) expect(turned).not.toContain(n);
  });

  it('counts a house as full only when every seat sold, and a record only against a whole record', () => {
    const b = bout('Cole', 'Drake', 'Cole'), houses = (paid: readonly number[]) => paid.map((attendance, k) => week(k + 1, [night(3, [b], { attendance, gate: attendance * 150 })]));
    expect(facts(fits(houses([600, 600, 600, 600, 600])), 35)).toMatchObject({ t: 'Lone Pine', d: 'Thursday' });
    expect(numbers(fits(houses([600, 600, 599, 600, 600])))).not.toContain(35);
    expect(facts(fits(houses([300, 310, 320, 400])), 39)).toMatchObject({ n: 400, m: 200 });
    // One man more than the last record isn't news.
    expect(numbers(fits(houses([300, 310, 320, 321])))).not.toContain(39);
    expect(numbers(fits(houses([300, 310, 320, 400]).slice(1)))).not.toContain(39);
  });

  it('gives the photograph the night the story is about', () => {
    const others = loop(bout('Mack', 'Tully', 'Mack')), full = saturday([bout('Cole', 'Drake', null, 'draw', { minutes: 60 })], { attendance: 4000 });
    const story = fits([week(1, others), week(2, [...others, full])]).find((f) => f.n === 98)!;
    expect(story).toMatchObject({ at: 4, v: { a: 'Cole', b: 'Drake', t: 'Port Quinlan', d: 'Saturday', n: 4000, m: 60 } });
    expect(tell(98, story.v).story).toContain('4,000');
  });
});

describe('which story leads (I522)', () => {
  const fit = (n: number, v: Fit['v'] = {}, at?: number): Fit => ({ n, v, ...(at === undefined ? {} : { at }) });
  const past = (...told: [number, Told][]) => new Map(told);

  it('runs the rarest news', () => {
    // A quit champion (156) comes round once in five hundred weeks, a big card on a quiet road (133) in two of every three.
    expect(chooseStory([fit(133, { a: 'A' }), fit(156, { a: 'B' }), fit(30, { a: 'C' })], past(), 10, 1)!.n).toBe(156);
    const pick = (seed: number) => chooseStory([fit(1, { a: 'A' }), fit(2, { a: 'A' }), fit(3, { a: 'A' })], past(), 10, seed)!.n;
    expect(pick(4)).toBe(pick(4));
    expect(new Set(Array.from({ length: 30 }, (_, k) => pick(k))).size).toBe(3);
  });

  it('rests a story a year, a kind of news six weeks, and people and towns three', () => {
    const told = (n: number, v: Fit['v']): Told => ({ n, v });
    expect(chooseStory([fit(1, { a: 'B' })], past([1, told(1, { a: 'A' })]), 52, 1)).toBeNull();
    expect(chooseStory([fit(1, { a: 'B' })], past([1, told(1, { a: 'A' })]), 53, 1)!.n).toBe(1);
    // Stories 1 and 2 are the same kind. 133 is far commoner, and still goes first until the sixth week.
    const two = [fit(2, { a: 'B' }), fit(133, { a: 'C' })];
    expect(chooseStory(two, past([10, told(1, { a: 'A' })]), 15, 1)!.n).toBe(133);
    expect(chooseStory(two, past([10, told(1, { a: 'A' })]), 16, 1)!.n).toBe(2);
    for (const about of [{ a: 'A' }, { b: 'A' }, { p: 'A' }, { t: 'Millbrook' }] as Fit['v'][]) {
      const same = [fit(2, about), fit(133, { a: 'C' })], before = past([10, told(30, { a: 'A', t: 'Millbrook' })]);
      expect(chooseStory(same, before, 12, 1)!.n).toBe(133);
      expect(chooseStory(same, before, 13, 1)!.n).toBe(2);
    }
    // With nothing rested, a story it hasn't run this year is still better than none.
    expect(chooseStory([fit(2, { a: 'A' })], past([10, told(1, { a: 'A' })]), 11, 1)!.n).toBe(2);
  });

  it('leads a big show’s paper with the show', () => {
    const nights = [...loop(bout('Mack', 'Tully', 'Mack')), saturday([bout('Ott', 'Pell', 'Ott'), bout('Cole', 'Drake', 'Cole')])], big = bigShowOf({ nights })!;
    expect(big).toEqual({ at: 4, names: ['Cole', 'Drake'] });
    expect(bigShowOf({ nights: nights.slice(0, 4) })).toBeUndefined();
    const all = [fit(156, { a: 'Mack' }), fit(3, { a: 'Ott', b: 'Pell' }, 4), fit(133, { a: 'Cole', b: 'Drake' }, 4)];
    expect(chooseStory(all, past(), 10, 1)!.n).toBe(156);
    expect(chooseStory(all, past(), 10, 1, big)!.n).toBe(133);
    // The town's own news on that night will do; with neither, the week's best story leads.
    expect(chooseStory([all[0]!, fit(39, { t: 'Port Quinlan' }, 4)], past(), 10, 1, big)!.n).toBe(39);
    expect(chooseStory(all.slice(0, 2), past(), 10, 1, big)!.n).toBe(156);
  });

  it('keeps the year’s biggest night for itself (I534)', () => {
    const nights = [...loop(bout('Mack', 'Tully', 'Mack')), { ...saturday([bout('Cole', 'Drake', 'Cole')]), kind: 'tentpole' as const }], big = bigShowOf({ nights })!;
    expect(big).toMatchObject({ at: 4, names: ['Cole', 'Drake'], classic: true });
    // Nothing the paper could say about the show itself: the result leads in plain words, never somebody's week on the road.
    const road = fit(156, { a: 'Mack' });
    expect(chooseStory([road], past(), 51, 1, big)).toBeNull();
    // A story about the show leads even when the paper told that kind of news a week ago.
    const own = fit(133, { a: 'Cole', b: 'Drake' }, 4);
    expect(chooseStory([road, own], past([50, { n: 133, v: { a: 'Cole' } }]), 51, 1, big)).toBeNull();
    expect(chooseStory([road, own], past([10, { n: 133, v: { a: 'X' } }], [50, { n: 30, v: { a: 'Cole' } }]), 63, 1, big)!.n).toBe(133);
  });

  it('leads with a story you haven’t read in another career (I534)', () => {
    const rare = fit(3, { a: 'A' }), common = fit(133, { a: 'C' }), read = (...n: number[]) => new Map(n.map((x) => [x, 1]));
    expect(chooseStory([rare, common], past(), 10, 1)!.n).toBe(3);
    expect(chooseStory([rare, common], past(), 10, 1, undefined, read(3))!.n).toBe(133);
    // Both read once: back to the rarest. One read twice waits for the other.
    expect(chooseStory([rare, common], past(), 10, 1, undefined, read(3, 133))!.n).toBe(3);
    expect(chooseStory([rare, common], past(), 10, 1, undefined, new Map([[3, 2], [133, 1]]))!.n).toBe(133);
    // A big show still leads its own paper, and news that must lead isn't up for a vote.
    const nights = [...loop(bout('Mack', 'Tully', 'Mack')), saturday([bout('Cole', 'Drake', 'Cole')])], big = bigShowOf({ nights })!;
    expect(chooseStory([rare, fit(133, { a: 'Cole' }, 4)], past(), 10, 1, big, read(133))!.n).toBe(133);
  });

  it('says a losing streak is one, and that a full-ish house is one record', () => {
    const lost = tell(125, { a: 'Rex Pike', n: 15, g: 'February' });
    expect(lost.headline).toBe('Pike loses fifteen straight');
    const house = tell(39, { t: 'Fairview', d: 'Wednesday', n: 1667, m: 133 });
    expect(`${house.headline} ${house.story}`).not.toMatch(/two records|fewest/i);
    expect(house.story).toContain('1,667'); expect(house.story).toContain('133');
  });

  it('knows when a story has already given the big show’s result', () => {
    const big = { at: 4, names: ['Cole', 'Drake'] };
    expect(saysWho({ n: 9, v: { a: 'Drake', b: 'Cole' }, at: 4 }, big)).toBe(true);
    // Another night, another pair, or a story that never says who won: the result is printed under it.
    for (const t of [{ n: 9, v: { a: 'Drake', b: 'Cole' }, at: 3 }, { n: 9, v: { a: 'Mack', b: 'Cole' }, at: 4 }, { n: 30, v: { a: 'Drake', b: 'Cole' }, at: 4 }]) expect(saysWho(t, big)).toBe(false);
  });

  it('never leaves out a belt, a cancelled night, an injury or a changed main event', () => {
    const quiet = { cancelled: [] };
    expect(mustLead(quiet, false)).toBeNull();
    expect(mustLead({ ...quiet, champ: { kind: 'vacant' } } as never, true)).toEqual([156]);
    const crowned = mustLead({ ...quiet, champ: { kind: 'new' } } as never, false)!;
    expect(crowned).toContain(147);
    expect(crowned).not.toContain(150);
    expect(mustLead({ cancelled: ['Lone Pine'], injured: 'Cole' } as never, false)).toEqual([]);
    expect(mustLead({ ...quiet, injured: 'Cole' } as never, true)).toEqual([104, 105, 106]);
    expect(mustLead(quiet, true)).toEqual([]);
  });

  it('leaves news the story has told out of the other news', () => {
    for (const n of [110, 111, 112, 139, 156]) {
      expect(tellsNews({ n, v: { a: 'Cole' } }, { who: 'Cole' })).toBe(true);
      expect(tellsNews({ n, v: { a: 'Cole' } }, { who: 'Drake' })).toBe(false);
    }
    for (const n of [164, 165]) expect(tellsNews({ n, v: { k: 20 } }, { letter: true })).toBe(true);
    // A story about his last match isn't the news that he's gone, and a show called off is always said.
    expect(tellsNews({ n: 49, v: { a: 'Cole', b: 'Drake' } }, { who: 'Cole' })).toBe(false);
    expect(tellsNews({ n: 110, v: { a: 'Cole' } }, {})).toBe(false);
    expect(tellsNews(undefined, { who: 'Cole' })).toBe(false);
  });

  it('reads back only a story it can print', () => {
    const told = { n: 49, v: { a: 'Cole', b: 'Drake' }, at: 2 }, plain = { town: 'Millbrook', form: 'main/0', repeat: false };
    expect(readTold(told)).toBe(told);
    for (const bad of [null, 'story', { ...told, n: 0 }, { ...told, n: 176 }, { ...told, v: undefined }, { ...told, v: { a: ['Cole'] } }, { ...told, v: { n: NaN } }, { ...told, at: 1.5 }]) expect(readTold(bad)).toBeNull();
    expect(readEditions({ 3: told, 4: plain, x: told, 5: { town: 'Millbrook' }, 6: null })).toEqual({ 3: told, 4: plain });
    expect(readEditions(undefined)).toEqual({});
  });
});
