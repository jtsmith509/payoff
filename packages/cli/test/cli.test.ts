/**
 * Step 12 (brief §7, §6 step 12): `sim run` outputs and `sim replay`. Replay
 * reproduces week W exactly; every output records the run identity; outputs are
 * byte-identical for the same identity.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPinnedConstants } from '@payoff/constants';
import { generateWorld, worldHash } from '@payoff/engine';
import { fingerprint, harnessRow, identityLine, parseSeeds, replay, runIdentity, runWorld } from '../src';

const C = loadPinnedConstants();
const root = mkdtempSync(join(tmpdir(), 'payoff-cli-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const FULL = ['characters.csv', 'events.jsonl', 'ledger.csv', 'matches.csv', 'refusals.csv', 'relationships.csv', 'shows.csv', 'summary.json'];
const full = runWorld({ seed: 5, years: 2, mode: 'full', dir: join(root, 'a'), constants: C });
runWorld({ seed: 5, years: 2, mode: 'full', dir: join(root, 'b'), constants: C });
const read = (dir: string, f: string) => readFileSync(join(root, dir, f), 'utf8');

describe('sim run: full trace', () => {
  it('writes every full-trace file', () => {
    expect(readdirSync(join(root, 'a')).sort()).toEqual(FULL);
  });

  it('every output records the run identity', () => {
    const line = identityLine(runIdentity(5, C));
    for (const f of FULL.filter((x) => x.endsWith('.csv'))) expect(read('a', f).split('\n')[0]).toBe(`# payoff run ${line}`);
    expect(JSON.parse(read('a', 'events.jsonl').split('\n')[0]!)).toEqual({ type: 'run_identity', ...runIdentity(5, C) });
    expect(JSON.parse(read('a', 'summary.json')).identity).toEqual(runIdentity(5, C));
  });

  it('is byte-identical for the same run identity', () => {
    for (const f of FULL) expect(read('b', f)).toBe(read('a', f));
  });

  it('the ledger reconciles to the cent with the final cash', () => {
    const rows = read('a', 'ledger.csv').split('\n').slice(2).filter(Boolean);
    const sum = rows.reduce((a, r) => a + Number(r.split(',')[5]), 0);
    const w0 = generateWorld(runIdentity(5, C), C);
    expect(w0.promotion!.cash + sum).toBe(full.finalCashCents);
  });

  it('one shows row per show, one matches row per match, one refusals row per check', () => {
    const lines = (f: string) => read('a', f).split('\n').slice(2).filter(Boolean).length;
    expect(lines('shows.csv')).toBe(full.counts.show);
    expect(lines('matches.csv')).toBe(full.counts.match_result);
    expect(lines('refusals.csv')).toBe(full.counts.refusal_check);
    expect(read('a', 'events.jsonl').split('\n').filter(Boolean).length - 1).toBe(Object.values(full.counts).reduce((a, b) => a + b, 0)); // minus the identity line
  });

  it('characters carry true grades and each observer\'s estimates', () => {
    const [, header, first] = read('a', 'characters.csv').split('\n');
    const cols = header!.split(',');
    for (const c of ['physicality', 'physicality_floor', 'physicality_ceiling', 'est_owner_physicality', 'est_booker_storytelling', 'est_announcer_persona', 'do_business', 'star_power']) expect(cols).toContain(c);
    const row = first!.split(',');
    expect(Number(row[cols.indexOf('est_booker_physicality')])).toBeGreaterThanOrEqual(0);
  });

  it('summary.json holds the year records, scoreboard and fingerprints', () => {
    const s = JSON.parse(read('a', 'summary.json'));
    expect(s.years.map((y: { year: number }) => y.year)).toEqual([1, 2]);
    expect(s.yearHashes.map((h: { week: number }) => h.week)).toEqual([52, 104]);
    expect(s.scoreboard.find((b: { role: string }) => b.role === 'owner').years).toEqual([1, 2]);
  });
});

describe('sim run: summary mode', () => {
  it('writes only summary.json, and a harness row per run', () => {
    const s = runWorld({ seed: 6, years: 1, mode: 'summary', dir: join(root, 's'), constants: C });
    expect(readdirSync(join(root, 's'))).toEqual(['summary.json']);
    expect(harnessRow(s)).toMatchObject({ seed: 6, scenario: s.identity.scenarioId, constants: s.identity.constantsHash, weeks_run: 52, status: 'running' });
  });
});

describe('sim replay', () => {
  it('reproduces week W exactly: year-end worlds and the week\'s events', () => {
    const r = replay(join(root, 'a'), 60, C);
    expect(r.problems).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.checks).toEqual(['world at week 52 matches', expect.stringMatching(/^week 60: \d+ events identical/)]);
    expect(read('a', 'replay-week-60.jsonl').split('\n').slice(1).filter(Boolean)).toEqual(read('a', 'events.jsonl').split('\n').slice(1).filter((l) => l && JSON.parse(l).week === 60));
  });

  it('the last week also checks the final world', () => {
    expect(replay(join(root, 'a'), 104, C).checks).toContain('final world matches');
  });

  it('detects a recording that doesn\'t match', () => {
    const dir = join(root, 'tampered');
    runWorld({ seed: 5, years: 1, mode: 'full', dir, constants: C });
    const ev = readFileSync(join(dir, 'events.jsonl'), 'utf8').split('\n');
    const k = ev.findIndex((l) => l.includes('"week":30,'));
    ev[k] = ev[k]!.replace('"week":30,', '"week":30,"tampered":true,');
    writeFileSync(join(dir, 'events.jsonl'), ev.join('\n'));
    const r = replay(dir, 30, C);
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toMatch(/week 30: events differ/);
  });

  it('refuses a run made with different constants or out of range', () => {
    const other = { ...C, PRICE_REF: 1.75 } as typeof C;
    expect(replay(join(root, 'a'), 10, other).problems.join(' ')).toMatch(/constants hash/);
    expect(replay(join(root, 'a'), 105, C).problems.join(' ')).toMatch(/outside the run/);
  });
});

describe('helpers', () => {
  it('the CLI fingerprint is the engine\'s worldHash (same SHA-256, native)', () => {
    const w = generateWorld(runIdentity(9, C), C);
    expect(fingerprint(w)).toBe(worldHash(w));
  });

  it('seed lists and ranges', () => {
    expect(parseSeeds('1-3,7,2')).toEqual([1, 2, 3, 7]);
    expect(() => parseSeeds('x')).toThrow(/bad seed/);
  });
});

describe('sim harness', () => {
  it('runs seeds on worker threads and writes the harness outputs and the report', async () => {
    const { runHarness } = await import('../src/harness');
    const dir = join(root, 'harness');
    const agg = await runHarness({ seeds: [1, 2], years: 2, workers: 2, fixedPriceSeeds: [1], reruns: [{ key: 'DEPART_BASE', value: 0.001 }], rerunSeeds: [1], out: dir });
    expect(readdirSync(dir).sort()).toEqual(['benchmark.json', 'calibration-report.md', 'harness.csv', 'metrics.json', 'observations.jsonl']);
    expect(agg.seeds).toBe(2);
    const csv = readFileSync(join(dir, 'harness.csv'), 'utf8').split('\n').filter(Boolean);
    expect(csv).toHaveLength(2 + 4); // comment + header + 2 base + 1 fixed-price + 1 rerun
    expect(readFileSync(join(dir, 'calibration-report.md'), 'utf8')).toContain('`DEPART_BASE` 0.002 → 0.001');
  }, 60_000);
});
