import { describe, expect, it } from 'vitest';

import { planStatus, sentences, nextPayoff, afterMiss } from '../src/plan-status';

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

it('uses the updated calendar and rules out a visitor who leaves before the next show', () => {
  const date = (to: number, away = 0, last = 51) => afterMiss({
    week: 44, saturdays: [{ week: 46, townIndex: 1 }], relationships: [{ key: 'a|b', program: { weeks: 5 } }],
    wrestlers: { a: { attraction: { from: 41, to } }, b: { awayWeeksLeft: away } },
  } as unknown as import('@payoff/engine').World, 'a', 'b', last, String, { BLOWOFF_MIN_WEEKS: 4 });
  expect(date(49)).toContain('Nov. 15');
  expect(date(49, 2)).toContain('Nov. 22');
  expect(date(45)).toContain('tour');
  expect(date(49, 2, 46)).not.toContain('Nov. 22');
});
