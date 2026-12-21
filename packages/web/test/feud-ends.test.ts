/**
 * How a feud's end reads on the page under the feud rules (D209, final review): a week apart doesn't end it, so a script
 * isn't missed for one; the engine's endings (lapsed, dropped, faded, left) settle scripts and plans and reach the
 * week's result line, its report and a save.
 */
import { describe, expect, it } from 'vitest';
import { feudEndOf, settlePlans, settleScripts, type FeudScript, type Plan, type PlanContext } from '../src/plans';
import { feudEndLine } from '../src/results-copy';

const ctx: PlanContext = { name: (id) => id.toUpperCase(), canBlowoff: () => true };
const on = () => true;
const script = (o: Partial<FeudScript> = {}): FeudScript =>
  ({ id: 'bh', who: ['b', 'h'], start: 44, end: 48, beats: { 44: { winner: 'h', finish: 'dirty' }, 46: { winner: 'b', finish: 'clean' }, 48: { winner: 'h', finish: 'clean' } }, ...o });

describe('a script under the feud rules', () => {
  it('a week the pair is apart leaves the script running', () => {
    expect(settleScripts([script()], 45, [], [], on, ctx, true)[0]).toEqual(script());
  });
  it('without the rules a week apart still misses it, as before', () => {
    expect(settleScripts([script()], 45, [], [], on, ctx)[0]).toMatchObject({ state: 'missed' });
  });
  it('a feud the engine ended misses the script, saying how', () => {
    expect(settleScripts([script()], 45, [], [{ a: 'b', b: 'h', how: 'lapsed' }], on, ctx, true)[0])
      .toMatchObject({ state: 'missed', settled: { week: 45, why: 'B vs H ended: they went 3 weeks without a match.' } });
    expect(settleScripts([script()], 45, [], [{ a: 'h', b: 'b', how: 'dropped' }], on, ctx, true)[0])
      .toMatchObject({ state: 'missed', settled: { why: 'B vs H ended: it was dropped.' } });
    expect(settleScripts([script()], 45, [], [{ a: 'b', b: 'h', how: 'faded' }], on, ctx, true)[0])
      .toMatchObject({ state: 'missed', settled: { why: 'B vs H ended: the heat ran out.' } });
  });
});

describe('a plan whose feud the engine ended', () => {
  const plan = (kind: Plan['kind']): Plan => ({ id: `${kind}-bh`, kind, who: ['b', 'h'], until: 48, made: 40 });
  it('a keep plan fails early, saying how', () => {
    expect(settlePlans([plan('keep')], 45, [], [{ a: 'b', b: 'h', how: 'lapsed' }], on, ctx).settled[0]!.result)
      .toEqual({ week: 45, met: false, why: 'B vs H ended early: they went 3 weeks without a match.' });
  });
  it('an end plan fails when it ended without a blowoff', () => {
    expect(settlePlans([plan('end')], 48, [], [{ a: 'b', b: 'h', how: 'dropped' }], on, ctx).settled[0]!.result)
      .toEqual({ week: 48, met: false, why: 'B vs H ended because it was dropped, not with a blowoff.' });
  });
});

describe("the engine's endings", () => {
  it('reads each ending from its event', () => {
    expect(feudEndOf({ type: 'blowoff', payload: {} })).toBe('blowoff');
    for (const reason of ['apart', 'lapsed', 'dropped', 'faded', 'left'] as const) expect(feudEndOf({ type: 'program_end', payload: { reason } })).toBe(reason);
    expect(feudEndOf({ type: 'program_end', payload: { reason: 'blowoff' } })).toBeNull();
    expect(feudEndOf({ type: 'match_result', payload: {} })).toBeNull();
  });
  it("the week's line says how each ended", () => {
    expect(feudEndLine([{ a: 'Conley', b: 'Novak', how: 'blowoff' }, { a: 'Wilder', b: 'Wade', how: 'lapsed' }, { a: 'Ross', b: 'Kane', how: 'dropped' }]))
      .toBe('Conley and Novak settled their feud. Wilder and Wade went 3 weeks without a match. The office dropped the feud between Ross and Kane.');
    expect(feudEndLine([{ a: 'A', b: 'B', how: 'faded' }, { a: 'C', b: 'D', how: 'faded' }])).toBe('The heat ran out between A and B. The heat ran out between C and D.');
    expect(feudEndLine([{ a: 'A', b: 'B', how: 'left' }])).toBe('A and B ended their feud when one of them left the roster.');
  });
});

describe('Premise Feuds board: every end but a blowoff reads as ended early (D209)', () => {
  it('names a lapsed, dropped, faded or left end as ended before its blowoff', async () => {
    const { premiseFeudNote } = await import('../src/records');
    const base = { week: 9, a: 'A', b: 'B', kind: 'grudge' as never, paidOff: null };
    for (const how of ['apart', 'lapsed', 'dropped', 'faded', 'left'] as const) expect(premiseFeudNote({ ...base, how })).toBe('ended before its blowoff');
    expect(premiseFeudNote({ ...base, how: 'blowoff', paidOff: true })).toBe('paid off as the crowd wanted');
    expect(premiseFeudNote({ ...base, how: 'blowoff', paidOff: false })).toBe('blown off, but not the payoff the crowd wanted');
    expect(premiseFeudNote({ ...base, how: 'blowoff' })).toBe('blown off');
  });
});
