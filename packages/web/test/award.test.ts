/** The First Champion's win earns championships once (Promotion Mode, Task 6): the claim, the band, the import. */
import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from '@payoff/engine';
import { FIRST, ROAD } from '../src/scenarios';
import { WINS_KEY, awardRun, claimPending, grantWin, settleLoad, progressFile, readWins, stripStamp, type LaunchStamp, type Win } from '../src/wins';
import { verdictBand } from '../src/verdict-band';

const stamp: LaunchStamp = { release: 'pm1', at: 5 };
const won = { finished: true, won: true } as never;
const base = () => ({ award: 'pending' as const, verdict: won, stamp, scenario: { id: FIRST.id } as never, difficulty: 'hard' as const, run: { origin: 'detour' } as never });

describe('claimPending', () => {
  it('claims a stamped, pending, won First Champion save', () => {
    const w = claimPending(base(), false);
    expect(w).toMatchObject({ story: 'first-champion', difficulty: 'hard', route: 'detour', rulesVersion: ENGINE_VERSION });
    expect(typeof w!.at).toBe('number');
  });
  it('defaults the difficulty to standard, the page default and the route to none', () => {
    const w = claimPending({ ...base(), difficulty: undefined, run: undefined }, false);
    expect(w?.difficulty).toBe('standard');
    expect(w && 'route' in w && w.route !== undefined).toBe(false);
  });
  it.each([
    ['a lost verdict', { verdict: { finished: true, won: false } as never }],
    ['an unfinished verdict', { verdict: { finished: false, won: true } as never }],
    ['no verdict', { verdict: null }],
    ['no stamp', { stamp: undefined }],
    ['a Road scenario', { scenario: { id: ROAD.id } as never }],
    ['an award already granted', { award: 'granted' as const }],
    ['no award', { award: undefined }],
  ])('claims nothing for %s', (_n, o) => {
    expect(claimPending({ ...base(), ...o }, false)).toBeNull();
  });
  it('claims nothing in a test position', () => {
    expect(claimPending(base(), true)).toBeNull();
  });
});

describe('import', () => {
  it('a won, stamped save has no stamp after stripStamp, so it claims nothing', () => {
    const text = JSON.stringify(base());
    const imported = stripStamp(JSON.parse(text) as ReturnType<typeof base>);
    expect(claimPending(imported, false)).toBeNull();
  });
});

const first: Win = { story: 'first-champion', at: Date.UTC(2026, 11, 17, 12), difficulty: 'standard', rulesVersion: 'r' };
const ret = { id: 'p1', name: 'Port Quinlan Wrestling', week: 9 };

describe('verdictBand', () => {
  it('win, first time', () => {
    const b = verdictBand({ won: true, first, earnedNow: true, returnTo: ret, storyLabel: 'The First Champion' });
    expect(b.lines).toEqual(['Championships earned for new promotions. The Vacant Belt is now playable.', 'Veteran level · Dec. 17, 2026']);
    expect(b.actions).toEqual([
      { id: 'return', label: 'Return to Port Quinlan Wrestling' },
      { id: 'new-promotion', label: 'Start a new promotion' },
      { id: 'vacant', label: 'Play The Vacant Belt' },
    ]);
  });
  it('win, first time, no return point', () => {
    const b = verdictBand({ won: true, first, earnedNow: true, storyLabel: 'x' });
    expect(b.actions.map((a) => a.id)).toEqual(['new-promotion', 'vacant']);
  });
  it('win again', () => {
    const b = verdictBand({ won: true, first, earnedNow: false, storyLabel: 'x' });
    expect(b.lines).toEqual(['Already earned · Dec. 17, 2026']);
    expect(b.actions.map((a) => a.id)).toEqual(['new-promotion', 'vacant']);
  });
  it('loss with a return point', () => {
    const b = verdictBand({ won: false, earnedNow: false, returnTo: ret, storyLabel: 'x' });
    expect(b.lines).toEqual(['Championships still need a win.']);
    expect(b.actions).toEqual([{ id: 'retry', label: 'Try again' }, { id: 'return', label: 'Return to Port Quinlan Wrestling' }]);
  });
  it('loss without one', () => {
    const b = verdictBand({ won: false, earnedNow: false, storyLabel: 'x' });
    expect(b.actions).toEqual([{ id: 'retry', label: 'Try again' }]);
  });
});

