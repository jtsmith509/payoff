/** Q34. pnpm exec tsx packages/cli/src/stop-the-trick.ts > study.json
 * Q49. Add --curves <checkpoint.jsonl> to run or resume the follow-up. */
import { appendFileSync, existsSync, readFileSync, truncateSync } from 'node:fs';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as booker, DecisionRejected, DRAW_MIN_MINUTES, REPEAT_CAP,
  cardMinutes, loopReset, isEventBudgetWeek, loopStreak, pairKey, showMinutes, starsDisplay, tick,
  type Card, type Cents, type MatchBooking, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { habits, opening, relative } from './one-trick';
import { withMatches } from './card-edit';

const c = loadPinnedConstants();
// Q28 exposes the opening and comparisons but keeps these policy factories private.
// Keep its exact card and office edits together here. The parity test runs both paths.
type Habit = typeof habits[number];
type Pair = MatchBooking['wrestlers'];
const key = (p: Pair) => pairKey(...p);
const ends = (x: { a: string; b: string }) => pairKey(x.a, x.b);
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

type Player = Habit | 'sensible' | 'booker';
export interface Rules {
  cap?: number;       // share of positive heat gain removed after consecutive draws
  spend?: number;     // draw's finish factor, vs 0.3 for a DQ
  tickets?: number;   // loss of demand after a drawn main
  escape?: number;    // 0 caps heat, positive also subtracts exponent
  payoff?: number;    // one lift per advertised card
  fade?: number;      // extra exponent lost after the normal peak
}

interface Evidence {
  draw: number; escape: number; share: number; stars: number; reset: number; stale: boolean;
}

// The tick settles heat once a week. Apply only the difference to the following
// week's opening, retaining all the original drops, blowoffs and town costs.
export function adjust(before: number, after: number, e: Evidence, r: Rules) {
  let value = after;
  if (e.share && r.spend && e.reset < 1) {
    value *= Math.max(0, 1 - loopReset(e.stars, e.share * r.spend) / (1 - e.reset));
  }
  if (e.draw && r.cap) value -= Math.max(0, value - before) * r.cap;
  if (e.escape && r.escape !== undefined) value = Math.min(value, before) - r.escape;
  if (e.stale && r.fade) value -= r.fade;
  return Math.max(0, value);
}

function sensible(): SimHooks['bookCards'] {
  let used = -1;
  return x => {
    let result = booker.bookCards(x);
    const month = x.calendar.year * 12 + x.calendar.month;
    for (const kind of ['loop', 'big'] as const) {
      const card = result[kind], m = card?.matches.at(-1);
      if (!card || !m || m.blowoff || (m.finish !== 'draw' && m.finish !== 'dq')) continue;
      if (used !== month) { used = month; continue; }
      // Keep the offered pairing and minutes. A second escape becomes a clean decision.
      const clean: MatchBooking = { ...m, finish: 'clean', ...(m.falls ? { falls: '2-1' } : {}) };
      result = { ...result, [kind]: { ...card, matches: [...card.matches.slice(0, -1), clean] } };
    }
    x.check!(result);
    return result;
  };
}

interface Row {
  seed: number; profit: number; gate: number; stars: number; fold: boolean; bouts: number;
  clean: number; dirty: number; dq: number; draw: number; nc: number; triggers: number;
}

interface Experiment {
  book?: SimHooks['bookCards'];
  matches: SimHooks['resolveMatch'];
  attendance: SimHooks['attendance'];
  close: (result: ReturnType<typeof tick>) => World;
}

