/**
 * The Vacant Belt's takeover letter from the books (I245): each Saturday as it ran, and a verdict the numbers bear out.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startVacantBelt } from '@payoff/engine';
import { slipNight, slipStory, slipVerdict, type SlipNight } from '../src/belt';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const night = (week: number, price: number, gate: number, attendance: number, capacity = 4000): SlipNight => ({ week, price, gate, attendance, capacity });

describe('the takeover letter tells the books', () => {
  it('names each Saturday: sold out, or the house against the hall', () => {
    expect(slipNight(night(4, 150, 497_850, 3319))).toBe('January\'s drew 3,319 of 4,000 at $1.50 for $4,979');
    expect(slipNight(night(8, 125, 500_000, 4000))).toBe('February\'s sold out at $1.25 for $5,000');
  });

  it('territory 39\'s shape: the cuts filled the hall by February, and by March it took less', () => {
    const slip = [night(4, 150, 497_850, 3319), night(8, 125, 500_000, 4000), night(12, 100, 400_000, 4000)];
    expect(slipVerdict(slip)).toBe('The office cut the price every month: that filled the hall by February, but by March the office was taking less money for it.');
    expect(slipStory(slip)).toMatch(/^The books: January's drew 3,319 of 4,000 at \$1\.50 for \$4,979; February's sold out at \$1\.25 for \$5,000; and March's sold out at \$1\.00 for \$4,000\. The office cut/);
  });

  it('never says the hall was full when it wasn\'t, or that the gate slid when it held', () => {
    const full = [night(4, 150, 600_000, 4000), night(8, 125, 500_000, 4000), night(12, 100, 400_000, 4000)];
    expect(slipVerdict(full)).toMatch(/the hall was full every time, but each cut took less money/);
    const thin = [night(4, 150, 450_000, 3000), night(8, 125, 400_000, 3200), night(12, 100, 350_000, 3500)];
    expect(slipVerdict(thin)).toBe('The office cut the price every month, and the gate fell anyway, from $4,500 to $3,500.');
    expect(slipVerdict(thin)).not.toMatch(/full|sold/);
    const held = [night(4, 150, 450_000, 3000), night(8, 125, 480_000, 3840), night(12, 125, 500_000, 4000)];
    expect(slipVerdict(held)).toBe('The office moved the price, and the gate held up: $5,000 in March.');
  });

  it('reads what the AI\'s Saturdays actually drew, for real territories', () => {
    for (const seed of [2, 39]) {
      const { world, scenario } = startVacantBelt(identity(seed), C, { economy: { version: 1 } });
      const slip = scenario.slip!;
      expect(slip.length).toBeGreaterThanOrEqual(2);
      for (const n of slip) {
        expect(n.capacity).toBeGreaterThan(0);
        expect(n.attendance).toBeLessThanOrEqual(n.capacity!);
        expect(slipStory(slip)).toContain(slipNight(n));
      }
      // The letter's hall is the home town's: an older save without capacities reads the same.
      expect(slip.every((n) => n.capacity === world.towns[0]!.capacity)).toBe(true);
      const sold = slip.filter((n) => n.attendance >= n.capacity!).length;
      if (sold < slip.length) expect(slipVerdict(slip)).not.toMatch(/full every time/);
    }
  });
});
