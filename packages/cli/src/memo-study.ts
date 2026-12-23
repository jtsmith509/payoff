/** Q46 · pnpm exec tsx packages/cli/src/memo-study.ts --measure > weeks.json */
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

export function rank(visits: Visit[]) {
  return [...visits].sort((a, b) => b.loss - a.loss || a.paid / a.seats - b.paid / b.seats)[0];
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