export function study(start: World, player: Player, rules: Rules, weeks = 156, firstYear?: (row: Row) => void, trial?: Experiment): Row {
  const set = new Set<Habit>(player === 'booker' || player === 'sensible' ? [] : [player]);
  const counts = { clean: 0, dirty: 0, dq: 0, draw: 0, nc: 0 };
  const mains = new Map<string, boolean>(), escapes = new Map<string, boolean>();
  const lastDraw = new Map<string, boolean>();
  type Bouts = { draw: number; escape: number; n: number; stars: number; drawn: number; last: boolean; end: boolean };
  const pairs = new Map<string, Bouts>();
  let stars = 0, bouts = 0, gate = 0, triggers = 0;
  const hooks: SimHooks = {
    ...booker,
    ownerDecisions: office(set),
    bookCards: trial?.book ?? (player === 'sensible' ? sensible() : set.size ? booking(set, { blocked: 0, promos: 0 }) : booker.bookCards),
    recoveryDecision(x) {
      const answer = booker.recoveryDecision(x);
      return set.has('noRelease') && answer.fire ? { ...answer, fire: false } : answer;
    },
    attendance(x) {
      if (trial) return trial.attendance(x);
      // Apply demand before noise and the capacity cap. A legal advertised
      // blowoff has already met the engine's build requirement.
      const cut = mains.get(x.town.id) ? rules.tickets ?? 0 : 0;
      const lift = rules.payoff && x.card.some(m => m.blowoff) ? rules.payoff : 0;
      if (!cut && !lift) return booker.attendance(x);
      triggers++;
      return booker.attendance({ ...x, crowdLift: (1 + (x.crowdLift ?? 0)) * (1 - cut) * (1 + lift) - 1 });
    },
    resolveMatch(x) {
      const out = trial ? trial.matches(x) : booker.resolveMatch(x);
      if (out.starsRaw === null) return out;
      const draw = out.finish === 'draw', escape = out.finish === 'dirty' || out.finish === 'dq';
      counts[out.finish === 'no_contest' ? 'nc' : out.finish]++;
      stars += out.starsRaw;
      bouts++;
      if (trial) return out; // The follow-up tracks its own history.
      if (x.indexFromOpener === x.matchCount - 1) mains.set(x.town.id, draw);
      const pair = key(x.match.wrestlers), local = x.town.id + '/' + pair;
      const record = pairs.get(pair) ?? { draw: 0, escape: 0, n: 0, stars: 0, drawn: 0, last: false, end: false };
      if (draw && lastDraw.get(pair)) record.draw++;
      if (escape && escapes.get(local)) record.escape++;
      escapes.set(local, escape);
      record.last = draw;
      record.n++;
      record.stars += out.starsRaw;
      record.drawn += Number(draw);
      record.end ||= !!x.match.blowoff;
      pairs.set(pair, record);
      return out;
    },
  };
  let w = start;
  const snapshot = (): Row => ({ seed: start.identity.seed, profit: (w.promotion!.cash - start.promotion!.cash) / 100,
    gate: gate / 100, stars: stars / Math.max(1, bouts), fold: w.status === 'folded', bouts, ...counts, triggers });
  while (w.status === 'running' && w.week < weeks) {
    if (w.week === 52 && firstYear) firstYear(snapshot());
    pairs.clear();
    const result = tick(w, { constants: c, hooks });
    w = trial ? trial.close(result) : result.world;
    for (const n of result.summary.nights) gate += n.gate;
    if (trial) continue;
    for (const [pair, p] of pairs) lastDraw.set(pair, p.last);
    if (!(rules.cap || rules.spend || rules.fade || rules.escape !== undefined)) continue;
    const updates = new Map<string, number>();
    for (const e of result.events) {
      if (e.type !== 'heat') continue;
      const k = String(e.payload.key), p = pairs.get(k);
      if (p?.end) continue;
      const before = Number(e.payload.exponentBefore), after = Number(e.payload.exponentAfter);
      const value = adjust(before, after, { draw: p?.draw ?? 0, escape: p?.escape ?? 0,
        share: p ? p.drawn / p.n : 0, stars: p ? p.stars / p.n : 0,
        reset: Number(e.payload.reset), stale: !!e.payload.stale }, rules);
      if (after !== value) updates.set(k, value);
    }
    if (updates.size) {
      triggers += updates.size;
      w = { ...w, relationships: w.relationships.map(rel => {
        const exponent = updates.get(rel.key);
        return exponent === undefined || !rel.heat ? rel : { ...rel, heat: { ...rel.heat, exponent } };
      }) };
    }
  }
  const row = snapshot();
  if (w.week <= 52) firstYear?.(row);
  return row;
}

