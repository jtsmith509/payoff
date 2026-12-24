/**
 * The Courier's lead after a called main event (BACKLOG 78): the call, the result, the forecast against the house, the
 * feud's heat, then one next decision.
 */
import { describe, expect, it } from 'vitest';
import type { FinishType } from '@payoff/engine';
import { canMoveUp, planDates, callLead, nextCall, type CallOutcome, type CallRecord } from '../src/call-lead';

const words = { finish: (f: FinishType) => ({ clean: 'clean', dirty: 'with a dirty finish', dq: 'by DQ', draw: 'to a draw' } as Record<string, string>)[f] ?? f };
const rec: CallRecord = { week: 2, which: 'loop', a: 'Condor', b: 'Tully', winner: 'Condor', finish: 'clean', crowd: { lo: 1900, hi: 2300 }, heatBefore: 1.2, level: 'easy' };
const out: CallOutcome = { winner: 'Condor', finish: 'clean', crowd: 2140, heatAfter: 1.6, ended: false };

describe('callLead', () => {
  it('sets the forecast against just its towns, and keeps the old line without a record of coverage', () => {
    const nights = [4000, 1732, 934, 633, 227].map((attendance, i) => ({
      town: i ? 'Road ' + i : 'Port Quinlan', townId: String(i), attendance,
    }));
    const outcome = { ...out, crowd: 1505.2, nights };
    const crowd = { lo: 575, hi: 700 };
    const current = { ...rec, crowd: { ...crowd, towns: ['1', '2', '3', '4'] } };
    expect(callLead(current, outcome, words)[1]).toBe('Forecast 575–700 a night in 4 towns. They drew 882 a night. Port Quinlan drew 4,000.');
    expect(callLead({ ...rec, crowd }, outcome, words)[1]).toBe('Forecast 575–700 a night; they drew 1,505.');
    expect(callLead({ ...current, level: 'hard' }, outcome, words).join(' ')).not.toMatch(/Port Quinlan|4,000/);
  });
  it('says the call, the result, the forecast against the house and the heat on Easy', () => {
    expect(callLead(rec, out, words)).toEqual([
      'You called Condor over Tully clean. Condor won.',
      'Forecast 1,900–2,300 a night; they drew 2,140.',
      'Their feud\'s heat went from 1.20 to 1.60.',
    ]);
  });
  it('says so when the result differs from the call', () => {
    expect(callLead(rec, { ...out, winner: 'Tully' }, words)[0]).toMatch(/Tully won instead\.$/);
  });
  it('uses words only on Hard', () => {
    const lines = callLead({ ...rec, crowd: null, level: 'hard' }, out, words);
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l).not.toMatch(/\d/);
    expect(lines.join(' ')).toMatch(/heated up|cooled|held/);
  });
  it('has no heat line without the heat going in', () => {
    expect(callLead({ ...rec, heatBefore: null }, out, words).some((l) => /heat/.test(l))).toBe(false);
  });
});

describe('nextCall', () => {
  const base = { a: 'Condor', b: 'Tully', winner: 'Condor', ended: false, ready: false, need: null };
  it('finds the winner a new opponent when the feud ended', () => {
    expect(nextCall({ ...base, ended: true, ready: true, need: 'a title match by week 50' })).toBe('Next week: find Condor a new opponent.');
  });
  it('names the headliner plan\'s next need', () => {
    expect(nextCall({ ...base, ready: true, need: 'a title match by week 50' })).toBe('Next week: a title match by week 50.');
  });
  it('offers the run-back or the end when the feud is ready', () => {
    expect(nextCall({ ...base, ready: true })).toBe('Next week: run Condor–Tully back or end it.');
  });
  it('keeps building otherwise', () => {
    expect(nextCall(base)).toBe('Next week: keep building Condor–Tully.');
  });
  it('says who has gone and who needs a new opponent, before anything else (I488)', () => {
    expect(nextCall({ ...base, gone: ['Tully'] })).toBe('Next week: Tully has gone. Find Condor a new opponent.');
    expect(nextCall({ ...base, gone: ['Condor'], ended: true })).toBe('Next week: Condor has gone. Find Tully a new opponent.');
    expect(nextCall({ ...base, gone: ['Condor'], ready: true, need: 'the blowoff at the Classic' })).toBe('Next week: Condor has gone. Find Tully a new opponent.');
    expect(nextCall({ ...base, gone: ['Condor', 'Tully'] })).toBe('Next week: Condor and Tully have gone. Find a new main event.');
  });
});

it('distinguishes a no contest from a draw and a changed finish from a matching winner', () => {
  expect(callLead(rec, { ...out, winner: null, finish: 'no_contest' }, words)[0]).toMatch(/no contest/i);
  expect(callLead(rec, { ...out, finish: 'dq' }, words)[0]).toMatch(/Condor won by DQ/);
});

it('never promotes a pairing that headlined or ended the feud on another night', () => {
  const pair = { a: 'Tully', b: 'Boyle' };
  expect(canMoveUp(pair, [], [])).toBe(true);
  expect(canMoveUp(pair, [{ a: 'Boyle', b: 'Tully' }], [])).toBe(false);
  expect(canMoveUp(pair, [], [pair])).toBe(false);
});

it('dates both attempts at a season plan', () => {
  expect(planDates({ made: 41, result: { week: 43, met: false } }, String)).toBe('Made Week 41 · Dropped Week 43');
  expect(planDates({ made: 46, result: { week: 51, met: true } }, String)).toBe('Made Week 46 · Kept Week 51');
});

it('gives a single Saturday house its day and keeps the average for the road', () => {
  const big = { ...rec, which: 'big' as const, crowd: null };
  expect(callLead(big, { ...out, crowd: 4000 }, words)[1]).toBe('They drew 4,000 on Saturday.');
  expect(callLead({ ...rec, crowd: null }, out, words)[1]).toBe('They drew 2,140 a night.');
});
