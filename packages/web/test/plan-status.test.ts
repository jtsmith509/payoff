import { describe, expect, it } from 'vitest';

import { planStatus } from '../src/plan-status';

describe('planStatus', () => {
  it("says the plan's name and its state", () => {
    expect(planStatus('Money', 'on', null)).toBe('Money · on track');
    expect(planStatus('Money', 'ahead', null)).toBe('Money · on track');
    expect(planStatus('A face', 'lost', null)).toBe('A face · out of reach');
  });
  it('adds the fix only when the plan is behind', () => {
    expect(planStatus('Money', 'behind', 'Charge $3.50 on his dates.')).toBe('Money · behind. Charge $3.50 on his dates.');
    expect(planStatus('Money', 'behind', null)).toBe('Money · behind');
    expect(planStatus('Money', 'on', 'Charge $3.50 on his dates.')).toBe('Money · on track');
  });
  it('is the name alone with no checkpoint', () => {
    expect(planStatus('Millbrook', null, null)).toBe('Millbrook');
  });
});
