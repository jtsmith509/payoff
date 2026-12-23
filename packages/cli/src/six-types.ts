/** Q57. pnpm exec tsx packages/cli/src/six-types.ts > six.jsonl */
import { readFileSync } from 'node:fs';
import { biography } from '../../web/src/biography';
import { assignPortraits, buildOf, type PortraitData } from '../../web/src/portraits';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  ageAt, bandIndex, DEFAULT_HOOKS, tick, wrestlerProfile,
  billedWeight, careerOpening, clamp, createDraftWorld, dealTaste, draftContracts, draftFingerprint,
  draftProblem, generateDraftPool, officeDraft, RngStream, seedKeyedStream, withTvMarket,
  type BoundedGrade, type DraftPool,
} from '@payoff/engine';
import { runIdentity } from './run';
import { dealtType, grades, play } from './ring-talk-look';

const c = loadPinnedConstants(), career = careerOpening([]), economy = { version: 2 } as const;
const roles = ['giant', 'idol', 'talker', 'technician', 'worker', 'all'] as const;
type Role = typeof roles[number];
export const teams = [...roles, 'mix'] as const;
type Team = typeof teams[number] | 'office';
type Vector = [number, number, number];
const axes = [0, 1, 2] as const;
const centre: Record<Role, Vector> = {
  giant: [28, 39, 81], idol: [42, 45, 78], talker: [30, 80, 43],
  technician: [81, 30, 33], worker: [74, 71, 27], all: [52, 52, 52],
};
export const seeds = ['talk', 'wrestling', 'fight', 'stars'].flatMap(love => {
  const group: number[] = [];
  for (let seed = 701; group.length < 15; seed++) if (dealTaste(seed, 'T-A').love === love) group.push(seed);
  return group;
});

export const weights = (pool: DraftPool): Record<string, number> => Object.fromEntries(pool.candidates.map(({ id }) =>
  [id, billedWeight(pool.identity.seed, pool.characters.find(x => x.id === id)!, pool.wrestlers[id]!.attraction?.kind === 'giant')]));
export const sumGrades = (pool: DraftPool) => axes.map(j => pool.candidates.reduce((s, { id }) => s + grades(pool.wrestlers[id]!)[j], 0));
function shifted(g: BoundedGrade, value: number): BoundedGrade {
  const d = value - g.value;
  return { value, floor: clamp(g.floor + d, 0, value), ceiling: clamp(g.ceiling + d, value, 100) };
}

// Conserve each column separately. Spread the correction evenly across the unassigned
// candidates, redistributing a clipped candidate's share until the column balances.
function balance(free: Vector[], k: 0 | 1 | 2, delta: number) {
  for (let round = 0; Math.abs(delta) > 1e-8; round++) {
    const room = free.filter(g => delta > 0 ? g[k] < 90 : g[k] > 20);
    if (!room.length || round > free.length) throw Error('no space to preserve grade mean');
    const share = delta / room.length;
    for (const g of room) {
      const old = g[k];
      g[k] = clamp(old + share, 20, 90);
      delta -= g[k] - old;
    }
  }
}

export function deal(seed: number, copies = 3, full = false) {
  if (copies !== 2 && copies !== 3) throw Error('choose two or three copies');
  const original = generateDraftPool(runIdentity(seed, c), c);
  const pounds = weights(original), rng = new RngStream(seedKeyedStream(seed, 'six_types', 'draft'));
  function shuffle<T>(list: readonly T[]) {
    return list.map(value => ({ value, n: rng.nextFloat() })).sort((a, b) => a.n - b.n).map(x => x.value);
  }
  const heavy = (id: string) => pounds[id]! >= 250;
  const ids = shuffle(original.candidates.map(x => x.id));
  const heavyCount = ids.filter(heavy).length;
  const order = shuffle(roles);
  const common = order.filter(r => r !== 'giant' || heavyCount >= 3).slice(0, 4);
  const guest = order.find(r => !common.includes(r) && (r !== 'giant' || heavyCount > 0))!;
  const fixed = new Map<string, Vector>();
  const size = (id: string) => clamp(Math.round((pounds[id]! - 225) / 8), -6, 8);
  if (full && !heavyCount) throw Error('no eligible giant in this pool');
  const plan = (full ? [...roles] : [...common, guest]).sort((a, b) => roles.indexOf(a) - roles.indexOf(b));
  for (const r of plan) {
    for (let i = 0; i < (common.includes(r) ? copies : 1); i++) {
      const id = ids.find(id => !fixed.has(id) && (r === 'giant' ? heavy(id) : r !== 'idol' || !heavy(id)))!;
      const jitter = (n: number) => Math.floor(rng.nextFloat() * (2 * n + 1)) - n;
      const [a, b, l] = centre[r];
      const v: Vector = [a + jitter(r === 'idol' ? 3 : 6), b + jitter(r === 'idol' ? 5 : 6),
        clamp(l + jitter(5) + size(id), r === 'all' ? 40 : 20, r === 'all' ? 60 : r === 'technician' ? 45 : 95)];
      if (dealtType(v, pounds[id]!) !== r) throw Error('unclear type ' + r);
      fixed.set(id, v);
    }
  }
  const free = new Map<string, Vector>();
  for (const id of ids) if (!fixed.has(id)) {
    const [a, b, l] = grades(original.wrestlers[id]!);
    free.set(id, [a, b, l + size(id)]);
  }
  const values = new Map([...fixed, ...free]);
  const totals = sumGrades(original);
  for (const k of axes) balance([...free.values()], k, totals[k]! - [...values.values()].reduce((s, v) => s + v[k], 0));
  const wrestlers = { ...original.wrestlers };
  for (const [id, [a, b, l]] of values) {
    const w = wrestlers[id]!, g = w.grades;
    wrestlers[id] = { ...w, grades: { ...g, physicality: shifted(g.physicality, a),
      storytelling: shifted(g.storytelling, b), persona: shifted(g.persona, l) } };
  }
  const recipe = { ...original, wrestlers };
  const pool = { ...recipe, fingerprint: draftFingerprint(recipe, recipe.version)! };
  if (sumGrades(pool).some((v, k) => Math.abs(v - totals[k]!) > 1e-7)) throw Error('changed average');
  return { original, pool, common, guest };
}

