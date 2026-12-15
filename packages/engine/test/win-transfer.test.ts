import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { PREMISE_PAYOFF, SWEEP_TRANSFER, movePayoffLift, starPowerTransfer, winTransfer } from '../src';

const C = loadPinnedConstants();
const base = { sWinner: 30, sLoser: 50, finish: 'clean', kind: 'loop', falls: undefined, blowoff: false, paidOff: false } as const;

describe('winTransfer: what a win moves, as the week applies it', () => {
  const plain = starPowerTransfer(30, 50, 'clean', 'loop', C);
  it('is the bare transfer with no lift', () => {
    expect(winTransfer(base, C)).toBe(plain);
  });
  it('takes the sweep\'s extra on a 2-0', () => {
    expect(winTransfer({ ...base, falls: '2-0' }, C)).toBeCloseTo(plain * SWEEP_TRANSFER, 12);
    expect(winTransfer({ ...base, falls: '2-1' }, C)).toBe(plain);
  });
  it('takes the payoff and the move lifts only at a blowoff', () => {
    expect(winTransfer({ ...base, paidOff: true }, C)).toBe(plain);
    expect(winTransfer({ ...base, blowoff: true, paidOff: true }, C)).toBeCloseTo(plain * (1 + PREMISE_PAYOFF), 12);
    expect(winTransfer({ ...base, blowoff: true, moveWin: 0.5 }, C)).toBeCloseTo(plain * movePayoffLift(0.5), 12);
  });
});
