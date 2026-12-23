/** Q35. pnpm exec tsx packages/cli/src/ring-talk-look.ts */
import { readFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  billedWeight, fitToShow, generateDraftPool, RngStream, seedStream, STIPULATION_RULES, type BookerView, type MatchBooking,
  DEFAULT_HOOKS, FIT_PHASE_INDEX, PHASE_WEIGHTS, boothCall, boothSkill, boothValue, cardMinutes,
  clamp, damageControlled, dilemmaMult, pairGrade, pairKey, qbasePair, showMinutes, starsDisplay,
  starsFrom, tick, withTastes, type BoundedGrade, type Card, type MatchContext, type MatchOutcome,
  type SimHooks, type World, type WrestlerGrades,
} from '@payoff/engine';
import { runIdentity } from './run';
import { opening } from './one-trick';

const c = loadPinnedConstants();
type Triple = readonly [number, number, number];
export const types = {
  giant: [20, 40, 90], worker: [75, 60, 15], technician: [90, 15, 45],
  talker: [20, 85, 45], idol: [40, 30, 80], all: [50, 50, 50],
} as const;
export const rosters = ['workers', 'talkers', 'looks', 'stars', 'mix'] as const;
type Roster = typeof rosters[number];
const gradesUp = ['ring', 'talk', 'look'] as const;
type Team = Roster | typeof gradesUp[number] | 'stock';
export const debut = (seed: number) => withTastes(opening(seed));
export const grades = ({ grades: g }: { grades: WrestlerGrades }): Triple =>
  [g.physicality.value, g.storytelling.value, g.persona.value];
export const look = (l: number, s: number) => 1 + s * (l - 50) / 50;
export function base([r, t, l]: Triple, s: number) {
  const mult = look(l, s);
  return { work: (0.75 * r + 0.25 * t) * mult, heat: (0.8 * t + 10) * mult };
}

const strengths = [0.1, 0.2, 0.3];
// Multipliers on base quality, heat skill and attendance demand, fixed across treatments.
// Fit once on independent seeds 101–160 (--pilot). Keep the opening changes small:
// 1.45 stars and 0.22 heat per unit of scale, a quarter of the relative gate gap.
const scales: Record<number, Triple> = {
  0: [1, 1, 1], 0.1: [1.021, 1.024, 1.007], 0.2: [1.010, 1.003, 1.002], 0.3: [1.003, 0.976, 1.000],
};
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function lineup(team: Roster): Triple[] {
  const { worker, technician, giant, talker, idol, all } = types;
  const six = [worker, technician, giant, talker, idol, all];
  if (team === 'stars') {
    const filler = (2100 - 2 * 3 * 85) / 36;
    return [[85, 85, 85], [85, 85, 85], ...Array<Triple>(12).fill([filler, filler, filler])];
  }
  const extra = team === 'workers' ? [worker, technician] : team === 'looks' ? [giant, idol] :
    team === 'talkers' ? [talker, talker] : [...six, all, all];
  return [...six, ...Array(8).fill(null).map((_, i) => extra[i % extra.length]!)];
}

function order(w: World, team: Team) {
  const ids = [...w.promotion!.roster];
  if (ids.length !== 14) throw Error('Expected fourteen picks');
  if (team === 'stars') {
    ids.sort((a, b) => w.wrestlers[b]!.starPower - w.wrestlers[a]!.starPower);
    const opposite = ids.findIndex(id => w.wrestlers[id]!.alignment !== w.wrestlers[ids[0]!]!.alignment);
    if (opposite < 0) throw Error('Need both sides');
    ids.splice(1, 0, ...ids.splice(opposite, 1));
  } else {
    // Rotate across contract slots so one type doesn't always get the first pick.
    ids.push(...ids.splice(0, w.identity.seed % ids.length));
  }
  return ids;
}

function shift(g: BoundedGrade, value: number): BoundedGrade {
  const move = (x: number) => clamp(x + value - g.value, 0, 100);
  return { value, floor: move(g.floor), ceiling: move(g.ceiling) };
}

function heatSkill(x: Triple, y: Triple) { return (x[1] + x[2] + y[1] + y[2]) / 4; }

