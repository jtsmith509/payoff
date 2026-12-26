/**
 * The `sim` command (brief §7, §6 step 12).
 *
 *   pnpm sim run --seed 1 [--seeds 1-10 | 1,4,9] [--years 30] [--mode full|summary] [--out out]
 *   pnpm sim replay --dir out/seed-1 --week 523
 *
 * `run` writes each seed to <out>/seed-<n>/ and, in summary mode, a harness.csv row per seed to
 * <out>/harness.csv. Timings go to <out>/benchmark.json (with the machine, worker count and mode);
 * every other output is byte-identical for the same run identity.
 */
import { writeFileSync } from 'node:fs';
import { cpus, platform, release } from 'node:os';
import { join } from 'node:path';
import { loadPinnedConstants } from '@payoff/constants';
import { CsvWriter, ensureDir, identityLine } from './outputs';
import { HARNESS_COLUMNS, harnessRow, parseSeeds, runWorld, type OutputMode } from './run';
import { replay } from './replay';
import { createInterface } from 'node:readline/promises';
import { parseChoice, runIncident, type Decide } from './incident';
import { runHarness } from './harness';
import { runDraftHarness } from './draft-harness';
import { runCheapRoster } from './cheap-roster';
import { runPayTricks } from './pay-tricks';
import { runPayHarness } from './pay-harness';
import { runOpeningPayHarness } from './opening-pay-harness';
import { runStyleHarness } from './style-harness';
import { runPremiseHarness } from './premise-harness';
import { runRoutesHarness } from './routes-harness';
import { runTownsHarness } from './towns-harness';
import { runSettledHarness } from './settled-harness';
import { runStyleFitHarness } from './stylefit-harness';
import { runMovesHarness } from './moves-harness';
import { runFinishesHarness } from './finishes-harness';
import { runFeudsHarness } from './feuds-harness';
import { PROMO_POLICIES, runPromosHarness, type PromoPolicy } from './promos-harness';
import { runMapHarness } from './map-harness';
import { runPresenceHarness } from './presence-harness';
import { runTvHarness } from './tv-harness';
import { AIR_PLANS, runAirHarness, runAirStudy, runWorth, type AirPlan } from './air-harness';
import { runDtHarness } from './deals-tv-harness';
import { runChampionHarness } from './champion-harness';
import { runBeltHarness } from './belt-harness';
import { runSaturdaysHarness } from './saturdays-harness';
import { BIDS_POLICIES, runBidsHarness, type BidsPolicy } from './bids-harness';
import { runRentHarness } from './rent-harness';
import { runRoadHarness } from './road-harness';
import { pageWorld, setHarnessMoves, setHarnessAdmission, setHarnessDecember, setHarnessFeuds, setHarnessFinishes, setHarnessHalls, setHarnessOffers, setHarnessPromoEnds, setHarnessPromos } from './rules';
import { runTalentHarness } from './talent-harness';
import { VARIANTS, runBookerHarness } from './booker-harness';

function arg(args: readonly string[], name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
}

function args(all: readonly string[], name: string): string[] {
  const out: string[] = [];
  all.forEach((a, i) => { if (a === `--${name}` && all[i + 1] !== undefined) out.push(all[i + 1]!); });
  return out;
}

async function harness(rest: readonly string[]): Promise<number> {
  const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-100');
  // --rerun KEY=VALUE or KEY=VALUE,KEY2=VALUE2 (one variant changing several constants together)
  const reruns = args(rest, 'rerun').map((spec) => {
    const set: Record<string, number> = {};
    for (const part of spec.split(',')) {
      const [key, value] = part.split('=');
      if (!key || value === undefined || !Number.isFinite(Number(value))) throw new Error(`--rerun must be KEY=VALUE[,KEY=VALUE…], got ${spec}`);
      set[key] = Number(value);
    }
    return set;
  });
  const out = arg(rest, 'out') ?? 'out/harness';
  const fin = arg(rest, 'finishes');
  if (fin !== undefined && fin !== 'on' && fin !== 'off') { console.error('--finishes takes on or off'); return 2; }
  const pro = arg(rest, 'promos');
  if (pro !== undefined && pro !== 'on' && pro !== 'off') { console.error('--promos takes on or off'); return 2; }
  const agg = await runHarness({
    seeds, years: Number(arg(rest, 'years') ?? 30), workers: Number(arg(rest, 'workers') ?? Math.max(1, cpus().length)),
    fixedPriceSeeds: parseSeeds(arg(rest, 'fixed-price-seeds') ?? (seeds.length >= 20 ? seeds.slice(0, 20).join(',') : seeds.join(','))),
    reruns, rerunSeeds: parseSeeds(arg(rest, 'rerun-seeds') ?? seeds.slice(0, 20).join(',')), out, ...(fin === 'on' ? { finishes: true } : {}), ...(pro === 'on' ? { promos: true } : {}),
  });
  const n = (s: string) => agg.metrics.filter((m) => m.status === s).length;
  console.log(`calibration report: ${n('meets')} meet, ${n('misses')} miss, ${n('reported')} reported, ${n('unavailable')} unavailable → ${join(out, 'calibration-report.md')}`);
  return 0;
}

