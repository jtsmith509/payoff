/**
 * `sim finishes` (D207): the finishes rules measured. Each seed is a new sandbox year (a new game's rules, the office's
 * draft, the booker booking every card), played twice from the same start: without the finishes rules and with them.
 *
 * Read: the booker's mix under the rules against the targets (draws, falls on the main event, the fall scores, where the
 * other stipulations go, title-match draws), and paired on and off: the gate per show, mean stars, the tentpole's 5★
 * rate, the Star Power spread at year end, the feud heat at a blowoff and the fold rate. Then the paced check: a
 * 60-minute paced match against the same pair's 20-minute bout, for well-conditioned and poorly conditioned pairs. With
 * `--setup 1-3000`, every seed's Road to December start and new sandbox under the rules must book a legal first week.
 *
 *   pnpm sim finishes --seeds 1-100 [--setup 1-3000] [--out out/finishes]
 *
 * Writes finishes.csv (a row per run) and finishes-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAW_EVEN_SHARE, ENGINE_VERSION, HARBOR_STYLE, LLT_KEEP_TOP, P_DRAW, P_FALLS, P_FALL_APIECE, P_STIP, P_SWEEP, P_TITLE_DRAW, RULESET_VERSION, STANDARD_SCENARIO,
  SWEEP_STARS, SWEEP_TRANSFER, PACED_STAMINA, build, createDraftWorld, generateDraftPool, lengthRange, officeDraft, startRoadToDecember, tick,
  type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

/** The targets (the plan's Global Constraints): [low, high] shares. */
export const FINISH_TARGETS = {
  draws: [0.07, 0.11], fallsMain: [0.4, 0.6], s21: [0.6, 0.74], s20: [0.2, 0.32], s11: [0.04, 0.08], titleDraws: [0.06, 0.2], tentpole5: [0.1, 0.25],
} as const;

/** The owner's count from Iowa, 1950–58 (the spec). */
const IOWA = { draws: 0.092, titleDraws: 0.12, falls: 0.5, s21: 0.63, s20: 0.25, s11: 0.06 } as const;

export interface FinishesRun {
  seed: number; on: boolean; folded: boolean; weeks: number;
  bouts: number; draws: number; mains: number; fallsMains: number; falls: number; s21: number; s20: number; s11: number;
  titleBig: number; titleDraws: number; otherStips: number; otherMisplaced: number; drawsMisplaced: number;
  shows: number; gate: number; stars: number; tentpoles: number; tentpole5: number; spread: number; blowoffs: number; blowoffHeat: number;
}

const newGame = (seed: number, c: Constants, on: boolean): World => {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true, economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, ...(on ? { finishes: true } : {}) });
};

const sd = (xs: readonly number[]) => { const m = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length); return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length)); };

