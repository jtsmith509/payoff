/**
 * Ring styles that fit, on the page (D182 release 3): the booker's words for a pair whose styles fit, what the bout's
 * length gives it, and every scenario starts under the style rules for the ring when asked.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { fitLength, fitLine, fitOf, fitWords } from '../src/fit';
import { scenarioIds, scenarioDef } from '../src/scenarios';

const C = loadPinnedConstants();
const names: Record<string, string> = { A: 'Dolan', B: 'Sabre', C: 'Kite', D: 'Moss' };
const name = (id: string) => names[id] ?? id;

describe('a pair whose styles fit (fitOf, fitWords)', () => {
  it('a brawler gives a technician something to sell in the heat, whichever way round', () => {
    for (const [x, y] of [[{ id: 'A', style: 'brawler' as const }, { id: 'B', style: 'technical' as const }], [{ id: 'B', style: 'technical' as const }, { id: 'A', style: 'brawler' as const }]] as const) {
      const f = fitOf(x, y)!;
      expect(f.phase).toBe('heat');
      expect(fitWords(f, name)).toBe('Their styles fit: Dolan gives Sabre something to sell in the heat');
    }
  });
  it('a technician makes an aerial wrestler\'s comeback land', () => {
    const f = fitOf({ id: 'C', style: 'aerial' }, { id: 'B', style: 'technical' })!;
    expect(f.phase).toBe('comeback');
    expect(fitWords(f, name)).toBe('Their styles fit: Sabre should make Kite\'s comeback land');
  });
  it('power against speed makes the finish a moment', () => {
    const f = fitOf({ id: 'C', style: 'aerial' }, { id: 'D', style: 'power' })!;
    expect(f.phase).toBe('finish');
    expect(fitWords(f, name)).toBe('Their styles fit: Moss\'s power against Kite\'s speed should make the finish a moment');
  });
  it('no fit: the same style, a pair the table doesn\'t name, or a style the page doesn\'t know', () => {
    expect(fitOf({ id: 'A', style: 'brawler' }, { id: 'B', style: 'brawler' })).toBeNull();
    expect(fitOf({ id: 'A', style: 'brawler' }, { id: 'D', style: 'power' })).toBeNull();
    expect(fitOf({ id: 'A' }, { id: 'B', style: 'technical' })).toBeNull();
  });
});

describe('what the length gives it (fitLength)', () => {
  it('nothing at 6 minutes or less, part of it below 14, all of it from 14', () => {
    expect([4, 6, 7, 13, 14, 20].map((m) => fitLength(m).share)).toEqual(['none', 'none', 'part', 'part', 'full', 'full']);
  });
  it('the forecast\'s line carries no numbers but the minutes', () => {
    const f = fitOf({ id: 'A', style: 'brawler' }, { id: 'B', style: 'technical' })!;
    expect(fitLine(f, 6, name)).toBe('Their styles fit: Dolan gives Sabre something to sell in the heat; 6 minutes gives it no room.');
    expect(fitLine(f, 10, name)).toBe('Their styles fit: Dolan gives Sabre something to sell in the heat; it needs 14 minutes to land fully.');
    expect(fitLine(f, 18, name)).toBe('Their styles fit: Dolan gives Sabre something to sell in the heat; there\'s time for it.');
  });
});

describe('every scenario starts under the style rules for the ring when asked', () => {
  it.each(scenarioIds().filter((x) => x !== 'sandbox'))('%s', (id) => {
    const def = scenarioDef(id)!;
    const base = { economy: { version: 1 as const }, ...(def.defaultStyle ? { style: def.defaultStyle } : {}), premises: true, townMemory: true };
    const on = def.start(3, C, undefined, { ...base, styleFit: true });
    const off = def.start(3, C, undefined, base);
    expect(on.world.styleFit).toEqual({ version: 1 });
    expect(off.world.styleFit).toBeUndefined();
  });
});
