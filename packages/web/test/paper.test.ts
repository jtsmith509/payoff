/**
 * The office's paper (D179 slice 1): each wrestler's weekly check and pay slip, read from the week's ledger as it
 * commits; numbered through the run; the last eight weeks kept, and each wrestler's keepsakes.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, cents, startChannelSix, tick, type LedgerEntry, type SimEvent, type World,
} from '@payoff/engine';
import { FIRST_CHECK, PAY_WEEKS, amountWords, checksOf, fileChecks, keepWhy, recordPay, validPayBook, type PayBook, type PayCheck } from '../src/paper';

describe('the checks in the Talent File', () => {
  const check = { id: 'A', week: 40, no: 1011, total: 80457, guarantee: 80457, retainer: 0, nights: [] };
  const kept = { check, why: ['largest', 'first-main', 'classic'] as const };
  const pay = (latest: PayCheck): PayBook => ({ next: latest.no + 1, weeks: [{ week: latest.week, checks: [latest] }], keep: { A: [kept] } });

  it('combines the same payment after a reload and keeps all its distinctions', () => {
    expect(fileChecks(JSON.parse(JSON.stringify(pay(check))), 'A')).toEqual({ latest: kept, kept: [] });
  });
  it('leaves the earlier largest check in the file when a different check pays the same amount', () => {
    const next = { ...check, no: 1024, week: 41 };
    expect(fileChecks(pay(next), 'A')).toEqual({ latest: { check: next, why: [] }, kept: [kept] });
  });
  it('keeps an older payment after the weekly checks expire, and tolerates a missing book', () => {
    expect(fileChecks({ ...pay(check), weeks: [] }, 'A')).toEqual({ latest: null, kept: [kept] });
    expect(fileChecks(undefined, 'A')).toEqual({ latest: null, kept: [] });
  });
});

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

// Twelve weeks of a run under personal deals, the book kept as the page keeps it.
const weeks: Array<{ world: World; ledger: readonly LedgerEntry[]; events: readonly SimEvent[] }> = [];
let book: PayBook | undefined;
{
  let w = startChannelSix(id(4), C, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true }).world;
  for (let k = 0; k < 12 && w.status === 'running'; k++) {
    const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
    book = recordPay(book, r.world.history.at(-1)!.week, r.ledger, r.events);
    weeks.push({ world: r.world, ledger: r.ledger, events: r.events });
    w = r.world;
  }
}

describe('a week\'s checks', () => {
  it('pay each wrestler what the week\'s books paid him, to the cent', () => {
    for (const x of weeks) {
      const rec = x.world.history.at(-1)!;
      const checks = checksOf(rec.week, x.ledger, x.events, 1);
      const paid = Object.entries(rec.pay).filter(([, v]) => v > 0);
      expect(checks.map((c) => c.id).sort()).toEqual(paid.map(([k]) => k).sort());
      for (const c of checks) expect(c.total).toBe(rec.pay[c.id]);
    }
  });

  it('itemise the guarantee and a payoff for each night worked', () => {
    const x = weeks.at(-1)!, rec = x.world.history.at(-1)!;
    for (const c of checksOf(rec.week, x.ledger, x.events, 1)) {
      const mine = x.ledger.filter((e) => e.party === c.id);
      expect(c.guarantee).toBe(-mine.filter((e) => e.account === 'guarantee').reduce((a, e) => a + e.amount, 0));
      expect(c.retainer).toBe(0);
      expect(c.nights.map((n) => n.day)).toEqual(mine.filter((e) => e.account === 'payoff').map((e) => e.day));
      for (const n of c.nights) expect(rec.shows.some((s) => s.townId === n.townId)).toBe(true);
    }
    // Someone worked the main event every night.
    const all = checksOf(rec.week, x.ledger, x.events, 1).flatMap((c) => c.nights);
    expect(new Set(all.filter((n) => n.main).map((n) => n.day)).size).toBe(rec.shows.length);
  });
});

describe('the book', () => {
  const checks = book!.weeks.flatMap((w) => w.checks);
  it('numbers the checks on from the first, never twice', () => {
    expect(new Set(checks.map((c) => c.no)).size).toBe(checks.length);
    const all = weeks.reduce((a, x) => a + checksOf(x.world.history.at(-1)!.week, x.ledger, x.events, 0).length, 0);
    expect(book!.next).toBe(FIRST_CHECK + all);
    for (let k = 1; k < checks.length; k++) expect(checks[k]!.no).toBe(checks[k - 1]!.no + 1);
  });

  it('keeps the last eight weeks', () => {
    expect(book!.weeks.map((w) => w.week)).toEqual(weeks.slice(-PAY_WEEKS).map((x) => x.world.history.at(-1)!.week));
  });

  it('keeps each wrestler\'s largest check, and only one', () => {
    for (const [who, kept] of Object.entries(book!.keep)) {
      const largest = kept.filter((k) => k.why.includes('largest'));
      expect(largest).toHaveLength(1);
      const mine = checks.filter((c) => c.id === who);
      if (mine.length) expect(largest[0]!.check.total).toBeGreaterThanOrEqual(Math.max(...mine.map((c) => c.total)));
    }
  });

  it('loads back as it was saved, and refuses what isn\'t a book', () => {
    expect(validPayBook(JSON.parse(JSON.stringify(book)))).toBe(true);
    expect(validPayBook({ next: 1, weeks: [{ week: 1, checks: [{ id: 'x' }] }], keep: {} })).toBe(false);
    expect(validPayBook(null)).toBe(false);
  });
});

describe('keepsakes', () => {
  const check = (total: number, nights: PayCheck['nights'] = []): PayCheck => ({ id: 'A', no: 1, week: 3, guarantee: total, retainer: 0, nights, total });
  const night = (kind: 'loop' | 'big' | 'tentpole', main: boolean) => ({ day: 'Sat' as const, townId: 'T-A', amount: 0, kind, main });
  it('keep his first main event on a big night once, every Classic, and a larger check than he has had', () => {
    expect(keepWhy(check(100, [night('loop', true)]), [])).toEqual(['largest']);
    expect(keepWhy(check(100, [night('big', true)]), [])).toEqual(['first-main', 'largest']);
    const kept = [{ why: ['first-main', 'largest'] as const, check: check(500) }];
    expect(keepWhy(check(100, [night('big', true)]), kept)).toEqual([]);
    expect(keepWhy(check(100, [night('tentpole', false)]), kept)).toEqual(['classic']);
    expect(keepWhy(check(600), kept)).toEqual(['largest']);
  });

  it('move the largest to a new check and drop an old one kept for nothing else', () => {
    const ledger = (week: number, amount: number): LedgerEntry[] => [{ seq: week, week, day: null, townId: null, account: 'guarantee', amount: cents(-amount), party: 'A' }];
    let b = recordPay(undefined, 1, ledger(1, 100), []);
    b = recordPay(b, 2, ledger(2, 300), []);
    expect(b.keep.A!.map((k) => k.check.week)).toEqual([2]);
    b = recordPay(b, 3, ledger(3, 200), []);
    expect(b.keep.A!.map((k) => k.check.week)).toEqual([2]);
    expect(b.weeks.map((w) => w.checks[0]!.no)).toEqual([FIRST_CHECK, FIRST_CHECK + 1, FIRST_CHECK + 2]);
  });

  it('reads the retainer before personal deals', () => {
    const b = recordPay(undefined, 1, [{ seq: 1, week: 1, day: null, townId: null, account: 'retainer', amount: cents(-5000), party: 'A' }], []);
    expect(b.weeks[0]!.checks[0]).toMatchObject({ retainer: 5000, guarantee: 0, total: 5000 });
  });
});

describe('the amount in words', () => {
  it('writes dollars in words and cents as a fraction', () => {
    expect(amountWords(24550)).toBe('Two hundred forty-five and 50/100');
    expect(amountWords(100)).toBe('One and 00/100');
    expect(amountWords(1_215_007)).toBe('Twelve thousand one hundred fifty and 07/100');
    expect(amountWords(1_000_000_00)).toBe('One million and 00/100');
    expect(amountWords(99)).toBe('No and 99/100');
  });
});