export function finishesRun(seed: number, on: boolean, c: Constants, weeks = 52): FinishesRun {
  let w = newGame(seed, c, on);
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks && w.status === 'running'; k++) { const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }); events.push(...r.events); w = r.world; }
  const results = events.filter((e) => e.type === 'match_result' && e.participants.length === 2);
  const booked = (e: SimEvent) => e.payload.booked as { finish: string; minutes: number; blowoff: boolean; stip?: string; falls?: string };
  const mains = results.filter((e) => e.payload.index === (e.payload.matchCount as number) - 1);
  const falls = results.filter((e) => booked(e).stip === 'falls');
  const score = (s: string) => falls.filter((e) => booked(e).falls === s).length;
  // A title match with a champion in it: a defense, or a change from a holder.
  const titleIds = new Set(events.filter((e) => (e.type === 'title_defense' && e.payload.holder !== null) || (e.type === 'title_change' && e.payload.from !== null && e.payload.from !== undefined)).map((e) => e.payload.matchId as string));
  const titleBig = results.filter((e) => e.payload.cardKind !== 'loop' && titleIds.has(e.payload.matchId as string));
  const other = results.filter((e) => booked(e).stip && booked(e).stip !== 'falls');
  const draws = results.filter((e) => booked(e).finish === 'draw');
  const shows = events.filter((e) => e.type === 'night_settled');
  const tentpoleIds = new Set(events.filter((e) => e.type === 'show' && e.payload.kind === 'tentpole').map((e) => e.payload.cardId as string));
  const tentpole5 = [...tentpoleIds].filter((id) => results.some((e) => e.payload.cardId === id && ((e.payload.starsDisplay as number | null) ?? 0) >= 5)).length;
  const rated = results.map((e) => e.payload.starsRaw as number | null).filter((s): s is number => s !== null && s !== undefined);
  const blow = events.filter((e) => e.type === 'blowoff');
  const roster = (w.promotion?.roster ?? []).map((id) => w.wrestlers[id]!.starPower);
  return {
    seed, on, folded: w.status === 'folded' || !w.promotion, weeks: w.week,
    bouts: results.length, draws: draws.length, mains: mains.length, fallsMains: mains.filter((e) => booked(e).stip === 'falls').length,
    falls: falls.length, s21: score('2-1'), s20: score('2-0'), s11: score('1-1'),
    titleBig: titleBig.length, titleDraws: titleBig.filter((e) => booked(e).finish === 'draw').length,
    otherStips: other.length, otherMisplaced: other.filter((e) => !booked(e).blowoff || e.payload.cardKind === 'loop').length,
    drawsMisplaced: draws.filter((e) => booked(e).blowoff || booked(e).minutes < 20 || (booked(e).minutes > 30 && e.payload.cardKind === 'loop')).length,
    shows: shows.length, gate: shows.reduce((a, e) => a + (e.payload.gate as number), 0), stars: rated.reduce((a, b) => a + b, 0) / Math.max(1, rated.length),
    tentpoles: tentpoleIds.size, tentpole5, spread: sd(roster), blowoffs: blow.length, blowoffHeat: blow.reduce((a, e) => a + (e.payload.exponentBefore as number), 0) / Math.max(1, blow.length),
  };
}

/** The paced check: a pair of mean physicality `phys`, its 60-minute paced match against its 20-minute single fall, as f_time × the rest of BUILD. */
export function pacedCheck(phys: number, c: Constants): { twenty: number; sixty: number } {
  const work = { physicality: phys, storytelling: 60, persona: 60 };
  const base = { label: 'main' as const, meanPhysicality: phys, production: 0.25, hype: 0.25, matchCount: 6, dial: 'normal' as const, storyAngle: false, ...(c.LENGTH_RULE === 1 ? { range: lengthRange(work, work, 'main') } : {}) };
  return { twenty: build({ ...base, minutes: 20 }), sixty: build({ ...base, minutes: 60, paced: true }) };
}

/** Review Focus 1: every seed's Road start and new sandbox under the rules books a legal first week. Returns the seeds that threw. */
export function setupSweep(seeds: readonly number[], c: Constants): Array<{ seed: number; world: 'road' | 'sandbox'; error: string }> {
  const bad: Array<{ seed: number; world: 'road' | 'sandbox'; error: string }> = [];
  for (const seed of seeds) {
    const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
    try { const r = startRoadToDecember(id, c, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, halls: true, admission: true, finishes: true }); tick(r.world, { constants: c, hooks: DEFAULT_HOOKS }); }
    catch (e) { bad.push({ seed, world: 'road', error: (e as Error).message.slice(0, 160) }); }
    try { tick(newGame(seed, c, true), { constants: c, hooks: DEFAULT_HOOKS }); }
    catch (e) { bad.push({ seed, world: 'sandbox', error: (e as Error).message.slice(0, 160) }); }
  }
  return bad;
}