const file = fileURLToPath(import.meta.url);
type Trial = [Player, Rules, number];
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
// One CPU per seed. Bound the fan-out on large shared machines.
const workers = Math.min(12, availableParallelism());
const seed0 = 121;
const territoryCount = 60;

function describe(rows: Row[], refs: Row[]) {
  const paired = relative(rows.map(r => r.profit), refs.map(r => r.profit));
  const gap = avg(paired.delta);
  const half = 2 * Math.sqrt(avg(paired.delta.map(d => (d - gap) ** 2)) / (rows.length - 1));
  const finishes = (['clean', 'dirty', 'dq', 'draw', 'nc'] as const)
    .map(f => 100 * avg(rows.map(r => r[f])) / avg(rows.map(r => r.bouts)));
  return { wins: paired.wins, ties: paired.ties, profit: avg(rows.map(r => r.profit)), gap, half,
    stars: avg(rows.map(r => r.stars)), folds: rows.filter(r => r.fold).length,
    finishes, triggers: avg(rows.map(r => r.triggers)) };
}

async function run() {
  if (process.send) {
    const trials = JSON.parse(process.argv[3]!) as Trial[];
    for (let i = Number(process.argv[2]); i < territoryCount; i += workers) {
      const w = opening(i + seed0);
      for (let j = 0; j < trials.length; j++) {
        const [p, r, weeks] = trials[j]!;
        // The one-year guard uses exactly the same opening and rules as
        // the combined three-year control. Capture it once, even on a fold.
        const short = weeks === 156 && p === 'booker' ? trials.findIndex(([other, rule, years]) =>
          other === p && years === 52 && JSON.stringify(rule) === JSON.stringify(r)) : -1;
        if (p === 'booker' && weeks === 52 && trials.some(([other, rule, length]) =>
          other === p && length === 156 && JSON.stringify(rule) === JSON.stringify(r))) continue;
        const sendYear = short < 0 ? undefined : (row: Row) => process.send!({ j: short, row });
        process.send({ j, row: study(w, p, r, weeks, sendYear) });
      }
    }
    return;
  }
  const started = Date.now(), data = new Map<string, Row[]>();
  const keyOf = (p: Player, r: Rules, weeks = 156) => JSON.stringify([p, r, weeks]);
  const read = (p: Player, r: Rules, weeks = 156) => data.get(keyOf(p, r, weeks))!;
  async function batch(trials: Trial[]) {
    const pending = trials.filter(t => {
      const k = keyOf(...t);
      if (data.has(k)) return false;
      data.set(k, []);
      return true;
    });
    if (!pending.length) return;
    let count = 0;
    await Promise.all(Array.from({ length: workers }, (_, i) => new Promise<void>((resolve, reject) => {
      const job = fork(file, [String(i), JSON.stringify(pending)]);
      job.on('error', reject);
      job.on('message', ({ j, row }: { j: number; row: Row }) => {
        read(...pending[j]!).push(row);
        if (++count % 60 === 0) console.error(count, '/', territoryCount * pending.length, (Date.now() - started) / 1000);
      });
      job.on('exit', code => code === 0 ? resolve() : reject(Error('worker exit ' + code)));
    })));
    for (const t of pending) {
      const rows = read(...t).sort((a, b) => a.seed - b.seed);
      if (rows.length !== territoryCount || rows.some((x, i) => x.seed !== seed0 + i)) throw Error('missing pair');
    }
  }
  const tests: Record<'draw' | 'dq' | 'keep', Rules[]> = {
    draw: [{ cap: 1 }, { spend: 0.1 }, { spend: 0.2 }, { tickets: 0.02 }, { tickets: 0.04 }],
    dq: [{ escape: 0 }, { escape: 0.2 }],
    keep: [{ payoff: 0.05 }, { payoff: 0.1 }, { payoff: 0.15 }, { fade: 0.4 }],
  };
  const tricks = ['draw', 'dq', 'keep'] as const;
  const screen = (p: Player, r: Rules): Trial[] => [['booker', r, 156], [p, r, 156]];
  // Q28 keep strips every advertised blowoff. Only the office can collect
  // the bonus. Reuse the identical keep trajectory, never its comparison.
  const screening = tricks.flatMap(p => [{}, ...tests[p]].flatMap(r => screen(p, r)));
  await batch([['sensible', {}, 156], ...screening.filter(([p, r]) => !(p === 'keep' && r.payoff))]);
  for (const r of tests.keep) if (r.payoff) data.set(keyOf('keep', r), read('keep', {}));
  const gap = (p: Player, r: Rules) => describe(read(p, r), read('booker', r));
  const best = (p: typeof tricks[number]) => [...tests[p]].sort((a, b) => {
    const score = (r: Rules) => Math.abs(gap(p, r).gap);
    return score(a) - score(b);
  })[0]!;
  const half = Object.fromEntries(Object.entries(best('draw')).map(([k, v]) => [k, v / 2]));
  tests.draw.push(half);
  await batch(screen('draw', half));
  const combined = { ...best('draw'), ...best('dq'), ...best('keep') };
  console.error('Combined', combined);
  const others = habits.filter(h => !tricks.some(t => t === h));
  const final: Player[] = ['booker', ...tricks, 'sensible'];
  const controls: Player[] = ['booker', ...others];
  await batch([...final.map((p): Trial => [p, combined, 156]), ...controls.map((p): Trial => [p, combined, 52])]);
  const rows = [...data].map(([k, samples]) => {
    const [player, rules, weeks] = JSON.parse(k) as Trial;
    return { player, rules, weeks, ...describe(samples, read('booker', rules, weeks)) };
  });
  console.log(JSON.stringify({ seconds: (Date.now() - started) / 1000, half, combined, rows,
    sensible: describe(read('sensible', combined), read('sensible', {})), booker: describe(read('booker', combined), read('booker', {})) }));
}

