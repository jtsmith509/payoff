/**
 * D137: potential and progress. The read is the true peak plus a persistent error that narrows as more of his work is
 * seen and with the booker's skill; it never reads below what he is now unless age has him declining; progress caps at
 * 100, and a veteran at or past his falling peak is "past his peak". Each difficulty shows it its own way.
 */
import { describe, expect, it } from 'vitest';
import { cardRankScore, letterBand, type WrestlerState } from '@payoff/engine';
import { matchesSeen, paceOf, potentialOf, potentialSigma, potentialSortKey, potentialText, progressWord, truePeak } from '../src/potential';

const g = (value: number, ceiling: number) => ({ value, floor: 0, ceiling });
const man = (value: number, ceiling: number, careerMatches = 200): Pick<WrestlerState, 'grades' | 'alignment' | 'careerMatches'> => ({
  alignment: 'face', careerMatches,
  grades: { physicality: g(value, ceiling), persona: g(value, ceiling), storytelling: g(value, ceiling), face: g(value, ceiling), heel: g(10, 20) },
});
const read = (over: Partial<Parameters<typeof potentialOf>[0]> = {}) => potentialOf({ seed: 7, id: 'C0001', truth: man(50, 70), own: 0, workEthic: 60, age: 25, skill: 50, ...over });

describe('the read', () => {
  it('is the card-rank score at the ceilings, with the active side', () => {
    expect(truePeak(man(50, 70))).toBe(70);
    expect(truePeak({ ...man(50, 70), alignment: 'heel' })).toBe((70 * 3 + 20) / 4);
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
    // what's heard of a long career elsewhere counts for at most 50 of his own
    expect(matchesSeen(0, 5000)).toBe(50);
    expect(potentialSigma(0, 50)).toBeGreaterThan(potentialSigma(100, 50));
  });
  it('never reads a peak below what he is now while he\'s young; progress caps at 100', () => {
    const done = read({ truth: man(70, 70) });
    expect(done.peak).toBeGreaterThanOrEqual(cardRankScore(man(70, 70)));
    expect(done.progress).toBeLessThanOrEqual(100);
    expect(done.past).toBe(false);
  });
  it('a veteran above his falling ceiling is past his peak, at 100', () => {
    const old = read({ truth: man(70, 60, 3000), age: 36, own: 400 });
    expect(old.past).toBe(true);
    expect(old.progress).toBe(100);
    expect(old.word).toBe('past his peak');
  });
});

describe('how it shows', () => {
  const p = read({ own: 40 });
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
  it('pace comes from Work Ethic, youth and experience still ahead', () => {
    expect(paceOf(90, 22, 50)).toBe('develops quickly');
    expect(paceOf(40, 29, 600)).toBe('develops steadily');
    expect(paceOf(15, 35, 3000)).toBe('slow learner');
  });
});
