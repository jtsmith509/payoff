/**
 * The feud table (D209): each row's origin, the Ended filter's pairs, Start a feud's candidates, a row's fold (the next
 * weeks' results), the off-script flag and the Feud column's labels.
 */
import { describe, expect, it } from 'vitest';
import type { Relationship } from '@payoff/engine';
import { endedPairs, feudOrigin, foldLines, labelsOf, offScriptWeek, startCandidates } from '../src/feud-table';
import type { FeudScript } from '../src/plans';

const rel = (a: string, b: string, o: Partial<Relationship> = {}): Relationship => ({
  key: `${a}|${b}`, a, b, createdWeek: 1, heat: { base: 1.5, exponent: 1 }, affinity: { a: 0, b: 0 } as never, coopMemory: null,
  program: null, storyAngleWeeksLeft: 0, lastWorkedWeek: null, ...o,
} as Relationship);
const prog = (o: Partial<NonNullable<Relationship['program']>> = {}): Relationship['program'] => ({ startWeek: 10, weeks: 3, ...o });

describe('feudOrigin', () => {
  it('names who started it', () => {
    expect(feudOrigin(prog({ how: 'declared', by: 'owner' }))).toBe('owner');
    expect(feudOrigin(prog({ how: 'declared', by: 'booker' }))).toBe('booker');
    expect(feudOrigin(prog({ how: 'grown' }))).toBe('grown');
  });
  it('old-rule rows: a program without `how` is a program', () => {
    expect(feudOrigin(prog())).toBe('program');
  });
});

describe('endedPairs', () => {
  it('lists feuds ended within the cooling weeks, newest first', () => {
    const rels = [
      rel('a', 'b', { feudEnd: { week: 20, reason: 'blowoff' } }),
      rel('c', 'd', { feudEnd: { week: 25, reason: 'lapsed' } }),
      rel('e', 'f', { feudEnd: { week: 12, reason: 'dropped' } }),
    ];
    expect(endedPairs(rels, 26)).toEqual([
      { a: 'c', b: 'd', week: 25, reason: 'lapsed' },
      { a: 'a', b: 'b', week: 20, reason: 'blowoff' },
    ]);
  });
  it('leaves out a pair feuding again', () => {
    expect(endedPairs([rel('a', 'b', { feudEnd: { week: 20, reason: 'blowoff' }, program: prog({ how: 'declared', by: 'owner' }) })], 22)).toEqual([]);
  });
  it('old-rule rows: relationships without feudEnd give none', () => {
    expect(endedPairs([rel('a', 'b'), rel('c', 'd', { program: prog() })], 30)).toEqual([]);
  });
});

describe('startCandidates', () => {
  const roster = [
    { id: 'a', division: 'm', available: true },
    { id: 'b', division: 'm', available: true },
    { id: 'c', division: 'm', available: true },
    { id: 'd', division: 'm', available: false },
    { id: 'e', division: 'w', available: true },
    { id: 'f', division: 'm', available: true },
  ];
  it('lists legal, available, same-division pairs where neither is feuding, marking cooling pairs', () => {
    const rels = [
      rel('a', 'f', { program: prog({ how: 'grown' }) }),
      rel('b', 'c', { feudEnd: { week: 20, reason: 'blowoff' } }),
    ];
    const out = startCandidates({ roster, rels, week: 22, legal: () => true });
    expect(out).toEqual([{ a: 'b', b: 'c', cooling: true }]);
  });
  it('drops pairs the rules forbid', () => {
    expect(startCandidates({ roster, rels: [], week: 22, legal: (x, y) => !(x === 'a' && y === 'b') })).toEqual([
      { a: 'a', b: 'c' }, { a: 'a', b: 'f' }, { a: 'b', b: 'c' }, { a: 'b', b: 'f' }, { a: 'c', b: 'f' },
    ]);
  });
});

describe('foldLines', () => {
  const script: FeudScript = {
    id: 's1', who: ['k', 's'], start: 26, end: 30,
    beats: { 26: { winner: 'k', finish: 'clean' }, 27: { winner: 's', finish: 'dq' }, 28: { winner: 'k', finish: 'dirty' }, 29: { winner: 's', finish: 'clean' }, 30: { winner: 'k', finish: 'clean' } },
  };
  const name = (id: string) => ({ k: 'Kane', s: 'Shadow' })[id] ?? id;
  it('reads the next weeks of the script, then the payoff', () => {
    expect(foldLines({ script, week: 28, ahead: 3, name, end: 30 })).toEqual(['Wk 28 Kane wins dirty', 'Wk 29 Shadow wins clean', 'Wk 30 payoff']);
  });
  it('says a DQ and a draw', () => {
    const s = { ...script, beats: { ...script.beats, 28: { winner: 'k', finish: 'draw' as const } } };
    expect(foldLines({ script: s, week: 27, ahead: 2, name, end: 30 })).toEqual(['Wk 27 Shadow wins by DQ', 'Wk 28 Kane and Shadow draw', 'Wk 30 payoff']);
  });
  it('without a script, gives the payoff week alone, or nothing', () => {
    expect(foldLines({ week: 27, ahead: 3, name, end: 30 })).toEqual(['Wk 30 payoff']);
    expect(foldLines({ week: 27, ahead: 3, name, end: null })).toEqual([]);
  });
});

describe('offScriptWeek', () => {
  const script: FeudScript = { id: 's1', who: ['k', 's'], start: 26, end: 30, beats: {} };
  it('flags this week when the cards stray', () => {
    expect(offScriptWeek(script, 27, true)).toBe(27);
    expect(offScriptWeek(script, 27, false)).toBeNull();
  });
  it('flags the week a missed script went off', () => {
    expect(offScriptWeek({ ...script, state: 'missed', settled: { week: 25, why: 'x' } }, 27, false)).toBe(25);
  });
  it('does not flag a completed script', () => {
    expect(offScriptWeek({ ...script, state: 'completed', settled: { week: 30, why: 'x' } }, 31, true)).toBeNull();
  });
});

describe('labelsOf', () => {
  it('gives the Feud column its labels', () => {
    const tags = { hottest: 'a|b', paper: 'c|d', eligible: new Set(['a|b']) };
    expect(labelsOf('a|b', tags)).toEqual(['Hottest feud', 'Eligible for a payoff']);
    expect(labelsOf('c|d', tags)).toEqual(['Best match on paper']);
    expect(labelsOf('e|f', tags)).toEqual([]);
  });
});
