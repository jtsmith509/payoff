/** The wins record and the launch stamp (Promotion Mode, Task 3). */
import { describe, expect, it } from 'vitest';
import { BIDS, FIRST, VACANT, ROAD } from '../src/scenarios';
import {
  LAUNCH_RELEASE, WINS_KEY, canEarn, earnedFeatures, grantWin, mergeWins, readWins, storyGate, stripStamp,
  type PlayerRecord, type Win,
} from '../src/wins';

const win = (o: Partial<Win> = {}): Win => ({ story: 'first-champion', at: 100, difficulty: 'normal', rulesVersion: 'r1', ...o });
const rec = (...ws: Win[]): PlayerRecord => ({ schema: 1, wins: Object.fromEntries(ws.map((w) => [w.story, w])) });
function fakeStore(initial?: string, throwOnSet = false) {
  const m = new Map<string, string>();
  if (initial !== undefined) m.set(WINS_KEY, initial);
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { if (throwOnSet) throw new Error('quota'); m.set(k, v); },
  };
}

describe('readWins', () => {
  it('is empty on missing, bad, or null storage', () => {
    const empty = { schema: 1, wins: {} };
    expect(readWins(null)).toEqual(empty);
    expect(readWins(fakeStore())).toEqual(empty);
    expect(readWins(fakeStore('{nope'))).toEqual(empty);
    expect(readWins(fakeStore('{"schema":2,"wins":{}}'))).toEqual(empty);
    expect(readWins({ getItem: () => { throw new Error('blocked'); } })).toEqual(empty);
  });
  it('reads a stored record', () => {
    expect(readWins(fakeStore(JSON.stringify(rec(win()))))).toEqual(rec(win()));
  });
});

describe('mergeWins', () => {
  it('keeps the first date on a second win and adds hard to also once', () => {
    const m = mergeWins(rec(win({ at: 100 })), rec(win({ at: 200, difficulty: 'hard' })));
    expect(m.wins['first-champion']?.at).toBe(100);
    expect(m.wins['first-champion']?.also).toEqual(['hard']);
    const again = mergeWins(m, rec(win({ at: 300, difficulty: 'hard' })));
    expect(again.wins['first-champion']?.also).toEqual(['hard']);
  });
  it('never loses a win from either side', () => {
    const newer = rec(win(), win({ story: 'road', at: 50 }));
    const older = rec(win({ at: 100 }), win({ story: 'vacant', at: 70 }));
    const m = mergeWins(newer, older);
    expect(Object.keys(m.wins).sort()).toEqual(['first-champion', 'road', 'vacant']);
    expect(Object.keys(mergeWins(older, newer).wins).sort()).toEqual(['first-champion', 'road', 'vacant']);
  });
  it('keeps the earlier at whichever side holds it', () => {
    expect(mergeWins(rec(win({ at: 300 })), rec(win({ at: 100 }))).wins['first-champion']?.at).toBe(100);
  });
});

describe('grantWin', () => {
  it('writes the first win and says so', () => {
    const st = fakeStore();
    const r = grantWin(st, win());
    expect(r.granted).toBe(true);
    expect(r.first).toEqual(win());
    expect(readWins(st)).toEqual(rec(win()));
  });
  it('returns granted false and keeps at when a win already exists', () => {
    const st = fakeStore(JSON.stringify(rec(win({ at: 100 }))));
    const r = grantWin(st, win({ at: 999 }));
    expect(r.granted).toBe(false);
    expect(r.record.wins['first-champion']?.at).toBe(100);
    expect(readWins(st).wins['first-champion']?.at).toBe(100);
  });
  it('still returns the merged record and granted true when setItem throws', () => {
    const st = fakeStore(undefined, true);
    let r!: ReturnType<typeof grantWin>;
    expect(() => { r = grantWin(st, win()); }).not.toThrow();
    expect(r.granted).toBe(true);
    expect(r.record.wins['first-champion']).toBeTruthy();
  });
  it('survives null storage', () => {
    expect(grantWin(null, win()).granted).toBe(true);
  });
});