export function cast(w: World, team: Team, s: number): World {
  if (!s && team === 'stock') return w;
  const wrestlers = { ...w.wrestlers }, ids = order(w, team);
  const profiles = rosters.includes(team as Roster) ? lineup(team as Roster) : undefined;
  ids.forEach((id, i) => {
    const old = wrestlers[id]!, g = old.grades;
    const bump = (k: number) => Math.min(100, grades(old)[k]! + (team === gradesUp[k] ? 20 : 0));
    const [r, t, l] = profiles?.[i] ?? [bump(0), bump(1), bump(2)];
    wrestlers[id] = { ...old, grades: { ...g, physicality: shift(g.physicality, r),
      storytelling: shift(g.storytelling, t), persona: shift(g.persona, l) } };
  });
  // Keep the original chemistry, including its original truncation at either bound.
  const relationships = w.relationships.map(rel => {
    if (!rel.heat) return rel;
    const a = grades(wrestlers[rel.a]!), b = grades(wrestlers[rel.b]!);
    const old = heatSkill(grades(w.wrestlers[rel.a]!), grades(w.wrestlers[rel.b]!));
    const skill = s ? scales[s]![1] * (base(a, s).heat + base(b, s).heat) / 2 : heatSkill(a, b);
    const next = clamp(rel.heat.base + 0.23 * 0.6 * (skill - old) / 100, 1.02, 1.25);
    return { ...rel, heat: { ...rel.heat, base: next } };
  });
  return { ...w, wrestlers, relationships };
}

// Divide out only the original four phase bases. Keep each phase's actual booth choice,
// cooperation and fit, and the same length, noise, injury rolls and personal performances.
function rate(x: MatchContext, out: MatchOutcome, s: number) {
  const [i, j] = x.match.wrestlers;
  const a = grades(x.frozen.wrestlers[i]!), b = grades(x.frozen.wrestlers[j]!);
  const work = ([physicality, storytelling, persona]: Triple) => ({ physicality, storytelling, persona });
  const prev = qbasePair(work(a), work(b));
  const q = pairWork(work(a), work(b), s);
  const ann = x.frozen.staff.announcer.grades;
  const call = boothCall(boothSkill(ann.framing, ann.sellingTheStory), x.shares.focus, x.matchCount);
  let was = 0, now = 0;
  for (let k = 0; k < 4; k++) {
    const dm = dilemmaMult(out.choices![i]![k]!, out.choices![j]![k]!);
    const fit = out.fit && FIT_PHASE_INDEX[out.fit.phase] === k ? out.fit.factor : 1;
    const f = PHASE_WEIGHTS[k]! * damageControlled(dm, ann.damageControl) *
      boothValue(out.booth![k]!, call, x.shares.focus) * fit;
    was += prev[k]! * f;
    now += q * f;
  }
  const mOut = was ? out.mOut! * now / was : 0;
  const starsRaw = Math.min(out.finish === 'no_contest' ? 2 : 5, starsFrom(mOut, c));
  return { ...out, mOut, starsRaw, starsDisplay: starsDisplay(starsRaw) };
}

const finishes = ['clean', 'dirty', 'dq', 'draw'] as const;
type Plan = { length: number; promo: number; finish: typeof finishes[number] };
type Block = Plan & { net: number; weeks: number; minutes: number; promos: number; cards: number; applied: number };

// Each dozen territories gets a different shuffled calendar. For any fixed period the
// twelve offsets cover all levels. Over the full panel each of 36 combinations occurs 20 times.
export function plans(seed: number): Plan[] {
  const group = Math.floor((seed - 1) / 12);
  const rng = new RngStream(seedStream(group + 1, 'card_study'));
  const shuffle = () => Array.from({ length: 12 }, (_, i) => ({ i, u: rng.nextFloat() }))
    .sort((a, b) => a.u - b.u).map(x => x.i);
  const offset = shuffle()[(seed - 1) % 12]!;
  return shuffle().map(i => ({
    length: [8, 12, 16][(i + offset) % 3]!,
    promo: [0, 3, 9][(2 * i + offset + group) % 3]!,
    finish: finishes[(i + offset) % 4]!,
  }));
}

// Removing promos cannot make five 20-minute draws plus another bout fit a 100-minute loop.
// Keep the legal bill in that case. Count the finish that is actually booked.
export function fitTrial(card: Card, matches: MatchBooking[], promos: number) {
  const fitted = fitToShow(matches, promos, card.kind, c);
  return cardMinutes({ matches: fitted }, c) > showMinutes(card.kind, c) ? [...card.matches] : fitted;
}

