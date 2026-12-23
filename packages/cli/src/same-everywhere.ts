/** Q18. Shared between Node and the three Playwright engines. No page or save edits. */
import { constantsHash, loadPinnedConstants, sha256Hex } from '@payoff/constants';
import {
  createDraftWorld, DEFAULT_HOOKS, draftContracts, ENGINE_VERSION, generateDraftPool, officeDraft,
  RULESET_VERSION, STANDARD_SCENARIO, tick, withTvMarket, worldHash, type World,
} from '@payoff/engine';
import { earlierWorldHash } from '../../engine/test/fixtures/earlier-world';

const c = loadPinnedConstants();
const identity = { scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const step = (w: World) => tick(w, { constants: c, hooks: DEFAULT_HOOKS });

export function fingerprint(seed: number) {
  return generateDraftPool({ seed, ...identity }, c).fingerprint;
}

/** promos-tick.test.ts, including the earlier-world projection used by the ten-week assertion. */
export function promo() {
  const pool = generateDraftPool({ seed: 7, ...identity }, c);
  let w = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true });
  const hashes: string[] = [], first = [w];
  for (let i = 0; i <= 10; i++) {
    if (i) w = step(w).world;
    if (i === 1) first.push(w);
    const { identity: _id, ...record } = w;
    hashes.push(earlierWorldHash(record));
  }
  return { hashes, first };
}

const functions = ['log', 'cos', 'sqrt', 'exp', 'log1p', 'pow', 'tanh', 'expm1'] as const;
type Fn = typeof functions[number];
export type Call = [Fn, number[], number];

/** Keep the arguments so a divergence in inputs is never counted as a difference in maths. */
export function trace(override?: (call: Call, n: number) => number) {
  const calls: Call[] = [];
  const original = Object.getOwnPropertyDescriptors(Math);
  try {
    for (const key of functions) {
      const fn = Math[key] as (...xs: number[]) => number;
      Math[key] = (...xs: number[]) => {
        if (calls.length >= 768) return fn(...xs);
        const call: Call = [key, xs, fn(...xs)];
        calls.push(call);
        return override ? override(call, calls.length - 1) : call[2];
      };
    }
    const data = promo();
    return { ...data, calls };
  } finally {
    for (const key of functions) if (!Object.hasOwn(original, key)) Reflect.deleteProperty(Math, key);
    Object.defineProperties(Math, original);
  }
}

function start(seed: number) {
  // Match the sameness harness's current sandbox. That CLI also imports node:child_process.
  const pool = generateDraftPool({ seed, ...identity }, c), economy = { version: 1 } as const;
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
    title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true,
    admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

type Week = { winner: string; rating: string; house: number[]; bank: number };
export type Season = { seed: number; opening: string; end: string; weeks: Week[] };
const digest = (values: unknown) => sha256Hex(JSON.stringify(values)).slice(0, 24);

export function season(seed: number, limit = 52): Season {
  let w = start(seed);
  const opening = worldHash(w), weeks: Week[] = [];
  while (w.week < limit && w.status === 'running') {
    const r = step(w);
    const bouts = r.events.filter(e => e.type === 'match_result');
    weeks.push({
      winner: digest(bouts.map(e => [e.day, e.payload.townId, e.participants, e.payload.winnerId])),
      rating: digest(bouts.map(e => e.payload.starsDisplay)),
      house: r.summary.nights.map(n => n.attendance), bank: r.summary.closingCash,
    });
    w = r.world;
  }
  return { seed, opening, end: worldHash(w), weeks };
}

export function compare(a: Season, b: Season) {
  if (a.seed !== b.seed) throw new Error('unpaired territories');
  const first = (key: keyof Week) => {
    for (let i = 0; i < Math.max(a.weeks.length, b.weeks.length); i++) {
      if (JSON.stringify(a.weeks[i]?.[key]) !== JSON.stringify(b.weeks[i]?.[key])) return i + 1;
    }
    return null;
  };
  return { exact: a.end === b.end, winner: first('winner'), house: first('house'), bank: first('bank'), rating: first('rating') };
}

/** Timing experiment ONLY. Bounded to the arguments of this simulation (e.g. 0 ≤ angle ≤ 2π).
 * Reduce to a short interval and sum fixed series with ordinary binary64 operations. A production
 * implementation needs independently checked accuracy, domain and boundary tests. */
export function portable() {
  function log(x: number) {
    if (x <= 0 || !Number.isFinite(x)) throw new Error('log outside trial domain');
    let k = 0;
    while (x > Math.SQRT2) { x /= 2; k++; }
    while (x < Math.SQRT1_2) { x *= 2; k--; }
    const y = (x - 1) / (x + 1);
    let sum = 0;
    for (let n = 23; n > 0; n -= 2) sum = 1 / n + y * y * sum;
    return k * Math.LN2 + 2 * y * sum;
  }
  function exp(x: number) {
    if (!Number.isFinite(x) || Math.abs(x) > 700) throw new Error('exp outside trial domain');
    const k = Math.round(x / Math.LN2), r = x - k * Math.LN2;
    let sum = 1;
    for (let n = 14; n > 0; n--) sum = 1 + r * sum / n;
    for (let i = 0; i < Math.abs(k); i++) sum *= k < 0 ? 0.5 : 2;
    return sum;
  }
  function cos(x: number) {
    const k = Math.round(x / Math.PI), r = x - k * Math.PI;
    let sum = 1;
    for (let n = 22; n > 0; n -= 2) sum = 1 - r * r * sum / (n * (n - 1));
    return k % 2 ? -sum : sum;
  }
  function pow(x: number, y: number) {
    if (y === 0) return 1;
    if (x === 0 && y > 0) return 0;
    if (Number.isInteger(y) && y >= 0 && y <= 64) {
      let product = 1;
      for (let i = 0; i < y; i++) product *= x;
      return product;
    }
    return exp(y * log(x));
  }
  return { log, exp, cos, pow, log1p: (x: number) => log(1 + x), expm1: (x: number) => exp(x) - 1,
    tanh: (x: number) => { const v = exp(2 * x); return (v - 1) / (v + 1); } };
}
