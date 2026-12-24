/** Q100. tsx packages/cli/src/ready-by-december.ts FIRST LAST [today|start|hold|both].
 * Keep all changes local to the booker's choice. The engine sees the real heat, staleness and eligibility rules. */
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, HARBOR_STYLE, ROAD_TO_DECEMBER, blowoffReady, pairKey, runningPrograms, startRoadToDecember, tick, weeksToward, worldHash,
  type ShowRecord, type SimHooks, type World,
} from '@payoff/engine';
import { runIdentity } from './run';
import { airOpening } from './air-harness';

const plans = ['today', 'start', 'hold', 'both'] as const;
type Plan = typeof plans[number];
type Mode = 'road' | 'career';
const classic = ROAD_TO_DECEMBER.endWeek, autumn = 36;
const rules = {
  economy: { version: 1 }, style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, halls: true,
  admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
} as const;

interface Trace {
  week: number;
  possible: string[];
  ended: Map<string, string>;
}

// Find when the last feasible replacement went away. A late departure can't explain an already missed deadline.
function diagnose(trace: Trace[]) {
  const last = trace.findLast(s => s.possible.length);
  if (!last) return 'late';
  const ends = trace.filter(s => s.week === last.week || s.week === last.week + 1);
  for (const reason of ['left', 'dropped', 'faded', 'lapsed']) {
    if (ends.some(s => last.possible.some(k => s.ended.get(k) === reason))) return reason;
  }
  return last.possible.every(k => last.ended.get(k) === 'blowoff') ? 'settled' : 'idle';
}

export function december(seed: number, mode: Mode, plan: Plan, c: Constants) {
  let w: World = mode === 'road' ? startRoadToDecember(runIdentity(seed, c), c, rules).world : airOpening(seed, c);
  const open = worldHash(w), trace: Trace[] = [], shows: ShowRecord[] = [], stars: number[] = [], payoffs: number[] = [];
  const deadline = classic - c.BLOWOFF_MIN_WEEKS;
  // Road has no declaration rules until week 40. Its office already played weeks 36–39 on the same rules in every arm.
  for (const week of w.history) if (week.week >= autumn) shows.push(...week.shows);
  let ready = -1, held = false, advanced = 0, limit = c.MAX_RUN;
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    ownerDecisions: input => {
      const d = DEFAULT_HOOKS.ownerDecisions(input);
      return w.tv?.status === 'offered' && w.tv.offered === w.week + 1 ? { ...d, television: 'accept' } : d;
    },
    bookCards: input => {
      const { view, calendar: { week } } = input;
      if (week < autumn) return DEFAULT_HOOKS.bookCards(input);
      const left = classic - week;
      const live = [...view.pairs].filter(([, p]) => p.program);
      if (week === classic) ready = live.filter(([, p]) => blowoffReady(p.program, view.repeatRules, c)).length;
      const possible = live.filter(([, p]) => weeksToward(p.program, view.repeatRules, c) + left >= c.BLOWOFF_MIN_WEEKS).map(([k]) => k);
      trace.push({ week, possible, ended: new Map() });
      if (plan === 'today' || week === classic) return DEFAULT_HOOKS.bookCards(input);

      const running = runningPrograms(view, c);
      // After October, build a third pair if every current one would be too old for December. No later than week 47.
      const start = plan !== 'hold' && left < 2 * c.BLOWOFF_MIN_WEEKS && week <= deadline
        && running.length === c.PROGRAMS_MIN && running.every(p => p.weeks + left > c.MAX_RUN);
      // When November would settle everything, let just the hottest pair run long. Don't move the actual stale penalty.
      if (plan !== 'start' && week === deadline && running.length && running.every(p => p.blowoff)) {
        held = true;
        limit = Math.max(c.MAX_RUN, running[0]!.weeks + left);
      }
      if (!start && !held) return DEFAULT_HOOKS.bookCards(input);
      const constants = { ...c, PROGRAMS_MIN: start ? c.PROGRAMS_MIN + 1 : c.PROGRAMS_MIN, MAX_RUN: limit, TENTPOLE_SAVED_FEUDS: held ? 1 : c.TENTPOLE_SAVED_FEUDS };
      const cards = DEFAULT_HOOKS.bookCards({ ...input, constants });
      if (start && cards.feuds?.declare?.length && !advanced) advanced = week;
      return cards;
    },
  };
  while (w.week < classic && w.status === 'running') {
    const r = tick(w, { constants: c, hooks });
    w = r.world;
    if (w.week < autumn) continue;
    shows.push(...w.history.at(-1)!.shows);
    const log = trace.at(-1)!;
    for (const e of r.events) {
      if (e.type === 'program_end' || e.type === 'blowoff') log.ended.set(String(e.payload.key), String(e.payload.reason ?? e.type));
      if (e.type !== 'match_result' || e.payload.cardKind !== 'tentpole') continue;
      if (typeof e.payload.starsRaw === 'number') stars.push(e.payload.starsRaw);
      if ((e.payload.booked as { blowoff?: boolean }).blowoff && typeof e.payload.starsDisplay === 'number') payoffs.push(e.payload.starsDisplay);
    }
  }
  const final = shows.find(s => s.kind === 'tentpole');
  if (!final || !stars.length || ready < 0) throw Error(`No Classic: ${seed} ${mode} ${plan}`);
  const previous = new Map<string, string>(), big: string[] = [];
  let repeats = 0, comparisons = 0;
  for (const s of shows) {
    const top = s.lineup.find(m => m.label === 'main_event') ?? s.lineup.at(-1)!;
    const key = pairKey(...top.wrestlers);
    if (previous.has(s.townId)) comparisons++;
    if (previous.get(s.townId) === key) repeats++;
    previous.set(s.townId, key);
    if (s.kind !== 'loop') big.push(key);
  }
  return {
    mode, seed, plan, open, hash: worldHash(w), ready, cause: ready ? null : diagnose(trace), advanced, held,
    autumn: shows.filter(s => s.week < classic).reduce((a, s) => a + s.gate, 0) / 100, gate: final.gate / 100,
    stars: stars.reduce((a, x) => a + x, 0) / stars.length, best: payoffs.length ? Math.max(...payoffs) : null,
    repeats, comparisons, nights: shows.length, saturdays: big.length, same: big.at(-1) === big.at(-2),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , first, last, only] = process.argv, c = loadPinnedConstants();
  if (![first, last].every(v => Number.isSafeInteger(Number(v))) || Number(first) > Number(last) || (only && !plans.some(p => p === only))) {
    throw Error('FIRST LAST [today|start|hold|both]');
  }
  for (let seed = Number(first); seed <= Number(last); seed++) {
    for (const mode of ['road', 'career'] as const) for (const plan of plans) {
      if (!only || plan === only) console.log(JSON.stringify(december(seed, mode, plan, c)));
    }
  }
}
