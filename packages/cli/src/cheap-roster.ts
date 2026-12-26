/** Q125. pnpm sim cheaproster [--draft] [--seeds 201-240] [--workers 4] [--out out/cheaproster]
 * One row per career. Money in cents. Only the chosen cards and office decisions enter the game.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, DRAFT, DecisionRejected, WEEKS_PER_YEAR, MONTH_LENGTHS,
  attendanceAt, attendanceModel, capFloor, capPoints, cardAppeals, cardDrawEstimate,
  draftContracts, draftPoints, fHype, generateDraftPool, matchAppeal, nightPrice,
  officeDraft, pairKey, stepWeek, tick, type AttendanceContext, type Card, type SimHooks, type World,
} from '@payoff/engine';
import { NEW_GAME, PROMOTION } from '../../web/src/scenarios';
import { withMatches } from './card-edit';
import { ensureDir } from './outputs';
import { runIdentity } from './run';

const c = loadPinnedConstants();
type Policy = 'booker' | 'forecast' | 'tv' | 'size';
const years = 4;
const options = { ...NEW_GAME, economy: { version: 2 }, tvOffers: true,
  style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: 2, presence: true,
  townMemory: true, styleFit: true, settledMemory: true, moves: false } as const;

function opening(seed: number, draft: boolean) {
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const fresh = PROMOTION.start(seed, c, undefined, options);
  const contracts = draftContracts(pool, c, options.economy, fresh.world.career!.openingPay)!;
  const cheap = [...pool.candidates].sort((a, b) => contracts.terms[a.id]!.points - contracts.terms[b.id]!.points)
    .slice(0, DRAFT.MIN);
  const replacement = cheap.reduce((s, x) => s + pool.wrestlers[x.id]!.starPower, 0) / cheap.length;
  // Backlog 227's range comes from the signed roster alone. The actual Roster page
  // also includes the free agents on the owner's desk. Measure both on the same draft.
  const step = stepWeek(fresh.world, c, {});
  assert(step.kind === 'decision' && step.decision.kind === 'owner');
  const v = step.decision.view;
  const signed = v.roster.map(r => r.deal!.points);
  const available = v.pool.flatMap(r => r.ask ? [r.ask.points] : []);
  const floor = capFloor(draft ? Object.values(contracts.terms).map(t => t.points) : signed, DRAFT.MIN);
  const limits = { floor, '45': 45, open: null, roster: capFloor([...signed, ...available], DRAFT.MIN) };
  const plans = ['floor', '45', 'open', 'roster'] as const;
  return plans.filter(p => !draft || p !== 'roster').map(plan => {
    const cap = limits[plan];
    const picks = draft && cap !== null ? officeDraft(pool, 'booker', { ...contracts, cap }) : fresh.drafted!.picks;
    const points = draftPoints(contracts, picks);
    if (draft) assert(points <= (cap ?? contracts.limit));
    const opened = picks === fresh.drafted!.picks ? fresh.world :
      PROMOTION.start(seed, c, { drafted: { ...fresh.drafted!, picks } }, options).world;
    const world = capPoints(opened, cap, c);
    assert.equal(world.career?.draw, 'names-v1');
    return { seed, plan, cap, points, replacement, world };
  });
}

function annual() {
  return { weeks: 0, cash: 0, gate: 0, concessions: 0, pay: 0, guarantees: 0, tvNet: 0,
    classic: 0, classicStars: 0, nights: 0, full: 0, short: 0, cancelled: 0, subs: 0, injuries: 0,
    bouts: 0, stale: 0, repeats: 0, programs: 0, multiple: 0, blowoffs: 0, townCost: 0,
    townRepeats: 0, townNames: 0, towns: 0, nine: 0, offers: 0, broadcasts: 0, renewals: 0,
    rosterWeeks: 0, endRoster: 0, changed: 0, cards: 0, main: 0, semi: 0, under: 0,
    power: 0, topPower: 0, advertised: 0, underMoved: 0 };
}
type Year = ReturnType<typeof annual>;

// Reprice three independent bills at the door. Each substitute is a fresh, plain face vs heel
// (50 on each side), with the mean Drawing Power of this pool's cheapest ten, in the original slot.
function door(x: AttendanceContext, y: Year, replacement: number) {
  const z = x.rng.normal();
  const result = attendanceModel({ ...x, rng: { ...x.rng, normal: () => z } });
  const { card, town, night, frozen } = x;
  const price = nightPrice(frozen, night);
  const appeals = cardAppeals({ ...x, townId: town.id, tentpole: night.cardKind === 'tentpole', cardKind: night.cardKind });
  const alternate = appeals.map((_, i) => matchAppeal({ draw: frozen.draw, label: x.labels[i]!,
    heat: 1, alignMult: 1, starPowerI: replacement, starPowerJ: replacement,
    fHype: fHype(x.shares[i]!.hype, card.length, false) }, c));
  const top = (a: number[]) => a.sort((l, r) => r - l).slice(0, 3).reduce((s, v) => s + v, 0);
  const base = top([...appeals]);
  for (const part of ['main', 'semi', 'under'] as const) {
    const bill = appeals.map((a, i) => {
      const rank = card.length - i;
      return part === (rank === 1 ? 'main' : rank === 2 ? 'semi' : 'under') ? alternate[i]! : a;
    });
    const paid = attendanceAt(result.demand! * (top(bill) / base) ** 0.8, town.capacity, z);
    y[part] += price * (result.attendance - paid);
    if (part === 'under' && paid !== result.attendance) y.underMoved++;
  }
  y.advertised += result.attendance * price;
  y.full += Number(result.attendance === town.capacity);
  return result;
}

function month() {
  return { cash: 0, gate: 0, pay: 0, roster: 0, injuries: 0, hired: 0, gone: 0, short: 0, blowoffs: 0 };
}

function play(start: ReturnType<typeof opening>[number], policy: Policy, target?: number) {
  const { seed, plan, cap, points, replacement } = start;
  let w: World = start.world;
  const initial = w.promotion!.cash;
  const months: ReturnType<typeof month>[] = [], records: Year[] = [];
  let y = annual(), m = month();
  const towns = new Map<string, { names: Set<string>; pairs: Set<string> }>();
  const hooks: SimHooks = { ...ai,
    ownerDecisions(x) {
      const d = ai.ownerDecisions(x);
      if (policy === 'tv' && w.tv?.status === 'offered') return { ...d, television: 'accept' };
      if (!target) return d;
      // Trim once, keep the best draws. Let the office fill holes under the same points cap.
      const keep = x.view.roster.filter(r => !r.leaving && r.status === 'active' && r.deal)
        .sort((a, b) => b.starPower - a.starPower);
      const cuts = keep.slice(target).map(r => r.id);
      return { ...d, release: cuts[0] ?? null, extraReleases: cuts.slice(1),
        hire: x.view.roster.length < target ? d.hire : null, raises: d.raises?.filter(id => !cuts.includes(id)) };
    },
    bookCards(x) {
      const cards = ai.bookCards(x);
      y.cards += 1 + Number(!!cards.big);
      const count = [...x.view.pairs.values()].filter(p => p.program).length;
      y.programs += count;
      y.multiple += Number(count >= 2);
      return policy === 'forecast' ? forecast(x, cards, y) : cards;
    },
    attendance(x) {
      const town = towns.get(x.town.id) ?? { names: new Set<string>(), pairs: new Set<string>() };
      const pairs = new Set<string>();
      for (const [i, match] of x.card.entries()) {
        const key = pairKey(...match.wrestlers);
        y.repeats += Number(town.pairs.has(key));
        pairs.add(key);
        y.bouts++;
        for (const id of match.wrestlers) {
          town.names.add(id);
          const r = x.frozen.wrestlers[id]!;
          y.stale += Number(r.nightsLast4 >= c.WALK_STALE_NIGHTS);
          y.power += r.starPower;
          if (i === x.card.length - 1) y.topPower += r.starPower;
        }
      }
      towns.set(x.town.id, { names: town.names, pairs });
      y.nights++;
      if (x.card.length < c.MIN_CARD_MATCHES) { y.short++; m.short++; }
      return door(x, y, replacement);
    },
  };
  while (w.status === 'running' && w.week < years * WEEKS_PER_YEAR) {
    const { world, events, ledger, summary } = tick(w, { constants: c, hooks });
    const cal = summary.calendar;
    for (const e of ledger) {
      if (e.account === 'gate') { y.gate += e.amount; m.gate += e.amount; }
      if (e.account === 'concessions') y.concessions += e.amount;
      if (e.account === 'guarantee') y.guarantees -= e.amount;
      if (e.account === 'guarantee' || e.account === 'payoff') { y.pay -= e.amount; m.pay -= e.amount; }
      if (e.account === 'tv_rights' || e.account === 'tv_production') y.tvNet += e.amount;
    }
    for (const e of events) {
      const p = e.payload;
      if (e.type === 'injury') { y.injuries++; m.injuries++; }
      if (e.type === 'substitution') y.subs++;
      if (e.type === 'show_cancelled') y.cancelled++;
      if (e.type === 'tv_offer') y.offers++;
      if (e.type === 'tv_episode') y.broadcasts++;
      if (e.type === 'tv_renewal' && p.renewed) y.renewals++;
      if (e.type === 'hire') m.hired++;
      if (e.type === 'departure' || e.type === 'release' || e.type === 'retirement') m.gone++;
      if (e.type === 'blowoff') { y.blowoffs++; m.blowoffs++; }
      if (e.type === 'heat' && Array.isArray(p.townRepeats)) {
        for (const t of p.townRepeats) y.townRepeats += t.count - 1;
        y.townCost += Number(p.townCost ?? 0);
      }
      if (e.type === 'match_result' && p.cardKind === 'tentpole' && p.position === 'main') y.classicStars = Number(p.starsRaw);
    }
    if (cal.isTentpole) y.classic = summary.nights.find(n => n.day === 'Sat')?.gate ?? 0;
    y.weeks++;
    y.cash = m.cash = summary.closingCash;
    y.endRoster = m.roster = world.promotion?.roster.length ?? 0;
    y.rosterWeeks += y.endRoster;
    w = world;
    if (cal.weekOfMonth === MONTH_LENGTHS[cal.month - 1] || w.status !== 'running') {
      months.push(m);
      m = month();
    }
    if (cal.weekOfYear === WEEKS_PER_YEAR || w.status !== 'running') {
      for (const { names } of towns.values()) {
        y.towns++;
        y.townNames += names.size;
        y.nine += Number(names.size <= 9);
      }
      assert.equal(y.gate, y.advertised);
      records.push(y);
      towns.clear();
      y = annual();
    }
  }
  return { seed, plan, cap, points, replacement, policy, target, initial,
    folded: w.status === 'folded', years: records, months };
}

// Start with the office's full card. Take the largest legal forecast improvement up to three
// times, trying every change of bout order and every swap of two wrestlers (including reserves).
// The whole loop uses one bill. Pick Saturday separately, using only the booking view.
function forecast(x: Parameters<SimHooks['bookCards']>[0], proposed: ReturnType<SimHooks['bookCards']>, y: Year) {
  let cards = proposed;
  for (const kind of ['loop', 'big'] as const) {
    if (!cards[kind]) continue;
    for (let pass = 0; pass < 3; pass++) {
      const card: Card = cards[kind]!;
      let score = cardDrawEstimate(x.view, card, c, true);
      let best = cards;
      const consider = (candidate: Card) => {
        const value = cardDrawEstimate(x.view, candidate, c, true);
        if (value <= score) return;
        const next = { ...cards, [kind]: candidate };
        const booked = new Set([next.loop, next.big].flatMap(b => b?.matches.map(m => pairKey(...m.wrestlers)) ?? []));
        const kept = (p: { a: string; b: string }) => booked.has(pairKey(p.a, p.b));
        next.premises = cards.premises?.filter(kept);
        if (cards.feuds) next.feuds = { ...cards.feuds, declare: cards.feuds.declare?.filter(kept) };
        try { x.check!(next); }
        catch (e) { if (e instanceof DecisionRejected) return; throw e; }
        best = next;
        score = value;
      };
      for (let i = 0; i < card.matches.length; i++) for (let j = 0; j < i; j++) {
        const order = [...card.matches];
        [order[i], order[j]] = [order[j]!, order[i]!];
        consider({ ...card, matches: order });
      }
      const ids = card.matches.flatMap(m => m.wrestlers);
      for (const [i, a] of ids.entries()) for (const { id: b } of x.view.roster) {
        const j = ids.indexOf(b);
        if (j >= 0 && (j <= i || Math.floor(i / 2) === Math.floor(j / 2))) continue;
        const swap = (id: string) => id === a ? b : id === b ? a : id;
        consider(withMatches(card, card.matches.map(m => {
          const [left, right] = m.wrestlers;
          if (swap(left) === left && swap(right) === right) return m;
          const { blowoff: _old, ...rest } = m;
          return { ...rest, wrestlers: [swap(left), swap(right)], plannedWinner: swap(m.plannedWinner) };
        })));
      }
      if (best === cards) break;
      if (pass === 0) y.changed++;
      cards = best;
    }
  }
  return cards;
}

function sample(seeds: number[], draft: boolean) {
  return seeds.flatMap(seed => {
    const starts = opening(seed, draft);
    const rows = starts.map(s => play(s, 'booker'));
    rows.push(...starts.map(s => play(s, 'forecast')));
    if (seed >= 201 && seed <= 210) {
      rows.push(...starts.slice(0, 3).map(s => play(s, 'tv')));
      for (const n of [4, 5, 6, 7, 8, 9, 10]) rows.push(play(starts[0]!, 'size', n));
    }
    return rows;
  });
}

if (process.argv[2] === '--cheap-roster-worker') {
  writeFileSync(process.argv[5]!, JSON.stringify(sample(process.argv[3]!.split(',').map(Number), process.argv[4] === 'draft')));
}

export async function runCheapRoster(seeds: number[], out: string, workers: number, draft: boolean) {
  if (!seeds.length || !Number.isSafeInteger(workers) || workers < 1) throw new Error('Need seeds and a positive worker count');
  const blocks = Array.from({ length: Math.min(workers, seeds.length) }, () => [] as number[]);
  seeds.forEach((seed, i) => blocks[i % blocks.length]!.push(seed));
  // A block can be megabytes. Give each child a private file instead of a single
  // synchronous write to a nonblocking stdout pipe. Join in input order.
  const runs = blocks.length === 1 ? sample(seeds, draft) : (await Promise.all(blocks.map(async block => {
    const dir = mkdtempSync(join(ensureDir(out), 'cheap-roster-'));
    const part = join(dir, 'part.json');
    try {
      await promisify(execFile)(process.execPath,
        ['--import', 'tsx', fileURLToPath(import.meta.url), '--cheap-roster-worker', block.join(','), draft ? 'draft' : 'roster', part]);
      return JSON.parse(readFileSync(part, 'utf8')) as ReturnType<typeof sample>;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }))).flat();
  // Interleave expensive diagnostic seeds, then restore the requested order independently of worker count.
  const order = new Map(seeds.map((seed, i) => [seed, i]));
  runs.sort((a, b) => order.get(a.seed)! - order.get(b.seed)!);
  for (const r of runs) {
    assert(r.folded || (r.months.length === years * 12 && r.years.length === years));
    assert.equal(r.months.at(-1)!.cash, r.years.at(-1)!.cash);
    for (const k of ['gate', 'pay', 'injuries', 'short', 'blowoffs'] as const) {
      assert.equal(r.months.reduce((s, m) => s + m[k], 0), r.years.reduce((s, y) => s + y[k], 0));
    }
  }
  const file = join(ensureDir(out), draft ? 'draft.json' : 'cheap-roster.json');
  writeFileSync(file, JSON.stringify({ identity: runIdentity(seeds[0]!, c), seeds, runs }) + '\n');
  return runs.length + ' careers written to ' + file;
}