// Same pairings and stakes. Give the main four extra minutes. Keep draws and falls legal,
// trim lower bouts first, and never override a mandatory winner or a protected finish.
function edit(card: Card, block: Block, view: BookerView): Card {
  const matches = card.matches.map((m, i) => {
    const main = i === card.matches.length - 1;
    const allowed = (!m.stip || STIPULATION_RULES[m.stip].finishes.includes(block.finish)) &&
      !(m.blowoff && block.finish === 'draw');
    const finish = main && allowed ? block.finish : m.finish;
    const minutes = m.stip === 'falls' || finish === 'draw' ? 20 : block.length + (main ? 4 : 0);
    const falls: MatchBooking['falls'] = finish === 'draw' ? '1-1' : '2-1';
    return { ...m, finish, minutes, ...(m.stip === 'falls' && finish !== m.finish ? { falls } : {}) };
  });
  const talk = (id: string) => view.roster.find(x => x.id === id)!.est.storytelling;
  const segments = [...matches].reverse().slice(0, block.promo / c.PROMO_MINUTES).map(m => {
    const [a, b] = m.wrestlers, first = talk(a) >= talk(b);
    return { id: m.id + '-sell', wrestlerId: first ? a : b, targetId: first ? b : a, at: { before: m.id } };
  });
  const fitted = fitTrial(card, matches, segments.length);
  while (cardMinutes({ matches: fitted, segments }, c) > showMinutes(card.kind, c)) {
    if (!segments.pop()) throw Error('No legal running time');
  }
  block.cards++;
  block.promos += c.PROMO_MINUTES * segments.length;
  if (fitted.length) block.minutes += avg(fitted.map(m => m.minutes));
  if (fitted.at(-1)?.finish === block.finish) block.applied++;
  return { ...card, matches: fitted, segments };
}

// Q47. Each change starts from the same cast and the same mistaken or accurate estimates.
// Heat already comes from cast: tick estimates its new base, and raises it to the public
// exponent. Leave that estimate alone: the booker uses it again for program and card order.
type Arm = 'original' | 'aware' | 'wide' | 'tickets' | 'short' | 'first' | 'second';
type Estimate = Pick<BookerView['roster'][number]['est'], 'physicality' | 'storytelling' | 'persona'>;
const middle = 0.2;
export const ticketFactor = (meanLook: number) => look(meanLook, middle);

function pairWork(a: Estimate, b: Estimate, s: number) {
  const grade = (k: keyof Estimate) => 100 * pairGrade(a[k], b[k]);
  return base([grade('physicality'), grade('storytelling'), grade('persona')], s).work * scales[s]![0] / 100;
}

// greedyBooker has no hook for matchValue. It multiplies each estimated pair value by
// exp(sigma * z), in sorted ID order, before choosing feuds, filling and ranking the card.
// Encode the work ratio in this factor: old * exp(sigma * (z + shift)) = new * exp(sigma * z).
// One real draw per pair. All other inputs (including Talk for promos) are unmodified.
export function forecastShift(a: Estimate, b: Estimate, s: number, sigma: number) {
  const old = avg(qbasePair(a, b));
  return old === 0 ? 0 : Math.log(pairWork(a, b, s) / old) / sigma;
}

function informed(x: Parameters<SimHooks['bookCards']>[0], s: number) {
  const people = [...x.view.roster].sort((a, b) => a.id < b.id ? -1 : 1);
  const sigma = 0.25 * (1.1 - clamp(x.view.booker.crowdReading, 0, 100) / 100);
  let i = 0, j = 1;
  const normal = () => {
    if (j >= people.length) throw Error('Unexpected booker forecast draw');
    const offset = forecastShift(people[i]!.est, people[j]!.est, s, sigma);
    if (++j === people.length) j = ++i + 1;
    return x.rng.normal() + offset;
  };
  const cards = DEFAULT_HOOKS.bookCards({ ...x, rng: {
    normal, nextFloat: () => x.rng.nextFloat(), nextUint32: () => x.rng.nextUint32(),
  } });
  if (i !== Math.max(0, people.length - 1)) throw Error('Missing pair forecast');
  return cards;
}

// Freeze Q35's first and second choices before looking at a full year.
const season: Record<Roster, [number, Plan['finish'], Plan['finish']]> = {
  workers: [12, 'draw', 'dq'], talkers: [12, 'dirty', 'draw'], looks: [8, 'draw', 'clean'],
  stars: [16, 'draw', 'dq'], mix: [12, 'draw', 'clean'],
};
const startBlock = (p: Plan): Block => ({ ...p, net: 0, weeks: 0, minutes: 0, promos: 0, cards: 0, applied: 0 });
const arms = ['original', 'aware', 'wide', 'tickets', 'short', 'first', 'second'] as const;

