/**
 * `sim presence` (D178, docs/LEVERAGE-PLAN.md slice 2): TV Presence and the covered towns' shift, on Wrestling on
 * Channel 6 as a new game starts it (economy 1, the style rules, Feud-first and Mixed, the premise rules). Three arms on
 * each seed:
 * - **legacy:** no Presence rules (engine 0.41.0's television);
 * - **booker:** the Presence rules, the booker's broadcast pick every week;
 * - **camera:** the Presence rules, with the overlooked performer on the microphone whenever he's on the loop card (the
 *   booker's featured bout, and the booker's interview when he isn't on the card).
 *
 * Read at weeks 26 (the pilot's end, the scenario's midpoint) and 38: each man's best booking by town (`bookingAppeal`),
 * recognition and exposure; and the run's verdict. Plus Presence across the rosters, against Talk and Look.
 *
 * Gates: Presence isn't Talk (correlation below 0.5); the booker arm's goals within 5 points of legacy; under the camera
 * arm the breakout is the better booking at home by week 26 in at least half the runs, while in a town the signal doesn't
 * reach the proven draw stays the better one as often as without the rules (within 5 points); the booker arm crosses
 * over at home in fewer runs.
 *
 *   pnpm sim presence --seeds 1-40 [--out out/presence]
 *
 * Writes presence.csv (a row per run and checkpoint) and presence-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, SHIFT, STANDARD_SCENARIO,
  authorCrossover, bookerBroadcast, bookingAppeal, judgeChannelSix, letterBand, presenceOf, startChannelSix, tick,
  type SimEvent, type SimHooks, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type PresenceArm = 'legacy' | 'booker' | 'camera';
export const PRESENCE_ARMS: readonly PresenceArm[] = ['legacy', 'booker', 'camera'];
/** The checkpoints: the pilot's end (the scenario's midpoint) and the run's end. */
export const CHECKPOINTS = [CHANNEL_SIX.decideWeek, CHANNEL_SIX.endWeek] as const;

export interface PresenceCheck {
  week: number;
  /** Each man's best booking's appeal by town index, and his recognition there. */
  breakout: number[]; draw: number[];
  recBreakout: number[]; recDraw: number[];
  exposure: number[];
  /** Towns the signal doesn't reach. */
  dark: boolean[];
  /** The top three bookings at home and in the first dark town: how many names they share. */
  topOverlap: number;
}

export interface PresenceRun {
  seed: number; arm: PresenceArm; folded: boolean;
  renewed: boolean; cashUp: boolean; house: boolean; won: boolean;
  /** Broadcast weeks the breakout appeared in (bout or interview), and weeks on the air. */
  breakoutOnAir: number; onAir: number;
  breakoutPresence: number; drawPresence: number;
  checks: PresenceCheck[];
}

/** A roster's Presence beside its Talk and Look (the start of each run), for the correlations. */
export interface PresenceSample { presence: number; talk: number; look: number }