// Keep the office's 14 tier and side slots. Trade inside a slot for the closest
// available type, checking the real payroll cap after each exchange.
export function draft(pool: DraftPool, team: Team) {
  const contracts = draftContracts(pool, c, economy, career.openingPay)!;
  const ids = officeDraft(pool, 'booker', contracts);
  if (ids.length !== 14) throw Error('different office size');
  if (team === 'office') return { ids, contracts };
  const pounds = weights(pool);
  const kind = (id: string) => dealtType(grades(pool.wrestlers[id]!), pounds[id]!);
  const slot = (id: string) => pool.candidates.find(x => x.id === id)!.tier + pool.wrestlers[id]!.alignment;
  const score = (id: string, role: Role) => {
    const v = grades(pool.wrestlers[id]!);
    const d = axes.reduce<number>((s, k) => s + (v[k] - centre[role][k]) ** 2, 0);
    return d + (kind(id) === role ? 0 : 10000) + (role === 'giant' && pounds[id]! < 250 ? 30000 : 0);
  };
  const used = new Set<number>();
  for (let turn = 0; turn < ids.length; turn++) {
    const role = team === 'mix' ? roles[(turn + pool.identity.seed) % roles.length]! : team;
    const candidates = pool.candidates.map(x => x.id).sort((a, b) => score(a, role) - score(b, role));
    for (const id of candidates) {
      const j = ids.includes(id) ? ids.indexOf(id) : ids.findIndex((x, i) => !used.has(i) && slot(x) === slot(id));
      if (j < 0 || used.has(j)) continue;
      const copy = ids.with(j, id);
      if (draftProblem(pool, copy, contracts)) continue;
      ids[j] = id;
      used.add(j);
      break;
    }
  }
  if (used.size !== ids.length || draftProblem(pool, ids, contracts)) throw Error('bad picks');
  return { ids: ids.sort(), contracts };
}

export function makeWorld(pool: DraftPool, team: Team) {
  return withTvMarket(createDraftWorld(pool, draft(pool, team).ids, c, {
    title: false, career, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1',
  }));
}
export function wins(profits: number[]) {
  const best = Math.max(...profits);
  return profits.indexOf(best) === profits.lastIndexOf(best) ? profits.indexOf(best) : -1;
}

export function trial(seed: number, copies = 3, full = false) {
  const { pool, original, common, guest } = deal(seed, copies, full);
  const pounds = weights(pool);
  function counts(p: DraftPool, ids = p.candidates.map(x => x.id)) {
    return roles.map(r => ids.filter(id => dealtType(grades(p.wrestlers[id]!), pounds[id]!) === r).length);
  }
  const rows = teams.map(team => {
    const world = makeWorld(pool, team);
    const ids = [...world.promotion!.roster];
    const out = play(world, 'stock', 0.2, false, 104, 'tickets');
    return { team, ids, counts: counts(pool, ids), profit: out.profit, folded: out.folded, weeks: out.weeks,
      stars: out.stars, heat: out.heat, gate: out.gate, grades: axes.map(k => ids.reduce((s, id) => s + grades(pool.wrestlers[id]!)[k], 0) / ids.length) };
  });
  const current = makeWorld(original, 'office'), next = makeWorld(pool, 'office');
  const year = [play(current, 'stock', 0, false, 52), play(current, 'stock', 0.2, false, 52, 'tickets'),
    play(next, 'stock', 0, false, 52), play(next, 'stock', 0.2, false, 52, 'tickets'),
    play(makeWorld(pool, 'mix'), 'stock', 0.2, false, 52, 'tickets')];
  return { seed, copies, full, love: dealTaste(seed, 'T-A').love, common, guest, today: counts(original), dealt: counts(pool),
    rows, win: wins(rows.map(t => t.profit)), year };
}