// Q49. Keep the earlier study's CLI and published rows intact. Only the
// main-event experiments use these policies. All four rules are opt-in.
type Call = 'draw' | 'dq';
type Policy = { kind: Call; share: number } | { kind: 'end'; age: number } | { kind: 'policy'; name: Player };
interface Changes { town?: number; build?: number; fade?: number; legacy?: number }

export const dueFinish = (n: number, pct: number) =>
  Math.round(n * pct / 100) > Math.round((n - 1) * pct / 100);

export function townCost(history: string[], finish: string, cost: number) {
  return finish === 'draw' || finish === 'dq' ? cost * history.slice(-4).filter(x => x === finish).length : 0;
}

function mainBooking(policy: Policy, stats: { eligible: number; forced: number }): SimHooks['bookCards'] | undefined {
  if (policy.kind === 'policy') return undefined;
  if (policy.kind === 'end') {
    // Alter the advice only. The engine still enforces the real meetings,
    // big-show dates, availability and four-week minimum.
    return x => booker.bookCards({ ...x, constants: { ...x.constants, BLOWOFF_MIN_WEEKS: policy.age,
      MAX_RUN: Math.max(c.MAX_RUN, policy.age + 6), TENTPOLE_SAVED_FEUDS: 0 } });
  }
  return x => {
    let cards = booker.bookCards(x);
    for (const side of ['loop', 'big'] as const) {
      const card = cards[side], m = card?.matches.at(-1);
      if (!card || !m || (policy.kind === 'draw' && m.blowoff)) continue;
      const finish = policy.kind;
      const changed: MatchBooking = { ...m, finish, minutes: finish === 'draw' ? Math.max(DRAW_MIN_MINUTES, m.minutes) : m.minutes,
        ...(m.falls ? { falls: finish === 'draw' ? '1-1' : '2-1' } : {}) };
      const proposed = { ...cards, [side]: { ...card, matches: [...card.matches.slice(0, -1), changed] } };
      try { x.check!(proposed); }
      catch (e) { if (e instanceof DecisionRejected) continue; throw e; }
      if (dueFinish(++stats.eligible, policy.share)) { cards = proposed; stats.forced++; }
    }
    return cards;
  };
}

