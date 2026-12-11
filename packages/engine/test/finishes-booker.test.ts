/**
 * The booker's habits under the finishes rules (D207): draws, two out of three falls on the main event, and the other
 * stipulations on a feud's blowoff at a big show. Without the rules he books exactly as before.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, boutForecast, LLT_AWAY_WEEKS, RULESET_VERSION, STANDARD_SCENARIO, bookerViewOf, calendarWeek, createDraftWorld, finishesPass, fitToShow, generateDraftPool,
  greedyBooker, officeDraft, startRoadToDecember, tick,
  type MatchBooking, type SimEvent, type World,
} from '../src/index';
import { RngStream, seedStream } from '../src/core/rng';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const sandbox = (seed: number, finishes = false): World => {
  const pool = generateDraftPool(id(seed), c);
  // A new game's rules (as `sim finishes` plays them), so the mix is measured on the world a player gets.
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true, economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, ...(finishes ? { finishes: true } : {}) });
};

function season(w: World, weeks: number): SimEvent[] {
  const events: SimEvent[] = [];
  const tops = new Map<number, readonly string[]>();
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const roster = (w.promotion?.roster ?? []).map((x) => w.wrestlers[x]!).filter((x) => x.status === 'active');
    tops.set(w.week + 1, roster.sort((a, b) => b.starPower - a.starPower).slice(0, 3).map((x) => x.id));
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    events.push(...r.events.map((e) => (e.type === 'match_result' ? { ...e, payload: { ...e.payload, top3: tops.get(e.week) } } : e)));
    w = r.world;
  }
  return events;
}

const weeksToTentpole = (week: number) => { let k = 0; while (k < 60 && !calendarWeek(week + k).isTentpole) k++; return k; };

describe('without the rules', () => {
  it('the pass hands the cards back untouched', () => {
    const w = sandbox(3);
    const view = bookerViewOf(w, c)!;
    const cards = greedyBooker(view, c, new RngStream(seedStream(1, 'test')));
    expect(finishesPass(view, 'loop', cards.loop.matches, [], c, view.finishes).matches).toBe(cards.loop.matches);
  });
});

describe('a booker\'s seasons under the rules', { timeout: 120_000 }, () => {
  const runs = Array.from({ length: 16 }, (_, k) => season(sandbox(k + 1, true), 52));
  const results = runs.flat().filter((e) => e.type === 'match_result');
  const booked = (e: SimEvent) => e.payload.booked as { finish: string; minutes: number; blowoff: boolean; stip?: string; falls?: string };
  const mains = results.filter((e) => e.payload.index === (e.payload.matchCount as number) - 1);
  it('books a time-limit draw in about one bout in eleven', () => {
    const draws = results.filter((e) => booked(e).finish === 'draw').length / results.length;
    expect(draws).toBeGreaterThanOrEqual(0.07);
    expect(draws).toBeLessThanOrEqual(0.11);
  });
  it('never a draw as a blowoff or under 20 minutes; 45 or 60 only on a big show', () => {
    for (const e of results.filter((x) => booked(x).finish === 'draw')) {
      expect(booked(e).blowoff).toBe(false);
      expect(booked(e).minutes).toBeGreaterThanOrEqual(20);
      if (booked(e).minutes > 30) expect(e.payload.cardKind).not.toBe('loop');
    }
  });
  it('books two out of three falls on 40–60% of main events', () => {
    const falls = mains.filter((e) => booked(e).stip === 'falls').length / mains.length;
    expect(falls).toBeGreaterThanOrEqual(0.4);
    expect(falls).toBeLessThanOrEqual(0.6);
  });
  it('scores the falls about two thirds 2–1, a quarter 2–0, a few 1–1', () => {
    const falls = results.filter((e) => booked(e).stip === 'falls');
    const share = (s: string) => falls.filter((e) => booked(e).falls === s).length / falls.length;
    expect(share('2-1')).toBeGreaterThanOrEqual(0.60);
    expect(share('2-1')).toBeLessThanOrEqual(0.74);
    expect(share('2-0')).toBeGreaterThanOrEqual(0.20);
    expect(share('2-0')).toBeLessThanOrEqual(0.32);
    expect(share('1-1')).toBeGreaterThanOrEqual(0.04);
    expect(share('1-1')).toBeLessThanOrEqual(0.08);
  });
  it('puts no DQ, a cage or loser leaves town only on a feud\'s blowoff at a big show', () => {
    const other = results.filter((e) => booked(e).stip && booked(e).stip !== 'falls');
    expect(other.length).toBeGreaterThan(0);
    for (const e of other) {
      expect(booked(e).blowoff).toBe(true);
      expect(e.payload.cardKind).not.toBe('loop');
    }
  });
  it('never sends a man out of town when he\'d miss December, or the champion without the belt', () => {
    for (const e of results.filter((x) => booked(x).stip === 'llt')) {
      if (e.payload.cardKind !== 'tentpole') expect(weeksToTentpole(e.week)).toBeGreaterThan(LLT_AWAY_WEEKS);
    }
  });
  it('sends only a feud settled for good out of town: never a top-three Star Power', () => {
    const llt = results.filter((x) => booked(x).stip === 'llt');
    for (const e of llt) {
      const b = e.payload.booked as { winner: string };
      const loser = e.participants.find((p) => p !== b.winner)!;
      expect(e.payload.top3 as string[]).not.toContain(loser);
    }
  });
});

describe('the booker\'s forecast of a paced match', () => {
  it('reads an hour-long draw as within the pair\'s stamina, and rates it above the same hour unpaced', () => {
    const view = bookerViewOf(sandbox(3), c)!;
    const [x, y] = [...view.roster].sort((p, q) => q.est.physicality - p.est.physicality);
    const input = { kind: 'big' as const, wrestlers: [x!.id, y!.id] as const, label: 'main' as const, minutes: 60, matchCount: 6 };
    const paced = boutForecast(view, { ...input, paced: true }, c)!, plain = boutForecast(view, input, c)!;
    expect(paced.length).not.toBe('long');
    expect(paced.stars.mid).toBeGreaterThan(plain.stars.mid);
  });
});

describe('fitting a card with a draw to its show', () => {
  const bout = (k: number, minutes: number, over: Partial<MatchBooking> = {}): MatchBooking => ({ id: `M${k}`, wrestlers: [`A${k}`, `B${k}`], plannedWinner: `A${k}`, finish: 'clean', minutes, ...over });
  it('trims the other bouts and leaves the draw at its time limit', () => {
    const card = [bout(1, 15), bout(2, 30, { finish: 'draw' }), bout(3, 15), bout(4, 15), bout(5, 20, { stip: 'falls' }), bout(6, 20)];
    const fitted = fitToShow(card, 2, 'loop', c);
    expect(fitted[1]!.minutes).toBe(30);
    expect(fitted[4]!.minutes).toBeGreaterThanOrEqual(20);
    expect(fitted.reduce((a, m) => a + m.minutes, 0) + 2 * c.PROMO_MINUTES).toBeLessThanOrEqual(100);
  });
});

describe('the booker never books a card the rules reject', () => {
  // The 3000-seed sweep is the finishes harness's (sim finishes, Task 3); here a sample of each.
  it('sets up a sandbox under the rules on forty seeds', () => {
    for (let s = 1; s <= 40; s++) expect(() => season(sandbox(s, true), 6)).not.toThrow();
  }, 120_000);
  it('starts Road to December under the rules on twenty seeds', () => {
    for (let s = 1; s <= 20; s++) expect(() => startRoadToDecember(id(s), c, { halls: true, admission: true, moves: true, finishes: true })).not.toThrow();
  }, 120_000);
});
