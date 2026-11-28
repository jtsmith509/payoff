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
import { closingDigest, fingerprint, harnessRow, identityLine, parseSeeds, replay, runIdentity, runWorld } from '../src';

const C = loadPinnedConstants();
const root = mkdtempSync(join(tmpdir(), 'payoff-cli-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const FULL = ['characters.csv', 'events.jsonl', 'facts.jsonl', 'ledger.csv', 'matches.csv', 'refusals.csv', 'relationships.csv', 'runtime.json', 'shows.csv', 'summary.json'];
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
    expect(s.weekDigests).toHaveLength(104);
    expect(new Set(s.weekDigests).size).toBe(104);
  });

  it('the deterministic outputs are byte-identical for the same identity; runtime.json records the runtime', () => {
    for (const f of FULL.filter((x) => x !== 'runtime.json')) expect(read('b', f)).toBe(read('a', f));
    expect(JSON.parse(read('a', 'runtime.json')).runtime).toEqual({ node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch });
  });
});

describe('sim run: summary mode', () => {
  it('writes only summary.json, and a harness row per run', () => {
    const s = runWorld({ seed: 6, years: 1, mode: 'summary', dir: join(root, 's'), constants: C });
    expect(readdirSync(join(root, 's')).sort()).toEqual(['runtime.json', 'summary.json']);
    expect(harnessRow(s)).toMatchObject({ seed: 6, scenario: s.identity.scenarioId, constants: s.identity.constantsHash, weeks_run: 52, status: 'running' });
  });
});