export function curve(start: World, policy: Policy, rules: Changes, weeks: number) {
  const metrics = { eligible: 0, forced: 0, mains: 0, mainDraw: 0, mainDq: 0, settled: 0, ageSum: 0 };
  // A road card runs in several towns. Each house remembers its result,
  // but a week of that booking counts only once against future buildup.
  const memories = new Map<string, string[]>(), nextHouse = new Map<string, number>();
  const won = new Map<string, number>(), bank = new Map<string, number>(), warm = new Set<string>();
  const headliners = new Set<string>(), endings = new Map<string, string>(), unresolved = new Set<string>();
  const recent: number[] = [], used = new Set<string>();
  let before = start;
  const trial: Experiment = {
    book: mainBooking(policy, metrics),
    attendance(x) {
      const cut = nextHouse.get(x.town.id) ?? 0;
      nextHouse.delete(x.town.id);
      return booker.attendance(cut ? { ...x, crowdLift: (1 + (x.crowdLift ?? 0)) * (1 - cut) - 1 } : x);
    },
    matches(x) {
      const out = booker.resolveMatch(x), f = out.finish;
      if (f === 'clean' && out.winnerId) {
        won.set(out.winnerId, before.week + 1);
        if (x.match.blowoff) endings.set(key(x.match.wrestlers), out.winnerId);
      }
      if (x.indexFromOpener !== x.matchCount - 1) return out;
      metrics.mains++;
      metrics.mainDraw += Number(f === 'draw');
      metrics.mainDq += Number(f === 'dq');
      for (const id of x.match.wrestlers) headliners.add(id);
      if (f === 'draw' || f === 'dq') {
        unresolved.add(key(x.match.wrestlers));
        used.add(x.match.id); // one call, even when it ran on five road nights
      }
      if (!rules.town) return out;
      const id = x.town.id, history = memories.get(id) ?? [];
      const cut = townCost(history, f, rules.town);
      memories.set(id, [...history.slice(-3), f]);
      if (!cut || out.starsRaw === null) return out;
      nextHouse.set(id, cut);
      const starsRaw = out.starsRaw * (1 - 1.5 * cut);
      return { ...out, starsRaw, starsDisplay: starsDisplay(starsRaw) };
    },
    close(result) {
      const now = result.world;
      const old = new Map(before.relationships.map(r => [r.key, r]));
      const awards = new Map<string, number>();
      // Carry only the adjusted exponent into the next tick. No second
      // pass through the current week or change to a settled program.
      const charge = Math.min(1, (rules.build ?? 0) * recent.reduce((a, b) => a + b, 0));
      const relationships = now.relationships.map(r => {
        const prev = old.get(r.key);
        if (!r.heat) return r;
        const age = prev?.program?.weeks ?? 0;
        const payoff = r.feudEnd?.reason === 'blowoff' && r.feudEnd.week === now.week;
        if (payoff) {
          metrics.settled++;
          metrics.ageSum += age;
          const winner = endings.get(r.key);
          if (winner && rules.legacy && age >= c.BLOWOFF_MIN_WEEKS && age <= c.MAX_RUN) {
            awards.set(winner, (awards.get(winner) ?? 0) + rules.legacy);
          }
          return r;
        }
        let exponent = r.heat.exponent;
        if (charge && unresolved.has(r.key)) exponent -= charge * Math.max(0, exponent - (prev?.heat?.exponent ?? 0));
        if (rules.legacy && r.program && !prev?.program && (warm.has(r.a) || warm.has(r.b))) {
          exponent = Math.min(c.HEAT_E_MAX, exponent + rules.legacy / 40);
          warm.delete(r.a);
          warm.delete(r.b);
        }
        return exponent === r.heat.exponent ? r : { ...r, heat: { ...r.heat, exponent } };
      });
      if (rules.legacy) for (const [pair, id] of endings) {
        const r = old.get(pair);
        if (r?.program && awards.has(id) && r.program.weeks >= c.BLOWOFF_MIN_WEEKS && r.program.weeks <= c.MAX_RUN) {
          warm.add(r.a);
          warm.add(r.b);
        }
      }
      const wrestlers = { ...now.wrestlers };
      for (const id of now.promotion!.roster) {
        const w = wrestlers[id]!;
        const bonus = awards.get(id) ?? 0;
        const protectedSP = bank.get(id) ?? 0;
        const fade = rules.fade && headliners.has(id) && now.week - (won.get(id) ?? 0) >= 8 ? rules.fade : 0;
        if (bonus || protectedSP || fade) {
          // The normal walk-v1 decay already ran. Refund the decay on awards only.
          const power = (1 - fade) * w.starPower + bonus + protectedSP * c.WALK_DECAY;
          wrestlers[id] = { ...w, starPower: power };
          bank.set(id, bonus + protectedSP);
        }
      }
      recent.push(used.size);
      if (recent.length > 4) recent.shift();
      used.clear();
      unresolved.clear();
      endings.clear();
      headliners.clear();
      before = { ...now, relationships, wrestlers };
      return before;
    },
  };
  const row = study(start, policy.kind === 'policy' ? policy.name : 'booker', {}, weeks, undefined, trial);
  return { ...row, ...metrics };
}