async function main(argv: readonly string[]): Promise<number> {
  const [cmd, ...args] = argv;
  const c = loadPinnedConstants();
  if (cmd === 'run') {
    const seeds = parseSeeds(arg(args, 'seeds') ?? arg(args, 'seed') ?? '1');
    const years = Number(arg(args, 'years') ?? 30);
    const mode = (arg(args, 'mode') ?? (seeds.length > 1 ? 'summary' : 'full')) as OutputMode;
    if (mode !== 'full' && mode !== 'summary') throw new Error(`--mode must be full or summary, got ${mode}`);
    if (!(years > 0)) throw new Error(`--years must be positive, got ${years}`);
    const out = ensureDir(arg(args, 'out') ?? 'out');
    const harness = mode === 'summary' ? new CsvWriter(out, 'harness.csv', HARNESS_COLUMNS, `harness: one row per run; seeds ${seeds.length}; each row carries its run identity`) : null;
    const timings: Array<{ seed: number; ms: number; weeks: number }> = [];
    for (const seed of seeds) {
      const t0 = performance.now();
      const s = runWorld({ seed, years, mode, dir: join(out, `seed-${seed}`), constants: c });
      const ms = performance.now() - t0;
      timings.push({ seed, ms: Math.round(ms), weeks: s.weeksRun });
      harness?.row(harnessRow(s));
      console.log(`seed ${seed}: ${s.status} after ${s.weeksRun} weeks, cash $${(s.finalCashCents / 100).toFixed(2)}, owner ${s.archetype} (${(ms / 1000).toFixed(2)} s)  [${identityLine(s.identity)}]`);
    }
    harness?.close();
    writeFileSync(join(out, 'benchmark.json'), JSON.stringify({
      note: 'Timings are not deterministic and are not part of the run outputs.',
      machine: { cpu: cpus()[0]?.model ?? 'unknown', cores: cpus().length, platform: platform(), release: release(), node: process.version },
      workers: 1, mode, years, runs: timings,
      meanSecondsPer30Years: timings.reduce((a, t) => a + t.ms / Math.max(1, t.weeks), 0) / timings.length * 1560 / 1000,
    }, null, 2) + '\n');
    return 0;
  }
  if (cmd === 'harness') return harness(args_(argv));
  if (cmd === 'draft') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-50');
    const out = arg(rest, 'out') ?? 'out/draft';
    const { report } = runDraftHarness(seeds, out);
    console.log(report);
    return 0;
  }
  if (cmd === 'talent') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-20');
    const { report } = runTalentHarness(seeds, Number(arg(rest, 'years') ?? 5), arg(rest, 'out') ?? 'out/talent');
    console.log(report);
    return 0;
  }
  if (cmd === 'booker') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-8');
    const names = (arg(rest, 'variants') ?? 'current').split(',');
    const unknown = names.filter((n) => !VARIANTS[n]);
    if (unknown.length) { console.error(`unknown variant: ${unknown.join(', ')} (known: ${Object.keys(VARIANTS).join(', ')})`); return 2; }
    const { report } = runBookerHarness(seeds, c, arg(rest, 'out') ?? 'out/booker', names.map((n) => VARIANTS[n]!));
    console.log(report);
    return 0;
  }
  // The scenario harnesses' move-rules switch (I276): `--moves on|off` starts each as a new game does, with or without them.
  {
    const m = arg(args_(argv), 'moves');
    if (m === 'on' || m === 'off') setHarnessMoves(m === 'on');
    else if (m !== undefined) { console.error('--moves takes on or off'); return 2; }
    const hl = arg(args_(argv), 'halls');
    if (hl === 'on' || hl === 'off') setHarnessHalls(hl === 'on');
    else if (hl !== undefined) { console.error('--halls takes on or off'); return 2; }
    const ad = arg(args_(argv), 'admission');
    if (ad === 'on' || ad === 'off') setHarnessAdmission(ad === 'on');
    else if (ad !== undefined) { console.error('--admission takes on or off'); return 2; }
    const fn = arg(args_(argv), 'finishes');
    if (fn === 'on' || fn === 'off') setHarnessFinishes(fn === 'on');
    else if (fn !== undefined) { console.error('--finishes takes on or off'); return 2; }
    // The feud rules' switch (D209); `sim feuds` reads its own --feuds.
    const fd = cmd === 'feuds' ? undefined : arg(args_(argv), 'feuds');
    if (fd === 'on' || fd === 'off') setHarnessFeuds(fd === 'on');
    else if (fd !== undefined) { console.error('--feuds takes on or off'); return 2; }
    // The promo rules' switch (D211); `sim promos` runs its own policies.
    const pr = cmd === 'promos' ? undefined : arg(args_(argv), 'promos');
    if (pr === 'on' || pr === 'off') setHarnessPromos(pr === 'on');
    else if (pr !== undefined) { console.error('--promos takes on or off'); return 2; }
    // The promo ends' switch (D218).
    const pe = arg(args_(argv), 'promo-ends');
    if (pe === 'on' || pe === 'off') setHarnessPromoEnds(pe === 'on');
    else if (pe !== undefined) { console.error('--promo-ends takes on or off'); return 2; }
    const of = arg(args_(argv), 'offers');
    const dc = arg(args_(argv), 'december');
    if (dc === 'on' || dc === 'off') setHarnessDecember(dc === 'on');
    else if (dc !== undefined) { console.error('--december takes on or off'); return 2; }
    if (of === 'on' || of === 'off') setHarnessOffers(of === 'on');
    else if (of !== undefined) { console.error('--offers takes on or off'); return 2; }
    // The calibrated mixes: none (as built), the move rules, then the hall rules on them, then admission (0.59.0's New
    // Game), and the hall and admission rules without moves (a New Game since 0.60.0, D203). Any other is judged on the
    // bars of the rules it has, set for none of them.
    {
      const pw = pageWorld();
      const ok = pw.admission ? !!pw.halls : !pw.halls || !!pw.moves;
      if (!ok) console.error('note: this mix of the move, hall and admission rules is uncalibrated: its runs are judged on the bars of the rules it has');
    }
  }
  if (cmd === 'air') {
    // The broadcast's offers over two years of a new career (I439).
    const rest = args_(argv), out = arg(rest, 'out') ?? 'out/air';
    if (rest.includes('--worth')) {
      console.log(await runWorth(parseSeeds(arg(rest, 'seeds') ?? '1-60'), out, Number(arg(rest, 'times') ?? 1)));
      return 0;
    }
    const plans = arg(rest, 'plans')?.split(',') ?? AIR_PLANS, strange = plans.find((p) => !(AIR_PLANS as readonly string[]).includes(p));
    if (strange !== undefined) throw new Error(`sim air: no plan called ${strange}; there are ${AIR_PLANS.join(', ')}`);
    const study = arg(rest, 'study');
    if (study) {
      console.log(await runAirStudy(parseSeeds(arg(rest, 'seeds') ?? '901-940'), out, study, plans as AirPlan[]));
      return 0;
    }
    const { report, passed } = await runAirHarness(parseSeeds(arg(rest, 'seeds') ?? '1-120'), out, c, plans as AirPlan[], Number(arg(rest, 'weeks') ?? 104));
    console.log(report);
    return passed ? 0 : 1;
  }
  if (cmd === 'tv') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report } = runTvHarness(seeds, c, arg(rest, 'out') ?? 'out/tv');
    console.log(report);
    return 0;
  }
  if (cmd === 'dealstv') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-60');
    const { report } = runDtHarness(seeds, Number(arg(rest, 'years') ?? 2), arg(rest, 'out') ?? 'out/dealstv', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'champion') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report } = runChampionHarness(seeds, c, arg(rest, 'out') ?? 'out/champion');
    console.log(report);
    return 0;
  }
  if (cmd === 'belt') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report } = runBeltHarness(seeds, c, arg(rest, 'out') ?? 'out/belt');
    console.log(report);
    return 0;
  }
  if (cmd === 'road') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runRoadHarness(seeds, c, arg(rest, 'out') ?? 'out/road');
    console.log(report);
    return 0;
  }
  if (cmd === 'bids') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const only = arg(rest, 'policies')?.split(',') as BidsPolicy[] | undefined;
    if (only?.some((p) => !BIDS_POLICIES.includes(p))) { console.error(`--policies takes ${BIDS_POLICIES.join(',')}`); return 2; }
    const { report } = runBidsHarness(seeds, c, arg(rest, 'out') ?? 'out/bids', only ?? BIDS_POLICIES);
    console.log(report);
    return 0;
  }
  if (cmd === 'rent') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-50');
    // Each rate is dollars a seat and the venue's share of the gate, e.g. 0.4/0 or 0.25/0.1.
    const rates = (arg(rest, 'rates') ?? '0.25/0.1,0.4/0,0.5/0').split(',').map((x) => { const [p, g] = x.split('/').map(Number); return { perSeat: p!, gateShare: g ?? 0.1 }; });
    if (rates.some((r) => !(r.perSeat > 0) || !(r.gateShare >= 0 && r.gateShare < 1))) { console.error('--rates takes dollars a seat and a gate share, e.g. 0.4/0,0.25/0.1'); return 2; }
    const cashes = (arg(rest, 'cash') ?? String(c.STARTING_CASH)).split(',').map(Number);
    if (cashes.some((x) => !(x > 0))) { console.error('--cash takes opening cash in dollars, e.g. 100000,30000'); return 2; }
    const { report } = runRentHarness(seeds, rates, c, arg(rest, 'out') ?? 'out/rent', cashes);
    console.log(report);
    return 0;
  }
  if (cmd === 'saturdays') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runSaturdaysHarness(seeds, c, arg(rest, 'out') ?? 'out/saturdays');
    console.log(report);
    return 0;
  }
  if (cmd === 'cheaproster') {
    const seeds = parseSeeds(arg(args, 'seeds') ?? '201-240');
    console.log(await runCheapRoster(seeds, arg(args, 'out') ?? 'out/cheaproster', Number(arg(args, 'workers') ?? 4), args.includes('--draft')));
    return 0;
  }
  if (cmd === 'paytricks') {
    const seeds = parseSeeds(arg(args, 'seeds') ?? '1-40');
    console.log(await runPayTricks(seeds, arg(args, 'out') ?? 'out/paytricks', Number(arg(args, 'workers') ?? 4)));
    return 0;
  }
  if (cmd === 'opening-pay') {
    const seeds = parseSeeds(arg(args, 'seeds') ?? '1-40');
    console.log(runOpeningPayHarness(seeds, Number(arg(args, 'years') ?? 1), arg(args, 'out') ?? 'out/opening-pay', c));
    return 0;
  }
  if (cmd === 'pay') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report, passed } = runPayHarness(seeds, Number(arg(rest, 'years') ?? 5), arg(rest, 'out') ?? 'out/pay');
    console.log(report);
    return passed ? 0 : 1;
  }
  if (cmd === 'style') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report, passed } = runStyleHarness(seeds, Number(arg(rest, 'years') ?? 2), arg(rest, 'out') ?? 'out/style', c);
    console.log(report);
    return passed ? 0 : 1;
  }
  if (cmd === 'routes') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runRoutesHarness(seeds, arg(rest, 'out') ?? 'out/routes', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'towns') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runTownsHarness(seeds, arg(rest, 'out') ?? 'out/towns', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'settled') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runSettledHarness(seeds, arg(rest, 'out') ?? 'out/settled', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'map') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-10');
    const { report } = runMapHarness(seeds, arg(rest, 'out') ?? 'out/map', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'stylefit') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runStyleFitHarness(seeds, arg(rest, 'out') ?? 'out/stylefit', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'finishes') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-100');
    const setup = arg(rest, 'setup');
    const { report, passed } = runFinishesHarness(seeds, setup ? parseSeeds(setup) : [], arg(rest, 'out') ?? 'out/finishes', c);
    console.log(report);
    return passed ? 0 : 1;
  }
  if (cmd === 'feuds') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const feuds = arg(rest, 'feuds');
    if (feuds !== undefined && feuds !== 'on' && feuds !== 'off') { console.error('--feuds takes on or off'); return 2; }
    const grow = arg(rest, 'grow');
    if (grow !== undefined && !Number.isFinite(Number(grow))) { console.error('--grow takes a number'); return 2; }
    const { report } = runFeudsHarness(seeds, arg(rest, 'out') ?? 'out/feuds', c, { ...(feuds ? { feuds } : {}), ...(grow !== undefined ? { grow: Number(grow) } : {}) });
    console.log(report);
    return 0;
  }
  if (cmd === 'promos') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const policy = arg(rest, 'policy');
    const policies = policy?.split(',');
    if (policies !== undefined && !policies.every((p) => PROMO_POLICIES.includes(p as PromoPolicy))) { console.error(`--policy takes ${PROMO_POLICIES.join(', ')} (several with commas)`); return 2; }
    const weeks = arg(rest, 'weeks');
    if (weeks !== undefined && !(Number.isInteger(Number(weeks)) && Number(weeks) > 0)) { console.error('--weeks takes a whole number of weeks'); return 2; }
    // The promo ends' sizes for a sweep (D218).
    const opener = arg(rest, 'opener'), closer = arg(rest, 'closer');
    if (opener !== undefined && !(Number(opener) > 0)) { console.error('--opener takes a rating multiplier, e.g. 1.04'); return 2; }
    if (closer !== undefined && !(Number(closer) >= 0)) { console.error('--closer takes a share of the crowd, e.g. 0.03'); return 2; }
    const sweep = { ...(opener !== undefined ? { opener: Number(opener) } : {}), ...(closer !== undefined ? { closer: Number(closer) } : {}) };
    const { report } = runPromosHarness(seeds, arg(rest, 'out') ?? 'out/promos', c, { ...(policies ? { policies: policies as PromoPolicy[] } : {}), ...(weeks ? { weeks: Number(weeks) } : {}), sweep });
    console.log(report);
    return 0;
  }
  if (cmd === 'moves') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-25');
    const { report } = runMovesHarness(seeds, arg(rest, 'out') ?? 'out/moves', c);
    console.log(report);
    return 0;
  }
  if (cmd === 'premise') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report, passed } = runPremiseHarness(seeds, Number(arg(rest, 'years') ?? 1), arg(rest, 'out') ?? 'out/premise', c);
    console.log(report);
    return passed ? 0 : 1;
  }
  if (cmd === 'presence') {
    const rest = args_(argv);
    const seeds = parseSeeds(arg(rest, 'seeds') ?? '1-40');
    const { report, passed } = runPresenceHarness(seeds, arg(rest, 'out') ?? 'out/presence', c);
    console.log(report);
    return passed ? 0 : 1;
  }
  if (cmd === 'incident') {
    // --choose / --then: the first and (after "verify") the second decision; without them, a prompt on a terminal, else the AI owner.
    const specs = [arg(args, 'choose'), arg(args, 'then')];
    const rl = specs[0] === undefined && process.stdin.isTTY === true ? createInterface({ input: process.stdin, output: process.stdout }) : null;
    const decide: Decide = async (ctx) => {
      const spec = specs[ctx.round - 1];
      if (spec !== undefined) return parseChoice(spec);
      if (!rl) return 'ai';
      for (;;) {
        const answer = (await rl.question('  Your decision (or "ai"): ')).trim();
        try { return parseChoice(answer || 'ai'); } catch (e) { console.log(`  ${(e as Error).message}`); }
      }
    };
    return runIncident({ seed: Number(arg(args, 'seed') ?? 7), week: Number(arg(args, 'week') ?? 104), constants: c, decide, print: (l) => console.log(l) })
      .then((r) => { rl?.close(); return !r.found ? 1 : r.rejected ? 2 : 0; });
  }
  if (cmd === 'replay') {
    const dir = arg(args, 'dir');
    const week = Number(arg(args, 'week'));
    if (!dir) throw new Error('replay needs --dir <run directory>');
    const r = replay(dir, week, c);
    for (const x of r.checks) console.log(`verified       ${x}`);
    for (const x of r.reconstructed) console.log(`reconstructed  ${x}`);
    for (const x of r.warnings) console.warn(`warning        ${x}`);
    for (const x of r.problems) console.error(`FAIL           ${x}`);
    const files = `${join(dir, `replay-week-${week}.jsonl`)}, ${join(dir, `replay-week-${week}-world.json`)}, manifest ${join(dir, `replay-week-${week}.json`)}`;
    if (!r.ok) console.log(`replay of week ${week}: DIFFERS from the recording`);
    else if (r.verified) console.log(`replay of week ${week}: verified against the recording (closing state and ${r.events.length} events) → ${files}`);
    else console.log(`replay of week ${week}: reconstructed; no comparison failed, but not everything could be checked (see above) → ${files}`);
    return r.ok ? 0 : 1;
  }
  console.error('usage:\n  sim draft --seeds 1-50 [--out out/draft]\n  sim champion --seeds 1-40 [--out out/champion]\n  sim belt --seeds 1-40 [--out out/belt]\n  sim saturdays --seeds 1-25 [--out out/saturdays]\n  sim road --seeds 1-25 [--moves on|off] [--december on|off] [--out out/road]\n  sim finishes --seeds 1-100 [--setup 1-3000] [--out out/finishes]\n  sim feuds --seeds 1-40 [--feuds on|off] [--grow 1.8] [--out out/feuds]\n  sim promos --seeds 1-40 [--policy off|booker|match|self|develop|ends[,…]] [--weeks 52] [--opener 1.04] [--closer 0.03] [--out out/promos]\n  sim rent --seeds 1-100 [--rates 0.27/0,0.3/0] [--cash 100000,30000] [--out out/rent]\n  sim air --seeds 1-120 [--weeks 104] [--plans none,booker,...] [--out out/air]\n  sim air --study ledger|heat|once|rest|lasting --seeds 901-940 [--plans booker,reader]\n  sim air --worth --seeds 1-60 [--times 1] [--out out/air]\n  sim bids --seeds 1-40 [--policies local,hour,...] [--moves on|off] [--out out/bids]\n  (champion, belt, saturdays, tv, road and bids take --moves on|off: the rules a new game starts with, with or without the move rules; --halls on|off the same for the hall rent, --admission on|off for the Saturday price, --finishes on|off for falls, draws and stipulations, --feuds on|off for declared and grown feuds, --promos on|off for the promo rules, --promo-ends on|off for the promo ends, and for sim tv --offers on|off for the offers; sim harness takes --finishes on and --promos on too)\n  sim cheaproster [--draft] [--seeds 201-240] [--workers 4] [--out out/cheaproster]\n  sim paytricks [--seeds 1-40] [--workers 4] [--out out/paytricks]\n  sim pay --seeds 1-40 [--years 5] [--out out/pay]\n  sim dealstv --seeds 1-60 [--years 2] [--out out/dealstv]\n  sim talent --seeds 1-20 [--years 5] [--out out/talent]\n  sim booker --seeds 1-8 [--variants current,range] [--out out/booker]\n  sim harness --seeds 1-100 [--years 30] [--workers N] [--fixed-price-seeds 1-20] [--rerun KEY=VALUE ...] [--rerun-seeds 1-20] [--out out/harness]\n  sim run --seed N | --seeds 1-10 [--years 30] [--mode full|summary] [--out out]\n  sim replay --dir <run dir> --week W\n  sim incident [--seed 7] [--week 104] [--choose fire|suspend:N|angle|right|verify|none|ai (combine with +)] [--then …]');
  return 2;
}

function args_(argv: readonly string[]): string[] { return argv.slice(1); }

Promise.resolve()
  .then(() => main(process.argv.slice(2)))
  .then((code) => { process.exitCode = code; })
  .catch((e: Error) => { console.error(`sim: ${e.message}`); process.exitCode = 2; });
