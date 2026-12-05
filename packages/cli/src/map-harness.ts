/**
 * `sim map` (D182, the interaction map's measured half): how large a change in something the booker reads has to be
 * before it changes his card. Each week of each run, the booker's own input is kept (his view, and his random stream
 * as it stood), and he books the week again on a copy of the view with one thing changed, from the same draws: so any
 * difference is the change's, not the noise's.
 *
 * Changed, one at a time, by a share of the roster's own spread that week (its standard deviation): his estimates of
 * each grade, Star Power, Do Business and career matches, for one wrestler; the heat exponent and the heat Base for one
 * pair; and a turn (face to heel or back). Lowered for each wrestler in the headline card's main event, raised for the
 * best-known wrestler not in it; lowered for the main event's pair, raised for the hottest other pair.
 *
 * Read: how often the headline card's main event changes pairing; how often, with the pairing kept, its winner, finish
 * or length changes; and how often any bout on the week's cards changes pairing.
 *
 *   pnpm sim map --seeds 1-10 [--out out/map]
 *
 * Writes map.csv (a row per change, size and world) and map-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, RngStream, STANDARD_SCENARIO,
  generateWorld, greedyBooker, pairKey, scenarioOver, startRoadToDecember, tick, withPremises, withStyle, withStyleFit, withTownMemory,
  type BookerPair, type BookerRosterEntry, type BookerView, type MatchBooking, type RngStreamState, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { VARIABLES, type VarId } from '@payoff/engine/interactions';
import { CsvWriter, ensureDir } from './outputs';

export const SIZES = [0.25, 0.5, 1, 2] as const;
type Size = (typeof SIZES)[number];
export type MapWorld = 'road' | 'stock';

/** What is changed: a wrestler's field (by the roster's spread), a pair's (by the programs' spread), or a turn. */
export interface Change {
  key: string;
  label: string;
  variable: VarId;
  kind: 'wrestler' | 'pair' | 'turn';
  get?: (r: BookerRosterEntry) => number;
  set?: (r: BookerRosterEntry, x: number) => BookerRosterEntry;
  pget?: (p: BookerPair) => number;
}
const est = (k: keyof BookerRosterEntry['est'], label: string): Change => ({
  key: `est.${k}`, label, variable: 'w.estimates', kind: 'wrestler',
  get: (r) => r.est[k], set: (r, x) => ({ ...r, est: { ...r.est, [k]: Math.max(0, Math.min(100, x)) } }),
});
export const CHANGES: readonly Change[] = [
  est('physicality', 'His estimated Physicality'),
  est('storytelling', 'His estimated Storytelling (Talk)'),
  est('persona', 'His estimated Persona (Look)'),
  est('face', 'His estimated Face skill'),
  est('heel', 'His estimated Heel skill'),
  { key: 'starPower', label: 'Star Power', variable: 'w.starPower', kind: 'wrestler', get: (r) => r.starPower, set: (r, x) => ({ ...r, starPower: Math.max(0, x) }) },
  { key: 'doBusiness', label: 'Do Business', variable: 'w.doBusiness', kind: 'wrestler', get: (r) => r.doBusiness, set: (r, x) => ({ ...r, doBusiness: Math.max(0, Math.min(100, x)) }) },
  { key: 'careerMatches', label: 'Career matches', variable: 'w.careerMatches', kind: 'wrestler', get: (r) => r.careerMatches, set: (r, x) => ({ ...r, careerMatches: Math.max(0, Math.round(x)) }) },
  { key: 'exponent', label: 'The pair\'s heat exponent', variable: 'p.exponent', kind: 'pair', pget: (p) => p.exponent },
  { key: 'estBase', label: 'The pair\'s heat Base (his estimate)', variable: 'p.heatBase', kind: 'pair', pget: (p) => p.estBase },
  { key: 'turn', label: 'A turn', variable: 'w.alignment', kind: 'turn' },
];

