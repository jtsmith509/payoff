/**
 * D137, with Codex's R11 changes: potential and progress. The read is the true peak (better side) plus a persistent
 * error that narrows as more of his work is seen and with the booker's skill. Progress sets it against the headline the
 * office shows, never his true current score. It never reads below that headline while he's young, and caps at 100.
 * From 32 he's "near his peak" when the read overlaps his headline, and "past his peak" only above its top. Each
 * difficulty shows it its own way, and pace says what development to expect from here.
 */
import { describe, expect, it } from 'vitest';
import { letterBand, type WrestlerState } from '@payoff/engine';
import { estimatedHeadline, filePotential, letterScores, matchesSeen, paceOf, potentialOf, potentialSigma, potentialSortKey, potentialText, progressWord, truePeak } from '../src/potential';

describe('the scores a letter covers, for Jobber (I471)', () => {
  it('gives every whole score one letter, and the letter the page already shows for it', () => {
    expect([0, 50, 72, 75, 80, 100].map((v) => [letterBand(v), letterScores(v)])).toEqual([['F-', '0–6'], ['C', '47–53'], ['B', '67–73'], ['B+', '74–79'], ['A-', '80–86'], ['A+', '94–100']]);
    let next = 0;
    for (const s of new Set(Array.from({ length: 101 }, (_, v) => letterScores(v)))) { const [a, b] = s.split('–').map(Number); expect(a).toBe(next); next = b! + 1; }
    expect(next).toBe(101);
  });
});

const g = (value: number, ceiling: number) => ({ value, floor: 0, ceiling });
const man = (ceiling: number, careerMatches = 200, sides: [number, number] = [ceiling, 20]): Pick<WrestlerState, 'grades' | 'careerMatches'> => ({
  careerMatches,
  grades: { physicality: g(0, ceiling), persona: g(0, ceiling), storytelling: g(0, ceiling), face: g(0, sides[0]), heel: g(0, sides[1]) },
});
const read = (over: Partial<Parameters<typeof potentialOf>[0]> = {}) => potentialOf({ seed: 7, id: 'C0001', truth: man(70), current: 50, own: 0, workEthic: 60, age: 25, skill: 50, ...over });

describe('the read', () => {
  it('is the headline at the ceilings, with his better side', () => {
    expect(truePeak(man(70))).toBe(70);
    expect(truePeak(man(70, 200, [20, 80]))).toBe((70 * 3 + 80) / 4);
  });
  it('sets progress against the headline the office shows, with the better side it reads', () => {
    expect(estimatedHeadline({ physicality: 40, storytelling: 50, persona: 60 }, { face: 30, heel: 70 })).toBe(55);
    expect(estimatedHeadline({ physicality: 40, storytelling: 50, persona: 60 }, null)).toBe(50);
    expect(read({ current: 60 }).progress).toBeGreaterThan(read({ current: 50 }).progress);
  });
  it('is the same every time for the same run and man, and differs between men', () => {
    expect(read()).toEqual(read());
    expect(read({ id: 'C0002' }).peak).not.toBe(read().peak);
  });
  it('narrows as more of his work is seen, and with a sharper booker', () => {
    const wide = read(), narrow = read({ own: 300 }), sharp = read({ skill: 95 });
    expect(narrow.high - narrow.low).toBeLessThan(wide.high - wide.low);
    expect(sharp.high - sharp.low).toBeLessThan(wide.high - wide.low);
    expect(Math.abs(narrow.peak - 70)).toBeLessThanOrEqual(Math.abs(wide.peak - 70) + 1e-9);
    expect(matchesSeen(0, 5000)).toBe(50); // what's heard of a long career elsewhere counts for at most 50 of his own
    expect(potentialSigma(0, 50)).toBeGreaterThan(potentialSigma(100, 50));
  });
  it('never reads a peak below the headline shown while he\'s young; progress caps at 100', () => {
    const done = read({ truth: man(50), current: 70 });
    expect(done.peak).toBeGreaterThanOrEqual(70);
    expect(done.progress).toBeLessThanOrEqual(100);
    expect(done.past || done.near).toBe(false);
  });
});

describe('a veteran from 32', () => {
  it('above the top of the range is past his peak, at 100', () => {
    const old = read({ truth: man(55, 3000), current: 75, age: 36, own: 400 });
    expect(old).toMatchObject({ past: true, near: false, word: 'past his peak', progress: 100 });
  });
  it('inside the range is only near his peak, as the office reads it', () => {
    const p = read({ truth: man(60, 3000), age: 34, own: 0 });
    const inside = read({ truth: man(60, 3000), age: 34, own: 0, current: (p.low + p.high) / 2 });
    expect(inside).toMatchObject({ past: false, near: true, word: 'near his peak' });
    expect(potentialText(inside, 'standard').progress).toBe('near his peak');
  });
});

describe('how it shows', () => {
  const p = read({ own: 40 });
  it('keeps progress on its own scale in detail and gives each difficulty only its read', () => {
    const x = { ...p, peak: 62, low: 56, high: 70, progress: 89, progressLow: 82, progressHigh: 98, pace: 'little development ahead', word: 'nearly there' } as const;
    expect(filePotential(x, 'easy')).toEqual({ line: 'Potential B− · Little room to improve.', detail: 'Progress 89 of 100.' });
    expect(filePotential(x, 'standard')).toEqual({ line: 'Potential C+ to B · Little room to improve.', detail: 'Progress 82–98 of 100.' });
    expect(filePotential(x, 'hard').detail).toBe('Progress · Nearly there.');
    expect(filePotential({ ...x, word: 'developing', pace: 'should improve quickly' }, 'hard')).toEqual({ line: 'Potential B− · Should improve quickly.', detail: 'Progress · Developing.' });
  });
  it('Easy: the likeliest grade and progress', () => {
    expect(potentialText(p, 'easy')).toEqual({ grade: letterBand(p.peak), progress: String(Math.round(p.progress)) });
  });
  it('Normal: a grade range and a progress range', () => {
    const t = potentialText(p, 'standard');
    expect(t.grade).toMatch(/^[A-F][+-]?( to [A-F][+-]?)?$/);
    expect(t.progress).toMatch(/^\d+(–\d+)?$/);
  });
  it('Hard: the letter, and progress in words; sorting follows what\'s shown', () => {
    expect(potentialText(p, 'hard')).toEqual({ grade: letterBand(p.peak), progress: p.word });
    expect(['raw', 'developing', 'nearly there', 'at his peak']).toContain(progressWord(p.progress));
    const q = read({ id: 'C0009', own: 40 });
    if (letterBand(p.peak) === letterBand(q.peak)) expect(potentialSortKey(p, 'hard', 'grade')).toBe(potentialSortKey(q, 'hard', 'grade'));
  });
  it('pace is the development to expect from here', () => {
    expect(paceOf(90, 22, 50)).toBe('should improve quickly');
    expect(paceOf(40, 29, 600)).toBe('should improve steadily');
    expect(paceOf(15, 35, 3000)).toBe('little development ahead');
  });
});