export function follow(w: World, team: Roster, limit = 104) {
  return arms.map(arm => play(w, team, arm === 'wide' ? 0.3 : middle, false,
    arm === 'first' || arm === 'second' ? Math.min(52, limit) : limit, arm));
}

type Profile = keyof typeof types | 'none';
export function classify(g: Triple, tolerance: number): Profile {
  let nearest: Profile = 'none', distance = Infinity;
  for (const name of Object.keys(types) as (keyof typeof types)[]) {
    const gaps = g.map((v, i) => Math.abs(v - types[name][i]!));
    if (Math.max(...gaps) > tolerance) continue;
    const squared = gaps.reduce((a, d) => a + d * d, 0);
    if (squared < distance) { nearest = name; distance = squared; }
  }
  return nearest;
}

// Backlog 140 in its published order. In particular a giant matching the idol cutoffs
// occupies only one slot. Use the backlog's 40–60 band for the all-rounder.
export function dealtType([r, t, l]: Triple, pounds: number): Profile {
  if (pounds >= 250 && r <= 40 && l >= 70) return 'giant';
  if (r >= 60 && t >= 60 && l <= 45) return 'worker';
  if (r >= 65 && t <= 45 && l <= 45) return 'technician';
  if (t >= 65 && r <= 40) return 'talker';
  if (l >= 65 && r <= 45 && t <= 50) return 'idol';
  return [r, t, l].every(v => v >= 40 && v <= 60) ? 'all' : 'none';
}

const md = (...fields: (string | number)[]) => '| ' + fields.join(' | ') + ' |';
const roles = [...Object.keys(types), 'none'] as Profile[];
function survey() {
  const pools = Array.from({ length: 200 }, (_, i) => {
    const pool = generateDraftPool(runIdentity(1 + i, c), c);
    return pool.candidates.map(({ id }) => {
      const x = pool.wrestlers[id]!, g = grades(x);
      const pounds = billedWeight(i + 1, pool.characters.find(ch => ch.id === id)!, x.attraction?.kind === 'giant');
      return { g, pounds };
    });
  });
  const panel = (tolerance?: number) => {
    const groups = pools.map(pool => pool.map(({ g, pounds }) =>
      tolerance ? classify(g, tolerance) : dealtType(g, pounds)));
    const counts = roles.map(role => {
      const n = groups.map(group => group.filter(r => r === role).length);
      return { total: n.reduce((a, b) => a + b, 0), pools: n.filter(v => v > 0).length };
    });
    const complete = groups.filter(g => roles.every(r => r === 'none' || g.includes(r))).length;
    return { counts, complete };
  };
  const panels = [panel(), panel(15), panel(20), panel(25)];
  return [
    md('Type', 'Backlog 140', 'Within 15', 'Within 20', 'Within 25'),
    md('---', '---:', '---:', '---:', '---:'),
    ...roles.map((r, i) => md(r, ...panels.map(p => {
      const row = p.counts[i]!;
      return row.total + ' / ' + row.pools;
    }))),
    md('Pools with all six', ...panels.map(p => p.complete)),
  ].join('\n');
}

