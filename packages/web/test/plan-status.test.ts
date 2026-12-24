import { describe, expect, it } from 'vitest';

import { planStatus, sentences, nextPayoff } from '../src/plan-status';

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

describe('sentences', () => {
  it('closes each joined part with one full stop, never two', () => {
    expect(sentences('A face · behind', 'Lefty Yates: 0.31 in his third best town.', 'Keep him on the air every week.')).toBe('A face · behind. Lefty Yates: 0.31 in his third best town. Keep him on the air every week.');
    expect(sentences('Money · on track', null, undefined)).toBe('Money · on track');
    expect(sentences('On the deal you took: A face · on track', 'Bar is 22.5!')).toBe('On the deal you took: A face · on track. Bar is 22.5!');
  });
});

it('names the first reachable Saturday after a slip and makes no promise without a date', () => {
  const seen = new Set<string>();
  for (let week = 1; week <= 9; week++) {
    const line = nextPayoff('Radford', 'Logan', week, 12, [8, 12, 17, 22], String)!;
    expect(line).toContain('Radford');
    expect(line).toContain('Logan');
    expect(line).toContain('17');
    expect(seen.has(line)).toBe(false);
    seen.add(line);
  }
  expect(nextPayoff('Radford', 'Logan', 9, 12, [8, 12], String)).toBeNull();
});
