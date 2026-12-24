/**
 * The feud table (D209): each row's origin, the Ended filter's pairs, Start a feud's candidates, a row's fold (the next
 * weeks' results), the off-script flag and the Feud column's labels.
 */
import { describe, expect, it } from 'vitest';
import type { Relationship, WeekCards } from '@payoff/engine';
import { classicField, classicNotice, needsEveryWeek, blockedStarts, startedThisWeek, blockedWords, bookedDeclarations, endedPairs, feudBlockers, feudDeskCards, headlinerStart, feudOrigin, feudsEmpty, foldLines, labelsOf, offScriptWeek, startCandidates, statusWords, validFeudDesk } from '../src/feud-table';
import type { FeudScript } from '../src/plans';

const rel = (a: string, b: string, o: Partial<Relationship> = {}): Relationship => ({
  key: `${a}|${b}`, a, b, createdWeek: 1, heat: { base: 1.5, exponent: 1 }, affinity: { a: 0, b: 0 } as never, coopMemory: null,
  program: null, storyAngleWeeksLeft: 0, lastWorkedWeek: null, ...o,
} as Relationship);
const prog = (o: Partial<NonNullable<Relationship['program']>> = {}): NonNullable<Relationship['program']> => ({ startWeek: 10, weeks: 3, ...o });

