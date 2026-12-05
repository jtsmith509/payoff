/**
 * The playtest assignments file (D176 B3): it parses, every assignment opens something this build has, and the parser
 * refuses the mistakes a hand edit makes.
 */
import { describe, expect, it } from 'vitest';
import file from '../../../beta/assignments.json';
import { openTo, parseAssignments } from '../src/assignments';
import { positionFor } from '../src/positions';
import { scenarioDef } from '../src/scenarios';

describe('beta/assignments.json', () => {
  it('opens a prepared position or a fresh campaign this build has, for each assignment', () => {
    const list = parseAssignments(file);
    expect(list.length).toBeGreaterThan(0);
    for (const a of list) {
      const p = positionFor(a, (id) => !!scenarioDef(id) && !scenarioDef(id)!.drafts);
      expect(p, a.id).toBeDefined();
      expect(p!.id).toBe(a.id);
      expect(p!.question.trim().length, a.id).toBeGreaterThan(0);
    }
  });

  it('refuses a broken file', () => {
    const one = (x: Record<string, unknown>) => () => parseAssignments({ assignments: [{ id: 'x', position: 'c6-w14', cohorts: ['A'], open: true, ...x }] });
    expect(one({})).not.toThrow();
    expect(one({ id: 'Has Spaces' })).toThrow(/id/);
    expect(one({ cohorts: ['a'] })).toThrow(/cohorts/);
    expect(one({ cohorts: [] })).toThrow(/cohorts/);
    expect(one({ open: 'yes' })).toThrow(/open/);
    expect(one({ campaign: { scenario: 'channel-6', difficulty: 'easy', seed: 2 } })).toThrow(/not both/);
    expect(one({ position: undefined, campaign: { scenario: 'channel-6', difficulty: 'easy', seed: 2 } })).toThrow(/title and a question/);
    expect(one({ position: undefined, campaign: { scenario: 'channel-6', difficulty: 'normal', seed: 2 }, title: 't', question: 'q' })).toThrow(/difficulty/);
    expect(() => parseAssignments({ assignments: [{ id: 'x', position: 'c6-w14', cohorts: ['A'], open: true }, { id: 'x', position: 'c6-w26', cohorts: ['A'], open: true }] })).toThrow(/twice/);
    expect(() => parseAssignments([])).toThrow();
  });

  it('gives a tester only the open assignments for their cohort', () => {
    const list = parseAssignments({ assignments: [
      { id: 'all', position: 'c6-w14', cohorts: ['*'], open: true },
      { id: 'a', position: 'c6-w14', cohorts: ['A'], open: true },
      { id: 'b', position: 'c6-w14', cohorts: ['B'], open: true },
      { id: 'shut', position: 'c6-w14', cohorts: ['*'], open: false },
    ] });
    expect(openTo(list, null, false).map((x) => x.id)).toEqual(['all']);
    expect(openTo(list, 'A', false).map((x) => x.id)).toEqual(['all', 'a']);
    expect(openTo(list, null, true).map((x) => x.id)).toEqual(['all', 'a', 'b', 'shut']);
  });
});
