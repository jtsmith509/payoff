/**
 * Version 246. Compare the same promotion openings across point caps, with and without a quarter of soft demand.
 * pnpm exec tsx packages/cli/src/roster-harness.ts [1-30] [70,75,80]
 */
import assert from 'node:assert/strict';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, PAYROLL, careerOpening, createDraftWorld, draftTerms,
  generateDraftPool, officeDraft, tick, withTvMarket, type DraftPool, type TickResult, type World,
} from '@payoff/engine';
import { parseSeeds, runIdentity } from './run';

const OPENING = 5_000_000; // cents
const rules = {
  economy: { version: 2 }, career: careerOpening([], null), style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
  premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true,
  admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
} as const;

const hundredths = (points: number) => Math.round(points * 100);

/** The same booker's core. Trim the lowest-ranked picks or keep adding the dearest remaining guarantees that fit. */
function drafts(pool: DraftPool, limit: number) {
  const terms = draftTerms(pool, rules.economy);
  const booker = officeDraft(pool, 'booker', { terms, limit });
  assert.equal(booker.length, DRAFT.RECOMMENDED);
  const ranked = pool.candidates.map(x => x.id);
  const lean = ranked.filter(id => booker.includes(id)).slice(0, DRAFT.MIN);
  const points = (id: string) => hundredths(terms[id]!.points);
  const fill = (ids: string[]) => {
    let room = hundredths(limit);
    return ids.filter(id => {
      if (points(id) > room) return false;
      room -= points(id);
      return true;
    });
  };
  const extras = ranked.filter(id => !booker.includes(id)).sort((a, b) => terms[b]!.guarantee - terms[a]!.guarantee);
  const crowded = fill([...booker, ...extras]);
  const maximum = fill([...ranked].sort((a, b) => points(a) - points(b))).length;
  return { picks: { lean, booker, crowded }, maximum };
}

function committed(w: World) {
  return w.promotion!.roster.reduce((n, id) => n + hundredths(w.wrestlers[id]!.deal?.points ?? 0), 0);
}

// Derive payees from the actual bouts and promos, independently of the engine's list of recipients.
const checked = { weeks: 0, shows: 0, payoffs: 0, guarantees: 0 };
function audit({ world, ledger, events, summary }: TickResult, limit: number) {
  const books = world.history.at(-1)!;
  assert(committed(world) <= hundredths(limit), 'over the points limit');
  const pay: Record<string, number> = {};
  function credit(id: string, cents: number) { pay[id] = (pay[id] ?? 0) + cents; }
  for (const [index, night] of summary.nights.entries()) {
    const due = new Set<string>();
    for (const e of events) {
      if (e.day !== night.day) continue;
      if (e.type === 'match_result') for (const id of e.participants) due.add(id);
      if (e.type === 'segment' && e.payload.ran) due.add(String(e.payload.wrestlerId));
    }
    let total = 0;
    for (const id of due) if (world.wrestlers[id]!.attraction?.deal) due.delete(id);
    for (const e of ledger) {
      if (e.account !== 'payoff' || e.day !== night.day) continue;
      const id = e.party!;
      assert(due.delete(id), 'unexpected or duplicate payment');
      const points = hundredths(world.wrestlers[id]!.deal!.points);
      const amount = Math.round(night.gate * points / 10000);
      assert.equal(-e.amount, amount);
      credit(id, amount);
      total += amount;
      checked.payoffs++;
    }
    assert.equal(due.size, 0, 'unpaid appearance');
    assert.equal(night.payoffPool, total);
    assert.equal(books.shows[index]!.payoffPool, total);
    checked.shows++;
  }
  let total = 0;
  const paid = ledger.filter(e => e.account === 'guarantee');
  for (const id of world.promotion!.roster) {
    const x = world.wrestlers[id]!;
    if (x.attraction?.deal || x.status === 'away' || x.status === 'suspended') continue;
    assert(x.deal, 'missing contract');
    const payment = paid.find(e => e.party === id);
    assert(payment, 'missing guarantee');
    assert.equal(-payment.amount, x.deal.guarantee);
    credit(id, x.deal.guarantee);
    total += x.deal.guarantee;
    checked.guarantees++;
  }
  assert.equal(total, books.guarantees);
  for (const e of ledger) if (e.account === 'attraction_fee') credit(e.party!, -e.amount);
  assert.deepEqual(books.pay, pay);
  assert.equal(summary.openingCash + ledger.reduce((n, e) => n + e.amount, 0), summary.closingCash);
  checked.weeks++;
}

const initial = () => ({
  low: OPENING, yearEnd: 0, yearGuarantees: 0, close: 0, gate: 0, payoffs: 0, quarterGate: 0,
  renewed: 0, lost: 0, folded: false, shortages: 0,
});
type Result = ReturnType<typeof initial>;

