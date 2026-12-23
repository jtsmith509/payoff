/** Q46 · pnpm exec tsx packages/cli/src/memo-study.ts --measure > weeks.json */
import { readFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, withTastes, type Cents, type SimHooks } from '@payoff/engine';
import { opening } from './one-trick';

const c = loadPinnedConstants();
const file = fileURLToPath(import.meta.url);
type Run = 'office' | 'high' | 'release';
type Prices = [number, number];
type Check = { id: string; amount: number; guarantee: number };
export type Night = {
  week: number; town: string; day: string; loop: boolean; paid: number; seats: number; price: number;
  gate: number; rent: number; payoffs: number; net: number; checks: Check[];
};

// Pair each high ticket with the unaltered office's quote for this week and kind of show.
// A step above each successive raised price would compound, changing the question.
export function career(seed: number, run: Run, quotes: Prices[] = [], weeks = 104) {
  let w = withTastes(opening(seed));
  const nights: Night[] = [], prices: Prices[] = [];
  let released = '', held = 0;
  const hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions(x) {
    const d = DEFAULT_HOOKS.ownerDecisions(x), { week } = x.view.calendar;
    if (run === 'high') {
      const p = quotes[week - 1] ?? quotes.at(-1);
      if (!p) throw Error('Missing matched office prices');
      if (week > quotes.length) held++;
      const step = (v: number) => (v + Math.round(100 * c.PRICE_STEP)) as Cents;
      return { ...d, ticketPrice: step(p[0]), saturdayPrice: step(p[1]) };
    }
    if (run !== 'release' || week !== 10) return d;
    const top = x.view.roster.filter(r => r.status === 'active' && r.deal && !r.leaving)
      .sort((a, b) => b.starPower - a.starPower || (a.id < b.id ? -1 : 1))[0];
    if (!top) throw Error('Nobody eligible for release');
    released = top.id;
    return { ...d, release: released };
  } };
  while (w.week < weeks && w.status === 'running') {
    const r = tick(w, { constants: c, hooks });
    const week = r.summary.calendar.week, p = r.world.promotion!;
    prices.push([p.ticketPrice, p.saturdayPrice ?? p.ticketPrice]);
    if (week === 10 && run === 'release' && !r.events.some(e => e.type === 'release' && e.participants.includes(released))) {
      throw Error('Week ten release did not execute');
    }
    // As in the pay envelope, compare each individual nightly posting to this week's actual guarantee.
    const guarantees = new Map<string, number>();
    for (const e of r.ledger) if (e.party && e.account === 'guarantee') {
      guarantees.set(e.party, (guarantees.get(e.party) ?? 0) - e.amount);
    }
    for (const n of r.summary.nights) {
      const town = w.towns.find(t => t.id === n.townId)!;
      const checks = r.ledger.flatMap(e => e.account === 'payoff' && e.party && e.day === n.day && e.townId === n.townId ?
        [{ id: e.party, amount: -e.amount, guarantee: guarantees.get(e.party) ?? 0 }] : []);
      if (checks.reduce((sum, b) => sum + b.amount, 0) !== n.payoffPool) throw Error('Night and payoff ledger disagree');
      nights.push({ week, town: town.name, day: n.day, loop: n.cardId === r.summary.cards.loop.id,
        paid: n.attendance, seats: town.capacity, price: n.price, gate: n.gate, rent: n.rent,
        payoffs: n.payoffPool, net: n.net, checks });
    }
    w = r.world;
  }
  return { seed, run, nights, weeks: w.week, folded: w.status === 'folded', released, held, prices };
}

type Career = ReturnType<typeof career>;
const thresholds = [1, 1.25, 1.5];
export function classify(nights: Night[]) {
  const past = new Map<string, Night[]>(), seen = new Set<string>();
  return nights.map(n => {
    const history = (past.get(n.town) ?? []).filter(p => p.week >= n.week - 7);
    const floor = Math.min(...history.map(p => p.paid));
    const low = n.week >= 8 && history.length && floor > n.paid ? (floor - n.paid) / floor : null;
    past.set(n.town, [...history, n]);
    const first = thresholds.filter(factor => {
      let hit = false;
      for (const b of n.checks) {
        const key = b.id + ':' + factor;
        if (b.guarantee > 0 && b.amount > b.guarantee * factor && !seen.has(key)) {
          hit = true;
          seen.add(key);
        }
      }
      return hit;
    });
    return { ...n, thin: 3 * n.paid < n.seats, low, loss: n.payoffs + n.rent - n.gate, first };
  });
}
type Visit = ReturnType<typeof classify>[number];