type Reading = ReturnType<typeof curve>;
export function curveTable(rows: Reading[], refs: Reading[]) {
  if (!rows.length || rows.length !== refs.length || rows.some((r, i) => r.seed !== refs[i]!.seed)) {
    throw Error('missing or mismatched territory');
  }
  const totals = (field: keyof Omit<Reading, 'fold'>) => rows.reduce((n, r) => n + r[field], 0);
  return { ...describe(rows, refs), drawPct: 100 * totals('mainDraw') / totals('mains'),
    dqPct: 100 * totals('mainDq') / totals('mains'), eligible: totals('eligible'), forced: totals('forced'),
    payoffs: totals('settled') / rows.length, age: totals('settled') ? totals('ageSum') / totals('settled') : null };
}

type Job = [number, Policy, Changes, number];
type Entry = [string, Reading];
const idOf = (job: Job) => JSON.stringify(job);

// Each complete line is one career. A kill in the middle of the last
// write must neither lose the previous careers nor spoil the next append.
export function checkpoint(path: string) {
  const data = new Map<string, Reading>();
  if (existsSync(path)) {
    const lines = readFileSync(path, 'utf8').split('\n');
    const tail = lines.pop();
    for (const line of lines) {
      const [id, row] = JSON.parse(line) as Entry;
      if (!id || !Number.isFinite(row?.profit) || row.seed !== JSON.parse(id)[0]) throw Error('wrong checkpoint');
      data.set(id, row);
    }
    if (tail) {
      if (!data.size && !tail.startsWith('["[')) throw Error('use a fresh checkpoint path');
      // A valid prefix can be read back after another interrupted restart.
      const length = Buffer.byteLength(lines.join('\n')) + Number(lines.length > 0);
      truncateSync(path, length);
    }
  }
  return { data, save(entry: Entry) {
    appendFileSync(path, JSON.stringify(entry) + '\n');
    data.set(...entry);
  } };
}

function curveWorker() {
  process.once('message', (jobs: Job[]) => {
    let start: World | undefined;
    for (const job of jobs) {
      const [seed, policy, rule, weeks] = job;
      if (start?.identity.seed !== seed) start = opening(seed);
      process.send!([idOf(job), curve(start, policy, rule, weeks)]);
    }
  });
}

const role = (name: Player): Policy => ({ kind: 'policy', name });
const ordinary = role('booker'), monthly = role('sensible'), never = role('keep');
const drawAll: Policy = { kind: 'draw', share: 100 }, dqAll: Policy = { kind: 'dq', share: 100 };
const endsOnly = [ordinary, monthly, drawAll, dqAll, never];
const full: Policy[] = [...endsOnly, ...(['draw', 'dq'] as const).flatMap(kind =>
  [10, 20, 35, 50].map(share => ({ kind, share }))), ...[4, 6, 8, 12, 16].map(age => ({ kind: 'end' as const, age }))];