// Q7 counted people once, including unsigned candidates. Keep the opening files
// only here. Later recruiting would compare different lengths of survived play.
export function twinFiles(pool: DraftPool) {
  const w = makeWorld(pool, 'office'), seed = pool.identity.seed;
  const pictures = JSON.parse(readFileSync(new URL('../../web/art/portraits/derived/index.json', import.meta.url), 'utf8')) as PortraitData;
  const portraits = assignPortraits(w, pictures);
  const bands = new Map<string, number[]>();
  tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions(x) {
    for (const { id, est } of [...x.view.roster, ...x.view.pool]) {
      bands.set(id, [est.physicality, est.storytelling, est.persona].map(bandIndex));
    }
    return DEFAULT_HOOKS.ownerDecisions(x);
  } } });
  return pool.candidates.map(({ id }) => {
    const ch = w.characters[id]!, state = w.wrestlers[id]!, name = state.ringName ?? ch.name;
    const profile = wrestlerProfile({ seed, character: ch, billedName: name, alignment: state.alignment });
    const bio = biography(seed, ch, profile), pic = portraits.get(id);
    if (!bands.has(id) || !pic || pic.kind === 'drawn') throw Error('missing opening file ' + id);
    return { division: ch.division ?? 'men', name, side: state.alignment, age: Math.floor(ageAt(ch, 1)),
      height: profile.heightIn, weight: profile.weightLb, build: buildOf(seed, ch), town: profile.billedFrom,
      style: profile.style, grades: bands.get(id)!, portrait: pic.key, hook: bio.hook, surname: name.split(' ').at(-1)!,
      origin: bio.story.match(/^.*?\.”?(?= |$)/)?.[0] ?? bio.story };
  });
}
type File = ReturnType<typeof twinFiles>[number];

const cap = (x: number, span: number) => Math.min(1, Math.abs(x) / span);
export function distance(a: File, b: File): number {
  if (a.division !== b.division) return 1;
  const grades = a.grades.reduce((s, x, i) => s + cap(x - b.grades[i]!, 6), 0) / 3;
  const size = Number(a.build !== b.build) / 2 + cap(a.height - b.height, 8) / 4
    + cap(a.weight - b.weight, a.division === 'men' ? 80 : 40) / 4;
  const billing = a.name === b.name ? 0 : a.surname === b.surname ? .5 : 1;
  return Math.min(1, .24 * Number(a.portrait !== b.portrait) + .18 * billing + .14 * Number(a.style !== b.style)
    + .12 * Number(a.hook !== b.hook) + .09 * Number(a.side !== b.side) + .08 * size + .04 * cap(a.age - b.age, 12)
    + .04 * Number(a.town !== b.town) + .04 * grades + .03 * Number(a.origin !== b.origin));
}

const near = .36;

/** A person counts at most once per comparison, even if several people match. */
export function countTwins(here: File[], history: File[]) {
  const local = new Set<File>(), prior = new Set<File>();
  const match = (a: File, b: File) => {
    // A different portrait and wholly different billing already cost .42.
    if (a.portrait !== b.portrait && a.surname !== b.surname) return false;
    return distance(a, b) <= near;
  };
  for (const [i, x] of here.entries()) {
    for (let j = 0; j < i; j++) if (match(x, here[j]!)) {
      local.add(x); local.add(here[j]!);
    }
    if (history.some(y => match(x, y))) prior.add(x);
  }
  return { local: local.size, prior: prior.size };
}

function survey(copies: number, full: boolean) {
  const today: File[][] = [], varied: File[][] = [];
  for (const seed of [...seeds].sort((a, b) => a - b)) {
    const { pool, original } = deal(seed, copies, full);
    const compare = (p: DraftPool, history: File[][]) => {
      const files = twinFiles(p);
      const result = countTwins(files, history.slice(-3).flat());
      history.push(files);
      return result;
    };
    console.log(JSON.stringify({ seed, today: compare(original, today), varied: compare(pool, varied) }));
  }
}

const file = fileURLToPath(import.meta.url);
async function run(width: number, copies: number, full: boolean) {
  if (!Number.isInteger(width) || width < 1 || width > seeds.length) throw Error('invalid worker count');
  if (process.send) {
    for (let i = Number(process.argv[5]); i < seeds.length; i += width) process.send(trial(seeds[i]!, copies, full));
    return;
  }
  const started = Date.now(), seen = new Set<number>();
  await Promise.all(Array.from({ length: width }, (_, i) => new Promise<void>((resolve, reject) => {
    const child = fork(file, [String(width), String(copies), full ? 'full' : 'one', String(i)]);
    child.on('error', reject);
    child.on('message', (result: { seed: number }) => {
      seen.add(result.seed);
      console.log(JSON.stringify(result));
      console.error(seen.size, 'territories in', (Date.now() - started) / 1000, 'seconds');
    });
    child.on('exit', code => code === 0 ? resolve() : reject(Error('worker exit ' + code)));
  })));
  if (seen.size !== seeds.length) throw Error('missing seed');
}
if (process.argv[1] === file) {
  const copies = Number(process.argv[3] ?? 3), full = process.argv[4] === 'full';
  if (process.argv[2] === '--twins') survey(copies, full);
  else void run(Number(process.argv[2] ?? Math.min(4, availableParallelism())), copies, full);
}