interface Probe { change: string; target: 'main' | 'challenger'; size: Size | null; main: boolean; details: boolean; any: boolean }

const sd = (xs: readonly number[]) => { if (xs.length < 2) return 0; const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };
const headline = (wc: WeekCards) => wc.big ?? wc.loop;
const mainOf = (wc: WeekCards): MatchBooking | undefined => headline(wc).matches.at(-1);
const keyOf = (m: MatchBooking | undefined) => (m ? pairKey(m.wrestlers[0], m.wrestlers[1]) : '');
const pairsOf = (wc: WeekCards) => [wc.loop, ...(wc.big ? [wc.big] : [])].flatMap((cd) => cd.matches.map((m) => pairKey(m.wrestlers[0], m.wrestlers[1]))).sort().join('|');

function compare(base: WeekCards, other: WeekCards): { main: boolean; details: boolean; any: boolean } {
  const a = mainOf(base), b = mainOf(other);
  const main = keyOf(a) !== keyOf(b);
  const details = !main && !!a && !!b && (a.plannedWinner !== b.plannedWinner || a.finish !== b.finish || a.minutes !== b.minutes);
  return { main, details, any: pairsOf(base) !== pairsOf(other) };
}

/** Every probe of one week's booking: each change, on each target, at each size. */
export function probeWeek(view: BookerView, state: RngStreamState, c: Constants): Probe[] {
  const book = (v: BookerView) => { try { return greedyBooker(v, c, new RngStream(state)); } catch { return null; } };
  const base = book(view);
  if (!base) return [];
  const main = mainOf(base);
  if (!main) return [];
  const inMain = new Set(main.wrestlers);
  const challenger = [...view.roster].filter((r) => !inMain.has(r.id)).sort((x, y) => y.starPower - x.starPower || (x.id < y.id ? -1 : 1))[0];
  const mainPair = pairKey(main.wrestlers[0], main.wrestlers[1]);
  const otherPair = [...view.pairs.entries()].filter(([k]) => k !== mainPair).sort((x, y) => y[1].estHeat - x[1].estHeat || (x[0] < y[0] ? -1 : 1))[0]?.[0];
  const out: Probe[] = [];
  const withRoster = (id: string, f: (r: BookerRosterEntry) => BookerRosterEntry): BookerView => ({ ...view, roster: view.roster.map((r) => (r.id === id ? f(r) : r)) });
  const withPair = (k: string, f: (p: BookerPair) => BookerPair): BookerView => { const m = new Map(view.pairs); m.set(k, f(m.get(k)!)); return { ...view, pairs: m }; };
  const push = (change: string, target: Probe['target'], size: Size | null, v: BookerView) => { const o = book(v); if (o) out.push({ change, target, size, ...compare(base, o) }); };
  for (const ch of CHANGES) {
    if (ch.kind === 'turn') {
      for (const id of main.wrestlers) push(ch.key, 'main', null, withRoster(id, (r) => ({ ...r, alignment: r.alignment === 'face' ? 'heel' : 'face' })));
      if (challenger) push(ch.key, 'challenger', null, withRoster(challenger.id, (r) => ({ ...r, alignment: r.alignment === 'face' ? 'heel' : 'face' })));
      continue;
    }
    if (ch.kind === 'wrestler') {
      const unit = sd(view.roster.map(ch.get!));
      if (!(unit > 0)) continue;
      for (const k of SIZES) {
        for (const id of main.wrestlers) push(ch.key, 'main', k, withRoster(id, (r) => ch.set!(r, ch.get!(r) - k * unit)));
        if (challenger) push(ch.key, 'challenger', k, withRoster(challenger.id, (r) => ch.set!(r, ch.get!(r) + k * unit)));
      }
      continue;
    }
    // A pair's heat: the spread is over the pairs with a program running (else every pair with any heat).
    const programmed = [...view.pairs.values()].filter((p) => p.program);
    const pool = programmed.length >= 2 ? programmed : [...view.pairs.values()].filter((p) => p.exponent > 0);
    const unit = sd(pool.map(ch.pget!));
    if (!(unit > 0) || !view.pairs.has(mainPair)) continue;
    const set = (p: BookerPair, d: number): BookerPair => {
      if (ch.key === 'exponent') { const e = Math.max(0, p.exponent + d); return { ...p, exponent: e, estHeat: Math.max(1, p.estBase ** e) }; }
      const b = Math.max(1, p.estBase + d); return { ...p, estBase: b, estHeat: Math.max(1, b ** p.exponent) };
    };
    for (const k of SIZES) {
      push(ch.key, 'main', k, withPair(mainPair, (p) => set(p, -k * unit)));
      if (otherPair) push(ch.key, 'challenger', k, withPair(otherPair, (p) => set(p, k * unit)));
    }
  }
  return out;
}

