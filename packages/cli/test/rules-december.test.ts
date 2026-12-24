import { describe, expect, it } from 'vitest';
import { harnessPromoEnds, pageRules, setHarnessDecember } from '../src/rules';

describe('the December rules’ switch (I489)', () => {
  it('asked for, brings a new game’s other rules with it; off, only the December rules go', () => {
    expect(pageRules()).toEqual({});
    setHarnessDecember(true);
    const on = pageRules();
    expect(on).toMatchObject({ halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, decemberRules: 'feud-v1' });
    expect(on.moves).toBeUndefined();
    expect(harnessPromoEnds()).toBe('on');
    setHarnessDecember(false);
    const { decemberRules: _, ...rest } = on;
    expect(pageRules()).toEqual(rest);
  });
});