export const FINISHES_COLUMNS = ['seed', 'on', 'folded', 'weeks', 'bouts', 'draws', 'mains', 'fallsMains', 'falls', 's21', 's20', 's11', 'titleBig', 'titleDraws', 'otherStips', 'otherMisplaced', 'drawsMisplaced', 'shows', 'gate', 'stars', 'tentpoles', 'tentpole5', 'spread', 'blowoffs', 'blowoffHeat'] as const;

export function runFinishesHarness(seeds: readonly number[], setup: readonly number[], out: string, c: Constants): { report: string; passed: boolean } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'finishes.csv', FINISHES_COLUMNS, `finishes: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: FinishesRun[] = [];
  for (const s of seeds) for (const on of [false, true]) { const r = finishesRun(s, on, c); runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const bad = setup.length ? setupSweep(setup, c) : [];
  const { report, passed } = finishesReport(runs, seeds, setup, bad, c);
  writeFileSync(join(out, 'finishes-report.md'), report);
  return { report, passed };
}

export function finishesReport(runs: readonly FinishesRun[], seeds: readonly number[], setup: readonly number[], bad: ReadonlyArray<{ seed: number; world: string; error: string }>, c: Constants): { report: string; passed: boolean } {
  const sum = (rs: readonly FinishesRun[], k: keyof FinishesRun) => rs.reduce((a, r) => a + (r[k] as number), 0);
  const pct = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(1)}%` : '—');
  const on = runs.filter((r) => r.on), off = runs.filter((r) => !r.on);
  const share = (a: keyof FinishesRun, b: keyof FinishesRun) => sum(on, a) / sum(on, b);
  const mix: Array<[string, number, readonly [number, number], string]> = [
    ['Time-limit draws, of all bouts', share('draws', 'bouts'), FINISH_TARGETS.draws, pct(IOWA.draws)],
    ['Two out of three falls, of main events', share('fallsMains', 'mains'), FINISH_TARGETS.fallsMain, `${pct(IOWA.falls)} of all results`],
    ['Falls won 2–1', share('s21', 'falls'), FINISH_TARGETS.s21, pct(IOWA.s21)],
    ['Falls won 2–0 (straight falls)', share('s20', 'falls'), FINISH_TARGETS.s20, pct(IOWA.s20)],
    ['Falls drawn 1–1', share('s11', 'falls'), FINISH_TARGETS.s11, pct(IOWA.s11)],
    ['Big-show title matches drawn', share('titleDraws', 'titleBig'), FINISH_TARGETS.titleDraws, `${pct(IOWA.titleDraws)} of world title matches`],
  ];
  const inBand = (x: number, [lo, hi]: readonly [number, number]) => x >= lo && x <= hi;
  const placed = sum(on, 'otherMisplaced') === 0 && sum(on, 'drawsMisplaced') === 0;
  const paced = [85, 90, 35, 40].map((p) => ({ p, ...pacedCheck(p, c) }));
  const pacedOk = paced.every((x) => (x.p >= 80 ? x.sixty >= x.twenty : x.sixty < x.twenty));
  const t5 = (rs: readonly FinishesRun[]) => sum(rs, 'tentpole5') / Math.max(1, sum(rs, 'tentpoles'));
  const passed = mix.every(([, x, band]) => inBand(x, band)) && placed && pacedOk && bad.length === 0;
  const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const lines = [
    '# sim finishes: falls, draws and stipulations (D207)', '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}. Each seed is a new sandbox year (a new game's rules: Port Quinlan's style, the premise, town, style-fit and settled rules, the hall and admission rules; the office's draft), the booker booking every card, played without the finishes rules and with them from the same start.`, '',
    `The booker's habits: P_DRAW ${P_DRAW} between men within ${100 * DRAW_EVEN_SHARE}% of each other's Star Power, P_TITLE_DRAW ${f(P_TITLE_DRAW, 3)}, P_FALLS ${P_FALLS}, P_SWEEP ${P_SWEEP}, P_FALL_APIECE ${P_FALL_APIECE}, P_STIP ${P_STIP}, loser leaves town never on the roster's top ${LLT_KEEP_TOP} Star Powers. The rules: SWEEP_STARS ${SWEEP_STARS}, SWEEP_TRANSFER ${SWEEP_TRANSFER}, PACED_STAMINA ${PACED_STAMINA}.`, '',
    '`pnpm sim finishes --seeds ' + `${seeds[0]}-${seeds.at(-1)}` + (setup.length ? ` --setup ${setup[0]}-${setup.at(-1)}` : '') + '` (packages/cli/src/finishes-harness.ts).', '',
    `**${passed ? 'Passed' : 'Failed'}.**`, '',
    '## The booker\'s mix, under the rules', '',
    '| Measure | Measured | Target | Iowa, 1950–58 | |', '|---|---:|---:|---:|---|',
    ...mix.map(([name, x, band, iowa]) => `| ${name} | ${pct(x)} | ${pct(band[0])}–${pct(band[1])} | ${iowa} | ${inBand(x, band) ? '✅' : '❌'} |`),
    '',
    `No-DQ, cage and loser-leaves-town matches: ${sum(on, 'otherStips')}, of which ${sum(on, 'otherMisplaced')} off a big show's blowoff. Draws booked as a blowoff, under 20 minutes, or past 30 on the loop: ${sum(on, 'drawsMisplaced')}. ${placed ? '✅' : '❌'}`, '',
    '## Paired effects, the same seeds without and with the rules', '',
    '| Rules | Bouts | Gate per show | Mean stars | Tentpoles with a 5★ match | Star Power spread (s.d.) | Blowoffs | Heat exponent at a blowoff | Folded |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    ...[['off', off], ['on', on]].map(([label, rs]) => {
      const r = rs as FinishesRun[];
      return `| ${label} | ${sum(r, 'bouts')} | $${Math.round(sum(r, 'gate') / Math.max(1, sum(r, 'shows')) / 100).toLocaleString('en-US')} | ${f(r.reduce((a, x) => a + x.stars * x.bouts, 0) / Math.max(1, sum(r, 'bouts')), 3)} | ${pct(t5(r))} (${sum(r, 'tentpole5')}/${sum(r, 'tentpoles')}) | ${f(r.reduce((a, x) => a + x.spread, 0) / Math.max(1, r.length), 1)} | ${sum(r, 'blowoffs')} | ${f(r.reduce((a, x) => a + x.blowoffHeat * x.blowoffs, 0) / Math.max(1, sum(r, 'blowoffs')), 3)} | ${r.filter((x) => x.folded).length}/${r.length} |`;
    }),
    '',
    `The tentpole's 5★ target (10–25% of elite tentpoles, D111) is the 30-year calibration's measure; a first year's tentpoles are not elite, so this column compares the arms only.`, '',
    '## The paced check', '',
    'A pair of mean Physicality P (Storytelling and Persona 60), main event, six bouts, even shares: BUILD at 60 minutes paced against BUILD at 20 minutes, a single fall.', '',
    '| Physicality | 20 minutes | 60 minutes, paced | Expected | |', '|---:|---:|---:|---|---|',
    ...paced.map((x) => `| ${x.p} | ${f(x.twenty, 3)} | ${f(x.sixty, 3)} | ${x.p >= 80 ? 'at least equal' : 'below'} | ${(x.p >= 80 ? x.sixty >= x.twenty : x.sixty < x.twenty) ? '✅' : '❌'} |`),
    '',
  ];
  if (setup.length) {
    lines.push('## Setup under the rules', '', `Seeds ${setup[0]}–${setup.at(-1)} (${setup.length}): Road to December's start and a new sandbox, each ticked one week. ${bad.length ? `❌ ${bad.length} rejected:` : '✅ every first week legal.'}`, '');
    for (const b of bad.slice(0, 20)) lines.push(`- seed ${b.seed} (${b.world}): ${b.error}`);
    if (bad.length) lines.push('');
  }
  return { report: lines.join('\n') + '\n', passed };
}