export interface MapRow { world: MapWorld; change: string; target: Probe['target']; size: Size | null; n: number; main: number; details: number; any: number }

function playProbing(start: World, c: Constants, until: (w: World) => boolean, sink: (ps: Probe[]) => void): void {
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    bookCards: (input) => {
      const state = (input.rng as unknown as { snapshot(): RngStreamState }).snapshot();
      sink(probeWeek(input.view, state, input.constants));
      return DEFAULT_HOOKS.bookCards(input);
    },
  };
  let w = start;
  while (!until(w)) {
    w = tick(w, { constants: c, hooks }).world;
    if (w.status !== 'running' || !w.promotion) break;
  }
}

/** The rules a New Game starts under (D182): style, premises, town memory and ring styles. */
const newGameRules = (w: World) => withStyleFit(withTownMemory(withPremises(w)));

export function mapSeed(seed: number, c: Constants): Array<Probe & { world: MapWorld }> {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const out: Array<Probe & { world: MapWorld }> = [];
  try {
    const road = startRoadToDecember(id, c, { style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true });
    const sc = road.scenario;
    playProbing(road.world, c, (w) => scenarioOver(sc, w), (ps) => out.push(...ps.map((p) => ({ ...p, world: 'road' as const }))));
  } catch { /* a territory the scenario can't set up */ }
  const stock = newGameRules(withStyle(generateWorld(id, c), HARBOR_STYLE));
  playProbing(stock, c, (w) => w.week >= stock.week + 52, (ps) => out.push(...ps.map((p) => ({ ...p, world: 'stock' as const }))));
  return out;
}

export function summarise(probes: ReadonlyArray<Probe & { world: MapWorld }>): MapRow[] {
  const rows = new Map<string, MapRow>();
  for (const p of probes) {
    const k = `${p.world}|${p.change}|${p.target}|${p.size}`;
    const r = rows.get(k) ?? { world: p.world, change: p.change, target: p.target, size: p.size, n: 0, main: 0, details: 0, any: 0 };
    r.n++; if (p.main) r.main++; if (p.details) r.details++; if (p.any) r.any++;
    rows.set(k, r);
  }
  return [...rows.values()];
}

export const MAP_COLUMNS = ['world', 'change', 'target', 'size', 'n', 'main', 'details', 'any'] as const;

