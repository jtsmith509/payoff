/**
 * `sim feuds` (D209): the feud rules measured, and the growth line picked. Each seed is a new sandbox year (a new game's
 * rules, the office's draft, the booker booking every card), played without the feud rules (today's rule: any pair that
 * meets runs a program) and with them at each growth line in the sweep. R0 is growth off (`--grow 99`): only declared
 * feuds.
 *
 * Read: feuds running per week, starts (declared, grown), blowoffs and the heat at a blowoff, and the ends (lapsed, faded,
 * dropped, left). Under today's rule the booker's own programs (his step 1) are counted from his hook, and the line is
 * picked so the rules' starts land within ±15% of the pairs he kept as programs a second week. Then matches-to-grow: a
 * median pair from a new game, a 3★ clean match a week, against each line.
 *
 *   pnpm sim feuds --seeds 1-40 [--feuds on|off] [--grow 1.8] [--out out/feuds]
 *
 * Writes feuds.csv (a row per run) and feuds-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, FEUD_GROW_HEAT, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, feudWeek, generateDraftPool,
  officeDraft, runningPrograms, tick, type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export interface FeudsRun {
  seed: number; mode: 'on' | 'off'; growHeat: number; weeks: number;
  /** Mean programs running at a week's end. */
  runningPerWeek: number;
  starts: number; declared: number; grown: number;
  /** Programs that ran two weeks or more. */
  realStarts: number;
  /** The booker's step-1 starts: pairs new to the programs he keeps, adopted or started to fill PROGRAMS_MIN (the target). */
  bookerStarts: number;
  /** Of those, the ones he kept a second week. */
  bookerHeld: number;
  blowoffs: number; heatAtBlowoff: number;
  lapsed: number; faded: number; dropped: number; left: number;
}

const newGame = (seed: number, c: Constants, mode: 'on' | 'off', growHeat?: number): World => {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const w = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true, economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true });
  return mode === 'on' ? { ...w, feuds: { version: 1, ...(growHeat !== undefined ? { growHeat } : {}) } } : w;
};

export function feudsRun(seed: number, mode: 'on' | 'off', c: Constants, growHeat?: number, weeks = 52): FeudsRun {
  let w = newGame(seed, c, mode, growHeat);
  const events: SimEvent[] = [];
  let running = 0;
  const instances = new Map<string, number>();
  // The booker's programs (step 1): the running ones he keeps (≤ PROGRAMS_MAX), plus the ones he starts to fill to
  // PROGRAMS_MIN. A pair new to that set this week is one of his starts, adopted or started.
  let bookerStarts = 0;
  let bookerHeld = 0;
  let kept = new Map<string, number>();
  const hooks = { ...DEFAULT_HOOKS, bookCards: (ctx: Parameters<typeof DEFAULT_HOOKS.bookCards>[0]) => {
    const now = runningPrograms(ctx.view, c).map((p) => `${p.a}|${p.b}`);
    bookerStarts += now.filter((k) => !kept.has(k)).length + Math.max(0, c.PROGRAMS_MIN - now.length);
    bookerHeld += now.filter((k) => kept.get(k) === 1).length;
    kept = new Map(now.map((k) => [k, (kept.get(k) ?? 0) + 1]));
    return DEFAULT_HOOKS.bookCards(ctx);
  } };
  let k = 0;
  for (; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks });
    events.push(...r.events);
    w = r.world;
    for (const rel of w.relationships) {
      if (!rel.program) continue;
      running++;
      const key = `${rel.a}|${rel.b}@${rel.program.startWeek}`;
      instances.set(key, Math.max(instances.get(key) ?? 0, rel.program.weeks));
    }
  }
  const starts = events.filter((e) => e.type === 'program_start');
  const ends = (reason: string) => events.filter((e) => e.type === 'program_end' && e.payload.reason === reason).length;
  const blow = events.filter((e) => e.type === 'blowoff');
  return {
    seed, mode, growHeat: mode === 'on' ? (growHeat ?? FEUD_GROW_HEAT) : 0, weeks: k,
    runningPerWeek: running / Math.max(1, k),
    starts: starts.length,
    declared: starts.filter((e) => e.payload.how === 'declared').length,
    grown: starts.filter((e) => e.payload.how === 'grown').length,
    realStarts: [...instances.values()].filter((n) => n >= 2).length, bookerStarts, bookerHeld,
    blowoffs: blow.length, heatAtBlowoff: blow.reduce((a, e) => a + (e.payload.exponentBefore as number), 0) / Math.max(1, blow.length),
    lapsed: ends('lapsed'), faded: ends('faded'), dropped: ends('dropped'), left: ends('left'),
  };
}

const median = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)]! : 0; };

/** A new game's median pair (seed 1): its heat base and exponent, and the booker's grades the tick reads. */
function medianPair(c: Constants): { base: number; exponent: number; staff: { longTermPlanning: number; framing: number } } {
  const w = newGame(1, c, 'off');
  const heats = w.relationships.flatMap((r) => (r.heat ? [r.heat] : []));
  const p = w.promotion!;
  return { base: median(heats.map((h) => h.base)), exponent: median(heats.map((h) => h.exponent)), staff: { longTermPlanning: p.staff.booker.grades.longTermPlanning, framing: p.staff.announcer.grades.framing } };
}