export function play(w: World, team: Team, s: number, trial = false, weeks = 104, arm: Arm = 'original') {
  let world = cast(w, team, s);
  let stars = 0, heat = 0, matches = 0, gate = 0;
  const blocks: Block[] = [], schedule = trial ? plans(w.identity.seed) : [];
  let block: Block | undefined, trimmed = 0;
  if (arm === 'first' || arm === 'second') {
    const [length, first, second] = season[team as Roster];
    block = startBlock({ length, promo: 9, finish: arm === 'first' ? first : second });
    blocks.push(block);
  }
  const featured = new Set(arm === 'short' ? world.promotion!.roster.filter(id => {
    const [ring, , persona] = grades(world.wrestlers[id]!);
    return ring <= 40 && persona >= 80;
  }) : []);
  const shorten = (card: Card): Card => ({ ...card, matches: card.matches.map((m, i) => {
    if (!m.wrestlers.some(id => featured.has(id)) || m.finish === 'draw' || m.stip === 'falls') return m;
    const minutes = Math.min(m.minutes, i === card.matches.length - 1 ? 12 : 8);
    trimmed += m.minutes - minutes;
    return { ...m, minutes };
  }) });
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    attendance(x) {
      let demand = scales[s]![2];
      if (arm === 'tickets' && x.card.length) {
        demand *= ticketFactor(avg(x.card.flatMap(m => m.wrestlers.map(id => grades(x.frozen.wrestlers[id]!)[2]))));
      }
      return DEFAULT_HOOKS.attendance(demand === 1 ? x : { ...x, crowdLift: (1 + (x.crowdLift ?? 0)) * demand - 1 });
    },
    bookCards(x) {
      const cards = arm === 'original' ? DEFAULT_HOOKS.bookCards(x) : informed(x, s);
      if (!block && !featured.size) return cards;
      const update = (card: Card) => block ? edit(card, block, x.view) : shorten(card);
      const next = { ...cards, loop: update(cards.loop), ...(cards.big ? { big: update(cards.big) } : {}) };
      x.check!(next);
      return next;
    },
    resolveMatch(x) {
      const real = DEFAULT_HOOKS.resolveMatch(x), result = s ? rate(x, real, s) : real;
      stars += result.starsRaw!;
      heat += x.frozen.relationships.get(pairKey(...x.match.wrestlers))!.heat!;
      matches++;
      return result;
    },
  };
  while (world.status === 'running' && world.week < weeks) {
    if (trial && world.week >= 8 && world.week % 8 === 0) {
      block = startBlock(schedule[blocks.length]!);
      blocks.push(block);
    }
    const r = tick(world, { constants: c, hooks });
    for (const night of r.summary.nights) gate += night.gate;
    if (block) {
      block.net += (r.world.promotion!.cash - world.promotion!.cash) / 100;
      block.weeks++;
    }
    world = r.world;
  }
  const p = world.promotion!;
  return { team, s, trial, arm, trimmed, seed: w.identity.seed, weeks: world.week, folded: world.status === 'folded',
    stars: stars / matches, heat: heat / matches, gate: gate / 100, profit: (p.cash - w.promotion!.cash) / 100,
    sp: avg(p.roster.map(id => world.wrestlers[id]!.starPower)), blocks };
}

type Result = ReturnType<typeof play>;
function costs(w: World) {
  const people = order(w, 'mix'), roles = lineup('mix');
  return people.map((id, i) => {
    const deal = w.wrestlers[id]!.deal!;
    return { role: Object.keys(types).find(k => types[k as keyof typeof types] === roles[i])!,
      points: deal.points, pay: deal.guarantee / 100 };
  });
}

function meanAndMargin(values: number[]) {
  const mean = avg(values);
  return { mean, margin95: 2 * Math.sqrt(avg(values.map(v => (v - mean) ** 2)) / (values.length - 1)) };
}

function describe(rows: Result[]) {
  if (rows.length !== 60 || new Set(rows.map(r => r.seed)).size !== 60) throw Error('Unpaired row');
  const mean = (key: 'stars' | 'heat' | 'profit' | 'gate' | 'sp') => avg(rows.map(r => r[key]));
  return { stars: mean('stars'), heat: mean('heat'), gate: mean('gate'), sp: mean('sp'),
    profit: meanAndMargin(rows.map(x => x.profit)), folds: rows.filter(r => r.folded).length };
}

function compare(rows: Result[], control: Result[]) {
  const a = describe(rows), b = describe(control);
  const paired = rows.map((r, i) => {
    if (r.seed !== control[i]!.seed) throw Error('Territories out of order');
    return r.gate - control[i]!.gate;
  });
  return { stars: a.stars - b.stars, heat: a.heat - b.heat, gatePct: 100 * avg(paired) / b.gate,
    marginPct: 100 * meanAndMargin(paired).margin95 / b.gate, sp: a.sp - b.sp, folds: a.folds };
}

type Cash = Pick<Result, 'seed' | 'profit'>;
export function pairedProfit(a: Cash[], b: Cash[]) {
  if (a.length !== 60 || b.length !== 60) throw Error('Need all sixty territories');
  return meanAndMargin(a.map((r, i) => {
    if (r.seed !== i + 1 || r.seed !== b[i]!.seed) throw Error('Unmatched territory');
    return r.profit - b[i]!.profit;
  }));
}