export function gaps(weeks: number[], length: number) {
  const points = [0, ...weeks, length + 1];
  return Math.max(...points.slice(1).map((w, i) => w - points[i]! - 1));
}

export function rank<T extends Visit>(visits: T[]) {
  return [...visits].sort((a, b) => b.loss - a.loss || a.paid / a.seats - b.paid / b.seats)[0];
}


// Do not skip intervening changes to find four convenient nights later. Requiring the
// same slot as well is a separate sensitivity check on Saturday versus road bookings.
export function returns(visits: Visit[], run: Run) {
  const runs = new Map<string, number>();
  const history = visits.map(n => {
    const prior = runs.get(n.town) ?? 0;
    runs.set(n.town, n.thin || n.loss > 0 ? prior + 1 : 0);
    return { ...n, prior };
  });
  const following = new Map<string, Visit[]>();
  return history.reverse().map(n => {
    const four = following.get(n.town) ?? [];
    const unchanged = four.length === 4 && four.every(x =>
      x.price === n.price && x.seats === n.seats && !(run === 'release' && n.week < 10 && x.week >= 10));
    const future = unchanged ? four.filter(x => x.thin || x.loss > 0).length : null;
    const sameSlot = unchanged && four.every(x => x.loop === n.loop);
    following.set(n.town, [n, ...four.slice(0, 3)]);
    return { ...n, future, sameSlot };
  }).reverse();
}
type Observation = ReturnType<typeof returns>[number];
type Limits = [number, number, number, number];
const usual: Limits = [1 / 3, 0, 0, 1];
const reasons = ['loss', 'thin', 'low', 'pay'] as const;
type Reason = typeof reasons[number];
export function flags(n: Visit, [fill, drop, loss, factor]: Limits): Reason[] {
  const hits: Reason[] = [];
  if (n.loss > loss) hits.push('loss');
  if (n.paid / n.seats < fill) hits.push('thin');
  if (n.low !== null && n.low >= drop) hits.push('low');
  if (n.first.includes(factor)) hits.push('pay');
  return hits;
}
const settings: [string, Reason, Limits][] = [
  ['Under ⅓', 'thin', usual], ['Under ¼', 'thin', [0.25, 0, 0, 1]], ['Under ⅕', 'thin', [0.2, 0, 0, 1]],
  ['New low', 'low', usual], ['Low by ≥10%', 'low', [1 / 3, 0.1, 0, 1]], ['Low by ≥20%', 'low', [1 / 3, 0.2, 0, 1]],
  ['Short by >$0', 'loss', usual], ['Short by >$50', 'loss', [1 / 3, 0, 5000, 1]], ['Short by >$100', 'loss', [1 / 3, 0, 10000, 1]],
  ['First >1×', 'pay', usual], ['First >1.25×', 'pay', [1 / 3, 0, 0, 1.25]], ['First >1.5×', 'pay', [1 / 3, 0, 0, 1.5]],
];
const md = (...fields: (string | number)[]) => '| ' + fields.join(' | ') + ' |';
const pct = (a: number, b: number) => b ? (100 * a / b).toFixed(1) + '%' : '—';
const runs = ['office', 'high', 'release'] as const;
const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
function prepare(careers: Career[]) {
  if (careers.length !== 80 || new Set(careers.map(x => x.seed + x.run)).size !== 80) throw Error('Need matching careers');
  return careers.map(x => {
    const visits = returns(classify(x.nights), x.run);
    const byWeek = Array.from({ length: x.weeks }, () => [] as Observation[]);
    for (const n of visits) byWeek[n.week - 1]!.push(n);
    return { ...x, visits, byWeek };
  });
}
type Panel = ReturnType<typeof prepare>;
const exposure = (pool: Panel) => total(pool.map(p => p.weeks));
const rate = (hits: number, pool: Panel) => (Math.round(520 * hits / exposure(pool)) / 10).toFixed(1);
function frequency(pool: Panel, hit: (x: Observation) => boolean) {
  const weeks = pool.map(career => career.byWeek.flatMap((ns, i) => ns.some(hit) ? [i + 1] : []));
  const longest = Math.max(...weeks.map((w, i) => gaps(w, pool[i]!.weeks)));
  return rate(weeks.flat().length, pool) + ' / ' + longest;
}

