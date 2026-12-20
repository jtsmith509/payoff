/**
 * `sim routes` (D182 release 1, docs/VARIETY-PLAN.md): the planner's old layout against the booker's routes, on matched
 * seeds. Each seed is played three ways from the same start:
 * - **booker:** the AI books every bout itself (the baseline);
 * - **old:** each program the AI runs is laid out as the planner laid every feud out before D182 (the bigger draw wins
 *   dirty every build week; the blowoff clean, the face winning when there is exactly one);
 * - **routes:** each program is laid out along the booker's route (`pickRoute`, `routeBeats`).
 * A program is laid out when it's first seen running, to the first big show it can be blown off at; when the AI hasn't
 * blown it off by then, the rest is laid out again to the next one (the route kept). Laid-out beats replace the winner
 * and finish of the AI's bout for the pair (never a title match); its slot, length and blowoff stay the AI's.
 *
 * Two worlds: Road to December from the takeover (week 40, with the premise rules and Port Quinlan's style) to the
 * Classic, judged as the scenario is; and the stock world for a year under the same rules.
 *
 * Read from the events: each program's weekly results (one a week, the pair's first bout), its longest run of the same
 * winner and finish, and how many different beats it had; blowoffs and the weeks they came at; the routes picked; the
 * premises the booker opened, and how many the D182 tiebreak changed (against the first fit, as 0.42.0 picked); bouts
 * rated 4★ or more; sold-out shows; and for Road the verdict and its goals, with the programs eligible to headline the
 * Classic going into its week.
 *
 *   pnpm sim routes --seeds 1-25 [--out out/routes]
 *
 * Writes routes.csv (a row per run) and routes-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, PREMISE_KINDS, RULESET_VERSION, STANDARD_SCENARIO,
  bookerPremise, calendarWeek, generateWorld, judgeRoadToDecember, pairKey, pickRoute, routeBeats, routeLead, scenarioOver, startRoadToDecember, tick, withPremises, withStyle,
  type BookerRosterEntry, type BookerView, type FeudRoute, type PremiseKind, type PremiseSubject, type RouteWeek, type ScenarioState, type SimEvent, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type RoutesArm = 'booker' | 'old' | 'routes';
export const ROUTE_ARMS: readonly RoutesArm[] = ['booker', 'old', 'routes'];
export type RoutesWorld = 'road' | 'stock';
/** A program counts once it has this many weekly results. */
export const MIN_WEEKS = 3;

export interface RoutesRun {
  seed: number; world: RoutesWorld; arm: RoutesArm; weeks: number;
  folded: boolean; closingCash: number; prestige: number;
  /** Programs of MIN_WEEKS results or more; the mean of their longest same-beat runs; how many had a run of three or more; mean different beats per week. */
  programs: number; streak: number; streak3: number; variety: number;
  /** Blowoffs, and the mean number of weekly results before one. */
  blowoffs: number; payoffWeeks: number;
  /** Routes laid out (routes arm). */
  escape: number; trade: number; hold: number;
  /** Premises the booker opened, by kind, and how many the D182 tiebreak changed. */
  size: number; lastWord: number; oldGuard: number; tiebreaks: number;
  /** Bouts rated 4★ or more; sold-out shows. */
  fourStar: number; sellouts: number;
  /** Road only: the verdict and its goals; programs eligible to headline the Classic going into its week. */
  won: boolean | null; blowoffGoal: boolean | null; houseGoal: boolean | null; cashGoal: boolean | null; viable: number | null;
}

interface Script { route: FeudRoute | 'old'; lead: string; other: string; end: number; beats: Map<number, { winner: string; finish: 'clean' | 'dirty' | 'dq' }> }

const subjectOf = (r: BookerRosterEntry): PremiseSubject => ({
  id: r.id, alignment: r.alignment, starPower: r.starPower, careerMatches: r.careerMatches, est: { physicality: r.est.physicality, storytelling: r.est.storytelling },
  ...(r.weightLb !== undefined ? { weightLb: r.weightLb } : {}), ...(r.division === 'women' ? { women: true } : {}),
});

/** The first big show from `week` the pair can be blown off at, having run `built` weeks before it (within 20 weeks). */
function firstEnd(week: number, built: number, c: Constants): number | null {
  for (let wk = week; wk < week + 20; wk++) if (calendarWeek(wk).isBigShowWeek && built + (wk - week) >= c.BLOWOFF_MIN_WEEKS) return wk;
  return null;
}