const money = (n: number) => (n < 0 ? '−$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US');
const difference = (a: Cash[], b: Cash[]) => {
  const d = pairedProfit(a, b);
  return (d.mean > 0 ? '+' : '') + money(d.mean) + ' ± ' + money(d.margin95);
};
const names = { workers: 'Workers', talkers: 'Talkers', looks: 'Giants and idols', stars: 'Two stars', mix: 'Mixed' };

function followTables(rows: Result[]) {
  const group = (team: Roster, arm: Arm) => rows.filter(r => r.team === team && r.arm === arm);
  const tables: string[] = [];
  for (const arm of ['original', 'aware', 'wide', 'tickets', 'short'] as const) {
    const field = rosters.map(t => group(t, arm));
    const stats = field.map(describe);
    const leaders = field[0]!.map((_, i) => {
      const best = Math.max(...field.map(t => t[i]!.profit));
      return field.filter(t => t[i]!.profit === best);
    });
    const rank = field.map((_, i) => i).sort((a, b) => stats[b]!.profit.mean - stats[a]!.profit.mean);
    const first = rank[0]!, second = rank[1]!;
    tables.push(md('Draft · ' + arm, 'Wins', 'Profit', 'Change', 'vs best other', 'Stars', 'Heat', 'Folds'),
      md('---', '---:', '---:', '---:', '---:', '---:', '---:', '---:'));
    rosters.forEach((team, i) => {
      const groupRows = field[i]!, st = stats[i]!;
      const wins = leaders.filter(ts => ts.length === 1 && ts[0] === groupRows).length;
      const ties = leaders.filter(ts => ts.length > 1 && ts.includes(groupRows)).length;
      const ref = group(team, arm === 'aware' ? 'original' : 'aware');
      tables.push(md(names[team], ties ? wins + ' (+' + ties + ' tied)' : wins, money(st.profit.mean),
        arm === 'original' ? '—' : difference(groupRows, ref), difference(groupRows, field[i === first ? second : first]!),
        st.stars.toFixed(3), st.heat.toFixed(3), st.folds));
    });
    tables.push('');
  }
  tables.push(md('Draft', 'First / second', 'First profit', 'Second profit', 'Difference', 'First wins', 'Applied', 'Folds'),
    md('---', '---', '---:', '---:', '---:', '---:', '---:', '---:'));
  const used = (rs: Result[]) => {
    const n = (k: 'applied' | 'cards') => rs.reduce((a, r) => a + r.blocks[0]![k], 0);
    return n('applied') + '/' + n('cards');
  };
  for (const team of rosters) {
    const a = group(team, 'first'), b = group(team, 'second');
    const left = describe(a), right = describe(b);
    const diff = difference(a, b);
    const wins = a.filter((r, i) => r.profit > b[i]!.profit).length;
    const ties = a.filter((r, i) => r.profit === b[i]!.profit).length;
    const plan = season[team];
    tables.push(md(names[team], plan[1] + ' / ' + plan[2], money(left.profit.mean), money(right.profit.mean),
      diff, ties ? wins + ' (+' + ties + ' tied)' : wins, used(a) + ' · ' + used(b), left.folds + ' / ' + right.folds));
  }
  return tables.join('\n');
}

function cards(rows: Result[]) {
  // Charge each scheduled arm for eight weeks. A folded promotion has zero further cash flow.
  const schedules = rows.map(r => plans(r.seed));
  const weekly = (key: keyof Plan, level: string | number) => rows.map((r, i) =>
    avg(schedules[i]!.flatMap((p, j) => p[key] === level ? [(r.blocks[j]?.net ?? 0) / 8] : [])));
  const by = (key: keyof Plan, levels: readonly (string | number)[]) => {
    const arms = levels.map(level => ({ level, values: weekly(key, level) })).sort((a, b) => avg(b.values) - avg(a.values));
    return { weekly: Object.fromEntries(arms.map(a => [a.level, avg(a.values)])), best: arms[0]!.level,
      lead: meanAndMargin(arms[0]!.values.map((v, i) => v - arms[1]!.values[i]!)) };
  };
  const blocks = rows.flatMap(r => r.blocks);
  const total = (k: 'cards' | 'applied' | 'weeks') => blocks.reduce((n, b) => n + b[k], 0);
  return { length: by('length', [8, 12, 16]), promo: by('promo', [0, 3, 9]), finish: by('finish', finishes),
    applied: total('applied'), cards: total('cards'), weeks: total('weeks'), folds: rows.filter(r => r.folded).length };
}