function play(seed: number, c: Constants, arm: PresenceArm): { run: PresenceRun; sample: PresenceSample[] } {
  const identity = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const { world: start, scenario } = startChannelSix(identity, c, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true, presence: arm !== 'legacy' });
  // Legacy has no authored pair: the same two men by the same rule, for the comparison.
  const pair = scenario.breakout && scenario.draw ? { breakout: scenario.breakout, draw: scenario.draw } : authorCrossover(start);
  if (!pair) throw new Error(`sim presence: seed ${seed} has no crossover pair`);
  const { breakout, draw } = pair;
  const sample = (start.promotion?.roster ?? []).map((id) => { const x = start.wrestlers[id]!; return { presence: presenceOf(seed, x), talk: x.grades.storytelling.value, look: x.grades.persona.value }; });
  const hooks: SimHooks = arm !== 'camera' ? DEFAULT_HOOKS : {
    ...DEFAULT_HOOKS,
    chooseBroadcast: ({ card, frozen, protect }) => {
      const his = card.matches.find((m) => m.wrestlers.includes(breakout));
      const theirs = bookerBroadcast(card, frozen, protect);
      return his ? { matchId: theirs.matchId, interview: breakout } : theirs;
    },
  };
  const towns = start.towns.map((t) => t.id);
  const reach = start.tv?.station.reach ?? {};
  const dark = towns.filter((t) => !(reach[t]! > 0));
  const checks: PresenceCheck[] = [];
  let w: World = start, last: readonly SimEvent[] = [], breakoutOnAir = 0, onAirWeeks = 0;
  const check = (x: World): PresenceCheck => {
    const bk = (id: string, t: string) => bookingAppeal(x, id, t, c)?.appeal ?? 0;
    const rec = (id: string, t: string) => x.tv?.recognition[id]?.[t] ?? 0;
    const top = (t: string) => new Set([...(x.promotion?.roster ?? [])].filter((id) => x.wrestlers[id]?.status === 'active').sort((a, b) => bk(b, t) - bk(a, t) || (a < b ? -1 : 1)).slice(0, 3));
    const home = top(towns[0]!), away = dark[0] ? top(dark[0]) : new Set<string>();
    return {
      week: x.week, breakout: towns.map((t) => bk(breakout, t)), draw: towns.map((t) => bk(draw, t)),
      recBreakout: towns.map((t) => rec(breakout, t)), recDraw: towns.map((t) => rec(draw, t)),
      exposure: towns.map((t) => x.tv?.presence?.exposure[t] ?? 0),
      dark: towns.map((t) => !(reach[t]! > 0)),
      topOverlap: [...home].filter((id) => away.has(id)).length,
    };
  };
  while (w.week < CHANNEL_SIX.endWeek && w.status === 'running') {
    const r = tick(w, { constants: c, hooks });
    w = r.world; last = r.events;
    const ep = r.events.find((e) => e.type === 'tv_episode');
    if (ep) { onAirWeeks++; if (ep.participants.includes(breakout)) breakoutOnAir++; }
    if ((CHECKPOINTS as readonly number[]).includes(w.week)) checks.push(check(w));
  }
  const v = judgeChannelSix(scenario, w, last);
  const met = (id: string) => v.goals.find((g) => g.id === id)?.met ?? false;
  const p = (id: string) => presenceOf(seed, w.wrestlers[id] ?? start.wrestlers[id]!);
  return {
    run: {
      seed, arm, folded: w.status === 'folded', renewed: met('renewed'), cashUp: met('cash'), house: met('house'), won: v.won,
      breakoutOnAir, onAir: onAirWeeks, breakoutPresence: arm === 'legacy' ? 0 : p(breakout), drawPresence: arm === 'legacy' ? 0 : p(draw), checks,
    },
    sample: arm === 'booker' ? sample : [],
  };
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '—');
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : 0; };
function corr(xs: number[], ys: number[]): number {
  const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let k = 0; k < n; k++) { sxy += (xs[k]! - mx) * (ys[k]! - my); sxx += (xs[k]! - mx) ** 2; syy += (ys[k]! - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy);
}