export function runMapHarness(seeds: readonly number[], out: string, c: Constants): { report: string; rows: MapRow[] } {
  ensureDir(out);
  const probes: Array<Probe & { world: MapWorld }> = [];
  for (const s of seeds) probes.push(...mapSeed(s, c));
  const rows = summarise(probes);
  const csv = new CsvWriter(out, 'map.csv', MAP_COLUMNS, `map: one row per change, target, size and world; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  for (const r of rows) csv.row(r as unknown as Record<string, unknown>);
  csv.close();
  const report = mapReport(rows, seeds);
  writeFileSync(join(out, 'map-report.md'), report);
  return { report, rows };
}

export function mapReport(rows: readonly MapRow[], seeds: readonly number[]): string {
  const pct = (x: number, n: number) => (n ? `${Math.round((100 * x) / n)}%` : '—');
  const lines: string[] = [
    '# sim map: how large a change decides the booker\'s card (D182, the interaction map)', '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}. The measured half of docs/INTERACTIONS.md.`, '',
    '`pnpm sim map --seeds ' + `${seeds[0]}-${seeds.at(-1)}` + '` (packages/cli/src/map-harness.ts). Every week the booker books again on a copy of his view with one thing changed, from the same random draws, so any difference is the change\'s. A size is a share of that week\'s spread across the roster (one standard deviation; for a pair\'s heat, across the pairs with a program running). *Lowered* is for each wrestler in the headline card\'s main event (or its pair); *raised* is for the best-known wrestler not in it (or the hottest other pair). Under the rules a New Game starts with.', '',
    '- **Main event:** a different pairing headlines the headline card (often the same bouts in a different order: the booker ranks them).',
    '- **Its details:** the same pairing headlines, with a different winner, finish or length.',
    '- **Any bout:** the week\'s cards hold a different set of pairings.', '',
  ];
  // The summary: the smallest size at which the change moves the main event in at least half the weeks.
  lines.push('## When it decides the main event', '', 'The smallest change that gives the headline card a different main event in at least half the weeks (either way: a main eventer lowered, or someone else raised), and the most it does at twice the spread.', '');
  lines.push('| Change | Road to December | The stock world |', '|---|---|---|');
  for (const ch of CHANGES) {
    const cell = (world: MapWorld) => {
      const of = rows.filter((r) => r.world === world && r.change === ch.key);
      if (!of.length) return '—';
      if (ch.kind === 'turn') return of.map((r) => `${r.target === 'main' ? 'a main eventer' : 'another'}: ${pct(r.main, r.n)}`).join('; ');
      const best = (size: Size) => Math.max(...of.filter((r) => r.size === size).map((r) => (r.n ? r.main / r.n : 0)));
      const at = SIZES.find((k) => best(k) >= 0.5);
      return at !== undefined ? `${at}× its spread` : `not by 2× (at most ${Math.round(100 * best(2))}%)`;
    };
    lines.push(`| ${ch.label} | ${cell('road')} | ${cell('stock')} |`);
  }
  lines.push('');
  for (const world of ['road', 'stock'] as const) {
    const of = rows.filter((r) => r.world === world);
    if (!of.length) continue;
    lines.push(`## ${world === 'road' ? 'Road to December (the takeover to the Classic)' : 'The stock world, one year'}`, '');
    lines.push('| Change | Who | Size | Weeks | Main event | Its details | Any bout |', '|---|---|---:|---:|---:|---:|---:|');
    for (const ch of CHANGES) for (const target of ['main', 'challenger'] as const) {
      for (const size of ch.kind === 'turn' ? [null] : SIZES) {
        const r = of.find((x) => x.change === ch.key && x.target === target && x.size === size);
        if (!r) continue;
        const who = ch.kind === 'pair' ? (target === 'main' ? 'the main event\'s pair, lowered' : 'the hottest other pair, raised') : target === 'main' ? 'a main eventer, lowered' : 'the best-known other, raised';
        lines.push(`| ${ch.label} | ${ch.kind === 'turn' ? who.replace(/, (lowered|raised)$/, ', turned') : who} | ${size === null ? '—' : `${size}×`} | ${r.n} | ${pct(r.main, r.n)} | ${pct(r.details, r.n)} | ${pct(r.any, r.n)} |`);
      }
    }
    lines.push('');
  }
  lines.push('The variables: ' + [...new Set(CHANGES.map((c) => c.variable))].map((v) => `\`${v}\` (${VARIABLES[v].name})`).join(', ') + '.', '');
  return lines.join('\n');
}
