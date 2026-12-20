import { describe, expect, it } from 'vitest';
import { campaignLength, careerSaves, continueLine, keptName, tabStep } from '../src/front';
import { SANDBOX, SCENARIOS } from '../src/scenarios';

describe('the front end (BACKLOG 94 pass 1)', () => {
  it('says a campaign\'s length in weeks, or year after year', () => {
    expect(campaignLength(40, 52)).toBe('13 weeks');
    expect(campaignLength(1, 1)).toBe('1 week');
    expect(campaignLength(1, undefined)).toBe('Year after year');
  });
  it('every storyline has a last week, the sandbox none', () => {
    for (const s of SCENARIOS) {
      if (s.id === SANDBOX.id) expect(s.lastWeek).toBeUndefined();
      else expect(s.lastWeek).toBeGreaterThanOrEqual(s.firstWeek);
    }
  });
  it('names what Continue resumes', () => {
    expect(continueLine('Port Quinlan Wrestling', 'Week 40, 1952', false)).toBe('Port Quinlan Wrestling · Week 40, 1952');
    expect(continueLine('Port Quinlan Wrestling', 'Week 52, 1952', true)).toBe('Port Quinlan Wrestling · the final paper');
    expect(continueLine('Port Quinlan Wrestling', null, false)).toBe('Port Quinlan Wrestling');
  });
  it('lists this career\'s saves, newest first, slots only', () => {
    const s = [
      { id: 'a', kind: 'slot', savedAt: 10, game: 'g1' }, { id: 'b', kind: 'slot', savedAt: 30, game: 'g1' },
      { id: 'c', kind: 'backup', savedAt: 40, game: 'g1' }, { id: 'd', kind: 'slot', savedAt: 50, game: 'g2' },
      { id: 'e', kind: 'slot', savedAt: 60, game: null },
    ] as const;
    expect(careerSaves(s, 'g1')).toEqual(['b', 'a']);
    expect(careerSaves(s, null)).toEqual([]);
  });
  it('keeps a slot\'s name unless a new one was typed', () => {
    expect(keptName('Before the Classic', 'PQW — Week 40, 1952', 'PQW — Week 40, 1952')).toBe('Before the Classic');
    expect(keptName('Before the Classic', '  Opening week ', 'PQW — Week 40, 1952')).toBe('Opening week');
    expect(keptName('Before the Classic', '   ', 'PQW — Week 40, 1952')).toBe('Before the Classic');
  });
  it('moves between tabs, wrapping', () => {
    expect(tabStep('ArrowRight', 3, 4)).toBe(0);
    expect(tabStep('ArrowDown', 0, 4)).toBe(1);
    expect(tabStep('ArrowLeft', 0, 4)).toBe(3);
    expect(tabStep('ArrowUp', 1, 4)).toBe(0);
    expect(tabStep('Home', 2, 4)).toBe(0);
    expect(tabStep('End', 0, 4)).toBe(3);
    expect(tabStep('a', 0, 4)).toBeNull();
  });
});
