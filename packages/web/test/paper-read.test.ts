/** What the player has read in other careers (I534). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readElsewhere, rememberRead } from '../src/paper-read';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };

describe('stories read in other careers', () => {
  let box = store();
  beforeEach(() => { box = store(); vi.stubGlobal('localStorage', box); });

  it('counts the careers that ran a story, never the one being played', () => {
    rememberRead('one', 5); rememberRead('one', 5); rememberRead('one', 9); rememberRead('two', 5);
    expect([...readElsewhere('three')].sort()).toEqual([[5, 2], [9, 1]]);
    expect([...readElsewhere('one')]).toEqual([[5, 1]]);
    expect([...readElsewhere('two')].sort()).toEqual([[5, 1], [9, 1]]);
  });
  it('keeps the last eight careers, a reopened one among the newest', () => {
    for (let k = 1; k <= 8; k++) rememberRead(`c${k}`, k);
    rememberRead('c1', 50); rememberRead('c9', 9);
    const kept = readElsewhere('new');
    expect(kept.has(2)).toBe(false);
    for (const n of [1, 3, 8, 9, 50]) expect(kept.has(n)).toBe(true);
  });
  it('writes only when there is something new', () => {
    rememberRead('one', 5);
    const set = vi.spyOn(box, 'setItem');
    rememberRead('one', 5);
    expect(set).not.toHaveBeenCalled();
  });
  it('does without a browser memory, and reads nothing out of a damaged one', () => {
    for (const bad of ['{', 'null', '[]', '{"one":7}', '[["one",["x",3.5,-1]]]', '[["one"]]', '[3]']) {
      box.setItem('payoff-paper-read', bad);
      expect([...readElsewhere('two')], bad).toEqual([]);
      rememberRead('two', 4);
      expect([...readElsewhere('one')].filter(([n]) => n === 4), bad).toEqual([[4, 1]]);
    }
    vi.stubGlobal('localStorage', { getItem() { throw new Error('refused'); }, setItem() { throw new Error('refused'); } });
    expect(() => rememberRead('one', 5)).not.toThrow();
    expect([...readElsewhere('two')]).toEqual([]);
  });
});
