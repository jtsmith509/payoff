/** Q28. pnpm exec tsx packages/cli/src/one-trick.ts */
import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as booker, DecisionRejected, DRAW_MIN_MINUTES, REPEAT_CAP,
  cardMinutes, careerOpening, createDraftWorld, draftContracts, generateDraftPool,
  isEventBudgetWeek, loopStreak, officeDraft, pairKey, showMinutes, tick, withTvMarket,
  type Card, type Cents, type MatchBooking, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { runIdentity } from './run';
import { withMatches } from './card-edit';

const c = loadPinnedConstants();
export const habits = ['cheap', 'dear', 'repeat', 'stars', 'dq', 'draw', 'keep', 'drop',
  'noPromos', 'fullPromos', 'noProduction', 'allProduction', 'noRelease', 'hire', 'fixed'] as const;
type Habit = typeof habits[number];
type Pair = MatchBooking['wrestlers'];
const key = (p: Pair) => pairKey(...p);
const ends = (x: { a: string; b: string }) => pairKey(x.a, x.b);

export function opening(seed: number) {
  const career = careerOpening([]), economy = { version: 2 } as const;
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy, career.openingPay));
  return withTvMarket(createDraftWorld(pool, picks, c, {
    title: false, career, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

function office(set: Set<Habit>): SimHooks['ownerDecisions'] {
  return x => {
    const d = booker.ownerDecisions(x), v = x.view;
    const out = { ...d };
    if (set.has('cheap') || set.has('dear') || set.has('fixed')) {
      // The stepper has a moving upper end. Take one complete window per week.
      out.ticketPrice = (set.has('cheap') ? c.PRICE_FLOOR * 100 :
        set.has('fixed') ? 250 : v.ticketPrice + 4 * c.PRICE_STEP * 100) as Cents;
      out.saturdayPrice = null;
    }
    if (isEventBudgetWeek(v.calendar, c) && (set.has('noProduction') || set.has('allProduction'))) {
      const promotion = d.eventBudget?.promotion ?? 0 as Cents;
      const available = Math.max(0, Math.floor((v.cash - promotion) / 100) * 100);
      out.eventBudget = { production: (set.has('allProduction') ? available : 0) as Cents, promotion };
    }
    if (set.has('noRelease')) out.release = null;
    if (set.has('hire') || (set.has('noRelease') && d.release)) {
      const used = v.roster.filter(r => r.id !== out.release).reduce((s, r) =>
        s + Math.round(100 * ((d.raises?.includes(r.id) ? r.raisePoints : undefined) ?? r.deal?.points ?? 0)), 0);
      let room = Math.round((v.pointLimit ?? Infinity) * 100) - used, cash = v.allowance?.left ?? Infinity;
      const pool = v.pool.filter(r => set.has('hire') || r.id === d.hire)
        .sort((a, b) => Number(b.id === d.hire) - Number(a.id === d.hire) || b.starPower - a.starPower);
      const sign: string[] = [];
      for (const r of pool) {
        if (!r.ask) continue;
        const charge = v.allowance?.charges[r.id] ?? 0, cost = Math.round(100 * r.ask.points);
        if (cost <= room && charge <= cash) { sign.push(r.id); room -= cost; cash -= charge; }
      }
      out.hire = sign[0] ?? null;
      out.extraHires = sign.slice(1);
    }
    return out;
  };
}

// Exchange places, preserving each slot's winner side. Don't transfer a payoff or stipulation to strangers.
function headline(card: Card, pair: Pair): Card {
  const ids = card.matches.flatMap(m => m.wrestlers);
  if (ids.length < 2 || key(card.matches.at(-1)!.wrestlers) === key(pair)) return card;
  const stray = ids.slice(-2).filter(id => !pair.includes(id));
  for (let j = 0; j < ids.length - 2; j++) if (pair.includes(ids[j]!)) ids[j] = stray.shift()!;
  ids.splice(-2, 2, ...pair);
  return withMatches(card, card.matches.map((m, i) => {
    const wrestlers: Pair = [ids[2 * i]!, ids[2 * i + 1]!];
    if (key(wrestlers) === key(m.wrestlers)) return m;
    const winner = wrestlers[m.plannedWinner === m.wrestlers[0] ? 0 : 1];
    return { id: m.id, wrestlers, plannedWinner: winner, finish: m.finish, minutes: m.minutes };
  }));
}

function booking(set: Set<Habit>, counters: { blocked: number; promos: number }): SimHooks['bookCards'] {
  let repeat: Pair | undefined;
  return x => {
    let cards = booker.bookCards(x);
    const v = x.view;
    const proposed = (candidate: WeekCards) => {
      try { x.check!(candidate); cards = candidate; }
      catch (e) { if (!(e instanceof DecisionRejected) || !set.has('draw')) throw e; counters.blocked++; }
    };
    if (set.has('keep') || set.has('drop')) {
      const running = [...v.pairs.values()].filter(p => p.program);
      const drop = set.has('drop') ? running.map(({ a, b }) => ({ a, b, by: 'owner' as const })) : [];
      const busy = new Set(set.has('keep') ? v.feuding : []);
      const declare = cards.feuds?.declare?.filter(d => !busy.has(d.a) && !busy.has(d.b)) ?? [];
      const wanted = new Set(declare.map(ends));
      const big = cards.big;
      proposed({ ...cards, feuds: { drop, declare }, premises: cards.premises?.filter(p => wanted.has(ends(p))),
        ...(big ? { big: { ...big, matches: big.matches.map(m => {
          const { blowoff: _mark, stip, ...rest } = m;
          return stip && stip !== 'llt' ? { ...rest, stip } : rest;
        }) } } : {}) });
    }
    const rank = [...v.roster].sort((a, b) => b.starPower - a.starPower);
    if (set.has('repeat') && (!repeat || !v.pairs.has(key(repeat)) ||
      loopStreak(v.pairs.get(key(repeat))?.recent, x.calendar.week) >= REPEAT_CAP)) {
      const old = repeat;
      repeat = [...cards.loop.matches].reverse().find(m => !old || key(m.wrestlers) !== key(old))?.wrestlers;
    }
    for (const kind of ['loop', 'big'] as const) {
      if (!cards[kind]) continue;
      const pair: Pair | undefined = set.has('stars') && rank.length > 1 ? [rank[0]!.id, rank[1]!.id] : repeat;
      if (pair) {
        const next = { ...cards, [kind]: headline(cards[kind]!, pair) };
        const booked = new Set([...next.loop.matches, ...next.big?.matches ?? []].map(m => key(m.wrestlers)));
        proposed({ ...next, premises: next.premises?.filter(p => booked.has(ends(p))),
          feuds: { ...next.feuds, declare: next.feuds?.declare?.filter(d => booked.has(ends(d))) } });
      }
      const card = cards[kind]!;
      if (set.has('noPromos')) proposed({ ...cards, [kind]: { ...card, segments: [] } });
      if (set.has('fullPromos')) {
        const segments = [...card.segments ?? []];
        let room = showMinutes(card.kind, c) - cardMinutes(card, c);
        for (const r of rank) {
          if (room < c.PROMO_MINUTES) break;
          if (segments.some(s => s.wrestlerId === r.id)) continue;
          segments.push({ id: card.id + '-extra-' + r.id, wrestlerId: r.id, focus: 'self' });
          room -= c.PROMO_MINUTES;
        }
        proposed({ ...cards, [kind]: { ...card, segments } });
      }
      if (set.has('dq') || set.has('draw')) {
        const finish = set.has('draw') ? 'draw' : 'dq';
        for (let i = card.matches.length - 1; i >= 0; i--) {
          const cur = cards[kind]!, m = cur.matches[i]!;
          if (finish === 'draw' && m.blowoff) continue;
          const { falls, stip, ...rest } = m;
          // A mandatory DQ rules out a cage, no-DQ and loser-leaves-town.
          const format = stip && (finish !== 'dq' || stip === 'falls') ? { stip } : {};
          const matches = [...cur.matches];
          matches[i] = { ...rest, ...format, finish, minutes: finish === 'draw' ? Math.max(m.minutes, DRAW_MIN_MINUTES) : m.minutes,
            ...(falls ? { falls: finish === 'draw' ? '1-1' : '2-1' } : {}) };
          proposed({ ...cards, [kind]: { ...cur, matches } });
          if (finish === 'dq') break;
        }
      }
      counters.promos += cards[kind]?.segments?.length ?? 0;
    }
    return cards;
  };
}

export function play(start: World, plan: readonly Habit[], weeks: number) {
  const set = new Set(plan), counts = { blocked: 0, promos: 0 };
  const hooks: SimHooks = { ...booker, ownerDecisions: office(set), bookCards: booking(set, counts),
    recoveryDecision(x) {
      const answer = booker.recoveryDecision(x);
      return set.has('noRelease') && answer.fire ? { ...answer, fire: false } : answer;
    },
  };
  let payoffs = 0, draws = 0, disqualifications = 0, blowoffs = 0;
  let w = start, stars = 0, rated = 0, gate = 0, paid = 0, releases = 0, hires = 0;
  while (w.status === 'running' && w.week < weeks) {
    const r = tick(w, { constants: c, hooks });
    for (const n of r.summary.nights) { gate += n.gate; paid += n.attendance; payoffs += n.payoffPool; }
    blowoffs += r.summary.cards.big?.matches.filter(m => m.blowoff).length ?? 0;
    for (const e of r.events) {
      if (e.type === 'match_result' && typeof e.payload.starsRaw === 'number') { stars += e.payload.starsRaw; rated++;
        if (e.payload.finish === 'draw') draws++;
        if (e.payload.finish === 'dq') disqualifications++;
      }
      if (e.type === 'release') releases++;
      if (e.type === 'hire') hires++;
    }
    w = r.world;
  }
  const p = w.promotion!;
  return { seed: start.identity.seed, weeks: w.week, profit: (p.cash - start.promotion!.cash) / 100,
    cash: p.cash / 100, prestige: p.prestige, rating: stars / Math.max(1, rated),
    star: Math.max(0, ...p.roster.map(id => w.wrestlers[id]!.starPower)), fold: w.status === 'folded',
    gate: gate / 100, payoffs: payoffs / 100, draws, disqualifications, blowoffs, rated, paid, releases, hires, ...counts };
}

export function relative(a: number[], b: number[]) {
  const delta = a.map((x, i) => x - b[i]!);
  return { wins: delta.filter(d => d > 0).length, ties: delta.filter(d => d === 0).length,
    loss: delta.filter(d => d < 0).length, delta };
}

type Row = ReturnType<typeof play>;
const file = fileURLToPath(import.meta.url);
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
async function batch(first: number, years: number, plans: Habit[][]) {
  const sets = await Promise.all(Array.from({ length: 4 }, (_, worker) =>
    new Promise<Row[][]>((resolve, reject) => {
      const job = fork(file, [String(first + worker), String(years), JSON.stringify(plans)]);
      let rows: Row[][] | undefined;
      job.on('message', m => { rows = m as Row[][]; });
      job.on('error', reject);
      job.on('exit', code => code === 0 && rows ? resolve(rows) : reject(Error('worker exit ' + code)));
    })));
  const territories = sets.flat().sort((a, b) => a[0]!.seed - b[0]!.seed);
  const rows = plans.map((_, j) => territories.map(t => t[j]!));
  return summarize(plans, rows);
}

export function summarize(plans: Habit[][], rows: Row[][]) {
  return plans.map((plan, j) => {
    const r = rows[j]!;
    const stats = (x: number[]) => ({ mean: avg(x), min: Math.min(...x), max: Math.max(...x) });
    const gap = relative(r.map(x => x.profit), rows[0]!.map(x => x.profit));
    const metrics = Object.fromEntries((['profit', 'cash', 'prestige', 'rating', 'star', 'gate', 'paid',
      'hires', 'payoffs', 'draws', 'disqualifications', 'blowoffs', 'rated', 'releases', 'promos', 'blocked', 'weeks'] as const).map(k => [k, stats(r.map(x => x[k]))]));
    return { plan, wins: gap.wins, ties: gap.ties, loss: gap.loss, advantage: stats(gap.delta),
      folds: r.filter(x => x.fold).length, ...metrics, rows: r };
  });
}

async function main() {
  if (process.send) {
    const plans: Habit[][] = JSON.parse(process.argv[4]!);
    const rows = Array.from({ length: 15 }, (_, i) => {
      const w = opening(Number(process.argv[2]) + 4 * i);
      return plans.map(plan => play(w, plan, 52 * Number(process.argv[3])));
    });
    process.send(rows);
    return;
  }
  const year = await batch(1, 1, [[], ...habits.map(h => [h])]);
  const ranked = year.slice(1).sort((a, b) => b.wins - a.wins || b.advantage.mean - a.advantage.mean);
  const finalists = ranked.slice(0, 3).map(s => s.plan);
  const pair = finalists.slice(0, 2).flat();
  console.log('Fresh trial', finalists, pair);
  const fresh = await batch(61, 3, [[], ...finalists, pair]);
  mkdirSync('design/one-trick', { recursive: true });
  writeFileSync('design/one-trick/summary.json', JSON.stringify({ year, fresh }, null, 1) + '\n');
}
if (process.argv[1] === file) void main();