/** Lay a program out from `week` to its first possible blowoff, the old way or along the booker's route. */
function layOut(view: BookerView, a: string, b: string, week: number, arm: 'old' | 'routes', seed: number, c: Constants, keep?: Script): Script | null {
  const pair = view.pairs.get(pairKey(a, b));
  const end = firstEnd(week, pair?.program?.weeks ?? 0, c);
  if (end === null) return null;
  const weeks: RouteWeek[] = [];
  for (let wk = week; wk <= end; wk++) weeks.push({ week: wk, kind: wk === end ? (calendarWeek(wk).isTentpole ? 'tentpole' : 'big') : 'loop', blowoff: wk === end });
  const beats = new Map<number, { winner: string; finish: 'clean' | 'dirty' | 'dq' }>();
  if (arm === 'old') {
    const r = (id: string) => view.roster.find((x) => x.id === id);
    const top = keep?.lead ?? ((r(a)?.starPower ?? 0) >= (r(b)?.starPower ?? 0) ? a : b);
    const fa = r(a)?.alignment === 'face', fb = r(b)?.alignment === 'face';
    const face = fa && !fb ? a : fb && !fa ? b : top;
    for (const w of weeks) beats.set(w.week, w.blowoff ? { winner: face, finish: 'clean' } : { winner: top, finish: 'dirty' });
    return { route: 'old', lead: top, other: top === a ? b : a, end, beats };
  }
  const premise = pair?.program?.premise ?? null;
  const pick = pickRoute(view, a, b, seed, premise);
  const route = keep && keep.route !== 'old' ? keep.route : pick.route;
  const sides = keep ? { lead: keep.lead, other: keep.other } : routeLead(view, a, b, route, pick);
  for (const x of routeBeats(view, a, b, route, sides, weeks, c, premise)) beats.set(x.week, { winner: x.winner, finish: x.finish });
  return { route, ...sides, end, beats };
}

export function play(start: World, arm: RoutesArm, seed: number, c: Constants, until: (w: World) => boolean): { world: World; last: World; events: SimEvent[][]; tiebreaks: number; routes: Record<FeudRoute, number> } {
  let w = start, last = start;
  const scripts = new Map<string, Script>();
  const routes: Record<FeudRoute, number> = { escape: 0, trade: 0, hold: 0 };
  let tiebreaks = 0;
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    bookCards: (input) => {
      const cards = DEFAULT_HOOKS.bookCards(input);
      const view = input.view, week = view.calendar.week;
      // The premises he opened this week, against the first fit as 0.42.0 picked it.
      const byId = new Map(view.roster.map((r) => [r.id, r] as const));
      for (const p of cards.premises ?? []) {
        const x = byId.get(p.a), y = byId.get(p.b);
        if (x && y && bookerPremise(subjectOf(x), subjectOf(y))?.kind !== p.kind) tiebreaks++;
      }
      if (arm === 'booker') return cards;
      const fix = (card: WeekCards['loop'] | undefined) => {
        if (!card) return card;
        return {
          ...card, matches: card.matches.map((m) => {
            if (m.title !== undefined) return m;
            const [a, b] = m.wrestlers, k = pairKey(a, b);
            if (!view.pairs.get(k)?.program) return m;
            let s = scripts.get(k);
            if (!s || week > s.end) {
              const next = layOut(view, a, b, week, arm, seed, c, s);
              if (!next) return m;
              if (!s && next.route !== 'old') routes[next.route]++;
              s = next;
              scripts.set(k, s);
            }
            const beat = m.blowoff ? s.beats.get(s.end) : s.beats.get(week);
            return beat ? { ...m, plannedWinner: beat.winner, finish: beat.finish } : m;
          }),
        };
      };
      return { ...cards, loop: fix(cards.loop)!, ...(cards.big ? { big: fix(cards.big)! } : {}) };
    },
  };
  const events: SimEvent[][] = [];
  while (!until(w)) {
    const r = tick(w, { constants: c, hooks });
    last = w;
    events.push(r.events as SimEvent[]);
    for (const e of r.events as readonly SimEvent[]) {
      const key = (e.payload as { key?: string }).key;
      if ((e.type === 'blowoff' || e.type === 'program_end') && key) scripts.delete(key);
    }
    w = r.world;
    if (w.status !== 'running' || !w.promotion) break;
  }
  return { world: w, last, events, tiebreaks, routes };
}

