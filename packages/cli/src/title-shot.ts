/** Q29. pnpm exec tsx packages/cli/src/title-shot.ts */
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, DecisionRejected, boutForecast, calendarWeek, careerOpening, createDraftWorld,
  draftContracts, drawFactor, earliestCrowning, generateDraftPool, officeDraft, pairKey, tick, withTvMarket,
  type Card, type MatchBooking, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { runIdentity } from './run';
import { withMatches } from './card-edit';

const c = loadPinnedConstants();
const plans = ['today', 'record', 'playoff', 'streak', 0, 3, 6, 10, 'apart4', 'apart6', 'apart8'] as const;
type Plan = typeof plans[number];
type Pair = MatchBooking['wrestlers'];
type Result = { week: number; points: number };
const key = (p: Pair) => pairKey(...p);

export function opening(seed: number) {
  const career = careerOpening(['championships']), economy = { version: 2 } as const;
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy, career.openingPay));
  return withTvMarket(createDraftWorld(pool, picks, c, {
    title: false, career, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

export function record(log: Result[], week: number) {
  const recent = log.filter(r => r.week >= week - 8 && r.week < week);
  const games = recent.length, wins = recent.filter(r => r.points === 1).length;
  return { games, wins, score: recent.reduce((s, r) => s + r.points, 0) / (games || 1),
    streak: games >= 2 && recent.slice(-2).every(r => r.points === 1) };
}

export const seats = (paid: number, pct: number, cap: number) => Math.min(cap, Math.round(paid * (100 + pct) / 100));

function unflag(card: Card) {
  return { ...card, matches: card.matches.map(({ title: _title, ...rest }) => rest) };
}

// Keep the anchor wrestler in place and swap opponents. Preserve each slot's winning side and minutes.
function face(card: Card, [a, b]: Pair, title?: string): Card {
  const m = card.matches.find(t => t.wrestlers.includes(a))!;
  const old = m.wrestlers.find(id => id !== a)!;
  return withMatches(card, card.matches.map(t => {
    let bout = t;
    if (b !== old && (t === m || t.wrestlers.includes(b))) {
      const replace = (id: string) => id === b ? old : id === old ? b : id;
      bout = { id: t.id, wrestlers: [replace(t.wrestlers[0]), replace(t.wrestlers[1])],
        plannedWinner: replace(t.plannedWinner), minutes: t.minutes, finish: t.finish };
    }
    return title && t === m ? { ...bout, title } : bout;
  }));
}

function tidy(cards: WeekCards): WeekCards {
  const keys = new Set([...cards.loop.matches, ...(cards.big?.matches ?? [])].map(m => key(m.wrestlers)));
  const present = (p: { a: string; b: string }) => keys.has(pairKey(p.a, p.b));
  return { ...cards, feuds: { ...cards.feuds, declare: cards.feuds?.declare?.filter(present) },
    premises: cards.premises?.filter(present) };
}

export function play(start: World, plan: Plan, weeks = 104) {
  const logs = new Map<string, Result[]>(), challengers = new Set<string>(), gaps: number[] = [];
  const apart = typeof plan === 'string' && plan.startsWith('apart') ? Number(plan.slice(-1)) : 0;
  let avoid: Pair | undefined, playoff: Pair | undefined, earned: Pair | undefined;
  let winner: string | undefined, last: string | undefined, gap = 0, score = 0, wins = 0, games = 0;
  let w = start, gate = 0, extra = 0, shots = 0, repeats = 0, qualifiers = 0, weeksOpen = 0;
  let empty = 0, noPick = 0, dates = 0, lower = 0, forecasts = 0, booked = 0, big = 0, below = 0;
  let separated = 0, missed = 0, windows = 0, swaps = 0, changes = 0, substitutions = 0;
  const close = () => { if (gap) gaps.push(gap); gap = 0; };
  const form = (id: string, week: number) => record(logs.get(id) ?? [], week);
  const hooks: SimHooks = {
    ...ai,
    ownerDecisions(x) {
      const d = ai.ownerDecisions(x);
      return x.view.calendar.week !== 1 ? d :
        { ...d, commission: { name: 'Territory Championship', crowning: earliestCrowning(1) } };
    },
    attendance(x) {
      const d = ai.attendance(x);
      if (!earned || typeof plan !== 'number' || !x.card.some(m => m.title && key(m.wrestlers) === key(earned!))) return d;
      const n = typeof d === 'number' ? d : d.attendance;
      const attendance = seats(n, plan, x.town.capacity);
      extra += attendance - n;
      return typeof d === 'number' ? attendance : { ...d, attendance };
    },
    bookCards(x) {
      const v = x.view, cal = x.calendar, week = cal.week, holder = v.title?.holder;
      let cards = ai.bookCards(x);
      earned = playoff = undefined;
      const valid = (candidate: WeekCards) => {
        try { x.check!(candidate); return true; }
        catch (e) { if (!(e instanceof DecisionRejected)) throw e; return false; }
      };
      const eligible = new Set(v.title?.eligible ?? []);
      const active = holder && eligible.has(holder);
      const field = v.roster.filter(r => r.id !== holder && eligible.has(r.id))
        .map(r => ({ id: r.id, star: r.starPower, ...form(r.id, week) }))
        .sort((a, b) => b.score - a.score || b.wins - a.wins || b.star - a.star || a.id.localeCompare(b.id));
      const top = field.filter(r => r.games >= 4 && r.score > 0.5);
      const lead = top[0]?.id;
      if (cards.big) big++;
      if (apart) {
        // Both annual Classics are in week 51. Freeze the names at the same distance for all windows.
        const distance = 51 - cal.weekOfYear;
        if (distance === 8) {
          avoid = active && lead ? [holder, lead] : undefined;
          if (avoid) windows++;
        }
        if (avoid && distance > 0 && distance <= apart) {
          const [a, b] = avoid;
          for (const kind of ['loop', 'big'] as const) {
            const card = cards[kind];
            if (!card?.matches.some(m => key(m.wrestlers) === pairKey(a, b))) continue;
            let best = -1, choice: WeekCards | undefined;
            for (const id of card.matches.flatMap(m => m.wrestlers)) {
              if (id === a || id === b) continue;
              const changed = face(card, [a, id]);
              const candidate = tidy({ ...cards, [kind]: changed });
              const value = drawFactor(v, changed, card, c);
              if (value > best && valid(candidate)) { best = value; choice = candidate; }
            }
            if (choice) { cards = choice; separated++; } else missed++;
          }
        }
      }
      if (!active) { close(); winner = undefined; }
      else {
        weeksOpen++;
        if (plan === 'playoff' && calendarWeek(week + 1).isBigShowWeek) {
          winner = undefined;
          if (lead && top[1]) {
            const other = top[1].id;
            const on = cards.loop.matches.flatMap(m => m.wrestlers);
            const pair: Pair = on.includes(lead) ? [lead, other] : [other, lead];
            if (on.includes(pair[0])) {
              const candidate = tidy({ ...cards, loop: face(cards.loop, pair) });
              if (valid(candidate)) { cards = candidate; playoff = pair; qualifiers++; }
            }
          }
        }
        const auto = plan === 'today' || apart;
        const choice = auto ? undefined : plan === 'playoff' ? field.find(r => r.id === winner)?.id :
          plan === 'streak' ? field.filter(r => r.streak).sort((a, b) => b.star - a.star)[0]?.id : lead;
        if (!auto && !choice) { empty++; gap++; } else close();
        if (cards.big) {
          dates++;
          const base = unflag(cards.big);
          const regular = cards.big.matches.find(m => m.title)?.wrestlers.find(id => id !== holder);
          const pick = auto ? regular : choice;
          if (!pick) noPick++;
          else {
            const estimate = (id: string) => boutForecast(v, { kind: base.kind, wrestlers: [holder, id],
              label: 'main', minutes: 20, matchCount: base.matches.length }, c)?.stars.mid ?? 0;
            const value = estimate(pick);
            forecasts++;
            if (field.some(r => estimate(r.id) > value)) lower++;
          }
          if (!auto) {
            cards = { ...cards, big: base };
            if (pick && base.matches.some(m => m.wrestlers.includes(holder))) {
              const card = face(base, [holder, pick], v.title!.id);
              const candidate = tidy({ ...cards, big: card });
              if (valid(candidate) && (typeof plan !== 'number' || drawFactor(v, card, base, c) * (1 + plan / 100) >= 1)) {
                earned = [holder, pick];
                cards = candidate;
                if (regular !== pick) swaps++;
              }
            }
          }
        }
      }
      if (cards.big?.matches.some(m => m.title)) booked++;
      return cards;
    },
  };
  while (w.week < weeks && w.status === 'running') {
    const r = tick(w, { constants: c, hooks }), week = r.world.week;
    for (const n of r.summary.nights) gate += n.gate;
    const pair = playoff as Pair | undefined;
    const scheduled = earned as Pair | undefined;
    for (const e of r.events) {
      const p = e.payload;
      if (e.type === 'match_result') {
        if (pair && p.cardKind === 'loop' && pair.every(id => e.participants.includes(id))) {
          winner = typeof p.winnerId === 'string' ? p.winnerId : undefined;
        }
        if (p.finish === 'no_contest') continue;
        for (const id of e.participants) {
          const log = logs.get(id) ?? [];
          log.push({ week, points: p.finish === 'draw' ? 0.5 : Number(p.winnerId === id) });
          logs.set(id, log);
        }
      }
      if (e.type === 'title_change' && p.from) changes++;
      const id = e.type === 'title_defense' ? p.challenger : e.type === 'title_change' && p.from ? p.to : null;
      if (typeof id === 'string') {
        if (scheduled && !scheduled.includes(id)) substitutions++;
        const f = form(id, week);
        score += f.score; wins += f.wins; games += f.games;
        if (f.wins * 2 < f.games) below++;
        if (id === last) repeats++;
        last = id; challengers.add(id); shots++;
      }
    }
    w = r.world;
  }
  close();
  const belt = w.promotion!.title!, lengths = belt.lineage.map(t => (t.ended ?? w.week + 1) - t.won);
  return { plan, seed: start.identity.seed, weeks: w.week, gate: gate / 100, extra, big, booked, dates, noPick,
    profit: (w.promotion!.cash - start.promotion!.cash) / 100, reigns: lengths.length, lengths, changes,
    shots, unique: challengers.size, repeats, score, wins, games, below, forecasts, lower, swaps, qualifiers,
    substitutions, weeksOpen, empty, gaps, windows, separated, missed };
}

const file = fileURLToPath(import.meta.url);
type Row = ReturnType<typeof play>;

export function summarize(rows: Row[][]) {
  const stats = (v: number[]) => v.length ? {
    mean: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v),
  } : { mean: 0, min: 0, max: 0 };
  return rows[0]!.map(({ plan }, i) => {
    const arm = rows.map(r => r[i]!);
    const sum = (f: (r: Row) => number) => arm.reduce((a, r) => a + f(r), 0);
    const ratio = (n: number, d: number) => d ? n / d : null;
    const diff = (k: 'gate' | 'profit') => rows.map(r =>
      r[i]![k] - r.find(t => t.plan === (typeof plan === 'number' ? 0 : 'today'))![k]);
    const years = sum(r => r.weeks) / 52, shots = sum(r => r.shots);
    const delta = diff('profit');
    return {
      plan, years, reignsPerYear: sum(r => r.reigns) / years, changesPerYear: sum(r => r.changes) / years,
      duration: stats(arm.flatMap(r => r.lengths)), challengers: stats(arm.map(r => r.unique)), shots,
      returning: ratio(shots - sum(r => r.unique), shots), consecutive: ratio(sum(r => r.repeats), sum(r => Math.max(0, r.shots - 1))),
      winRate: ratio(sum(r => r.wins), sum(r => r.games)), belowHalf: ratio(sum(r => r.below), shots),
      lowerForecast: ratio(sum(r => r.lower), sum(r => r.forecasts)), substitutions: sum(r => r.substitutions),
      active: sum(r => r.weeksOpen), empty: sum(r => r.empty), gaps: sum(r => r.gaps.length), gap: stats(arm.flatMap(r => r.gaps)),
      noPick: sum(r => r.noPick), dates: sum(r => r.dates), big: sum(r => r.big), booked: sum(r => r.booked),
      windows: sum(r => r.windows), separated: sum(r => r.separated), missed: sum(r => r.missed),
      gate: stats(arm.map(r => r.gate)), profit: stats(arm.map(r => r.profit)), addedAdmissions: stats(arm.map(r => r.extra)),
      deltaGate: stats(diff('gate')), deltaProfit: stats(delta), ahead: delta.filter(x => x > 0).length,
      behind: delta.filter(x => x < 0).length, unchanged: delta.filter(x => !x).length,
    };
  });
}

async function main() {
  if (process.send) {
    const rows = Array.from({ length: 15 }, (_, i) => {
      const start = opening(Number(process.argv[2]) + 4 * i);
      return plans.map(p => play(start, p));
    });
    process.send(rows);
    return;
  }
  const sets = await Promise.all(Array.from({ length: 4 }, (_, i) =>
    new Promise<Row[][]>((resolve, reject) => {
      const job = fork(file, [String(i + 1)]);
      let rows: Row[][] | undefined;
      job.on('message', m => { rows = m as Row[][]; });
      job.on('error', reject);
      job.on('exit', code => code === 0 && rows ? resolve(rows) : reject(Error('worker exit ' + code)));
    })));
  const rows = sets.flat().sort((a, b) => a[0]!.seed - b[0]!.seed);
  console.log(JSON.stringify({ summary: summarize(rows), rows }, null, 2));
}
if (process.argv[1] === file) void main();