export function runPresenceHarness(seeds: readonly number[], out: string, c: Constants): { report: string; passed: boolean } {
  ensureDir(out);
  const runs: PresenceRun[] = [];
  const samples: PresenceSample[] = [];
  for (const seed of seeds) for (const arm of PRESENCE_ARMS) { const r = play(seed, c, arm); runs.push(r.run); samples.push(...r.sample); }
  const cols = ['seed', 'arm', 'week', 'folded', 'renewed', 'cash_up', 'house', 'won', 'breakout_on_air', 'on_air', 'breakout_presence', 'draw_presence', 'home_breakout', 'home_draw', 'dark_breakout', 'dark_draw', 'rec_breakout_home', 'rec_draw_home', 'exposure_home', 'top_overlap'];
  const csv = new CsvWriter(out, 'presence.csv', cols, `sim presence, engine ${ENGINE_VERSION}`);
  for (const r of runs) for (const k of r.checks) {
    const d = k.dark.lastIndexOf(true);
    csv.row({
      seed: r.seed, arm: r.arm, week: k.week, folded: r.folded, renewed: r.renewed, cash_up: r.cashUp, house: r.house, won: r.won, breakout_on_air: r.breakoutOnAir, on_air: r.onAir,
      breakout_presence: r.breakoutPresence, draw_presence: r.drawPresence, home_breakout: k.breakout[0]!.toFixed(3), home_draw: k.draw[0]!.toFixed(3),
      dark_breakout: d >= 0 ? k.breakout[d]!.toFixed(3) : '', dark_draw: d >= 0 ? k.draw[d]!.toFixed(3) : '', rec_breakout_home: k.recBreakout[0]!.toFixed(3), rec_draw_home: k.recDraw[0]!.toFixed(3),
      exposure_home: k.exposure[0]!.toFixed(3), top_overlap: k.topOverlap,
    });
  }
  csv.close();

  const by = (arm: PresenceArm) => runs.filter((r) => r.arm === arm);
  const at = (r: PresenceRun, week: number) => r.checks.find((k) => k.week === week);
  // Towns: index 0 is home (full signal); the last is dark (no signal).
  // The crossover counts runs where both men are still active at the checkpoint: the AI office can release or lose one,
  // which a player backing him wouldn't.
  const both = (r: PresenceRun, week: number) => { const k = at(r, week); return !!k && k.breakout[0]! > 0 && k.draw[0]! > 0; };
  // At least as good: a tie is the two men as each other's best booking (the plan's "pair the two").
  const crossHome = (r: PresenceRun, week: number) => { const k = at(r, week); return !!k && k.breakout[0]! >= k.draw[0]!; };
  const drawSafe = (r: PresenceRun, week: number) => { const k = at(r, week); return !!k && k.draw.some((d, t) => k.dark[t] && d > k.breakout[t]!); };
  const rate = (arm: PresenceArm, f: (r: PresenceRun) => boolean) => { const xs = by(arm); return xs.filter(f).length / Math.max(1, xs.length); };
  const rateBoth = (arm: PresenceArm, week: number, f: (r: PresenceRun) => boolean) => { const xs = by(arm).filter((r) => both(r, week)); return xs.filter(f).length / Math.max(1, xs.length); };

  const lines: string[] = [];
  lines.push('# TV Presence and the covered towns — harness', '');
  lines.push(`Engine ${ENGINE_VERSION}, ruleset ${RULESET_VERSION}, constants \`${constantsHash(c)}\`. Wrestling on Channel 6 on ${seeds.length} territories (seeds ${seeds[0]}–${seeds.at(-1)}), economy 1, Feud-first and Mixed with the premise rules; the pilot broadcasts weeks ${CHANNEL_SIX.pilotWeek}–${CHANNEL_SIX.decideWeek}, renewed to week ${CHANNEL_SIX.endWeek}. SHIFT = ${SHIFT}.`, '');
  lines.push(`\`pnpm sim presence --seeds ${seeds[0]}-${seeds.at(-1)}\` (packages/cli/src/presence-harness.ts). Arms: **legacy**, no Presence rules; **booker**, the rules and the booker's broadcast pick; **camera**, the rules with the overlooked performer on the microphone whenever he's on the loop card (the booker's bout).`, '');

  lines.push('## Presence across the rosters', '');
  const ps = samples.map((s) => s.presence);
  const cTalk = corr(ps, samples.map((s) => s.talk)), cLook = corr(ps, samples.map((s) => s.look));
  const letters = new Map<string, number>();
  for (const p of ps) letters.set(letterBand(p)[0]!, (letters.get(letterBand(p)[0]!) ?? 0) + 1);
  lines.push(`${samples.length} wrestlers. Correlation with Talk ${cTalk.toFixed(2)}, with Look ${cLook.toFixed(2)}. By letter: ${['A', 'B', 'C', 'D', 'F'].map((l) => `${l} ${pct(letters.get(l) ?? 0, ps.length)}`).join(', ')}.`, '');
  const bp = by('booker');
  lines.push(`The authored pair: the breakout's Presence median ${median(bp.map((r) => r.breakoutPresence)).toFixed(1)}, the proven draw's ${median(bp.map((r) => r.drawPresence)).toFixed(1)}.`, '');

  lines.push('## The verdict by arm', '');
  lines.push('| Arm | Folded | Renewed | Cash up | September house | Won | Breakout on the air, median weeks |', '|---|---|---|---|---|---|---|');
  for (const arm of PRESENCE_ARMS) {
    const xs = by(arm);
    lines.push(`| ${arm} | ${pct(xs.filter((r) => r.folded).length, xs.length)} | ${pct(xs.filter((r) => r.renewed).length, xs.length)} | ${pct(xs.filter((r) => r.cashUp).length, xs.length)} | ${pct(xs.filter((r) => r.house).length, xs.length)} | ${pct(xs.filter((r) => r.won).length, xs.length)} | ${median(xs.map((r) => r.breakoutOnAir))} of ${median(xs.map((r) => r.onAir))} |`);
  }
  lines.push('');

  lines.push('## The crossover', '');
  lines.push('The breakout\'s best booking against the proven draw\'s: at home (the full signal) and in a town the signal doesn\'t reach, over the runs where both men are still active (how many). Ratio is the breakout\'s appeal over the draw\'s, median.', '');
  lines.push('| Arm | Week | Both active | Breakout at least as good at home | Ratio at home | Draw better somewhere dark | Ratio dark | Breakout\'s recognition at home | Draw\'s | Exposure at home | Top three shared, home and dark |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const arm of PRESENCE_ARMS) for (const week of CHECKPOINTS) {
    const xs = by(arm).filter((r) => both(r, week));
    const k = (r: PresenceRun) => at(r, week)!;
    const darkOf = (r: PresenceRun, a: number[]) => a[k(r).dark.lastIndexOf(true)] ?? 0;
    lines.push(`| ${arm} | ${week} | ${xs.length} of ${by(arm).length} | ${pct(xs.filter((r) => crossHome(r, week)).length, xs.length)} | ${median(xs.map((r) => k(r).breakout[0]! / Math.max(1e-9, k(r).draw[0]!))).toFixed(2)} | ${pct(xs.filter((r) => drawSafe(r, week)).length, xs.length)} | ${median(xs.map((r) => darkOf(r, k(r).breakout) / Math.max(1e-9, darkOf(r, k(r).draw)))).toFixed(2)} | ${median(xs.map((r) => k(r).recBreakout[0]!)).toFixed(2)} | ${median(xs.map((r) => k(r).recDraw[0]!)).toFixed(2)} | ${median(xs.map((r) => k(r).exposure[0]!)).toFixed(2)} | ${median(xs.map((r) => k(r).topOverlap))} |`);
  }
  lines.push('');

  const gates: Array<[string, boolean]> = [];
  gates.push([`Presence isn't Talk: correlation ${cTalk.toFixed(2)} < 0.5`, cTalk < 0.5]);
  for (const g of ['renewed', 'cashUp', 'house'] as const) {
    const d = Math.abs(rate('booker', (r) => r[g]) - rate('legacy', (r) => r[g]));
    gates.push([`booker within 5 points of legacy on ${g} (${Math.round(100 * d)} points)`, d <= 0.05 + 1e-9]);
  }
  const mid = CHANNEL_SIX.decideWeek;
  const camHome = rateBoth('camera', mid, (r) => crossHome(r, mid)), camDark = rateBoth('camera', mid, (r) => drawSafe(r, mid));
  const bookHome = rateBoth('booker', mid, (r) => crossHome(r, mid));
  gates.push([`camera: the breakout at least as good a booking at home by week ${CHANNEL_SIX.decideWeek} in at least half the runs (${Math.round(100 * camHome)}%)`, camHome >= 0.5]);
  const legDark = rateBoth('legacy', mid, (r) => drawSafe(r, mid));
  gates.push([`camera: the draw the better booking somewhere dark as often as without the rules, within 5 points (${Math.round(100 * camDark)}% vs ${Math.round(100 * legDark)}%)`, camDark >= legDark - 0.05 - 1e-9]);
  gates.push([`booker crosses over at home in fewer runs than camera (${Math.round(100 * bookHome)}% vs ${Math.round(100 * camHome)}%)`, bookHome < camHome]);
  lines.push('## Gates', '');
  for (const [label, ok] of gates) lines.push(`- ${ok ? 'PASS' : 'FAIL'}: ${label}`);
  lines.push('');
  const report = lines.join('\n');
  writeFileSync(join(out, 'presence-report.md'), report);
  return { report, passed: gates.every(([, ok]) => ok) };
}