/** What the events say about the run's programs, quality and houses. */
export function readRun(start: World, end: World, weeks: readonly SimEvent[][]) {
  const results = new Map<string, Array<{ winner: string | null; finish: string }>>();
  const done: Array<{ beats: Array<{ winner: string | null; finish: string }>; blowoff: boolean }> = [];
  const premises: Record<PremiseKind, number> = { size: 0, lastWord: 0, oldGuard: 0 };
  let fourStar = 0, sellouts = 0;
  for (const evs of weeks) {
    const seen = new Set<string>();
    for (const e of evs) {
      const p = e.payload as Record<string, unknown>;
      if (e.type === 'match_result' && e.participants.length === 2) {
        if (((p.starsDisplay as number | null) ?? 0) >= 4) fourStar++;
        const k = pairKey(e.participants[0]!, e.participants[1]!);
        if (results.has(k) && !seen.has(k)) { results.get(k)!.push({ winner: (p.winnerId as string | null) ?? null, finish: String(p.finish) }); seen.add(k); }
      }
      if (e.type === 'show' && (p.attendance as number) >= (p.capacity as number) && (p.capacity as number) > 0) sellouts++;
      if (e.type === 'program_start') {
        const k = typeof p.key === 'string' ? p.key : e.participants.length === 2 ? pairKey(e.participants[0]!, e.participants[1]!) : null;
        if (k) results.set(k, []);
        if (typeof p.premise === 'string' && PREMISE_KINDS.includes(p.premise as PremiseKind)) premises[p.premise as PremiseKind]++;
      }
    }
    // A program's start week bout comes before its program_start event in the week's events: catch it from the week.
    for (const e of evs) {
      if (e.type !== 'program_start') continue;
      const k = typeof (e.payload as { key?: string }).key === 'string' ? (e.payload as { key: string }).key : null;
      if (!k || results.get(k)!.length) continue;
      const m = evs.find((x) => x.type === 'match_result' && x.participants.length === 2 && pairKey(x.participants[0]!, x.participants[1]!) === k);
      if (m) results.get(k)!.push({ winner: ((m.payload as { winnerId?: string | null }).winnerId) ?? null, finish: String((m.payload as { finish?: string }).finish) });
    }
    for (const e of evs) {
      const k = (e.payload as { key?: string }).key;
      if ((e.type === 'blowoff' || e.type === 'program_end') && k && results.has(k)) { done.push({ beats: results.get(k)!, blowoff: e.type === 'blowoff' }); results.delete(k); }
    }
  }
  done.push(...[...results.values()].map((beats) => ({ beats, blowoff: false })));
  const progs = done.filter((x) => x.beats.length >= MIN_WEEKS);
  const longest = (xs: ReadonlyArray<{ winner: string | null; finish: string }>) => {
    let best = 0, n = 0;
    for (let k = 0; k < xs.length; k++) { n = k && xs[k]!.winner === xs[k - 1]!.winner && xs[k]!.finish === xs[k - 1]!.finish ? n + 1 : 1; best = Math.max(best, n); }
    return best;
  };
  const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const blown = done.filter((x) => x.blowoff);
  return {
    weeks: end.week - start.week, folded: end.status !== 'running' || !end.promotion, closingCash: Math.round((end.promotion?.cash ?? 0) / 100), prestige: Math.round(end.promotion?.prestige ?? 0),
    programs: progs.length, streak: mean(progs.map((x) => longest(x.beats))), streak3: progs.filter((x) => longest(x.beats) >= 3).length,
    variety: mean(progs.map((x) => new Set(x.beats.map((b) => `${b.winner}|${b.finish}`)).size / x.beats.length)),
    blowoffs: blown.length, payoffWeeks: mean(blown.map((x) => x.beats.length)), ...premises, fourStar, sellouts,
  };
}

export function routesSeed(seed: number, c: Constants): RoutesRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const out: RoutesRun[] = [];
  let road: { world: World; scenario: ScenarioState } | null;
  try { road = startRoadToDecember(id, c, { style: HARBOR_STYLE, premises: true }); } catch { road = null; }
  for (const arm of ROUTE_ARMS) {
    if (road) {
      const sc = road.scenario;
      const r = play(road.world, arm, seed, c, (w) => scenarioOver(sc, w));
      const v = judgeRoadToDecember(sc, r.world, r.events.at(-1) ?? []);
      const goal = (k: string) => v.goals.find((g) => g.id === k)?.met ?? false;
      // Viable headliners: programs running into the Classic's week, built enough to be blown off there.
      const viable = r.last.relationships.filter((x) => x.program && x.program.weeks >= c.BLOWOFF_MIN_WEEKS).length;
      out.push({ seed, world: 'road', arm, ...readRun(road.world, r.world, r.events), ...r.routes, tiebreaks: r.tiebreaks, won: v.won, blowoffGoal: goal('blowoff'), houseGoal: goal('house'), cashGoal: goal('cash'), viable });
    }
    const stock = withPremises(withStyle(generateWorld(id, c), HARBOR_STYLE));
    const r = play(stock, arm, seed, c, (w) => w.week >= stock.week + 52);
    out.push({ seed, world: 'stock', arm, ...readRun(stock, r.world, r.events), ...r.routes, tiebreaks: r.tiebreaks, won: null, blowoffGoal: null, houseGoal: null, cashGoal: null, viable: null });
  }
  return out;
}

