/**
 * Building to December [overrides O98, O100] (Codex 0.7.0 review): carry real feuds through weeks 43–51 with the
 * greedy booker, including MAX_RUN, the latest November start and a headliner drop; and stamina-aware lengths.
 */
import { describe, expect, it } from 'vitest';
import { calendarWeek, greedyBooker, renormalize, syntheticBookerView, weeksToTentpole, type WeekCards } from '../src';
import { C } from './fixtures/territory';

const ZEROS = { normal: () => 0, nextFloat: () => 0.5, nextUint32: () => 0 };
type Roster = Parameters<typeof syntheticBookerView>[0]['roster'];
const eight: Roster = [
  ['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
];
/** Book week `week` with feuds given as [a index, b index, start week, estimated heat]. */
const book = (week: number, feuds: Array<[number, number, number, number]>, roster: Roster = eight, c = C): WeekCards =>
  greedyBooker(syntheticBookerView({ week, roster, programs: feuds.map(([a, b, start, heat]) => [a, b, week - start, heat] as [number, number, number, number]) }), c, ZEROS);
/** The slot's ladder (LENGTH_RULE 0), where the planned lengths and the stamina cap (O100) are separate rules. */
const LADDER = { ...C, LENGTH_RULE: 0 };
const matchOf = (card: { matches: readonly { wrestlers: readonly string[]; blowoff?: boolean; finish: string; minutes: number }[] }, x: string, y: string) =>
  card.matches.find((m) => m.wrestlers.includes(x) && m.wrestlers.includes(y));

describe('the calendar the build relies on', () => {
  it('October and November big shows are weeks 43 and 47; the tentpole is week 51', () => {
    expect([43, 47, 51].map((w) => [calendarWeek(w).month, calendarWeek(w).isBigShowWeek, calendarWeek(w).isTentpole])).toEqual([[10, true, false], [11, true, false], [12, true, true]]);
    expect([43, 47, 51, 52].map(weeksToTentpole)).toEqual([8, 4, 0, 51]);
  });
});

describe('a saved feud reaches December and blows off there', () => {
  // W10–W11 started week 43: due a blowoff at November's big show (4 weeks), and 8 weeks old at the tentpole.
  const feud: [number, number, number, number] = [0, 1, 43, 1.6];
  it('November saves it, keeps its promo, books it every loop week, and the tentpole blows it off', () => {
    for (let week = 44; week <= 51; week++) {
      const wc = book(week, [feud]);
      const loop = matchOf(wc.loop, 'W10', 'W11');
      expect(loop, `week ${week}: booked on the loop`).toBeDefined();
      if (week === 47) {
        expect(matchOf(wc.big!, 'W10', 'W11')!.blowoff).toBeUndefined();
        expect(matchOf(wc.big!, 'W10', 'W11')!.finish).not.toBe('clean');
        expect((wc.loop.segments ?? []).some((s) => s.wrestlerId === 'W10' || s.wrestlerId === 'W11')).toBe(true);
      }
      if (week === 51) expect(matchOf(wc.big!, 'W10', 'W11')).toMatchObject({ blowoff: true, finish: 'clean' });
    }
  });

  it('a feud at MAX_RUN on November\'s big show can\'t reach December fresh, so it blows off then', () => {
    const wc = book(47, [[0, 1, 37, 1.6]]); // ten weeks old
    expect(matchOf(wc.big!, 'W10', 'W11')).toMatchObject({ blowoff: true });
  });

  it('the latest start that still blows off in December is week 47; a week-48 start is too young', () => {
    expect(matchOf(book(51, [[0, 1, 47, 1.6]]).big!, 'W10', 'W11')).toMatchObject({ blowoff: true });
    expect(matchOf(book(51, [[0, 1, 48, 1.6]]).big!, 'W10', 'W11')?.blowoff).toBeUndefined();
  });

  it('only two feuds are saved; the third due blows off on schedule', () => {
    const wc = book(47, [[0, 1, 43, 1.7], [2, 3, 43, 1.6], [4, 5, 43, 1.5]]);
    expect(wc.big!.matches.filter((m) => m.blowoff).map((m) => [...m.wrestlers].sort().join('+'))).toEqual(['W14+W15']);
  });
});

describe('the tentpole card', () => {
  it('splits focus, production and hype 50/50 between the main and the semi; every resource sums to 1', () => {
    const wc = book(51, [[0, 1, 43, 1.6]]);
    const alloc = wc.big!.allocation!;
    for (const r of ['focus', 'production', 'hype'] as const) expect(alloc.reduce((a, s) => a + s[r], 0)).toBeCloseTo(1, 12);
    expect(alloc.slice(-2).map((s) => s.focus)).toEqual([0.5, 0.5]);
  });

  it('if a headliner drops out and his match goes, the survivor gets everything', () => {
    const alloc = book(51, [[0, 1, 43, 1.6]]).big!.allocation!;
    const tonight = renormalize(alloc.slice(0, -1)); // the main event is dropped
    expect(tonight.at(-1)).toEqual({ focus: 1, production: 1, hype: 1 });
    for (const r of ['focus', 'production', 'hype'] as const) expect(tonight.reduce((a, s) => a + s[r], 0)).toBeCloseTo(1, 12);
  });
});

describe('lengths within stamina [override O100]', () => {
  it('a main-event blowoff is never booked past the pair\'s estimated stamina', () => {
    // A low-Physicality roster: estimated grade 40 → stamina 10 + 25 × 0.4 = 20 minutes. The planned 28 is cut to 20.
    const weak: Roster = eight.map(([al, sp, db]) => [al, sp, db, 40]);
    const wc = book(51, [[0, 1, 43, 1.6]], weak, LADDER);
    for (const m of [...wc.loop.matches, ...wc.big!.matches]) expect(m.minutes).toBeLessThanOrEqual(20);
    expect(matchOf(wc.big!, 'W10', 'W11')!.minutes).toBe(20);
  });

  it('a fit pair keeps the planned length', () => {
    const fit: Roster = eight.map(([al, sp, db]) => [al, sp, db, 90]); // stamina 32.5
    expect(matchOf(book(51, [[0, 1, 43, 1.6]], fit, LADDER).big!, 'W10', 'W11')!.minutes).toBe(28);
  });

  it('on the pair\'s range (the default), the blowoff stays within the range\'s stamina top and the fit pair goes longer', () => {
    const weak: Roster = eight.map(([al, sp, db]) => [al, sp, db, 40]);
    const fit: Roster = eight.map(([al, sp, db]) => [al, sp, db, 90]);
    for (const m of [...book(51, [[0, 1, 43, 1.6]], weak).loop.matches, ...book(51, [[0, 1, 43, 1.6]], weak).big!.matches]) expect(m.minutes).toBeLessThanOrEqual(20);
    expect(matchOf(book(51, [[0, 1, 43, 1.6]], fit).big!, 'W10', 'W11')!.minutes).toBeGreaterThan(matchOf(book(51, [[0, 1, 43, 1.6]], weak).big!, 'W10', 'W11')!.minutes);
  });
});
