/**
 * When a pairing wears thin (I475, backlog 117's Review 19): what a pair has done against each other, what each town on
 * the road last saw of it, and the four different things a repeat can cost, each with its size, how long it lasts and
 * what clears it.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { SETTLED_WEEKS, heatValue, staleAndDecay, townWeek, type FinishType, type TownBeat, type TownNight } from '@payoff/engine';
import { bookedWeek, goesStale, recordBrief, againWords, pairRecord, recordWords, tiredHeat, townLines, townReads, wears, weekLines, weekRepeats, wearStrip, type PairWeek, type RecordWeek, type WearFacts } from '../src/pair-wear';

const NAMES: Record<string, string> = { A: 'Tully', B: 'Flynn', C: 'Quinn' };
const name = (id: string) => NAMES[id] ?? id, date = (week: number) => `the week of ${week}`;
const at = (winner: string | undefined, finish: FinishType, over: Partial<TownNight> = {}, promoTowns: string[] = []): PairWeek => ({ nights: TOWNS.map((t) => ({ townId: t.id, ...(winner ? { winner } : {}), finish, blowoff: false, featured: true, ...over })), promoTowns });
const OPEN: PairWeek = { nights: [], promoTowns: [] };
const TOWNS = [['T1', 'Port Quinlan'], ['T2', 'Millbrook'], ['T3', 'Fairview']].map(([id, town]) => ({ id: id!, name: town! }));
const beat = (townId: string, winner: string, kind: 'clean' | 'escape', count: number, week = 10): TownBeat => ({ townId, week, winner, kind, count });
const bout = (ids: [string, string], winnerId: string | null, finish = 'clean', id = 'm') => ({ id, ids, ...(winnerId ? { winnerId } : {}), winner: winnerId && name(winnerId), a: name(ids[0]), b: name(ids[1]), finish, minutes: 15 });
const week = (n: number, ...matches: ReturnType<typeof bout>[]): RecordWeek => ({ week: n, nights: matches.map((m, i) => ({ day: ['Mon', 'Tue', 'Wed'][i]!, town: TOWNS[i % 3]!.name, kind: 'loop', matches: [bout(['C', 'X'], 'C'), m] })) });

describe('what they have done against each other', () => {
  it('counts nights, a win for each man, draws and no contests, whichever way round they were billed', () => {
    const r = pairRecord([week(1, bout(['A', 'B'], 'A'), bout(['A', 'B'], 'B')), week(2, bout(['B', 'A'], 'A', 'dq'), bout(['A', 'B'], null, 'draw'), bout(['A', 'B'], null, 'no_contest')), week(3, bout(['A', 'C'], 'A'))], 'A', 'B');
    expect(r.nights).toHaveLength(5);
    expect(r.won).toEqual([2, 1]);
    expect(r.drawn).toBe(1);
    expect(r.none).toBe(1);
    expect(r.nights.map((n) => [n.week, n.day])).toEqual([[1, 'Mon'], [1, 'Tue'], [2, 'Mon'], [2, 'Tue'], [2, 'Wed']]);
  });
  it('says it in a line, from the first night on file', () => {
    const five = (n: number, w: string) => week(n, bout(['A', 'B'], w), bout(['A', 'B'], w), bout(['A', 'B'], w));
    expect(recordWords(pairRecord([five(4, 'B'), five(5, 'A'), five(6, 'A')], 'A', 'B'), ['A', 'B'], name, date)).toBe('9 nights against each other since the week of 4: Tully 6, Flynn 3. Tully has won the last 6.');
    expect(recordWords(pairRecord([week(4, bout(['A', 'B'], 'B'), bout(['A', 'B'], null, 'draw'))], 'A', 'B'), ['A', 'B'], name, date)).toBe('2 nights against each other (the week of 4): Flynn 1, Tully none, one draw.');
    expect(recordWords(pairRecord([week(4, bout(['A', 'B'], 'A'))], 'A', 'B'), ['A', 'B'], name, date)).toBe('One night against each other (the week of 4): Tully won.');
    expect(recordWords(pairRecord([week(4, bout(['A', 'B'], null, 'draw'))], 'A', 'B'), ['A', 'B'], name, date)).toBe('One night against each other (the week of 4): a draw.');
    expect(recordWords(pairRecord([week(4, bout(['A', 'C'], 'A'))], 'A', 'B'), ['A', 'B'], name, date)).toBeNull();
  });
});

describe('the link to their file', () => {
  const brief = (...ms: ReturnType<typeof bout>[]) => recordBrief(pairRecord([week(4, ...ms)], 'A', 'B'), ['A', 'B'], name);
  it('gives the count and who took what, and says how the rest went', () => {
    expect(brief(bout(['A', 'B'], 'A'))).toBe('One night: Tully won');
    expect(brief(bout(['A', 'B'], 'B'), bout(['A', 'B'], 'B'), bout(['A', 'B'], 'A'))).toBe('3 nights: Flynn 2, Tully 1');
    expect(brief(bout(['A', 'B'], 'A'), bout(['A', 'B'], null, 'draw'))).toBe('2 nights: Tully 1, Flynn 0, 1 draw');
    expect(brief(bout(['A', 'B'], 'A'), bout(['A', 'B'], null, 'no_contest'), bout(['A', 'B'], null, 'no_contest'))).toBe('3 nights: Tully 1, Flynn 0, 2 no contests');
    expect(brief(bout(['A', 'B'], null, 'draw'), bout(['A', 'B'], null, 'no_contest'))).toBe('2 nights: Tully 0, Flynn 0, 2 with no winner');
  });
});

describe('a feud past its run', () => {
  it('goes stale the week after its tenth, unless a blowoff or a drop ends it on the same card', () => {
    expect([9, 10, 11].map((weeks) => goesStale({ weeks }, false, 10))).toEqual([false, true, true]);
    expect(goesStale({ weeks: 10 }, true, 10)).toBe(false);
    expect(goesStale(null, false, 10)).toBe(false);
  });
});

describe('the week as booked', () => {
  const nights = [{ card: 'loop', townId: 'T1' }, { card: 'loop', townId: 'T2' }, { card: 'big', townId: 'T1' }] as const;
  it('puts a road bout in every road town and Saturday\'s in its own, with a draw won by nobody', () => {
    expect(bookedWeek(nights, [{ card: 'big', winner: 'A', finish: 'draw', blowoff: false, featured: true }, { card: 'loop', winner: 'B', finish: 'dq', blowoff: false }], ['loop'])).toEqual({
      nights: [
        { townId: 'T1', winner: 'B', finish: 'dq', blowoff: false, featured: false },
        { townId: 'T2', winner: 'B', finish: 'dq', blowoff: false, featured: false },
        { townId: 'T1', winner: null, finish: 'draw', blowoff: false, featured: true },
      ],
      promoTowns: ['T1', 'T2'],
    });
  });
});

describe('week by week', () => {
  it('newest first: one line a week, with the nights that went another way', () => {
    const r = pairRecord([
      week(4, bout(['A', 'B'], 'A'), bout(['B', 'A'], 'A'), bout(['A', 'B'], 'A')),
      week(5, bout(['A', 'B'], 'B', 'dirty')),
      week(6, bout(['A', 'B'], 'B'), bout(['A', 'B'], 'B'), bout(['A', 'B'], 'B', 'dq'), bout(['A', 'B'], 'A', 'dirty')),
      week(7, bout(['A', 'B'], 'A', 'dq'), bout(['A', 'B'], 'A', 'dq'), bout(['A', 'B'], null, 'no_contest')),
      { week: 9, nights: [{ day: 'Sat', town: 'Port Quinlan', kind: 'big', matches: [bout(['A', 'B'], null, 'draw')] }] },
    ], 'A', 'B');
    expect(weekLines(r, name)).toEqual([
      { week: 9, id: 'm', text: 'A draw, on the big show' },
      { week: 7, id: 'm', text: 'Tully won by DQ on two nights, then a no contest' },
      { week: 6, id: 'm', text: 'Flynn won clean on two nights, then by DQ, then Tully won dirty' },
      { week: 5, id: 'm', text: 'Flynn won dirty' },
      { week: 4, id: 'm', text: 'Tully won clean on all three nights' },
    ]);
  });
});

describe('what each town last saw', () => {
  const rel = { townBeats: [beat('T1', 'A', 'escape', 2), beat('T2', 'B', 'clean', 1, 9), beat('T3', 'A', 'escape', 1, 2)] };
  it('puts the town that would see it again first, and counts this one', () => {
    const reads = townReads(rel, TOWNS, 11, at('A', 'dq'));
    expect(reads.map((r) => [r.town, r.last?.count ?? 0, r.times])).toEqual([['Port Quinlan', 2, 3], ['Millbrook', 1, 1], ['Fairview', 0, 1]]);
    expect(townLines(reads, name, date, true)).toEqual([
      { again: true, text: 'Port Quinlan last saw Tully escape, two visits running (the week of 10). This would be the third.' },
      { again: false, text: 'Millbrook last saw Flynn win clean (the week of 9). This would be new there.' },
      { again: false, text: 'Fairview remembers no main event or semi-main of theirs.' },
    ]);
  });
  it('groups towns that saw the same thing', () => {
    const all = { townBeats: TOWNS.map((t) => beat(t.id, 'A', 'clean', 1)) };
    expect(townLines(townReads(all, TOWNS, 11, at('A', 'clean')), name, date, true)).toEqual([{ again: true, text: 'Port Quinlan, Millbrook and Fairview last saw Tully win clean (the week of 10). This would be the second.' }]);
    expect(townLines(townReads(all, TOWNS, 11, at('A', 'dirty')), name, date, true)[0]!.text).toMatch(/This would be new there\.$/);
  });
  it('says nothing of tonight before there is a winner and a finish, and a draw is no repeat', () => {
    expect(townLines(townReads(rel, TOWNS, 11, OPEN), name, date, false)[0]).toEqual({ again: false, text: 'Port Quinlan last saw Tully escape, two visits running (the week of 10).' });
    expect(townReads(rel, TOWNS, 11, at('A', 'draw')).every((r) => r.times === 1)).toBe(true);
  });
  it('says beside a finish where it would be seen again', () => {
    const say = (finish: FinishType, winner = 'A') => againWords(townReads(rel, TOWNS, 11, at(winner, finish)));
    expect(say('dirty')).toBe('Same again in Port Quinlan');
    expect(say('dq')).toBe('Same again in Port Quinlan');
    expect(say('clean')).toBeNull();
    expect(say('draw')).toBeNull();
    expect(say('clean', 'B')).toBe('Same again in Millbrook');
    const all = { townBeats: TOWNS.map((t) => beat(t.id, 'A', 'clean', 1)) };
    expect(againWords(townReads(all, TOWNS, 11, at('A', 'clean')))).toBe('Same again in all 3 towns');
    expect(againWords(townReads({ townBeats: all.townBeats.slice(1) }, TOWNS, 11, at('A', 'clean')))).toBe('Same again in 2 of 3 towns');
    expect(againWords(townReads(all, TOWNS.slice(0, 1), 11, at('A', 'clean')))).toBe('Same again in Port Quinlan');
  });
});

describe('the week as the engine counts it', () => {
  const rel = { townBeats: [beat('T1', 'A', 'escape', 2), beat('T2', 'A', 'escape', 1)] };
  const count = (w: PairWeek) => weekRepeats(rel, w, 11);
  it('is the engine\'s own count of the repeats', () => {
    const w = at('A', 'dirty');
    expect(count(w)).toBe(townWeek(rel.townBeats, w.nights, [], 11).repeats);
    expect(count(w)).toBe(3);
  });
  it('an interview, a blowoff, an undercard match or no winner yet repeats nothing', () => {
    expect(count(at('A', 'dirty', {}, ['T1']))).toBe(1);
    expect(count(at('A', 'dirty', { blowoff: true }))).toBe(0);
    expect(count(at('A', 'dirty', { featured: false }))).toBe(0);
    expect(count(at(undefined, 'dirty'))).toBe(0);
    expect(townLines(townReads(rel, TOWNS, 11, at('A', 'dirty', {}, ['T1'])), name, date, true).map((l) => l.text)).toContain('Port Quinlan last saw Tully escape, two visits running (the week of 10). This week\'s interview there clears it.');
    // Cleared everywhere, it's said once, under the towns.
    const mixed = { townBeats: [beat('T1', 'A', 'escape', 2), beat('T2', 'B', 'clean', 1)] };
    expect(townLines(townReads(mixed, TOWNS, 11, at('A', 'dirty', {}, TOWNS.map((t) => t.id))), name, date, true).map((l) => l.text)).toEqual([
      'Port Quinlan last saw Tully escape, two visits running (the week of 10).', 'Millbrook last saw Flynn win clean (the week of 10).',
      'Fairview remembers no main event or semi-main of theirs.', 'This week\'s interview clears it in every town.']);
  });
  it('a town worked twice in the week keeps the last night, as the engine does', () => {
    const w: PairWeek = { nights: [...at('A', 'dirty').nights, { townId: 'T1', winner: 'A', finish: 'clean', blowoff: false, featured: true }], promoTowns: [] };
    expect(count(w)).toBe(1);
    expect(townReads(rel, TOWNS, 11, w).find((r) => r.town === 'Port Quinlan')!.times).toBe(1);
  });
});

describe('four different costs', () => {
  const none: WearFacts = { streak: 0, mult: 1.1, settled: null, stale: null, again: null };
  const say = (f: Partial<WearFacts>, figures = true) => wears({ ...none, ...f }, name, date, figures);
  it('a pair that is merely familiar gets no warning', () => expect(say({})).toEqual([]));
  it('the same match again on the road: a rating, one week off', () => {
    expect(say({ streak: 2, mult: 0.92 })).toEqual([{ kind: 'match', head: 'Same match again', brief: 'Met two weeks running · −8%', text: 'Met two weeks running · −8%. It comes off this match\'s rating. A week apart clears it, and a blowoff isn\'t marked down.' }]);
    expect(say({ streak: 1, mult: 0.96 }, false)[0]!.text).toBe('Met last week. It comes off this match\'s rating. A week apart clears it, and a blowoff isn\'t marked down.');
  });
  it('the same finish again in a town: heat, on the scale the player sees', () => {
    const reads = townReads({ townBeats: [beat('T1', 'A', 'escape', 2), beat('T2', 'A', 'escape', 1)] }, TOWNS, 11, at('A', 'dirty'));
    const [w] = say({ again: { reads, winner: 'A', finish: 'dirty', heat: 0.043 } });
    expect(w).toEqual({ kind: 'finish', head: 'Same finish again', brief: 'in 2 of 3 towns · −0.04 heat', text: 'Port Quinlan has seen Tully escape twice, and Millbrook once. Once more takes about 0.04 off the week\'s heat. A clean win, a different winner or a draw is new to them, and so is anything after an interview between the two on the card. A town forgets after 8 weeks.' });
    expect(say({ again: { reads, winner: 'A', finish: 'dirty', heat: 0.043 } }, false)[0]!.text).toMatch(/twice, and Millbrook once\. Once more cools the pair a little\./);
    expect(say({ again: { reads, winner: 'A', finish: 'dirty', heat: 0.002 } })[0]!.text).toMatch(/Once more takes less than 0\.01 off/);
    const clean = townReads({ townBeats: TOWNS.map((t) => beat(t.id, 'B', 'clean', 1)) }, TOWNS, 11, at('B', 'clean'));
    expect(say({ again: { reads: clean, winner: 'B', finish: 'clean', heat: 0.05 } })[0]!.text).toMatch(/^All 3 towns have seen Flynn win clean once\. .*A dirty win or DQ, a different winner or a draw is new to them/);
  });
  it('a settled feud: the box office, with the week it runs out', () => {
    expect(say({ settled: { week: 10, winner: 'A', loser: 'B', cost: 0.35, until: 10 + SETTLED_WEEKS } })).toEqual([{ kind: 'settled', head: 'Settled feud', brief: 'the crowd pays about 35% less', text: 'Tully beat Flynn clean in the blowoff (the week of 10). The crowd pays about 35% less to see it again, less each week, and nothing less from the week of 36. A turn, or a title change that makes one of them champion, clears it now.' }]);
    expect(say({ settled: { week: 10, winner: 'A', loser: 'B', cost: 0.35, until: 36 } }, false)[0]!.text).toMatch(/pays a good deal less to see it again/);
  });
  it('a tired feud: heat every week until it ends', () => {
    expect(say({ stale: { weeks: 12, run: 10, heat: 0.31 } })).toEqual([{ kind: 'feud', head: 'Tired feud', brief: '12 weeks old · −0.31 heat', text: 'It\'s 12 weeks old, and a feud holds its heat for 10. Every week more takes some off: about 0.31 this week, already in the forecast. Ending it is the only cure, and a blowoff still pays.' }]);
    // With no forecast to size it, and on Champion, the words alone.
    for (const [heat, figures] of [[0, true], [0.31, false]] as const) expect(say({ stale: { weeks: 12, run: 10, heat } }, figures)).toMatchObject([{ brief: '12 weeks old, which takes heat off every week', text: 'It\'s 12 weeks old, and a feud holds its heat for 10. Every week more takes some off. Ending it is the only cure, and a blowoff still pays.' }]);
  });
  it('a tired feud\'s loss is what the week takes, on the page\'s own scale', () => {
    const C = loadPinnedConstants();
    for (const e of [1.2, 2.5]) {
      const base = 1.4, after = heatValue(base, staleAndDecay(e, C.MAX_RUN + 1, true, 0, C)), before = heatValue(base, staleAndDecay(e, C.MAX_RUN, true, 0, C));
      expect(tiredHeat(base, after, C)).toBeCloseTo(before - after, 9);
      expect(tiredHeat(base, after, C)).toBeGreaterThan(0.1);
    }
  });
  it('says each in a few words for the strip, with the others named after the worst', () => {
    const reads = townReads({ townBeats: [beat('T1', 'A', 'escape', 1)] }, TOWNS, 11, at('A', 'dirty'));
    const all = say({ streak: 1, mult: 0.96, settled: { week: 5, winner: 'A', loser: 'B', cost: 0.4, until: 31 }, again: { reads, winner: 'A', finish: 'dirty', heat: 0.02 } });
    expect(all.map((w) => w.brief)).toEqual(['the crowd pays about 40% less', 'in Port Quinlan · −0.02 heat', 'Met last week · −4%']);
    expect(wearStrip(all)).toEqual({ head: 'Settled feud', text: 'the crowd pays about 40% less', also: 'Also: same finish again, same match again' });
    expect(wearStrip(all.slice(2))).toEqual({ head: 'Same match again', text: 'Met last week · −4%', also: null });
    expect(wearStrip([])).toBeNull();
    expect(say({ streak: 1, mult: 0.96, settled: { week: 5, winner: 'A', loser: 'B', cost: 0.4, until: 31 }, again: { reads, winner: 'A', finish: 'dirty', heat: 0.02 } }, false).map((w) => w.brief)).toEqual(['the crowd pays a good deal less', 'in Port Quinlan', 'Met last week']);
  });
  it('keeps them apart, the worst for tonight first', () => {
    const reads = townReads({ townBeats: [beat('T1', 'A', 'escape', 1)] }, TOWNS, 11, at('A', 'dirty'));
    expect(say({ streak: 1, mult: 0.96, stale: { weeks: 11, run: 10, heat: 0.3 }, settled: { week: 5, winner: 'A', loser: 'B', cost: 0.4, until: 31 }, again: { reads, winner: 'A', finish: 'dirty', heat: 0.02 } }).map((w) => w.kind)).toEqual(['settled', 'feud', 'finish', 'match']);
  });
});
