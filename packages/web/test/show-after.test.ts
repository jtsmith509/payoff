/** When the match show opens after Run, and what follows it (the match-show plan, Task 6). */
import { describe, expect, it } from 'vitest';
import { nextAfterShow, showDue } from '../src/show-after';

describe('showDue', () => {
  const due = { resultsDue: 12, week: 12, bigNight: true, motion: true, testOff: false };
  it('opens on the run week of a big night with motion on', () => {
    expect(showDue(due)).toBe(true);
  });
  it('stays shut when any one condition fails', () => {
    expect(showDue({ ...due, resultsDue: undefined })).toBe(false);
    expect(showDue({ ...due, resultsDue: 11 })).toBe(false);
    expect(showDue({ ...due, bigNight: false })).toBe(false);
    expect(showDue({ ...due, motion: false })).toBe(false);
    expect(showDue({ ...due, testOff: true })).toBe(false);
  });
  it('is true for exactly one of every combination', () => {
    let yes = 0;
    for (const resultsDue of [undefined, 11, 12]) for (const bigNight of [false, true]) for (const motion of [false, true]) for (const testOff of [false, true]) {
      if (showDue({ resultsDue, week: 12, bigNight, motion, testOff })) yes++;
    }
    expect(yes).toBe(1);
  });
});

describe('nextAfterShow', () => {
  it('opens the Show File only when it would open today: auto-open on and a bill', () => {
    expect(nextAfterShow({ autoOff: false, hasBill: true })).toBe('show-file');
  });
  it('goes straight to the results otherwise', () => {
    expect(nextAfterShow({ autoOff: true, hasBill: true })).toBe('results');
    expect(nextAfterShow({ autoOff: false, hasBill: false })).toBe('results');
    expect(nextAfterShow({ autoOff: true, hasBill: false })).toBe('results');
  });
});