const script = (a: string, b: string, start: number, end: number, o: Partial<FeudScript> = {}): FeudScript => ({ id: `${a}-${b}-${end}`, who: [a, b], start, end, beats: {}, ...o });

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
  it('names the weeks as it is told to (a later year\'s week, D209)', () => {
    expect(foldLines({ script, week: 28, ahead: 1, name, end: 30, wk: (w) => `${w - 26} next year` })).toEqual(['Wk 2 next year Kane wins dirty', 'Wk 4 next year payoff']);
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

describe('feudDeskCards', () => {
  const base = { loop: { kind: 'loop', matches: [] }, feuds: { declare: [{ a: 'x', b: 'y', by: 'booker' as const }, { a: 'p', b: 'q', by: 'booker' as const }], drop: [{ a: 'm', b: 'n', by: 'booker' as const }] } } as unknown as WeekCards;
  it('adds the owner declarations and drops, replacing the booker\'s that share a wrestler', () => {
    const out = feudDeskCards(base, { week: 5, declare: [{ a: 'x', b: 'z' }], drop: [{ a: 'm', b: 'n' }] }, 5);
    expect(out.feuds?.declare).toEqual([{ a: 'p', b: 'q', by: 'booker' }, { a: 'x', b: 'z', by: 'owner' }]);
    expect(out.feuds?.drop).toEqual([{ a: 'm', b: 'n', by: 'owner' }]);
  });
  it('leaves the cards alone for another week or an empty desk', () => {
    expect(feudDeskCards(base, { week: 4, declare: [{ a: 'x', b: 'z' }], drop: [] }, 5)).toBe(base);
    expect(feudDeskCards(base, undefined, 5)).toBe(base);
  });
  it('a pair the owner drops is not declared by the booker', () => {
    expect(feudDeskCards(base, { week: 5, declare: [], drop: [{ a: 'p', b: 'q', by: 'booker' }] }, 5).feuds?.drop?.find((d) => d.a === 'p')).toEqual({ a: 'p', b: 'q', by: 'booker' });
    const out = feudDeskCards(base, { week: 5, declare: [], drop: [{ a: 'p', b: 'q' }] }, 5);
    expect(out.feuds?.declare).toEqual([{ a: 'x', b: 'y', by: 'booker' }]);
  });
  it('a feud the office ends for the headliner is not paid off on the same cards (I498)', () => {
    const paid = { ...base, big: { kind: 'big', matches: [{ id: 'b1', wrestlers: ['q', 'p'], plannedWinner: 'q', finish: 'clean', minutes: 14, blowoff: true, stip: 'cage' }, { id: 'b2', wrestlers: ['x', 'y'], plannedWinner: 'x', finish: 'clean', minutes: 14, blowoff: true }] } } as unknown as WeekCards;
    const out = feudDeskCards(paid, { week: 5, declare: [], drop: [{ a: 'p', b: 'q', by: 'booker' }] }, 5);
    expect(out.big!.matches.map((m) => m.blowoff)).toEqual([false, true]);
    expect(out.big!.matches[1]).toBe(paid.big!.matches[1]);
    // the owner's own drop leaves the cards as they are
    expect(feudDeskCards(paid, { week: 5, declare: [], drop: [{ a: 'p', b: 'q' }] }, 5).big).toBe(paid.big);
  });
  it('a pair the owner declares is not dropped by the booker, in either order (taking over his feud)', () => {
    const out = feudDeskCards(base, { week: 5, declare: [{ a: 'n', b: 'm' }], drop: [] }, 5);
    expect(out.feuds?.declare).toContainEqual({ a: 'n', b: 'm', by: 'owner' });
    expect(out.feuds?.drop).toBeUndefined();
  });
});

describe('bookedDeclarations', () => {
  const m = (a: string, b: string) => ({ wrestlers: [a, b] });
  const cards = (loop: string[][], big: string[][] | null, declare: Array<{ a: string; b: string; by: 'owner' | 'booker' }>) =>
    ({ loop: { kind: 'loop', matches: loop.map(([a, b]) => m(a!, b!)) }, ...(big ? { big: { kind: 'big', matches: big.map(([a, b]) => m(a!, b!)) } } : {}), feuds: { declare } }) as unknown as WeekCards;
  it('drops a booker declaration whose pair the cards no longer book against each other', () => {
    const out = bookedDeclarations(cards([['x', 'q'], ['y', 'r']], null, [{ a: 'x', b: 'y', by: 'booker' }]));
    expect(out.feuds).toBeUndefined();
  });
  it('keeps a booker declaration booked on either card, in either order, and every owner declaration', () => {
    const c = cards([['a', 'b']], [['d', 'c']], [{ a: 'b', b: 'a', by: 'booker' }, { a: 'c', b: 'd', by: 'booker' }, { a: 'x', b: 'y', by: 'owner' }]);
    expect(bookedDeclarations(c)).toBe(c);
  });
  it('keeps the drops when it removes the last declaration', () => {
    const c = { ...cards([], null, [{ a: 'x', b: 'y', by: 'booker' }]), feuds: { declare: [{ a: 'x', b: 'y', by: 'booker' }], drop: [{ a: 'm', b: 'n', by: 'owner' }] } } as unknown as WeekCards;
    expect(bookedDeclarations(c).feuds).toEqual({ drop: [{ a: 'm', b: 'n', by: 'owner' }] });
  });
});

describe('validFeudDesk', () => {
  it('takes a week and pairs, and turns away anything else', () => {
    expect(validFeudDesk({ week: 3, declare: [{ a: 'a', b: 'b' }], drop: [] })).toBe(true);
    expect(validFeudDesk({ week: 3, declare: [{ a: 'a' }], drop: [] })).toBe(false);
    expect(validFeudDesk({ declare: [], drop: [] })).toBe(false);
    expect(validFeudDesk(null)).toBe(false);
  });
});

describe('feudBlockers (one feud each, D209)', () => {
  const rels = [rel('c', 't', { program: prog({ how: 'declared', by: 'booker' }) }), rel('c', 'r'), rel('r', 'x', { program: prog({ how: 'grown' }) }), rel('p', 'q')];
  it('names each of the pair already in another feud, with that feud', () => {
    expect(feudBlockers(rels, [], 'c', 'r')).toEqual([{ who: 'c', a: 'c', b: 't' }, { who: 'r', a: 'r', b: 'x' }]);
    expect(feudBlockers(rels, [], 'p', 'q')).toEqual([]);
  });
  it("a feud dropped this week frees its wrestlers, and the pair's own feud is no block", () => {
    expect(feudBlockers(rels, [{ a: 't', b: 'c' }], 'c', 'r')).toEqual([{ who: 'r', a: 'r', b: 'x' }]);
    expect(feudBlockers([rel('c', 'r', { program: prog() })], [], 'r', 'c')).toEqual([]);
  });
});

describe('blockedStarts', () => {
  const rels = [rel('c', 't', { program: prog({ how: 'declared', by: 'owner' }) }), rel('c', 'r')];
  it("a storyline whose start has come, not yet running, that one feud each keeps from starting", () => {
    expect(blockedStarts([script('c', 'r', 41, 51, { headliner: true })], rels, [], 41, 4)).toEqual([{ a: 'c', b: 'r', headliner: true, blockers: [{ who: 'c', a: 'c', b: 't' }], lastStart: 47 }]);
  });
  it('not before its start, nor once missed, nor once running, nor when the block is dropped this week', () => {
    expect(blockedStarts([script('c', 'r', 43, 51)], rels, [], 41, 4)).toEqual([]);
    expect(blockedStarts([script('c', 'r', 41, 51, { state: 'missed' } as Partial<FeudScript>)], rels, [], 41, 4)).toEqual([]);
    expect(blockedStarts([script('c', 't', 41, 51)], rels, [], 41, 4)).toEqual([]);
    expect(blockedStarts([script('c', 'r', 41, 51)], rels, [{ a: 'c', b: 't' }], 41, 4)).toEqual([]);
  });
});

describe('the office gives way to a pinned headliner (I498)', () => {
  const rels = [rel('c', 't', { program: prog({ how: 'declared', by: 'booker' }) }), rel('r', 'x', { program: prog({ how: 'declared', by: 'owner' }) }), rel('g', 'h', { program: prog() })];
  const pinned = (a: string, b: string, start = 41) => script(a, b, start, 51, { headliner: true });
  it("only the owner's own feuds stand in a headliner's way", () => {
    expect(feudBlockers(rels, [], 'c', 'r', true)).toEqual([{ who: 'r', a: 'r', b: 'x' }]);
    expect(feudBlockers(rels, [], 'c', 'g', true)).toEqual([]);
    expect(feudBlockers(rels, [], 'c', 'g')).toHaveLength(2);
  });
  it("Play ahead stops for the owner's feud, not for one the office will end", () => {
    expect(blockedStarts([pinned('c', 'p')], rels, [], 41, 4)).toEqual([]);
    expect(blockedStarts([pinned('p', 'r')], rels, [], 41, 4)).toHaveLength(1);
    // any other storyline still waits for the office's feud to end
    expect(blockedStarts([script('c', 'p', 41, 51)], rels, [], 41, 4)).toHaveLength(1);
  });
  it('a due headliner names the office feuds to end with it', () => {
    expect(headlinerStart(pinned('c', 'p'), rels, [], [], 41, 4)).toEqual({ ends: [{ a: 'c', b: 't' }] });
    expect(headlinerStart(pinned('c', 'g'), rels, [], [], 41, 4)).toEqual({ ends: [{ a: 'c', b: 't' }, { a: 'g', b: 'h' }] });
    expect(headlinerStart(pinned('p', 'q'), rels, [], [], 41, 4)).toEqual({ ends: [] });
    // the two of them in one feud with each other's rival is ended once; the owner's own feud stands
    expect(headlinerStart(pinned('p', 'r'), rels, [], [], 41, 4)).toBeNull();
    expect(headlinerStart(pinned('p', 'r'), rels, [{ a: 'r', b: 'x' }], [], 41, 4)).toEqual({ ends: [] });
  });
  it("waits a week for a payoff the office has booked, except in the last week it can start", () => {
    const paid = [{ a: 't', b: 'c' }];
    expect(headlinerStart(pinned('c', 'p'), rels, [], paid, 43, 4)).toBeNull();
    expect(headlinerStart(pinned('c', 'p'), rels, [], paid, 47, 4)).toEqual({ ends: [{ a: 'c', b: 't' }] });
  });
});

describe('blockedWords', () => {
  const nm = (x: string) => ({ c: 'Condor', t: 'Tully', r: 'Radford', x: 'Kane' })[x] ?? x;
  it('names the feud in the way, and the one-click end', () => {
    expect(blockedWords([{ who: 'c', a: 'c', b: 't' }], nm)).toEqual({ why: 'Condor is still feuding with Tully', act: 'End Condor vs Tully' });
  });
  it('both of them in the way', () => {
    expect(blockedWords([{ who: 'c', a: 'c', b: 't' }, { who: 'r', a: 'r', b: 'x' }], nm)).toEqual({ why: 'Condor is still feuding with Tully, and Radford with Kane', act: 'End both feuds' });
  });
});

describe('the Feuds screen when it has little to show (audit pass 2)', () => {
  it('nothing running: Start a feud, or the reason nobody can, or the ended ones', () => {
    expect(feudsEmpty({ running: 0, ended: 0, candidates: 3 })).toBe('none-start');
    expect(feudsEmpty({ running: 0, ended: 0, candidates: 0 })).toBe('none-blocked');
    expect(feudsEmpty({ running: 0, ended: 2, candidates: 3 })).toBe('ended-only');
    expect(feudsEmpty({ running: 1, ended: 0, candidates: 0 })).toBe('table');
  });
  const date = (wk: number) => wk === 43 ? 'Oct. 25' : 'Dec. 20';
  it('names the first eligible show once, including the Classic, and distinguishes a feud ready today', () => {
    expect(statusWords('december', 43, 51, date, 'by December')).toEqual(['First eligible Oct. 25', 'fresh-ok']);
    expect(statusWords('december', 51, 51, date, 'by December')).toEqual(['First eligible Dec. 20', 'fresh-ok']);
    expect(statusWords('now', 43, 51, date, 'by December')).toEqual(['Ready now · Next show Oct. 25', 'ready']);
  });
  it('gives holds, blocks and missed dates priority and invents no show', () => {
    expect(statusWords('hold', 43, 51, date, 'by December')).toEqual(['On hold', 'peaking']);
    expect(statusWords('blocked', 43, 51, date, 'by December')).toEqual(["Can't start yet", 'stale']);
    expect(statusWords('late', 43, 51, date, 'by December')).toEqual(['Not eligible by December', 'stale']);
    expect(statusWords('december', null, 51, date, 'by December')).toEqual(['Eligible by December', 'fresh-ok']);
    expect(statusWords('now', null, 51, date, 'by December')).toEqual(['Ready now', 'ready']);
    expect(statusWords('now', 51, 43, date, 'by the last show')).toEqual(['Ready now', 'ready']);
  });
});

describe('the Classic shortlist', () => {
  it('judges freshness at the show, ignoring a held or ineligible pair, an earlier show and a missing projection', () => {
    const row = (staleIn: boolean, canEnd = true, status = 'now') => ({ status, path: [
      { week: 47, canEnd: true, staleIn: false }, { week: 51, canEnd, staleIn },
    ] });
    const hot = row(false), late = row(true);
    expect(classicField([hot, late, row(false, false), row(false, true, 'hold'), { status: 'now', path: [] }], 51))
      .toEqual({ eligible: [hot, late], fresh: [hot], stale: [late] });
  });
  it('offers a start through its last possible week, only with a free pair, and dates the deadline from the minimum', () => {
    const line = (now: number, minWeeks: number, canStart = true, fresh = 0) =>
      classicNotice({ now, end: 51, minWeeks, canStart, fresh }, (wk) => `Week ${wk}`);
    const none = 'No eligible feud will be fresh in December.';
    expect(line(47, 4)).toBe(`${none} Start one by Week 47.`);
    expect(line(47, 3)).toBe(`${none} Start one by Week 48.`);
    expect(line(47, 4, false)).toBe(none);
    expect(line(48, 4)).toBe(`${none} Too late to start a new feud for the Classic.`);
    expect(line(48, 4, false, 1)).toBeNull();
  });
  it('asks for weekly booking only if qualification needs every remaining week', () => {
    expect(needsEveryWeek({ start: 47, end: 51, built: 0, minWeeks: 4 })).toBe(true);
    expect(needsEveryWeek({ start: 46, end: 51, built: 0, minWeeks: 4 })).toBe(false);
    expect(needsEveryWeek({ start: 50, end: 51, built: 3, minWeeks: 4 })).toBe(true);
    expect(needsEveryWeek({ start: 50, end: 51, built: 4, minWeeks: 4 })).toBe(false);
    expect(needsEveryWeek({ start: 50, end: 51, built: 2, minWeeks: 4 })).toBe(false);
  });
});

describe('startedThisWeek (Version 229 review)', () => {
  it('reads the feuds a played week started as its declarations, so a plan check after the run sees them', () => {
    const before = [rel('a', 'b'), rel('c', 'd', { program: prog() })];
    const after = [rel('a', 'b', { program: prog({ startWeek: 40, weeks: 0, how: 'declared', by: 'owner' }) }), rel('c', 'd', { program: prog() }), rel('e', 'f', { program: prog({ startWeek: 40, weeks: 0 }) })];
    expect(startedThisWeek(before, after)).toEqual([{ a: 'a', b: 'b', by: 'owner' }, { a: 'e', b: 'f', by: 'owner' }]);
    expect(startedThisWeek(after, after)).toEqual([]);
  });
});