describe('progressFile', () => {
  const w = { story: 'first-champion', at: 7, difficulty: 'hard', rulesVersion: 'r' };
  it('reads an exported record and keeps only well-formed wins of known stories', () => {
    const rec = progressFile({ schema: 1, wins: { 'first-champion': w, vacant: { story: 'vacant', at: 'x' }, nope: w } });
    expect(rec).toEqual({ schema: 1, wins: { 'first-champion': w } });
  });
  it('refuses a save, a bad schema and junk', () => {
    expect(progressFile({ schema: 1, world: {}, wins: {} })).toBeNull();
    expect(progressFile({ schema: 2, wins: {} })).toBeNull();
    expect(progressFile(null)).toBeNull();
    expect(progressFile([])).toBeNull();
    expect(progressFile({ schema: 1, wins: [] })).toBeNull();
  });
  it('merges into the record once: re-importing leaves one win with the first date', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    grantWin(st, { ...w, at: 3 } as Win);
    grantWin(st, { ...(progressFile({ schema: 1, wins: { 'first-champion': w } })!.wins['first-champion'] as Win) });
    expect(Object.keys(readWins(st).wins)).toEqual(['first-champion']);
    expect(readWins(st).wins['first-champion']?.at).toBe(3);
    expect(m.has(WINS_KEY)).toBe(true);
  });
});

function store() {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
}
const wonRun = () => ({ ...base(), award: undefined as 'pending' | 'granted' | undefined });

describe('awardRun (the winning commit)', () => {
  it('on a live commit: saves pending, grants, saves granted', () => {
    const st = store(), g = wonRun(), seen: Array<string | undefined> = [];
    awardRun(g, { inTest: false, rebuilding: false, save: () => { seen.push(g.award); }, storage: st });
    expect(seen).toEqual(['pending', 'granted']);
    expect(Object.keys(readWins(st).wins)).toEqual(['first-champion']);
  });
  it('during a rebuild or import replay grants nothing and writes nothing', () => {
    const st = store(), g = wonRun();
    let saves = 0;
    awardRun(g, { inTest: false, rebuilding: true, save: () => { saves++; }, storage: st });
    expect(saves).toBe(0);
    expect(g.award).toBeUndefined();
    expect(st.m.size).toBe(0);
  });
  it('grants even when the save is refused', () => {
    const st = store(), g = wonRun();
    awardRun(g, { inTest: false, rebuilding: false, save: () => false, storage: st });
    expect(readWins(st).wins['first-champion']).toBeTruthy();
    expect(g.award).toBe('granted');
  });
  it('a record that cannot be written leaves the award pending', () => {
    const g = wonRun();
    awardRun(g, { inTest: false, rebuilding: false, save: () => true, storage: { getItem: () => null, setItem: () => { throw new Error('quota'); } } });
    expect(g.award).toBe('pending');
  });
});

describe('settleLoad (the crash path)', () => {
  it('a pending won save is claimed once; its second load grants nothing more', () => {
    const st = store(), g = { ...base() };
    settleLoad(g, false, st);
    const first = readWins(st).wins['first-champion'];
    expect(first).toBeTruthy();
    expect(g.award).toBe('granted');
    // The save as written after the first load, loaded again, and the stale pending copy loaded again.
    settleLoad(g, false, st);
    settleLoad({ ...base() }, false, st);
    expect(Object.keys(readWins(st).wins)).toEqual(['first-champion']);
    expect(readWins(st).wins['first-champion']?.at).toBe(first!.at);
    expect(readWins(st).wins['first-champion']?.also).toBeUndefined();
  });
  it('claims nothing in a test position', () => {
    const st = store(), g = { ...base() };
    settleLoad(g, true, st);
    expect(st.m.size).toBe(0);
    expect(g.award).toBe('pending');
  });
});
