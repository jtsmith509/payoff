/**
 * The Three Saturdays report's heading names the bars its runs were judged on (the 0.53.0 review): under `--halls on`
 * the hall rules' $4,500 and Millbrook's 2,200, not the old $2,000 and 2,100. Its own file: the rules switch is module state.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { renderSaturdaysReport } from '../src/saturdays-harness';
import { setHarnessAdmission } from '../src/rules';

const C = loadPinnedConstants();

describe('the Three Saturdays report heading', () => {
  it('prints the bars as built without a rules switch, and a new game\'s bars (no moves) under --admission on', () => {
    const plain = renderSaturdaysReport([], [1], C);
    expect(plain).toMatch(/The shipped bars: money \$2,000 .*Millbrook's final house 2,100\./);
    setHarnessAdmission(true);
    const now = renderSaturdaysReport([], [1], C);
    expect(now).toMatch(/The shipped bars \(the hall and admission rules' bars, without moves\): money \$4,500 .*Millbrook's final house 2,350\./);
  });
});