function repeatCount(ns: Observation[]) {
  const eligible = ns.filter(n => n.future !== null);
  const again = eligible.filter(n => n.future! >= 1).length;
  const twice = eligible.filter(n => n.future! >= 2).length;
  return { eligible: eligible.length, again, twice };
}

const repeated = (n: Observation) => n.thin && n.prior >= 2;
export function selectMemo(ns: Observation[]): Observation | undefined {
  const loss = rank(ns.filter(n => n.loss > 0));
  return loss ?? [...ns.filter(repeated)].sort((a, b) => a.paid / a.seats - b.paid / b.seats)[0];
}

function schedule(groups: Panel[]) {
  const out = [md('Rule', 'Ordinary', 'High', 'Release'),
    md('---', '---:', '---:', '---:')];
  const policies: [string, (n: Observation) => boolean][] = [
    ['Any original reason', n => flags(n, usual).length > 0],
    ['Loss or second weak visit', n => n.loss > 0 || (n.thin && n.prior >= 1)],
    ['Loss or third weak visit', n => n.loss > 0 || repeated(n)],
    ['Loss or fourth weak visit', n => n.loss > 0 || (n.thin && n.prior >= 3)],
    ['Third weak visit only', repeated],
  ];
  for (const [label, hit] of policies) out.push(md(label, ...groups.map(g => frequency(g, hit))));
  out.push('', md('Career', 'Memos', 'Per year', 'Range per year', 'Matched office', 'Both rules', 'Loss chosen', 'Repeat chosen', 'Poor again'),
    md('---', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:'));
  const sent = (p: Panel[number]) => p.byWeek.flatMap(ns => selectMemo(ns) ?? []);
  for (const g of groups) {
    const chosen = g.flatMap(sent);
    const annual = g.flatMap(p => [1, 53].map(w => sent(p).filter(n => n.week >= w && n.week < w + 52).length));
    const peers = groups[0]!.filter(p => g.some(x => x.seed === p.seed));
    const money = chosen.filter(x => x.loss > 0).length;
    const both = g.flatMap(p => p.byWeek).filter(ns => ns.some(repeated) && ns.some(n => n.loss > 0)).length;
    const { eligible, again } = repeatCount(chosen);
    out.push(md(g[0]!.run, chosen.length, rate(chosen.length, g), Math.min(...annual) + '–' + Math.max(...annual),
      rate(peers.flatMap(sent).length, peers), both, money, chosen.length - money, again + '/' + eligible + ' (' + pct(again, eligible) + ')'));
  }
  out.push('', md('Notice', 'Nights', 'Eligible', 'Poor again', 'Twice or more'), md('---', '---:', '---:', '---:', '---:'));
  const chosen = groups.flat().flatMap(sent);
  const all = groups.flat().flatMap(p => p.visits);
  const choices: [string, Observation[]][] = [
    ['Shortfall chosen', chosen.filter(n => n.loss > 0)],
    ['Run chosen', chosen.filter(n => n.loss <= 0)],
    ['Low alone', all.filter(n => n.low !== null && !n.thin && n.loss <= 0 && !n.first.includes(1))],
    ['Pay alone', all.filter(n => n.first.includes(1) && !n.thin && n.loss <= 0 && n.low === null)],
    ['No reason', all.filter(n => !flags(n, usual).length)],
  ];
  for (const [name, ns] of choices) {
    const { eligible, again, twice } = repeatCount(ns);
    out.push(md(name, ns.length, eligible, again + ' (' + pct(again, eligible) + ')', twice + ' (' + pct(twice, eligible) + ')'));
  }
  return out;
}

function samples(groups: Panel[]) {
  const lines = [md('Run', 'Seed', 'Week', 'Day', 'Town', 'Paid', 'Seats', 'Gate', 'Payoffs', 'Rent', 'Prior poor'),
    md('---', '---:', '---:', '---', '---', '---:', '---:', '---:', '---:', '---:', '---:')];
  for (const g of groups) {
    const count = g[0]!.run === 'office' ? 4 : 3;
    for (const [i, p] of g.slice(0, count).entries()) {
      const options = p.byWeek.flatMap(ns => selectMemo(ns) ?? []).filter(n => p.run !== 'release' || n.week >= 10);
      const n = options.find(x => (x.loss > 0) === (i % 2 === 0)) ?? options[0];
      if (!n) throw Error('No example available');
      lines.push(md(p.run, p.seed, n.week, n.day, n.town, n.paid, n.seats, n.gate, n.payoffs, n.rent, n.prior));
    }
  }
  return lines;
}

function report(careers: Career[]) {
  const panel = prepare(careers);
  const groups = runs.map(run => panel.filter(p => p.run === run));
  const ordinary = groups[0]!.flatMap(p => p.visits);
  const all = panel.flatMap(p => p.visits);
  const table = [md('Career', 'Runs', 'Weeks', 'Nights', 'Folds', 'Holds', 'Releases in 10'), md('---', '---:', '---:', '---:', '---:', '---:', '---:')];
  for (const g of groups) table.push(md(g[0]!.run, g.length, exposure(g), g.flatMap(p => p.visits).length,
    g.filter(p => p.folded).length, total(g.map(p => p.held)), g.filter(p => p.released).length));
  table.push('', md('Rule', 'Office', 'High', 'Release', 'Ordinary nights', 'Eligible', 'Poor again', 'At least twice'),
    md('---', '---:', '---:', '---:', '---:', '---:', '---:', '---:'));
  for (const [name, reason, limits] of settings) {
    const hit = (n: Observation) => flags(n, limits).includes(reason);
    const ns = ordinary.filter(hit);
    const { eligible, again, twice } = repeatCount(ns);
    table.push(md(name, ...groups.map(g => frequency(g, hit)), ns.length, eligible,
      pct(again, eligible), pct(twice, eligible)));
  }
  table.push('', md('Reason', 'Nights', 'Same warning', 'Related figure', 'Ordinary', 'High', 'Release', 'Same slot'),
    md('---', '---:', '---:', '---:', '---:', '---:', '---:', '---:'));
  for (const reason of [...reasons, 'none'] as const) {
    const hit = (n: Observation) => reason === 'none' ? !flags(n, usual).length : flags(n, usual).includes(reason);
    const ns = all.filter(hit);
    // weekReview puts thinTake first for every loop town strictly below one third.
    // An eight-week low is distinct from the last-visit comparison. The nightly
    // net includes concessions, travel and production. No individual check is compared.
    const same = reason === 'thin' ? ns.filter(n => n.loop).length : 0;
    const related = ns.filter(n => reason === 'thin' || (reason === 'low' && n.loop) ||
      (reason === 'loss' && n.net < 0)).length;
    const counts = [...groups.map(g => g.flatMap(p => p.visits).filter(hit)), ns.filter(n => n.sameSlot)].map(g => {
      const { eligible, again } = repeatCount(g);
      return again + '/' + eligible + ' (' + pct(again, eligible) + ')';
    });
    table.push(md(reason, ns.length, same, related, ...counts));
  }
  table.push('', ...schedule(groups), '', ...samples(groups));
  return table.join('\n');
}

async function measure() {
  const width = 3;
  if (process.send) {
    for (let seed = Number(process.argv[3]); seed <= 40; seed += width) {
      const ordinary = career(seed, 'office');
      process.send([ordinary, career(seed, seed <= 20 ? 'high' : 'release', ordinary.prices)]);
    }
    return;
  }
  const all: Career[] = [];
  await Promise.all(Array.from({ length: width }, (_, i) => new Promise<void>((resolve, reject) => {
    const child = fork(file, ['--measure', String(i + 1)]);
    child.on('message', (batch: Career[]) => {
      all.push(...batch);
      console.error('seed', batch[0]!.seed, all.length, 'careers');
    });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(Error('Worker failure ' + code)));
  })));
  if (all.length !== 80) throw Error('Incomplete study');
  console.log(JSON.stringify(all.sort((a, b) => a.seed - b.seed)));
}

if (process.argv[1] === file && process.argv[2] === '--measure') void measure();
if (process.argv[1] === file && process.argv[2] === '--tables') console.log(report(JSON.parse(readFileSync(0, 'utf8')) as Career[]));