async function runCurves(path: string, limit = workers) {
  if (!Number.isInteger(limit) || limit < 1) throw Error('worker limit must be a positive integer');
  const width = Math.min(workers, limit);
  if (!path) throw Error('supply the path to a dedicated Q49 checkpoint file');
  const started = Date.now(), seconds = () => (Date.now() - started) / 1000;
  const cache = checkpoint(path);
  const rows = (policy: Policy, rules: Changes, pilot = false, weeks = 156) =>
    Array.from({ length: pilot ? 20 : territoryCount }, (_, i) =>
      cache.data.get(idOf([(pilot ? 181 : seed0) + i, policy, rules, weeks]))!);
  async function batch(stage: string, changes: Changes[], policies: Policy[], pilot = false, weeks = 156) {
    const jobs: Job[] = [];
    for (let i = 0; i < (pilot ? 20 : territoryCount); i++) for (const rule of changes) for (const p of policies) {
      const job: Job = [(pilot ? 181 : seed0) + i, p, rule, weeks];
      if (!cache.data.has(idOf(job))) jobs.push(job);
    }
    console.error(stage, jobs.length, 'left at', seconds(), 's');
    let done = 0;
    await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, (_, i) =>
      new Promise<void>((resolve, reject) => {
        const child = fork(file, ['--curve-worker']);
        child.on('error', reject);
        child.on('message', (entry: Entry) => {
          cache.save(entry);
          if (++done % 40 === 0 || done === jobs.length) console.error(stage, done, '/', jobs.length, seconds(), 's');
        });
        child.on('close', code => code === 0 ? resolve() : reject(Error('worker exit ' + code)));
        child.send(jobs.filter((_, j) => j % width === i));
      })));
    if (jobs.some(job => !cache.data.has(idOf(job)))) throw Error('missing pair');
  }

  // No held-out result enters selection. One point per excess win and
  // one per percentage point lost by the monthly player beyond 3%.
  const strengths: Changes[][] = [[{ town: 0.01 }, { town: 0.02 }], [{ build: 0.15 }, { build: 0.3 }],
    [{ fade: 0.005 }, { fade: 0.01 }], [{ legacy: 10 }, { legacy: 20 }]];
  const score = (r: Changes) => {
    const test = (p: Policy) => rows(p, r, true);
    const wins = [drawAll, dqAll, never].map(p => describe(test(p), test(ordinary)).wins);
    const base = rows(monthly, {}, true);
    const change = 100 * describe(test(monthly), base).gap / avg(base.map(x => x.profit));
    const loss = wins.reduce((sum, n) => sum + Math.max(0, n - 12), 0) + Math.max(0, -3 - change);
    return { r, wins, change, loss };
  };
  const choose = (group: Changes[]) => group.map(score).sort((a, b) => a.loss - b.loss || avg(a.wins) - avg(b.wins))[0]!.r;
  await batch('pilot', [{}, ...strengths.flat()], endsOnly, true);
  const singles = strengths.map(choose);
  const pairs = singles.flatMap((r, i) => singles.slice(i + 1).map(s => ({ ...r, ...s })));
  await batch('pairs', pairs, endsOnly, true);
  const pair = choose(pairs);
  console.error('Chosen', singles, pair);
  await batch('curves', [{}, pair], full);
  await batch('singles', singles, endsOnly);
  const guards = [ordinary, monthly, ...habits.filter(h => h !== 'draw' && h !== 'dq' && h !== 'keep').map(role)];
  await batch('one year', [{}, pair], guards, false, 52);

  const table = (rules: Changes, policies: Policy[], weeks = 156) => policies.map(p => {
    const sample = rows(p, rules, false, weeks), base = rows(p, {}, false, weeks);
    return { p, ...curveTable(sample, rows(ordinary, rules, false, weeks)),
      ...(base.every(Boolean) ? { vsToday: describe(sample, base) } : {}) };
  });
  console.log(JSON.stringify({ seconds: seconds(), pilot: [{}, ...strengths.flat(), ...pairs].map(score), pair,
    today: table({}, full), combined: table(pair, full), singles: singles.map(r => ({ r, results: table(r, endsOnly) })),
    year: table({}, guards, 52), yearCombined: table(pair, guards, 52) }));
}

if (process.argv[1] === file) {
  if (process.argv[2] === '--curves') void runCurves(process.argv[3]!, process.argv[4] ? Number(process.argv[4]) : undefined);
  else if (process.argv[2] === '--curve-worker') curveWorker();
  else void run();
}