describe('earnedFeatures / storyGate', () => {
  it('maps first-champion to championships', () => {
    expect(earnedFeatures({ schema: 1, wins: {} })).toEqual([]);
    expect(earnedFeatures(rec(win()))).toEqual(['championships']);
  });
  it('gates the Vacant Belt only', () => {
    expect(storyGate({ schema: 1, wins: {} }, VACANT.id)).toBe('Needs a win in The First Champion');
    expect(storyGate(rec(win()), VACANT.id)).toBeNull();
    expect(storyGate({ schema: 1, wins: {} }, BIDS.id)).toBeNull();
  });
});

describe('canEarn / stripStamp', () => {
  const stamp = { release: LAUNCH_RELEASE, at: 1 } as const;
  it('needs a stamp, not a test, and First Champion', () => {
    expect(canEarn({ scenario: { id: FIRST.id } }, false)).toBe(false);
    expect(canEarn({ stamp, scenario: { id: FIRST.id } }, true)).toBe(false);
    expect(canEarn({ stamp, scenario: { id: ROAD.id } }, false)).toBe(false);
    expect(canEarn({ stamp, scenario: { id: FIRST.id } }, false)).toBe(true);
    expect(canEarn({ stamp: { release: 'pm0' as 'pm1', at: 1 }, scenario: { id: FIRST.id } }, false)).toBe(false);
  });
  it('stripStamp removes only the stamp', () => {
    expect(stripStamp({ stamp, a: 1, b: { c: 2 } })).toEqual({ a: 1, b: { c: 2 } });
    expect('stamp' in stripStamp({ stamp })).toBe(false);
  });
});

describe('a record this build cannot read (the final fix wave, F5)', () => {
  it('is never overwritten: a newer build\'s schema, or text that is not a record, stays as it was and the grant says it was not saved', () => {
    for (const stored of [JSON.stringify({ schema: 2, wins: { 'first-champion': { story: 'first-champion', at: 5, difficulty: 'hard', rulesVersion: 'z', medal: 'gold' } }, seasons: 3 }), '{nope', '{"schema":1,"wins":[]}']) {
      const st = fakeStore(stored);
      const r = grantWin(st, win());
      expect(st.m.get(WINS_KEY)).toBe(stored);
      expect(r.saved).toBe(false);
      expect(r.granted).toBe(false);
    }
  });
  it('a readable record, or none, is written as before', () => {
    expect(grantWin(fakeStore(), win()).saved).toBe(true);
    const st = fakeStore(JSON.stringify(rec(win({ at: 100 }))));
    expect(grantWin(st, win({ at: 999, difficulty: 'hard' })).saved).toBe(true);
    expect(readWins(st).wins['first-champion']?.also).toEqual(['hard']);
    expect(grantWin(fakeStore(undefined, true), win()).saved).toBe(false);
  });
});

describe('the earned date is the player\'s own day (the final fix wave, F6)', () => {
  it('a win just before local midnight, west of UTC, reads that day on the feature list, the verdict band and the close', async () => {
    const tz = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      // 7:30 p.m. on December 17, 2026 in Los Angeles: already December 18 in UTC.
      const at = Date.UTC(2026, 11, 18, 3, 30);
      expect(new Date(at).getDate()).toBe(17);
      const { featureRows } = await import('../src/feature-list');
      const { verdictBand } = await import('../src/verdict-band');
      const { closeLines } = await import('../src/career-close');
      const w = win({ at, difficulty: 'standard' });
      expect(featureRows(rec(w), (d) => d)[1]!.note).toBe('earned Dec. 17, 2026, standard');
      expect(verdictBand({ won: true, first: w, earnedNow: false, storyLabel: 'The First Champion' }).lines).toEqual(['Already earned · Dec. 17, 2026']);
      expect(closeLines({ name: 'Port Quinlan Wrestling', reviews: [], winsSince: [w] } as unknown as Parameters<typeof closeLines>[0]).earned[0]).toContain('won Dec. 17, 2026');
    } finally {
      if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz;
    }
  });
});