function play(start: World, c: Constants, end: number, r: Result) {
  let world = start;
  while (world.week < end && world.status === 'running') {
    const step = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
    world = step.world;
    audit(step, c.CONTRACT_POINT_CAP);
    r.close = step.summary.closingCash;
    r.low = Math.min(r.low, r.close);
    r.folded = step.summary.folded;
    if (world.week <= 52) {
      r.yearEnd = r.close;
      r.yearGuarantees += world.history.at(-1)!.guarantees!;
    }
    for (const n of step.summary.nights) {
      r.gate += n.gate;
      r.payoffs += n.payoffPool;
      if (world.week > 26 && world.week <= 39) r.quarterGate += n.gate;
    }
    for (const e of step.events) {
      if (e.type === 'roster_shortage') r.shortages++;
      if (e.type !== 'deal') continue;
      if (e.payload.kind === 'renewed' && e.payload.how !== 'raised') r.renewed++;
      if (e.payload.kind === 'not_renewed') r.lost++;
    }
  }
  return world;
}

function pair(pool: DraftPool, picks: string[], c: Constants) {
  const start = withTvMarket(createDraftWorld(pool, picks, c, rules));
  assert.equal(start.promotion!.cash, OPENING);
  assert.equal(start.promotion!.allowance, undefined);
  const points = committed(start);
  assert(points <= hundredths(c.CONTRACT_POINT_CAP));
  const guarantees = picks.reduce((n, id) => n + start.wrestlers[id]!.deal!.guarantee, 0);
  const normal = initial();
  const half = play(start, c, 26, normal);
  const weak = { ...normal };
  play(half, c, 60, normal);
  const after = play(half, { ...c, APPEAL_SCALE: c.APPEAL_SCALE * 0.7 }, 39, weak);
  play(after, c, 60, weak);
  return { heads: picks.length, points, guarantees, normal, weak };
}

const c = loadPinnedConstants();
const seeds = parseSeeds(process.argv[2] ?? '1-30');
const caps = (process.argv[3] ?? '70,75,80').split(',').map(Number);
assert(seeds.length && caps.every(n => Number.isFinite(n) && n > 0), 'expected a seed list and positive point limits');
const rows: (ReturnType<typeof pair> & { cap: number; kind: string; maximum: number })[] = [];
for (const seed of seeds) {
  const pool = generateDraftPool(runIdentity(seed, c), c);
  assert.equal(pool.candidates.length, 28);
  for (const cap of caps) {
    const { picks, maximum } = drafts(pool, cap);
    for (const [kind, ids] of Object.entries(picks)) {
      try {
        rows.push({ cap, kind, maximum, ...pair(pool, ids, { ...c, CONTRACT_POINT_CAP: cap }) });
      } catch (cause) {
        throw new Error(`Seed ${seed}, ${cap} points, ${kind}`, { cause });
      }
    }
  }
}

const median = (xs: number[]) => {
  xs.sort((a, b) => a - b);
  return (xs[Math.floor((xs.length - 1) / 2)]! + xs[Math.floor(xs.length / 2)]!) / 2;
};
const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);
const dollars = (xs: number[]) => Math.round(median(xs) / 100);
console.log(`Engine ${ENGINE_VERSION}, scale ${c.CONTRACT_POINT_SCALE}, base ${PAYROLL[2].BASE}, seeds ${seeds.join(',')}`);
console.log('cap draft heads points guarantees fit19 annualGuarantees net52 close60 low pay% renew lost losers folds shortages weakGate% weakNet52 weakClose60 weakLow weakLosers weakFolds weakRenew weakLost');
for (const cap of caps) for (const kind of ['lean', 'booker', 'crowded']) {
  const group = rows.filter(r => r.cap === cap && r.kind === kind);
  const normal = group.map(x => x.normal), weak = group.map(x => x.weak);
  const results = (runs: Result[]) => [
    dollars(runs.map(r => r.yearEnd - OPENING)), dollars(runs.map(r => r.close)), dollars(runs.map(r => r.low)),
  ];
  console.log(
    cap, kind, median(group.map(r => r.heads)), (median(group.map(r => r.points)) / 100).toFixed(2),
    dollars(group.map(r => r.guarantees)), group.filter(r => r.maximum >= 19).length,
    dollars(normal.map(r => r.yearGuarantees)), ...results(normal),
    (100 * sum(normal.map(r => r.payoffs)) / sum(normal.map(r => r.gate))).toFixed(1),
    sum(normal.map(r => r.renewed)), sum(normal.map(r => r.lost)),
    normal.filter(r => r.yearEnd < OPENING).length, normal.filter(r => r.folded).length,
    sum(normal.map(r => r.shortages)),
    (100 * (sum(weak.map(r => r.quarterGate)) / sum(normal.map(r => r.quarterGate)) - 1)).toFixed(1),
    ...results(weak), weak.filter(r => r.yearEnd < OPENING).length, weak.filter(r => r.folded).length,
    sum(weak.map(r => r.renewed)), sum(weak.map(r => r.lost)),
  );
}
console.log('Checked', checked);