export const ROUTES_COLUMNS = [
  'seed', 'world', 'arm', 'weeks', 'folded', 'closingCash', 'prestige', 'programs', 'streak', 'streak3', 'variety', 'blowoffs', 'payoffWeeks',
  'escape', 'trade', 'hold', 'size', 'lastWord', 'oldGuard', 'tiebreaks', 'fourStar', 'sellouts', 'won', 'blowoffGoal', 'houseGoal', 'cashGoal', 'viable',
] as const;

export function runRoutesHarness(seeds: readonly number[], out: string, c: Constants): { report: string; runs: RoutesRun[] } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'routes.csv', ROUTES_COLUMNS, `routes: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: RoutesRun[] = [];
  for (const s of seeds) for (const r of routesSeed(s, c)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const report = routesReport(runs, seeds);
  writeFileSync(join(out, 'routes-report.md'), report);
  return { report, runs };
}

export function routesReport(runs: readonly RoutesRun[], seeds: readonly number[]): string {
  const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const mean = (xs: readonly number[]) => { const ys = xs.filter(Number.isFinite); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : NaN; };
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const lines: string[] = [`# sim routes: the planner's old layout against the booker's routes (D182)`, '', `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}. Matched seeds: each arm starts from the same world.`, ''];
  for (const world of ['road', 'stock'] as const) {
    const of = (arm: RoutesArm) => runs.filter((r) => r.world === world && r.arm === arm);
    if (!of('booker').length) continue;
    lines.push(`## ${world === 'road' ? 'Road to December (week 40 to the Classic)' : 'The stock world, one year'}`, '');
    lines.push('| Arm | Programs | Longest same beat (mean) | Programs with 3+ the same | Different beats per week | Blowoffs | Weeks to blowoff | 4★ bouts | Sellouts | Folds |' + (world === 'road' ? ' Won | 4★ blowoff | House | Cash | Viable headliners |' : ''));
    lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|' + (world === 'road' ? '---:|---:|---:|---:|---:|' : ''));
    for (const arm of ROUTE_ARMS) {
      const rs = of(arm);
      const cnt = (k: 'won' | 'blowoffGoal' | 'houseGoal' | 'cashGoal') => `${rs.filter((r) => r[k]).length}/${rs.length}`;
      lines.push(`| ${arm} | ${sum(rs.map((r) => r.programs))} | ${f(mean(rs.map((r) => r.streak)))} | ${sum(rs.map((r) => r.streak3))} | ${f(mean(rs.map((r) => r.variety)))} | ${sum(rs.map((r) => r.blowoffs))} | ${f(mean(rs.map((r) => r.payoffWeeks)), 1)} | ${sum(rs.map((r) => r.fourStar))} | ${sum(rs.map((r) => r.sellouts))} | ${rs.filter((r) => r.folded).length} |`
        + (world === 'road' ? ` ${cnt('won')} | ${cnt('blowoffGoal')} | ${cnt('houseGoal')} | ${cnt('cashGoal')} | ${f(mean(rs.map((r) => r.viable ?? NaN)), 1)} |` : ''));
    }
    const rt = of('routes');
    lines.push('', `Routes laid out (routes arm): escape ${sum(rt.map((r) => r.escape))}, trade ${sum(rt.map((r) => r.trade))}, hold ${sum(rt.map((r) => r.hold))}.`);
    const bk = of('booker');
    lines.push(`Premises the booker opened (booker arm): Cut Him Down to Size ${sum(bk.map((r) => r.size))}, Last Word ${sum(bk.map((r) => r.lastWord))}, The Old Guard ${sum(bk.map((r) => r.oldGuard))}; ${sum(bk.map((r) => r.tiebreaks))} picked differently from the first fit by the D182 tiebreak.`, '');
  }
  return lines.join('\n') + '\n';
}
