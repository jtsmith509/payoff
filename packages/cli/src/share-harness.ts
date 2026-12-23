/** I429. pnpm exec tsx packages/cli/src/share-harness.ts 1-40 office|all|prices or 201-240 confirm-25|confirm-50|confirm-100 */
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  canChangeShare, careerOpening, cents, committedPoints, createDraftWorld, DEFAULT_HOOKS, draftContracts,
  draftPoints, generateDraftPool, officeDraft, PAYROLL, raisePolicy, renewalRoom, SHARE, SHARES,
  tick, withTvMarket, type GateShare, type OwnerDecisions, type OwnerView, type SimHooks, type World,
} from '@payoff/engine';
import { opening } from './market-harness';
import { parseSeeds, runIdentity } from './run';

type Office = 'today' | 'steady' | 'chase' | 'alternate' | 'react';
interface Scenario { office: Office; share: GateShare | null; price?: number }
type Accounts = Record<string, number>;
interface Week { week: number; open: number; close: number; accounts: Accounts }
interface Row extends Scenario {
  seed: number; points: number; profit: number; top: number; broke: boolean; weeks: number;
  price: number; releases: number; owed: number; cost: number; closing: number; accounts: Accounts; last?: Week[];
  due: number; renewed: number; changes: number; refused: number; swaps: number; nights: number;
}