function summary(rows: Result[], prices: ReturnType<typeof costs>[]) {
  const sets = (name: Team, s: number, trial = false) => rows.filter(r => r.team === name && r.s === s && r.trial === trial);
  const controls = [0, ...strengths].map(s => ({ s, ...describe(sets('stock', s)) }));
  if (!prices.length) return { controls };
  const value = strengths.flatMap(s => gradesUp.map(grade => ({ s, grade,
    ...compare(sets(grade, s), sets('stock', s)) })));
  const draft = Object.entries(types).map(([role, profile]) => {
    const slots = prices.flat().filter(x => x.role === role);
    return { role, profile, points: avg(slots.map(x => x.points)), pay: avg(slots.map(x => x.pay)) };
  });
  const cost = (k: 'points' | 'pay') => {
    const sums = prices.map(p => p.reduce((n, d) => n + d[k], 0));
    return { mean: avg(sums), min: Math.min(...sums), max: Math.max(...sums) };
  };
  const field = rosters.map(t => sets(t, 0.2));
  const winners = field[0]!.map((_, i) => {
    const best = Math.max(...field.map(group => group[i]!.profit));
    return field.filter(group => group[i]!.profit === best).map(group => group[i]!.team);
  });
  const teams = rosters.map((team, i) => ({
    team, ...describe(field[i]!), wins: winners.filter(x => x.length === 1 && x[0] === team).length,
    ties: winners.filter(x => x.length > 1 && x.includes(team)).length, trial: cards(sets(team, 0.2, true)),
  }));
  return { controls, value, draft, points: cost('points'), pay: cost('pay'), teams };
}

const file = fileURLToPath(import.meta.url);
const workers = Math.max(1, Math.min(6, availableParallelism() - 1));
function runSeed(seed: number, pilot: boolean, followup: boolean) {
  const w = debut(seed);
  if (followup) return { rows: rosters.flatMap(team => follow(w, team)), prices: [] };
  const rows: Result[] = [];
  for (const s of [0, ...strengths]) {
    rows.push(play(w, 'stock', s));
    if (!pilot && s) for (const g of gradesUp) rows.push(play(w, g, s));
  }
  if (!pilot) for (const t of rosters) for (const trial of [false, true]) rows.push(play(w, t, 0.2, trial));
  return { rows, prices: pilot ? [] : costs(w) };
}
async function main() {
  if (process.argv[2] === '--pools') return console.log(survey());
  if (process.argv[2] === '--tables') {
    const data = readFileSync(0, 'utf8').trim().split('\n').flatMap(line => JSON.parse(line) as Result[]);
    return console.log(followTables(data.sort((a, b) => a.seed - b.seed)));
  }
  if (process.send) {
    const lo = Number(process.argv[2]), stride = Number(process.argv[3]), first = Number(process.argv[4]);
    if (first === 101) for (const s of strengths) scales[s] = [1, 1, 1];
    for (let i = lo; i < 60; i += stride) {
      process.send(runSeed(first + i, first === 101, process.argv[5] === '--follow-up'));
    }
    return;
  }
  const followup = process.argv[2] === '--follow-up';
  const started = Date.now(), first = process.argv[2] === '--pilot' ? 101 : 1;
  const rows: Result[] = [];
  const prices: ReturnType<typeof costs>[] = [];
  await Promise.all(Array.from({ length: workers }, (_, worker) => new Promise<void>((resolve, reject) => {
    const child = fork(file, [String(worker), String(workers), String(first), followup ? '--follow-up' : '']);
    child.on('message', ({ rows: batch, prices: pay }: ReturnType<typeof runSeed>) => {
      if (pay.length) prices[batch[0]!.seed - first] = pay;
      if (followup) console.log(JSON.stringify(batch)); // One complete territory per line.
      rows.push(...batch);
      console.error('seed', batch[0]!.seed, rows.length, 'careers in', Math.round((Date.now() - started) / 1000), 's');
    });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(Error('worker exit ' + code)));
  })));
  if (rows.length !== (followup ? rosters.length * arms.length : first === 101 ? 4 : 23) * 60) throw Error('Missing rows');
  rows.sort((a, b) => a.seed - b.seed);
  if (followup) return;
  console.log(JSON.stringify({ summary: summary(rows, prices), rows }));
}
if (process.argv[1] === file) void main();