describe('sim replay', () => {
  it('verifies week W against the recording: every closing state up to W, the year-end worlds and the week\'s events', () => {
    const r = replay(join(root, 'a'), 60, C);
    expect(r.problems).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.verified).toBe(true);
    expect(r.reconstructed).toEqual([]);
    expect(r.checks).toEqual(['world at week 52 matches', 'closing state of weeks 1–60 matches the recorded digests', expect.stringMatching(/^week 60: \d+ events identical/)]);
    expect(read('a', 'replay-week-60.jsonl').split('\n').slice(1).filter(Boolean)).toEqual(read('a', 'events.jsonl').split('\n').slice(1).filter((l) => l && JSON.parse(l).week === 60));
  });

  it('emits the reconstructed closing state and a manifest with the runtime', () => {
    const r = replay(join(root, 'a'), 60, C);
    const world = JSON.parse(read('a', 'replay-week-60-world.json'));
    expect(world.week).toBe(60);
    expect(closingDigest(world)).toBe(JSON.parse(read('a', 'summary.json')).weekDigests[59]);
    expect(fingerprint(world)).toBe(fingerprint(r.world!));
    const m = JSON.parse(read('a', 'replay-week-60.json'));
    expect(m).toMatchObject({ week: 60, ok: true, verified: true, replayRuntime: { node: process.version }, recordedRuntime: { node: process.version } });
  });

  it('the last week also checks the final world', () => {
    expect(replay(join(root, 'a'), 104, C).checks).toContain('final world matches');
  });

  it('detects events that don\'t match the recording', () => {
    const dir = join(root, 'tampered');
    runWorld({ seed: 5, years: 1, mode: 'full', dir, constants: C });
    const ev = readFileSync(join(dir, 'events.jsonl'), 'utf8').split('\n');
    const k = ev.findIndex((l) => l.includes('"week":30,'));
    ev[k] = ev[k]!.replace('"week":30,', '"week":30,"tampered":true,');
    writeFileSync(join(dir, 'events.jsonl'), ev.join('\n'));
    const r = replay(dir, 30, C);
    expect(r.ok).toBe(false);
    expect(r.verified).toBe(false);
    expect(r.problems[0]).toMatch(/week 30: events differ/);
  });

  it('detects a mid-year closing state that doesn\'t match, and names the first week it differs', () => {
    const dir = join(root, 'tampered-digest');
    runWorld({ seed: 5, years: 1, mode: 'summary', dir, constants: C });
    const s = JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8'));
    s.weekDigests[19] = '0000000000000000';
    writeFileSync(join(dir, 'summary.json'), JSON.stringify(s));
    const r = replay(dir, 30, C);
    expect(r.ok).toBe(false);
    expect(r.problems).toEqual(['closing state first differs from the recording at week 20']);
  });

  it('a summary-mode run is reconstructed, not verified: its events have nothing to compare against', () => {
    const r = replay(join(root, 's'), 30, C);
    expect(r.ok).toBe(true);
    expect(r.verified).toBe(false);
    expect(r.checks).toEqual(['closing state of weeks 1–30 matches the recorded digests']);
    expect(r.reconstructed).toEqual([expect.stringMatching(/^week 30's \d+ events \(summary-mode run/)]);
  });

  it('a recording without digests or runtime is reconstructed between year ends, with warnings', () => {
    const dir = join(root, 'old');
    runWorld({ seed: 5, years: 1, mode: 'full', dir, constants: C });
    const s = JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8'));
    delete s.weekDigests;
    writeFileSync(join(dir, 'summary.json'), JSON.stringify(s));
    rmSync(join(dir, 'runtime.json'));
    const r = replay(dir, 30, C);
    expect(r.ok).toBe(true);
    expect(r.verified).toBe(false);
    expect(r.reconstructed).toEqual(['world at the close of week 30 (no recorded digest or fingerprint for that week)']);
    expect(r.warnings).toHaveLength(2);
    expect(replay(dir, 52, C).verified).toBe(true); // a year end still has its full fingerprint
  });

  it('warns when the recording was made on a different runtime', () => {
    const dir = join(root, 'other-runtime');
    runWorld({ seed: 5, years: 1, mode: 'full', dir, constants: C });
    const rt = JSON.parse(readFileSync(join(dir, 'runtime.json'), 'utf8'));
    rt.runtime.node = 'v24.0.0';
    writeFileSync(join(dir, 'runtime.json'), JSON.stringify(rt));
    const r = replay(dir, 10, C);
    expect(r.ok).toBe(true);
    expect(r.warnings).toEqual([expect.stringMatching(/^recorded on node v24\.0\.0 .* replayed on node /)]);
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

  it('the closing digest changes when any live state changes, and ignores nothing the next week reads', () => {
    const w = generateWorld(runIdentity(9, C), C);
    const d = closingDigest(w);
    expect(d).toMatch(/^[0-9a-f]{16}$/);
    expect(closingDigest(JSON.parse(JSON.stringify(w)))).toBe(d);
    const edit = (f: (x: Record<string, any>) => void) => { const x = JSON.parse(JSON.stringify(w)); f(x); return closingDigest(x); }; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(edit((x) => { x.rng.match[0] ^= 1; })).not.toBe(d);
    expect(edit((x) => { x.promotion.cash += 1; })).not.toBe(d);
    expect(edit((x) => { x.estimates[0].e += 1e-9; })).not.toBe(d);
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
    const agg = await runHarness({ seeds: [1, 2], years: 2, workers: 2, fixedPriceSeeds: [1], reruns: [{ DEPART_BASE: 0.0005 }], rerunSeeds: [1], out: dir });
    expect(readdirSync(dir).sort()).toEqual(['benchmark.json', 'calibration-report.md', 'harness.csv', 'metrics.json', 'observations.jsonl']);
    expect(agg.seeds).toBe(2);
    const csv = readFileSync(join(dir, 'harness.csv'), 'utf8').split('\n').filter(Boolean);
    expect(csv).toHaveLength(2 + 4); // comment + header + 2 base + 1 fixed-price + 1 rerun
    expect(readFileSync(join(dir, 'calibration-report.md'), 'utf8')).toContain('`DEPART_BASE` 0.001 → 0.0005');
  }, 60_000);
});

describe('sim incident', () => {
  const script = (...specs: string[]) => async (ctx: { round: 1 | 2 }) => (await import('../src/incident')).parseChoice(specs[ctx.round - 1]!);

  it('one case, one answer: the headline, the request, the effects and the truth are all the forced case (Codex seed 3 reproduction)', async () => {
    const { runIncident } = await import('../src/incident');
    const r = await runIncident({ seed: 3, week: 162, constants: C, decide: script('right') });
    expect(r.found).toBe(true);
    const id = r.incident!;
    const [, night, matchId] = /^W(\d+)-(\w{3})\/(.+)$/.exec(id)!.slice(1);
    expect(night).toBe('Mon');
    expect(matchId).toBeDefined();
    expect(r.requests.map((q) => q.id)).toEqual([id]);
    expect(r.requests[0]!.offenders).toHaveLength(1);
    const offender = r.requests[0]!.offenders[0]!;
    const text = r.lines.join('\n');
    expect(text).toContain('Monday night');
    expect(text).not.toContain('undefined');
    expect(r.lines.filter((l) => l.includes('free return show') || l.includes('no return show'))).toHaveLength(1);
    expect(r.caseEvents.filter((e) => e.type === 'recovery').map((e) => e.payload.offenders)).toEqual([[offender]]);
    expect(r.caseEvents.every((e) => e.payload.incident === id)).toBe(true);
  }, 120_000);

  it('verify, then fire: the finding and the release are this case\'s; exact numbers appear only in the truth panel', async () => {
    const { runIncident } = await import('../src/incident');
    const r = await runIncident({ seed: 7, week: 104, constants: C, decide: script('verify', 'fire') });
    const id = r.incident!;
    expect(r.requests.map((q) => [q.id, q.phase])).toEqual([[id, 'first'], [id, 'after_finding']]);
    const offender = r.requests[0]!.offenders[0]!;
    expect(r.caseEvents.filter((e) => e.type === 'booker_finding').map((e) => e.payload.about)).toEqual([offender]);
    expect(r.caseEvents.filter((e) => e.type === 'release').map((e) => e.payload.wrestlerId)).toEqual([offender]);
    const text = r.lines.join('\n');
    for (const s of ['WHAT REACHED YOUR DESK THIS WEEK', 'NO DECISION IN MAT FEATURE', 'Office memo · from', 'While you were out', 'Re: looking into it', 'is released', 'BEHIND THE SCENES']) expect(text).toContain(s);
    const before = text.slice(0, text.indexOf('BEHIND THE SCENES'));
    expect(before).not.toMatch(/Do Business \d|honesty \d|popularity|[+−-]\d+ popularity/);
    const again = await runIncident({ seed: 7, week: 104, constants: C, decide: script('verify', 'fire') });
    expect(again.lines).toEqual(r.lines);
  }, 120_000);

  it('the player\'s request is exactly the AI owner\'s: the same case, phase, evidence and roster availability', async () => {
    const { runIncident } = await import('../src/incident');
    const ai = await runIncident({ seed: 7, week: 104, constants: C, decide: async () => 'ai' });
    const player = await runIncident({ seed: 7, week: 104, constants: C, decide: script('right') });
    expect(player.requests[0]).toEqual(ai.requests[0]);
    expect(ai.requests[0]!.available).toBeGreaterThan(0);
  }, 120_000);

  it('a fold during the incident week closes the case and is reported, not a crash', async () => {
    const { runIncident } = await import('../src/incident');
    const { validateConstants } = await import('@payoff/constants');
    const broke = validateConstants({ ...C, STARTING_CASH: 0, OVERHEAD_WEEKLY: 100_000 });
    const r = await runIncident({ seed: 7, week: 0, constants: broke, decide: script('right') });
    expect(r.found).toBe(true);
    expect(r.lines.join('\n')).toContain('The case closed unanswered');
  }, 120_000);

  it('refuses conflicting or illegal commands before the week runs (Codex 0.7.0 review)', async () => {
    const { runIncident } = await import('../src/incident');
    const conflict = await runIncident({ seed: 7, week: 104, constants: C, decide: script('verify+fire') });
    expect(conflict.rejected).toMatch(/can't be combined/);
    expect(conflict.caseEvents.some((e) => e.type === 'recovery' || e.type === 'recovery_deferred')).toBe(false);
    const long = await runIncident({ seed: 7, week: 104, constants: C, decide: script('suspend:9') });
    expect(long.rejected).toMatch(/2–8 weeks/);
    expect(long.lines.join('\n')).toContain('Not allowed: a suspension is 2–8 weeks');
  }, 120_000);

  it('a firing is described as the engine applies it: goodwill without a return show', async () => {
    const { runIncident } = await import('../src/incident');
    const r = await runIncident({ seed: 7, week: 104, constants: C, decide: script('fire') });
    const text = r.lines.join('\n');
    expect(text).toContain('no return show needed');
    expect(text).not.toContain('a free return show is promised');
    expect(r.caseFacts.find((f) => f.claim === 'recovery')!.content).toMatchObject({ fire: true });
  }, 120_000);

  it('parses choices', async () => {
    const { parseChoice } = await import('../src/incident');
    expect(parseChoice('suspend:4+right')).toMatchObject({ suspendWeeks: 4, makeItRight: true, fire: false, verify: false });
    expect(parseChoice('ai')).toBe('ai');
    expect(() => parseChoice('banish')).toThrow(/unknown choice/);
    expect(() => parseChoice('verify+right')).toThrow(/can't be combined/);
    expect(() => parseChoice('fire+suspend:4')).toThrow(/not both/);
  });
});
