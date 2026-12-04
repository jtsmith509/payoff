/**
 * Personal deals (D156, D157; the salary plan's step 1): the economy version, worth and the market, the opening roster's
 * staggered deals, guarantees in place of the retainer, points in the split, deals at hiring and renewal, and the legacy
 * economy left exactly as it was.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, PAYROLL, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, dealFor, generateDraftPool, generateWorld, marketFactor, nextSigning,
  officeDraft, personalFactor, seedKeyedStream, splitPayoffs, startRoadToDecember, temperament, tick, withEconomy, worldHash, worth, cents,
  type Economy, type TickResult, type World,
} from '../src/index';

const c = loadPinnedConstants();
const t = PAYROLL[1];
const E1: Economy = { version: 1 };
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

function play(w: World, weeks: number): { world: World; results: TickResult[] } {
  const results: TickResult[] = [];
  for (let i = 0; i < weeks && w.status === 'running'; i++) { const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }); results.push(r); w = r.world; }
  return { world: w, results };
}

const legacy = generateWorld(id(4), c);
const deals = generateWorld(id(4), c, { economy: E1 });
const year = play(deals, 60);

describe('worth and the market (D156, D157)', () => {
  it('rises with Star Power, the market and temperament, never below the floor, with finite positive points', () => {
    const a = worth({ starPower: 100, market: 1, temperament: 1 }, t), b = worth({ starPower: 500, market: 1, temperament: 1 }, t);
    expect(b.guarantee).toBeGreaterThan(a.guarantee);
    expect(b.points).toBeGreaterThan(a.points);
    expect(worth({ starPower: 500, market: 1.4, temperament: 1 }, t).guarantee).toBeGreaterThan(b.guarantee);
    expect(worth({ starPower: 500, market: 1, temperament: 1.2 }, t).guarantee).toBeGreaterThan(b.guarantee);
    expect(worth({ starPower: 0, market: 0.7, temperament: 0.7 }, t).guarantee).toBe(t.FLOOR * 100);
    expect(worth({ starPower: 0, market: 0.7, temperament: 0.7 }, t).guarantee % 100).toBe(0); // whole dollars
  });
  it('the market leans on the loop gate; Prestige adds a capped premium; an empty history is the reference', () => {
    expect(marketFactor(null, 0, t)).toBe(1);
    expect(marketFactor(t.GATE_REF * 1.3, 0, t)).toBeCloseTo(1.3);
    expect(marketFactor(t.GATE_REF, t.PRESTIGE_REF, t)).toBeCloseTo(1 + t.PRESTIGE_K);
    expect(marketFactor(t.GATE_REF, t.PRESTIGE_REF * 5, t)).toBeCloseTo(1 + t.PRESTIGE_K);
    expect(marketFactor(0, 0, t)).toBe(t.MARKET_MIN);
    expect(marketFactor(t.GATE_REF * 10, t.PRESTIGE_REF, t)).toBe(t.MARKET_MAX);
  });
  it('temperament reads Ego and Business Sense up, Loyalty down, clamped; the personal factor is keyed by seed and ID alone', () => {
    const ch = deals.characters[deals.promotion!.roster[0]!]!;
    const base = temperament(ch, 0, t);
    expect(temperament(ch, 0.1, t)).toBeCloseTo(Math.min(t.T_MAX, base + 0.1));
    expect(temperament(ch, 99, t)).toBe(t.T_MAX);
    expect(temperament(ch, -99, t)).toBe(t.T_MIN);
    const p = personalFactor(4, 'C0010', t);
    expect(personalFactor(4, 'C0010', t)).toBe(p);
    expect(Math.abs(p)).toBeLessThanOrEqual(t.PERSONAL_MAX);
    expect(personalFactor(5, 'C0010', t)).not.toBe(p);
    expect(seedKeyedStream(4, 'deal_personal', 'C0010')).toEqual(seedKeyedStream(4, 'deal_personal', 'C0010'));
    expect(() => seedKeyedStream(4, 'deal_personal', 'bad key')).toThrow();
  });
  it('division is never an input: the same Star Power, traits and draw make the same deal for a woman as for a man', () => {
    const w = deals.wrestlers[deals.promotion!.roster[0]!]!, ch = deals.characters[w.id]!;
    expect(dealFor(4, w, { ...ch, division: 'women' } as typeof ch, 1, 0, 52, 1, t)).toEqual(dealFor(4, w, ch, 1, 0, 52, 1, t));
  });
});

describe('the controlled split (Codex): the same card and gate, different Star Power', () => {
  it('values the wrestler: at the same position, the higher Star Power takes the larger share, in the ratio of the points', () => {
    const lo = worth({ starPower: 100, market: 1, temperament: 1 }, t), hi = worth({ starPower: 800, market: 1, temperament: 1 }, t);
    const parts = splitPayoffs(cents(100_000), [{ id: 'A', wPos: 1, starPower: 100, points: lo.points }, { id: 'B', wPos: 1, starPower: 800, points: hi.points }]);
    expect(parts[1]!.amount / parts[0]!.amount).toBeCloseTo(hi.points / lo.points, 2);
    expect(parts[0]!.amount + parts[1]!.amount).toBe(100_000);
    // Legacy's (1 + ln(1 + S)) weights the same two only ~1.4×; the deal's points weight them more.
    const old = splitPayoffs(cents(100_000), [{ id: 'A', wPos: 1, starPower: 100 }, { id: 'B', wPos: 1, starPower: 800 }]);
    expect(parts[1]!.amount / parts[0]!.amount).toBeGreaterThan(old[1]!.amount / old[0]!.amount);
  });
});

describe('a world\'s economy (D156)', () => {
  it('legacy is untouched: no economy, no deals, the same world as before the option existed', () => {
    expect(legacy.economy).toBeUndefined();
    expect(Object.values(legacy.wrestlers).some((w) => w.deal)).toBe(false);
    expect(worldHash(generateWorld(id(4), c, {}))).toBe(worldHash(legacy));
    expect(withEconomy(legacy, undefined)).toBe(legacy);
    const r = tick(legacy, { constants: c, hooks: DEFAULT_HOOKS });
    expect(r.ledger.some((e) => e.account === 'guarantee')).toBe(false);
    expect(r.ledger.some((e) => e.account === 'retainer')).toBe(true);
    expect(r.events.some((e) => e.type === 'deal')).toBe(false);
  });
  it('economy 1 differs from legacy only by the economy and the deals at week 0', () => {
    const strip = (w: World) => ({ ...w, economy: undefined, wrestlers: Object.fromEntries(Object.entries(w.wrestlers).map(([k, x]) => { const { deal: _d, ...rest } = x; return [k, rest]; })) });
    expect(JSON.stringify(strip(deals))).toBe(JSON.stringify(strip(legacy)));
    expect(deals.economy).toEqual({ version: 1 });
    expect(withEconomy(deals, E1)).toBe(deals);
  });
  it('gives every opening roster wrestler a first deal, positive and finite, ending between FIRST_TERM_MIN and TERM weeks in, spread out', () => {
    const roster = deals.promotion!.roster;
    const ends = roster.map((x) => deals.wrestlers[x]!.deal!.endsWeek);
    for (const x of roster) {
      const d = deals.wrestlers[x]!.deal!;
      expect(d.key).toBe(`${x}/1`);
      expect(d.guarantee).toBeGreaterThan(0);
      expect(Number.isFinite(d.points) && d.points > 0).toBe(true);
      expect(d.signedWeek).toBe(0);
    }
    expect(Math.min(...ends)).toBeGreaterThanOrEqual(t.FIRST_TERM_MIN);
    expect(Math.max(...ends)).toBe(t.TERM);
    expect(new Set(ends).size).toBeGreaterThan(roster.length / 2);
  });
  it('the sandbox draft and Road to December carry it through their starts', () => {
    const pool = generateDraftPool(id(4), c);
    const d = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { economy: E1 });
    expect(d.economy).toEqual({ version: 1 });
    expect(d.promotion!.roster.every((x) => d.wrestlers[x]!.deal)).toBe(true);
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), c).economy).toBeUndefined();
    const road = startRoadToDecember(id(4), c, { economy: E1 });
    expect(road.world.economy).toEqual({ version: 1 });
    expect(road.world.promotion!.roster.every((x) => road.world.wrestlers[x]!.deal)).toBe(true);
    expect(startRoadToDecember(id(4), c).world.economy).toBeUndefined();
  });
});

describe('a week under economy 1', () => {
  it('pays each roster wrestler his guarantee (not while suspended or away), and no retainer', () => {
    for (const r of year.results) {
      expect(r.ledger.some((e) => e.account === 'retainer')).toBe(false);
      const paid = r.ledger.filter((x) => x.account === 'guarantee');
      // Renewals and signings settle at the start of the week, so the guarantee paid is the deal he holds at its end.
      for (const e of paid) expect(-e.amount).toBe(r.world.wrestlers[e.party!]!.deal!.guarantee);
      const working = r.world.promotion!.roster.filter((x) => !['suspended', 'away'].includes(r.world.wrestlers[x]!.status));
      expect(paid.map((e) => e.party).sort()).toEqual(expect.arrayContaining(working.filter((x) => !r.events.some((ev) => ev.type === 'suspension' && ev.participants.includes(x)))));
    }
  });
  it('splits each night\'s pool exactly, to the cent', () => {
    for (const r of year.results.slice(0, 12)) {
      const rec = r.world.history.at(-1)!;
      for (const s of rec.shows) {
        const day = r.summary.nights.find((n) => n.townId === s.townId)?.day;
        const paid = r.ledger.filter((e) => e.account === 'payoff' && e.townId === s.townId && e.day === day).reduce((a, e) => a - e.amount, 0);
        expect(paid).toBe(s.payoffPool);
      }
    }
  });
  it('renews a due deal at the start of its week at his worth, with the next signing number, and records it', () => {
    const renewals = year.results.flatMap((r) => r.events.filter((e) => e.type === 'deal' && e.payload.kind === 'renewed'));
    expect(renewals.length).toBeGreaterThan(5);
    for (const e of renewals) {
      expect(e.phase).toBe('start_of_week');
      expect(e.payload.endsWeek).toBe(e.week + t.TERM);
      expect(String(e.payload.key)).toMatch(/\/2$/);
    }
    expect(nextSigning({ key: 'C0004/2', guarantee: cents(100), points: 1, signedWeek: 0, endsWeek: 1 })).toBe(3);
  });
  it('gives a hire his first deal when he signs', () => {
    const hires = year.results.flatMap((r) => r.events.filter((e) => e.type === 'hire'));
    const signed = year.results.flatMap((r) => r.events.filter((e) => e.type === 'deal' && e.payload.kind === 'signed'));
    expect(signed.length).toBe(hires.length);
    for (const r of year.results) for (const x of r.world.promotion!.roster) expect(r.world.wrestlers[x]!.deal).toBeDefined();
  });
  it('is deterministic: the same seed plays to the same world', () => {
    expect(worldHash(play(generateWorld(id(4), c, { economy: E1 }), 60).world)).toBe(worldHash(year.world));
  });
});
