/**
 * The falls slip's rules (The Regulars, Task 2): who took each fall, in order, and the standing line after each mark,
 * read from the result only.
 */
import { describe, expect, it } from 'vitest';
import { fallOrder, isFallsBout, slipStanding } from '../src/fall-slip';
import type { MatchLine } from '../src/report';

const A = 'Earl Radford', B = 'The Weasel', idA = 'w-earl', idB = 'w-weasel';
const line = (o: Partial<MatchLine>): MatchLine => ({
  slot: 'main', a: A, b: B, winner: A, finish: 'clean', minutes: 20, blowoff: false, critic: null, official: null, broken: false,
  ids: [idA, idB], ...o,
});

describe('fallOrder', () => {
  it('2-0, won by a: a took both falls', () => {
    expect(fallOrder(line({ stip: 'falls', falls: '2-0', firstFall: A }))).toEqual([idA, idA]);
  });
  it('2-1, a wins after b took the first fall', () => {
    expect(fallOrder(line({ stip: 'falls', falls: '2-1', firstFall: B }))).toEqual([idB, idA, idA]);
  });
  it('2-1, a wins and took the first fall', () => {
    expect(fallOrder(line({ stip: 'falls', falls: '2-1', firstFall: A }))).toEqual([idA, idB, idA]);
  });
  it('1-1 draw, first fall to b', () => {
    expect(fallOrder(line({ stip: 'falls', falls: '1-1', firstFall: B, winner: null }))).toEqual([idB, idA]);
  });
  it('is null without the first fall', () => {
    expect(fallOrder(line({ stip: 'falls', falls: '2-1' }))).toBeNull();
  });
  it('is null for a plain bout, which is not a falls bout', () => {
    expect(fallOrder(line({}))).toBeNull();
    expect(isFallsBout(line({}))).toBe(false);
    expect(isFallsBout(line({ stip: 'falls' }))).toBe(true);
    expect(isFallsBout(line({ falls: '2-0' }))).toBe(true);
  });
});

describe('slipStanding', () => {
  const m21 = line({ stip: 'falls', falls: '2-1', firstFall: B });
  const o21 = fallOrder(m21);
  it('reads the standing after each fall of a 2-1', () => {
    expect([0, 1, 2, 3].map((n) => slipStanding(o21, m21, n))).toEqual([
      'No falls yet', 'The Weasel leads', 'One fall apiece', 'Earl Radford wins, two falls to one',
    ]);
  });
  it('two straight falls', () => {
    const m = line({ stip: 'falls', falls: '2-0', firstFall: A });
    expect(slipStanding(fallOrder(m), m, 2)).toBe('Earl Radford wins, two straight falls');
  });
  it('time with one fall apiece', () => {
    const m = line({ stip: 'falls', falls: '1-1', firstFall: B, winner: null });
    expect(slipStanding(fallOrder(m), m, 2)).toBe('Time: one fall apiece');
  });
  it('gives the final line from the score alone when the order is unknown', () => {
    const m = line({ stip: 'falls', falls: '2-1' });
    expect(slipStanding(null, m, 0)).toBe('Earl Radford wins, two falls to one');
  });
  it('never says his or her', () => {
    const outs: string[] = [];
    for (const falls of ['2-1', '2-0', '1-1'] as const) for (const first of [A, B]) {
      const m = line({ stip: 'falls', falls, firstFall: first, winner: falls === '1-1' ? null : A });
      for (let n = 0; n <= 3; n++) { outs.push(slipStanding(fallOrder(m), m, n)); outs.push(slipStanding(null, m, n)); }
    }
    for (const s of outs) expect(s).not.toMatch(/\b(his|her)\b/i);
  });
});
