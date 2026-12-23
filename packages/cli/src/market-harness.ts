/** I428. Run with tsx market-harness.ts today|living|lift 1-40 2 [today.json]. */
import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  careerOpening, createDraftWorld, DEFAULT_HOOKS, draftContracts, generateDraftPool, officeDraft, tick, withTvMarket,
  RngStream, seedKeyedStream, timeAway, worldHash, type OwnerView, type Stretch, type World,
} from '@payoff/engine';
import { parseSeeds, runIdentity } from './run';

type Mode = 'today' | 'living' | 'lift';
interface Week { size: number; best: number; kind: Stretch['kind'] }
interface Row {
  seed: number; hash: string; weeks: Week[]; gate: number; raisedGate?: number; profit: number; broke: boolean;
  top: number; retired: number; dropped: number; added: number; arrivals: number; saves: Record<number, number>;
}
interface Timing { start: number; week: number }

export function opening(seed: number, living: boolean, c: Constants): World {
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const economy = { version: 2 } as const, career = careerOpening([]);
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy, career.openingPay));
  return withTvMarket(createDraftWorld(pool, picks, c, {
    career: living ? { ...career, market: 'living-v1', draw: 'names-v1' } : career,
    economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true,
    townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true,
    feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

function play(initial: World, count: number, c: Constants, timing?: Timing): Row {
  let w = initial, gate = 0, profit = 0, retired = 0, dropped = 0, added = 0, arrivals = 0;
  const weeks: Week[] = [], saves: Record<number, number> = {};
  let view!: OwnerView;
  const hooks = { ...DEFAULT_HOOKS, ownerDecisions(input: { view: OwnerView; constants: Constants }) {
    view = input.view;
    return DEFAULT_HOOKS.ownerDecisions(input);
  } };
  for (let i = 1; i <= count && w.status === 'running'; i++) {
    const before = w;
    const start = timing ? performance.now() : 0;
    const step = tick(w, { constants: c, hooks });
    if (timing) timing.week += performance.now() - start;
    w = step.world;
    weeks.push({ size: view.pool.length, best: Math.max(0, ...view.pool.map(p => p.starPower)), kind: view.market?.stretch.kind ?? 'ordinary' });
    if (i <= 52) profit = (step.summary.closingCash - initial.promotion!.cash) / 100;
    if (i === 52 || i === 104) saves[i] = Buffer.byteLength(JSON.stringify(w));
    for (const e of step.ledger) if (e.account === 'gate') gate += e.amount;
    if (w.outside && before.outside) {
      // Count first deals signed outside separately from local debuts, including arrivals when the list was full.
      const fresh = w.outside.cast.filter(p => !before.characters[p.id] && Number(p.id.slice(1)) >= before.nextCharacterSeq).length;
      added += fresh;
      arrivals += w.nextCharacterSeq - before.nextCharacterSeq - fresh;
      const remaining = new Set([...w.outside.cast.map(p => p.id), ...(view.market?.joined ?? [])]);
      // Re-run only the missing people's deal stream, outside the clock. A quarterly cut is not a retirement.
      for (const p of before.outside.cast) if (!remaining.has(p.id)) {
        const r = new RngStream(seedKeyedStream(w.identity.seed, 'market', 'deal/' + i + '/' + p.id));
        const due = p.until <= i || (w.outside.stretch.kind === 'rich' && w.outside.stretch.from === i && w.outside.stretch.officeId === p.officeId);
        if (due && timeAway(p, i, c, r) === 'retired') retired++;
        else dropped++;
      }
    }
  }
  if (timing) timing.week /= weeks.length;
  return { seed: initial.identity.seed, weeks, profit, gate: gate / 100, broke: w.status === 'folded' && w.week <= 52,
    top: Math.max(0, ...w.promotion!.roster.map(id => w.wrestlers[id]!.starPower)), retired, dropped, added, arrivals, saves, hash: worldHash(w) };
}

export function measureMarket(seed: number, mode: Mode, years: number, c: Constants, timing?: Timing): Row {
  const start = timing ? performance.now() : 0;
  const w = opening(seed, mode !== 'today', c);
  if (timing) timing.start = performance.now() - start;
  const row = play(w, mode === 'lift' ? 26 : years * 52, c, timing);
  if (mode === 'lift') {
    const wrestlers = { ...w.wrestlers };
    for (const id of w.promotion!.roster) {
      const x = wrestlers[id]!;
      wrestlers[id] = { ...x, starPower: x.starPower + 200 };
    }
    row.raisedGate = play({ ...w, wrestlers }, 26, c).gate;
  }
  return row;
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
const median = (xs: number[]) => {
  xs.sort((a, b) => a - b);
  return xs.length ? (xs[Math.floor(xs.length / 2)]! + xs[Math.floor((xs.length - 1) / 2)]!) / 2 : null;
};
function distribution(weeks: Week[]) {
  return { weeks: weeks.length, size: median(weeks.map(w => w.size)), best: median(weeks.map(w => w.best)),
    emptyPct: 100 * weeks.filter(w => !w.size).length / weeks.length, qualityPct: 100 * weeks.filter(w => w.best >= 375).length / weeks.length };
}
function report(rows: Row[], mode: Mode, years: number, today?: Row[]) {
  if (today && rows.some((r, i) => r.seed !== today[i]?.seed)) throw new Error('Use the same sorted seeds for both runs');
  const weeks = rows.flatMap(r => r.weeks.slice(17));
  const byYear = Array.from({ length: Math.floor(years) }, (_, i) => distribution(rows.flatMap(r => r.weeks.slice(i * 52, (i + 1) * 52))));
  const profit = median(rows.map(r => r.profit))!, top = median(rows.map(r => r.top))!;
  const after = distribution(weeks);
  const broke = rows.filter(r => r.broke).length;
  return { mode, seeds: rows.length, years, profit, broke, top, after, all: distribution(rows.flatMap(r => r.weeks)),
    ...(mode === 'lift' ? { gateLiftPct: 100 * (sum(rows.map(r => r.raisedGate!)) / sum(rows.map(r => r.gate)) - 1), target: '8 to 14%' } : {}),
    ...(mode === 'living' ? {
      limits: { size8to14: after.size! >= 8 && after.size! <= 14, emptyBelow1: after.emptyPct < 1, qualityAtLeast75: after.qualityPct >= 75,
        ...(years === 8 ? { everyYearAtLeast8: byYear.every(y => y.size! >= 8), noGrowth: byYear[7]!.best! <= byYear[1]!.best! } : {}) },
      retired: sum(rows.map(r => r.retired)), dropped: sum(rows.map(r => r.dropped)), newOutside: sum(rows.map(r => r.added)), newLocal: sum(rows.map(r => r.arrivals)),
      stretches: Object.fromEntries(['rich', 'ordinary', 'thin'].map(k => [k, distribution(weeks.filter(w => w.kind === k))])),
    } : {}), byYear,
    ...(today ? {
      profitChangePctLimit15: 100 * (profit / median(today.map(r => r.profit))! - 1), additionalFailuresLimit0: broke - today.filter(r => r.broke).length,
      topGainMinimum40: top - median(today.map(r => r.top))!, pairedTopGain: median(rows.map((r, i) => r.top - today[i]!.top)),
    } : {}),
    saves: [52, 104].filter(i => rows[0]!.saves[i]).map(i => ({ week: i, medianBytes: median(rows.map(r => r.saves[i]!)),
      ...(today ? { largestGrowth: Math.max(...rows.map((r, k) => r.saves[i]! - today[k]!.saves[i]!)) } : {}) })),
  };
}

interface Measurement { row: Row; timing: Timing }
async function main() {
  const [arg = 'living', range = '1-40', length = '2', baseline] = process.argv.slice(2);
  if (arg !== 'living' && arg !== 'today' && arg !== 'lift') throw Error('Expected today, living or lift');
  const years = arg === 'lift' ? 0.5 : Number(length);
  const seeds = parseSeeds(range);
  if (!seeds.length || !Number.isInteger(years * 52) || years <= 0 || years > 8) throw Error('Use positive whole weeks up to eight years');
  if (process.send) {
    const c = loadPinnedConstants();
    process.send(seeds.map(seed => {
      const timing = { start: 0, week: 0 };
      return { row: measureMarket(seed, arg, years, c, timing), timing };
    }));
    return;
  }
  const groups = Array.from({ length: Math.min(4, seeds.length) }, (_, i) => seeds.filter((_, j) => j % 4 === i));
  const runs = (await Promise.all(groups.map(group => new Promise<Measurement[]>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), [arg, group.join(','), length]);
    let output: Measurement[] | undefined;
    child.on('message', x => { output = x as Measurement[]; });
    child.on('error', reject);
    child.on('exit', code => code === 0 && output ? resolve(output) : reject(Error('Worker failed ' + code)));
  })))).flat().sort((a, b) => a.row.seed - b.row.seed);
  const rows = runs.map(x => x.row);
  const today = baseline ? (JSON.parse(readFileSync(baseline, 'utf8')) as { rows: Row[] }).rows : undefined;
  const timing = { startMs: median(runs.map(x => x.timing.start)), weekMs: median(runs.map(x => x.timing.week)) };
  console.log(JSON.stringify({ summary: report(rows, arg, years, today), timing, rows }));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