function start(seed: number, share: GateShare | null, c: Constants) {
  if (share === null) return opening(seed, true, c);
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const career = { ...careerOpening([], 'trade-v1', 'living-v1'), gateShare: 'share-v1' } as const;
  const economy = { version: 2 } as const;
  const contracts = draftContracts(pool, c, economy, career.openingPay, share)!;
  const picks = officeDraft(pool, 'booker', contracts);
  if (draftPoints(contracts, picks) > share) throw Error('Draft over the limit');
  return withTvMarket(createDraftWorld(pool, picks, c, {
    career, economy, share, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true,
    townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true,
    feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

/** Take a qualifying swap first. Without one, keep the ordinary office moves. */
function chase(view: OwnerView, plans: OwnerDecisions): OwnerDecisions {
  const last = view.roster.filter(r => r.status === 'active' && r.deal && !r.leaving)
    .sort((a, b) => a.starPower - b.starPower)[0];
  if (!last) return plans;
  const room = renewalRoom(view, last.id);
  const best = view.pool.filter(p => p.starPower >= last.starPower + 75 && p.ask && p.ask.points <= room)
    .sort((a, b) => b.starPower - a.starPower)[0];
  return best ? { ...plans, release: last.id, hire: best.id, raises: raisePolicy(view, PAYROLL[2], last.id, best.id) } : plans;
}

// In the trial only. Renewal is at the start of endsWeek. A deal allowed to expire costs nothing.
export function releaseCost(deal: { guarantee: number; endsWeek: number }, week: number, percent: number): number {
  return Math.round(deal.guarantee * Math.max(0, deal.endsWeek - week) * percent / 100);
}

/** Close the week with the one-off payments in the office's cash and books before the next decision. */
function payReleases(world: World, payments: Accounts, total: number): World {
  const promotion = world.promotion!, cash = cents(promotion.cash - total);
  const current = world.history.at(-1)!, pay = { ...current.pay };
  for (const [id, amount] of Object.entries(payments)) pay[id] = cents((pay[id] ?? 0) + amount);
  const record = { ...current, pay, outflow: cents(current.outflow + total), net: cents(current.net - total),
    oneTime: cents((current.oneTime ?? 0) + total) };
  const year = world.yearToDate;
  return { ...world, promotion: { ...promotion, cash }, status: cash < 0 ? 'folded' : world.status,
    history: [...world.history.slice(0, -1), record],
    ...(year?.weeks === 0 ? { yearToDate: { ...year, openingCash: cash } } : {}) };
}

function play(seed: number, scenario: Scenario, c: Constants): Row {
  const initial = start(seed, scenario.share, c);
  const price = scenario.price ?? 0, accounts: Accounts = {}, last: Week[] = [];
  let owed = 0, releases = 0, cost = 0, payments: Accounts = {};
  let world: World = initial;
  const cash = initial.promotion!.cash;
  let quarterCash = cash, changes = 0, refused = 0, swaps = 0, due = 0, renewed = 0, nights = 0;
  const points = committedPoints(initial.promotion!.roster.map(id => initial.wrestlers[id]!));
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    ownerDecisions(input) {
      const plans = DEFAULT_HOOKS.ownerDecisions(input);
      const next = scenario.office === 'chase' ? chase(input.view, plans) : plans;
      if (next !== plans) swaps++;
      // Use the live contract after this week's renewals, before the released wrestler leaves the roster.
      for (const id of [next.release, ...next.extraReleases ?? []]) {
        if (!id) continue;
        const deal = input.view.roster.find(r => r.id === id)!.deal!;
        owed += releaseCost(deal, input.view.calendar.week, 100);
        payments[id] = releaseCost(deal, input.view.calendar.week, price);
        releases++;
      }
      return next;
    },
    gateShare({ view }) {
      if (!canChangeShare(view.calendar.week)) return;
      const target = scenario.office === 'alternate' ? (view.gateShare === 30 ? 60 : 30)
        : scenario.office === 'react' ? (view.cash < quarterCash ? 60 : 30) : undefined;
      quarterCash = view.cash;
      if (target === undefined || target === view.gateShare) return;
      if (target < committedPoints(view.roster)) { refused++; return; }
      return target;
    },
  };
  while (world.week < 104 && world.status === 'running') {
    const step = tick(world, { constants: c, hooks });
    const paid = sum(Object.values(payments));
    cost += paid;
    world = paid ? payReleases(step.world, payments, paid) : step.world;
    payments = {};
    const week: Accounts = { release: -paid };
    for (const entry of step.ledger) week[entry.account] = (week[entry.account] ?? 0) + entry.amount;
    for (const [key, amount] of Object.entries(week)) accounts[key] = (accounts[key] ?? 0) + amount;
    const close = world.promotion!.cash;
    if (close !== step.summary.openingCash + sum(Object.values(week))) throw Error('Cash does not balance');
    last.push({ week: world.week, open: step.summary.openingCash, close, accounts: week });
    if (last.length > 10) last.shift();
    for (const event of step.events) {
      if (event.type === 'gate_share') changes++;
      if (event.type !== 'deal') continue;
      if (event.payload.kind === 'not_renewed') due++;
      if (event.payload.kind === 'renewed' && event.payload.how !== 'raised') { due++; renewed++; }
    }
    for (const night of step.summary.nights) {
      nights++;
      const share = world.promotion!.gateShare;
      if (share === undefined) continue;
      const pay = step.ledger.filter(e => e.account === 'payoff' && e.day === night.day);
      const left = night.gate * share - 100 * pay.reduce((total, e) => total - e.amount, 0);
      if (left < 0 || left >= pay.length * 100 || new Set(pay.map(e => e.party)).size !== pay.length) {
        throw Error('Check settlement seed ' + seed + ' week ' + world.week + ' day ' + night.day + ' at ' + share);
      }
    }
  }
  const closing = world.promotion!.cash;
  if (closing - cash !== sum(Object.values(accounts)) || cost !== owed * price / 100) throw Error('Trial totals do not balance');
  return { seed, ...scenario, price, releases, owed, cost, closing, accounts, ...(closing < 0 ? { last } : {}), points, profit: (world.promotion!.cash - cash) / 100, weeks: world.week,
    broke: world.status === 'folded', top: Math.max(0, ...world.promotion!.roster.map(id => world.wrestlers[id]!.starPower)),
    due, renewed, swaps, changes, refused, nights };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]) => {
  xs.sort((a, b) => a - b);
  return (xs[Math.floor(xs.length / 2)]! + xs[Math.floor((xs.length - 1) / 2)]!) / 2;
};
function results(rows: Row[]) {
  const due = sum(rows.map(r => r.due)), renewed = sum(rows.map(r => r.renewed));
  return { office: rows[0]!.office, price: rows[0]!.price, releases: sum(rows.map(r => r.releases)),
    paid: sum(rows.map(r => r.cost)) / 100, share: rows[0]!.share, profit: median(rows.map(r => r.profit)),
    top: median(rows.map(r => r.top)), broke: rows.filter(r => r.broke).length, due, renewed,
    renewalPct: 100 * renewed / due, points: median(rows.map(r => r.points)),
    changes: sum(rows.map(r => r.changes)), refused: sum(rows.map(r => r.refused)),
    swaps: sum(rows.map(r => r.swaps)), nights: sum(rows.map(r => r.nights)) };
}
function summarize(rows: Row[], seeds: number[], cases: Scenario[], mode: string) {
  const table = cases.map(s => results(rows.filter(r => r.office === s.office && r.share === s.share && r.price === (s.price ?? 0))));
  if (mode === 'prices' || mode.startsWith('confirm-')) {
    const comparisons = [...new Set(table.map(r => r.price))].map(price => {
      const group = table.filter(r => r.price === price);
      const best = Math.max(...group.filter(r => r.office === 'steady').map(r => r.profit));
      const old = group.find(r => r.office === 'today')!.profit;
      const chasing = group.filter(r => r.office === 'chase').map(r => {
        const deltas = seeds.map(seed => {
          const same = rows.filter(x => x.seed === seed && x.price === price && x.share === r.share);
          return same.find(x => x.office === 'chase')!.profit - same.find(x => x.office !== 'chase')!.profit;
        });
        return { share: r.share, paired: median(deltas), wins: deltas.filter(d => d > 0).length,
          ahead: r.profit - (r.share === null ? old : best) };
      });
      return { price, best, chasing };
    });
    return { table, comparisons, limits: {} };
  }
  const today = table[0]!, standard = table.find(r => r.office === 'steady' && r.share === 40)!;
  const renewalGap = standard.renewalPct - today.renewalPct;
  const office = { renewals: Math.abs(renewalGap) <= 5, closures40: standard.broke <= today.broke };
  if (mode === 'office') return { table, renewalGap, limits: office };
  const steady = table.filter(r => r.office === 'steady');
  const wins = steady.map(r => seeds.filter(seed => {
    const fixed = rows.filter(x => x.office === 'steady' && x.seed === seed);
    return fixed.find(x => x.share === r.share)!.profit === Math.max(...fixed.map(x => x.profit));
  }).length);
  const best = Math.max(...steady.map(r => r.profit)), span = best - Math.min(...steady.map(r => r.profit));
  // Match the living market trial. Pair each territory before taking the median.
  const top = (seed: number, share: GateShare) => rows.find(r => r.seed === seed && r.office === 'steady' && r.share === share)!.top;
  const topGain = median(seeds.map(seed => top(seed, 50) - top(seed, 30)));
  const separateMedians = steady.find(r => r.share === 50)!.top - steady.find(r => r.share === 30)!.top;
  const chaseBest = Math.max(...table.filter(r => r.office === 'chase').map(r => r.profit));
  const changeBest = Math.max(...table.filter(r => r.office === 'alternate' || r.office === 'react').map(r => r.profit));
  return { table, renewalGap, wins, best, span, topGain, separateMedians, chaseBest, changeBest, limits: { ...office,
    mostWins: Math.max(...wins) <= 0.6 * seeds.length, allWin: Math.min(...wins) > 0, span: span <= 30_000,
    chase: chaseBest <= best, changing: changeBest <= 1.1 * best, draw: topGain >= 50,
    closures: table.every(r => r.broke <= today.broke) } };
}

function scenarios(mode: string): Scenario[] {
  const today: Scenario = { office: 'today', share: null };
  if (mode === 'office') return [today, { office: 'steady', share: SHARE.DEFAULT }];
  if (mode === 'prices' || /^confirm-(25|50|100)$/.test(mode)) {
    const prices = mode === 'prices' ? [0, 25, 50, 100] : [0, Number(mode.slice(8))];
    const cases: Scenario[] = prices.flatMap(price => [
      { ...today, price },
      ...SHARES.map(share => ({ office: 'steady' as const, share, price })),
      ...([null, 30, 40, 60] as const).map(share => ({ office: 'chase' as const, share, price })),
    ]);
    // The three original closures are unpriced controls, including steady 30% above.
    cases.push(mode === 'prices' ? { office: 'alternate', share: 30 } : { office: 'react', share: 40 });
    return cases;
  }
  if (mode !== 'all') throw Error('Use office or all');
  return [today, ...SHARES.map(share => ({ office: 'steady' as const, share })),
    ...SHARES.map(share => ({ office: 'chase' as const, share })),
    { office: 'alternate', share: 30 }, { office: 'react', share: SHARE.DEFAULT }];
}

const file = fileURLToPath(import.meta.url);
async function main() {
  const [range = '1-40', mode = 'all'] = process.argv.slice(2);
  const seeds = parseSeeds(range), cases = scenarios(mode);
  if (!seeds.length) throw Error('Supply seeds');
  if (process.send) {
    const c = loadPinnedConstants();
    process.send(seeds.flatMap(seed => cases.map(s => play(seed, s, c))));
    return;
  }
  const groups = Array.from({ length: Math.min(4, seeds.length) }, (_, i) => seeds.filter((_, j) => j % 4 === i));
  const rows = (await Promise.all(groups.map(group => new Promise<Row[]>((resolve, reject) => {
    const child = fork(file, [group.join(','), mode]);
    let output: Row[] | undefined;
    child.on('message', data => { output = data as Row[]; });
    child.on('error', reject);
    child.on('exit', code => code === 0 && output ? resolve(output) : reject(Error('Worker failed ' + code)));
  })))).flat().sort((a, b) => a.seed - b.seed);
  const summary = summarize(rows, seeds, cases, mode);
  const verdicts = Object.fromEntries(Object.entries(summary.limits).map(([k, pass]) => [k, pass ? 'pass' : 'miss']));
  console.log(JSON.stringify({ summary, verdicts, rows }));
}
if (process.argv[1] === file) await main();
