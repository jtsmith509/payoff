/**
 * The feuds harness (D209): a new game's year played with the feud rules and without them, counting the feuds the rules
 * start (declared and grown), the programs today's rule starts, the blowoffs and the heat they paid; and the growth line's
 * matches-to-grow for a median pair at 3★.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { feudsRun, matchesToGrow } from '../src/feuds-harness';

const C = loadPinnedConstants();

describe('the feuds harness', () => {
  const on = feudsRun(2, 'on', C, undefined, 12);
  const off = feudsRun(2, 'off', C, undefined, 12);
  it('counts the feuds the rules start, declared or grown', () => {
    expect(on.starts).toBe(on.declared + on.grown);
    expect(on.declared).toBeGreaterThan(0);
    expect(on.runningPerWeek).toBeGreaterThan(0);
    expect(on.heatAtBlowoff).toBeGreaterThanOrEqual(0);
  });
  it('counts program starts under the old rule', () => {
    expect(off.declared + off.grown).toBe(0);
    expect(off.starts).toBeGreaterThan(0);
    expect(off.realStarts).toBeLessThanOrEqual(off.starts);
    expect(off.bookerStarts).toBeGreaterThan(0);
    expect(off.bookerStarts).toBeLessThan(off.starts);
  });
  it('grows no feud with the growth line out of reach', () => {
    expect(feudsRun(2, 'on', C, 99, 12).grown).toBe(0);
  });
  it('plays a run the same way every time', () => {
    expect(feudsRun(2, 'on', C, undefined, 12)).toEqual(on);
  });
  it("books a legal week when a feud's partner is out (week 14) and when he drops one feud to start another (week 26)", () => {
    expect(() => feudsRun(3, 'on', C, 1.2, 27)).not.toThrow();
  });
  it('takes more matches to grow over a higher line', () => {
    expect(matchesToGrow(2.2, C)).toBeGreaterThan(matchesToGrow(1.4, C));
  });
});
