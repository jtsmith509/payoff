/** Q34. pnpm exec tsx packages/cli/src/stop-the-trick.ts > study.json */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as booker, DecisionRejected, DRAW_MIN_MINUTES, REPEAT_CAP,
  cardMinutes, loopReset, isEventBudgetWeek, loopStreak, pairKey, showMinutes, tick,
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

export function study(start: World, player: Player, rules: Rules, weeks = 156, firstYear?: (row: Row) => void): Row {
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
    bookCards: player === 'sensible' ? sensible() : set.size ? booking(set, { blocked: 0, promos: 0 }) : booker.bookCards,
    recoveryDecision(x) {
      const answer = booker.recoveryDecision(x);
      return set.has('noRelease') && answer.fire ? { ...answer, fire: false } : answer;
    },
    attendance(x) {
      // Apply demand before noise and the capacity cap. A legal advertised
      // blowoff has already met the engine's build requirement.
      const cut = mains.get(x.town.id) ? rules.tickets ?? 0 : 0;
      const lift = rules.payoff && x.card.some(m => m.blowoff) ? rules.payoff : 0;
      if (!cut && !lift) return booker.attendance(x);
      triggers++;
      return booker.attendance({ ...x, crowdLift: (1 + (x.crowdLift ?? 0)) * (1 - cut) * (1 + lift) - 1 });
    },
    resolveMatch(x) {
      const out = booker.resolveMatch(x);
      if (out.starsRaw === null) return out;
      const draw = out.finish === 'draw', escape = out.finish === 'dirty' || out.finish === 'dq';
      counts[out.finish === 'no_contest' ? 'nc' : out.finish]++;
      stars += out.starsRaw;
      bouts++;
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
    w = result.world;
    for (const n of result.summary.nights) gate += n.gate;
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
if (process.argv[1] === file) void run();