/** Weeks of one 3★ clean match before a median pair grows a feud over `growHeat` (53: not in a year). */
export function matchesToGrow(growHeat: number, c: Constants): number {
  const m = medianPair(c);
  let rel = { heat: { base: m.base, exponent: m.exponent }, program: null as World['relationships'][number]['program'], storyAngleWeeksLeft: 0 };
  for (let week = 1; week <= 52; week++) {
    const record = { matches: [{ stars: 3, finish: 'clean' as const, blowoff: false, townId: `t${week % 5}` }], segment: false };
    const r = feudWeek({ rel, week, record, staff: m.staff, c, growHeat, paused: false, feudingElsewhere: false });
    if (r.grown) return week;
    rel = { ...rel, heat: r.heat, program: r.program };
  }
  return 53;
}

export const FEUDS_COLUMNS = ['seed', 'mode', 'growHeat', 'weeks', 'runningPerWeek', 'starts', 'declared', 'grown', 'realStarts', 'bookerStarts', 'bookerHeld', 'blowoffs', 'heatAtBlowoff', 'lapsed', 'faded', 'dropped', 'left'] as const;

/** The sweep: R0 (growth off), then 1.1–2.4 (the plan's 1.4–2.4, extended down to where the old rate lies). */
export const GROW_SWEEP = [99, 1.1, 1.2, 1.25, 1.3, 1.35, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.2, 2.4] as const;

export function runFeudsHarness(seeds: readonly number[], out: string, c: Constants, opts: { feuds?: 'on' | 'off'; grow?: number } = {}): { report: string } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'feuds.csv', FEUDS_COLUMNS, `feuds: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: FeudsRun[] = [];
  const lines: Array<number | undefined> = opts.grow !== undefined ? [opts.grow] : [...GROW_SWEEP];
  for (const s of seeds) {
    if (opts.feuds !== 'on') { const r = feudsRun(s, 'off', c); runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
    if (opts.feuds !== 'off') for (const g of lines) { const r = feudsRun(s, 'on', c, g); runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  }
  csv.close();
  const report = feudsReport(runs, seeds, c);
  writeFileSync(join(out, 'feuds-report.md'), report);
  return { report };
}

export function feudsReport(runs: readonly FeudsRun[], seeds: readonly number[], c: Constants): string {
  const mean = (rs: readonly FeudsRun[], k: keyof FeudsRun) => rs.reduce((a, r) => a + (r[k] as number), 0) / Math.max(1, rs.length);
  const f = (x: number, d = 1) => x.toFixed(d);
  const off = runs.filter((r) => r.mode === 'off');
  const target = mean(off, 'bookerHeld');
  const lines = [...new Set(runs.filter((r) => r.mode === 'on').map((r) => r.growHeat))].sort((a, b) => a - b);
  const out = [`# Feuds harness (D209)`, '', `Engine ${ENGINE_VERSION}; ${seeds.length} seeds, a new game's year each.`, ''];
  if (off.length) {
    out.push(`Today's rule: ${f(mean(off, 'starts'))} program starts a year (any pair that meets is a program), ${f(mean(off, 'realStarts'))} that ran two weeks or more. The booker took up ${f(mean(off, 'bookerStarts'))} pairs a year as his programs (step 1: new to the ≤ PROGRAMS_MAX he keeps, or started to fill PROGRAMS_MIN) and kept ${f(target)} of them a second week: the target, ±15% ${f(target * 0.85)}–${f(target * 1.15)}. ${f(mean(off, 'runningPerWeek'))} programs running a week; ${f(mean(off, 'blowoffs'))} blowoffs at heat ${f(mean(off, 'heatAtBlowoff'), 2)}.`, '');
  }
  if (lines.length) {
    out.push('| Line | Matches to grow | Starts | Declared | Grown | Running/wk | Blowoffs | Heat at blowoff | Lapsed | Faded | Dropped | Left | In band |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (const g of lines) {
      const rs = runs.filter((r) => r.mode === 'on' && r.growHeat === g);
      const st = mean(rs, 'starts');
      const band = off.length ? (Math.abs(st - target) <= 0.15 * target ? 'yes' : 'no') : '—';
      out.push(`| ${g >= 99 ? 'R0 (off)' : String(g)} | ${g >= 99 ? '—' : matchesToGrow(g, c)} | ${f(st)} | ${f(mean(rs, 'declared'))} | ${f(mean(rs, 'grown'))} | ${f(mean(rs, 'runningPerWeek'))} | ${f(mean(rs, 'blowoffs'))} | ${f(mean(rs, 'heatAtBlowoff'), 2)} | ${f(mean(rs, 'lapsed'))} | ${f(mean(rs, 'faded'))} | ${f(mean(rs, 'dropped'))} | ${f(mean(rs, 'left'))} | ${band} |`);
    }
  }
  return out.join('\n') + '\n';
}
