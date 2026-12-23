/**
 * SAMENESS-REPORT, Star Power. pnpm exec tsx packages/cli/src/sameness-harness.ts [before|after|rotate|night|towns] [1-100] [5]
 * `after` is the Star Power walk (step 1); `rotate` is the walk with the rotate loop's rules (I410, step 4);
 * `night` adds the night's rules to that (I411, step 5). `towns` gives the towns tastes as well (I418, step 6), where
 * `--name T-B` has him win over one town, `--plan 1` to `--plan 5` books one of five plans, and `--style feud` a booking style.
 * Append --stories after the year count to print runs with the two largest swings per week.
 * All the decisions are the default hooks'. Neither collecting nor reporting advances a stream.
 */
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  ageAt, boutForecast, isGamble, lossQuality, NIGHT, nightPushes, occasionLift, pacedMatch, type BookerView, createDraftWorld, DEFAULT_HOOKS, draftContracts, generateDraftPool, officeDraft, pairKey, PAYROLL,
  positionWeight, starPowerGain, TASTE_OF, TASTE_PAIRS, nameTown, tasteShare, tick, weeklyReactions, withTvMarket, type FeatureStyle, type Leaning, type SimHooks, type Taste, type TastePair, type WeekSummary, type World,
} from '@payoff/engine';
import { parseSeeds, runIdentity } from './run';

/** before: the old Star Power; after: the walk; rotate: the walk and the rotate loop (I410); night: those and the night's rules (I411); towns: those and the towns' tastes (I418). A boolean is before/after. */
export type Mode = 'before' | 'after' | 'rotate' | 'night' | 'towns';
const rotates = (m: Mode) => m === 'rotate' || m === 'night' || m === 'towns', rolls = (m: Mode) => m === 'night' || m === 'towns';
/**
 * Five plans for the owner's test (I418): each picks a side in all five pairs of tastes, and he leans every card toward
 * it under the same limit as a named town. If one earns most in nearly every world, the towns don't change the game.
 */
export const PLANS: readonly Leaning[] = [
  { style: 1, side: 1, names: 1, story: 1, talk: -1 }, { style: -1, side: -1, names: 1, story: 1, talk: 1 },
  { style: -1, side: 1, names: -1, story: -1, talk: 1 }, { style: 1, side: -1, names: -1, story: -1, talk: -1 },
  { style: 1, side: -1, names: 1, story: -1, talk: 1 },
];
/** How a career is played: one town to win over from the first week, one of the plans (1 to 5), or a booking style. */
export interface Play { readonly name?: string; readonly plan?: number; readonly style?: FeatureStyle }
const modeOf = (m: Mode | boolean): Mode => (m === true ? 'after' : m === false ? 'before' : m);
const SLOTS = ['main', 'semi', 'third', 'fourth', 'fifth', 'opener'] as const;

export function sandbox(seed: number, how: Mode | boolean, c: Constants, play: Play = {}): World {
  const mode = modeOf(how), walk = mode !== 'before';
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const economy = { version: 1 } as const;
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy));
  const w = withTvMarket(createDraftWorld(pool, picks, c, {
    title: true, economy, style: { featureStyle: play.style ?? 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true,
    admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    ...(walk ? { starPowerRules: 'walk-v1' as const } : {}),
    ...(rotates(mode) ? { repeatRules: 'rotate-v1' as const } : {}),
    ...(rolls(mode) ? { nightRules: 'night-v1' as const } : {}),
    ...(mode === 'towns' ? { townRules: 'tastes-v1' as const } : {}),
  }));
  return play.name ? nameTown(w, play.name) : w;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => sum(xs) / xs.length;
function median(xs: number[]) {
  xs.sort((a, b) => a - b);
  return (xs[Math.floor(xs.length / 2)]! + xs[Math.floor((xs.length - 1) / 2)]!) / 2;
}
function cov(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y);
  return mean(x.map((v, i) => (v - mx) * (y[i]! - my)));
}
function ranks(x: number[]) {
  return x.map(v => 1 + sum(x.map(w => w > v ? 1 : w === v ? 0.5 : 0)) - 0.5);
}
const ladder = (w: World) => [...w.promotion!.roster].sort((a, b) => w.wrestlers[b]!.starPower - w.wrestlers[a]!.starPower);
const sources = () => ({ gain: 0, expected: 0, random: 0, transfer: 0, bonus: 0, exposure: 0, decay: 0, other: 0 });
type Sources = ReturnType<typeof sources>;
const keys = Object.keys(sources()) as (keyof Sources)[];

interface WonNight { week: number; cardId: string }

function yearStart(w: World) {
  return ladder(w).map((id, index) => ({
    id, start: index + 1, before: w.wrestlers[id]!.starPower, best: index + 1, worst: index + 1,
    wins: Array.from({ length: 3 }, (): WonNight[] => []), breakout: false, strict: false, matches: 0, featured: 0, parts: sources(), lines: [] as string[],
  }));
}
/** The road card keeps its ID across towns. Saturday adds a win only on a separate card.
 * Each array follows one opening top-three rival. A challenger counts once, even after leaving. */
export function repeatedUpsets(rows: readonly { start: number; best: number; end: number; wins: readonly WonNight[][] }[], size: number) {
  const eligible = rows.filter(x => x.start > size / 2).map(x => ({
    best: x.best, end: x.end,
    weeks: Math.max(...x.wins.map(wins => new Set(wins.map(w => `${w.week}/${w.cardId}`)).size)),
    nights: Math.max(...x.wins.map(wins => wins.length)),
  }));
  function count(unit: 'weeks' | 'nights', minimum: number) {
    const group = eligible.filter(x => x[unit] >= minimum);
    return {
      challengers: group.length, rose: group.filter(x => x.end >= 1 && x.end <= 3).length,
      departed: group.filter(x => !x.end).length, slipped: group.filter(x => x.best <= 3 && x.end > 3).length,
    };
  }
  return { threeWeeks: count('weeks', 3), fiveWeeks: count('weeks', 5), fiveNights: count('nights', 5) };
}

function yearEnd(open: ReturnType<typeof yearStart>, w: World) {
  const close = ladder(w);
  const rows = open.map(x => ({
    ...x, end: close.indexOf(x.id) + 1, after: w.wrestlers[x.id]!.starPower, name: w.wrestlers[x.id]!.ringName ?? w.wrestlers[x.id]!.name,
  }));
  const both = rows.filter(x => x.end).map(({ wins: _wins, ...row }) => row);
  const start = ranks(both.map(x => x.before)), end = ranks(both.map(x => x.after));
  // Ranks are nonlinear. Charge each group its marginal change averaged over every order of adding
  // the four groups (exact Shapley values). The contributions sum to the observed rank change.
  const grouped = both.map(({ parts: p }) => [p.gain + p.expected, p.random, p.transfer, p.decay + p.exposure + p.bonus + p.other]);
  const ladders = Array.from({ length: 16 }, (_, mask) => ranks(both.map((x, i) =>
    x.before + sum(grouped[i]!.filter((_, j) => mask & (1 << j))))));
  const movement = both.map((_, i) => {
    const parts = grouped[i]!.map((_, j) => {
      const bit = 1 << j;
      let contribution = 0;
      for (let mask = 0; mask < 16; mask++) if (!(mask & bit)) {
        const weight = mask === 0 || mask + bit === 15 ? 1 / 4 : 1 / 12;
        contribution += weight * (ladders[mask + bit]![i]! - ladders[mask]![i]!);
      }
      return contribution;
    });
    const change = end[i]! - start[i]!;
    assert(Math.abs(sum(parts) - change) < 1e-7);
    return { change, parts };
  });
  const rho = cov(start, end) / Math.sqrt(cov(start, start) * cov(end, end));
  // A wrestler must open in the bottom half to be at risk of a breakout. Include departures
  // in the denominator and count a breakout already made before someone left.
  const eligible = rows.filter(x => x.start > open.length / 2);
  const featured = eligible.filter(x => x.matches > 0 && 2 * x.featured >= x.matches);
  const fades = rows.filter(x => x.start <= 3 && x.end > close.length / 3);
  return {
    ...repeatedUpsets(rows, open.length), year: w.week / 52, size: close.length, movement, rho, held: close[0] === open[0]!.id, breakouts: eligible.filter(x => x.breakout).length,
    fades: fades.length, strict: rows.filter(x => x.strict).length, eligible: eligible.length, featured: featured.length,
    topBreaks: featured.filter(x => x.breakout).length, both,
  };
}

interface Feud {
  start: number; veteran: string; kid: string; before: number; kidBefore: number; goodLosses: number; lines: string[];
}
export function measureSeed(seed: number, how: Mode | boolean, c: Constants, years = 5, play: Play = {}) {
  const mode = modeOf(how), walk = mode !== 'before';
  let w = sandbox(seed, mode, c, play);
  assert.equal(w.starPowerRules, walk ? 'walk-v1' : undefined);
  assert.equal(w.repeatRules, rotates(mode) ? 'rotate-v1' : undefined);
  assert.equal(w.nightRules, rolls(mode) ? 'night-v1' : undefined);
  assert.equal(w.townRules, mode === 'towns' ? 'tastes-v1' : undefined);
  const towns = townTotals(w, play);
  // The rotate loop's measures (I410), as the step 4 study took them: a loop bout repeats when its pair was on last week's
  // loop card; a main event's run is the weeks in a row one pair holds it; a feud's weeks count from its start to its end.
  const rot = {
    bouts: Object.fromEntries(SLOTS.map((k) => [k, 0])) as Record<string, number>,
    repeats: Object.fromEntries(SLOTS.map((k) => [k, 0])) as Record<string, number>,
    runs: [] as number[], meetWeeks: [] as number[], promoWeeks: [] as number[], blowoffHeat: [] as number[],
    stars: 0, starBouts: 0,
  };
  let lastLoop = new Set<string>(), lastMain: string | null = null, run = 0;
  const feudWeeks = new Map<string, { meet: number; promo: number }>();
  const totals = {
    seed, weeks: 0, matches: 0, years: [] as ReturnType<typeof yearEnd>[], power: 0, wrestlerWeeks: 0,
    shows: 0, attendance: 0, gate: 0, titles: 0, departures: 0, pulls: 0, changes: 0,
    feuds: 0, veterans: 0, fell: 0, good: 0, held: 0, hot: 0, cold: 0, luck: 0, swings: 0, lines: 0, luckyLines: 0,
  };
  const open = new Map<string, Feud>();
  const veteranStories: string[] = [];
  const losses: [string, string][] = [];
  let view: BookerView;
  let year: ReturnType<typeof yearStart> = [];
  // Recover the bonus from the very same frozen heat and performance, with the night's actual attendance.
  const wins: { id: string; day: string; unit: number }[] = [];
  const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards(x) {
    view = x.view;
    return DEFAULT_HOOKS.bookCards(x);
  }, resolveMatch(ctx) {
    const out = DEFAULT_HOOKS.resolveMatch(ctx);
    const id = out.winnerId;
    if (id) {
      const { match, cardKind: kind, position: label, matchCount, shares, frozen } = ctx;
      const ev = frozen.eventBudget;
      const occasion = kind === 'tentpole' && ev?.year === frozen.calendar.year ? occasionLift(ev.production / 100, c) : 1;
      const forecast = boutForecast(view, { kind, wrestlers: match.wrestlers, label, matchCount, shares,
        minutes: match.minutes, productionDial: frozen.dials.production, occasion, paced: pacedMatch(match, frozen.finishes) }, c);
      const surprise = forecast && out.starsRaw !== null ? out.starsRaw - forecast.stars.mid : 0;
      const loser = match.wrestlers.find(x => x !== id)!;
      if (lossQuality({ winnerPerf: out.perf![id]!, loserPerf: out.perf![loser]!, minutes: out.minutes, surprise }, c) === 'good') losses.push([loser, id]);
      const heat = ctx.frozen.relationships.get(pairKey(...ctx.match.wrestlers))?.heat ?? 1;
      wins.push({ id, day: ctx.night.day, unit: starPowerGain(out.perf![id]!, 1000, positionWeight(ctx.position, c), heat) });
    }
    return out;
  } };
  // The night's measures (I411). Each bout is forecast as the tick's crowd week does, and nothing the week does changes.
  const night = nightTotals();
  let bouts: Bout[] = [];
  const plan = play.plan === undefined ? undefined : PLANS[play.plan - 1]!;
  const watch: SimHooks = { ...DEFAULT_HOOKS, bookCards(x) {
    view = plan ? { ...x.view, leaning: { toward: plan, cards: 'both' } } : x.view;
    const cards = DEFAULT_HOOKS.bookCards({ ...x, view });
    if (cards.lean) { towns.leanings++; if (cards.lean.k > 0) towns.leaned++; if (cards.lean.short) towns.short++; }
    return cards;
  }, resolveMatch(ctx) {
    const out = DEFAULT_HOOKS.resolveMatch(ctx);
    const { match, cardKind: kind, position: label, matchCount, shares, frozen } = ctx, ev = frozen.eventBudget;
    const occasion = kind === 'tentpole' && ev?.year === frozen.calendar.year ? occasionLift(ev.production / 100, c) : 1;
    const f = boutForecast(view, { kind, wrestlers: match.wrestlers, label, matchCount, shares, minutes: match.minutes,
      productionDial: frozen.dials.production, occasion, paced: pacedMatch(match, frozen.finishes), blowoff: match.blowoff === true, bout: match }, c);
    const push = ctx.roll ? nightPushes(ctx.roll) : null;
    bouts.push({
      id: match.id, loop: kind === 'loop', main: label === 'main', gamble: isGamble(match.stip), booked: match.minutes, ran: out.minutes, stars: out.starsRaw!,
      moved: out.night?.stars ?? null, push: push && push.house + push.after, forecast: f && out.finish !== 'no_contest' ? f.stars : null,
    });
    return out;
  } };
  while (w.status === 'running' && w.week < years * 52) {
    bouts = [];
    if (w.week % 52 === 0) year = yearStart(w);
    wins.length = losses.length = 0;
    const { world: next, events, summary } = tick(w, { constants: c, hooks: rotates(mode) ? watch : walk ? DEFAULT_HOOKS : hooks });
    if (bouts.length) countNights(night, bouts);
    countTowns(towns, next, summary);
    const before = ladder(w), after = ladder(next);
    totals.weeks++;
    totals.changes += Number(before[0] !== after[0]);
    for (const night of summary.nights) {
      totals.attendance += night.attendance;
      totals.gate += night.gate / 100;
      totals.shows++;
    }
    for (const id of before) {
      totals.wrestlerWeeks++;
      totals.power += w.wrestlers[id]!.starPower;
      if (!summary.folded && after.includes(id) && (next.wrestlers[id]!.weeksShort ?? 0) > PAYROLL[1].UNDERPAY_GRACE) totals.pulls++;
    }
    const bonus: Record<string, number> = {};
    for (const win of wins) {
      const attendance = summary.nights.find(n => n.day === win.day)!.attendance;
      bonus[win.id] = (bonus[win.id] ?? 0) + win.unit * attendance / 1000 * c.WIN_BONUS;
    }
    const highlights = weeklyReactions(summary.reactions ?? []);
    totals.lines += highlights.length;
    totals.luckyLines += highlights.filter(r => r.swing!.reason === 'luck').length;
    for (const r of summary.reactions ?? []) {
      if (r.tail === 'hot') totals.hot++;
      if (r.tail === 'cold') totals.cold++;
      if (r.goodLoss) losses.push([r.id, r.opponent]);
      if (r.swing) {
        totals.swings++;
        if (r.swing.reason === 'luck') totals.luck++;
      }
      const x = year.find(row => row.id === r.id);
      if (!x) continue;
      if (r.swing && highlights.includes(r)) x.lines.push(`W${next.week} ${r.day} ${r.swing.line}`);
      // Include the random part of the bonus too. Only the winner's performance earns it.
      const b = r.won ? c.WIN_BONUS : 0;
      bonus[r.id] = (bonus[r.id] ?? 0) + b * r.gain;
      x.parts.gain += r.base;
      x.parts.expected += r.expected - r.base;
      x.parts.random += r.gain + r.lump - r.expected + b * (r.gain - r.expectedGain);
      x.parts.bonus += b * r.expectedGain;
    }
    for (const x of year) {
      const rank = after.indexOf(x.id) + 1;
      if (!rank) continue;
      x.best = Math.min(x.best, rank);
      x.worst = Math.max(x.worst, rank);
      if (rank <= 3 && x.start > year.length / 2) x.breakout = true;
      if (x.start <= 3 && rank > after.length / 2) x.strict = true;
      const d = summary.starPower[x.id], p = x.parts;
      const b = bonus[x.id] ?? 0;
      if (!walk) { p.gain += d?.gain ?? 0; p.bonus += b; }
      p.transfer += (d?.transfer ?? 0) - b;
      p.exposure += d?.exposure ?? 0;
      const post = d?.after ?? w.wrestlers[x.id]!.starPower;
      const decay = summary.folded ? 0 : -post * (walk ? c.WALK_DECAY : 0.005);
      p.decay += decay;
      p.other += next.wrestlers[x.id]!.starPower - post - decay;
    }
    for (const e of events) {
      if (e.type === 'title_change') totals.titles++;
      if (e.type === 'departure') totals.departures++;
      if (e.type === 'match_result') {
        totals.matches++;
        for (const id of e.participants) {
          const x = year.find(row => row.id === id);
          if (!x) continue;
          if (e.payload.winnerId === id) {
            const other = e.participants.find(y => y !== id);
            const rank = year.findIndex(y => y.id === other);
            if (rank >= 0 && rank < 3) {
              const cardId = e.payload.cardId;
              assert(typeof cardId === 'string');
              x.wins[rank]!.push({ week: next.week, cardId });
            }
          }
          x.matches++;
          if (e.payload.position === 'main' || e.payload.position === 'semi') x.featured++;
        }
      }
      if (e.type === 'program_start') {
        const [a, b] = e.participants as readonly [string, string];
        const power = (id: string) => w.wrestlers[id]?.starPower ?? summary.starPower[id]?.before ?? 0;
        const [veteran, kid] = power(a) >= power(b) ? [a, b] : [b, a];
        const age = (id: string) => ageAt(next.characters[id]!, next.week);
        if (power(veteran) >= 1.5 * power(kid) && age(veteran) >= age(kid) + 5) {
          open.set(pairKey(a, b), { veteran, kid, start: next.week, before: power(veteran), kidBefore: power(kid), goodLosses: 0, lines: [] });
        }
      }
    }
    for (const [loser, winner] of losses) {
      const f = open.get(pairKey(loser, winner));
      if (f?.veteran === loser) f.goodLosses++;
    }
    for (const r of highlights) if (r.swing) {
      open.get(pairKey(r.id, r.opponent))?.lines.push(`W${next.week} ${r.day} ${r.swing.line}`);
    }
    for (const e of events) if (e.type === 'blowoff' || e.type === 'program_end') {
      totals.feuds++;
      const key = String(e.payload.key);
      const f = open.get(key);
      if (!f) continue;
      open.delete(key);
      totals.veterans++;
      const power = next.wrestlers[f.veteran]!.starPower;
      if (power < f.before) totals.fell++;
      if (f.goodLosses) {
        totals.good++;
        if (Math.abs(power - f.before) <= f.before * 0.1) {
          totals.held++;
          const kid = next.wrestlers[f.kid]!, v = next.wrestlers[f.veteran]!;
          if (power >= f.before && kid.starPower > f.kidBefore && f.lines.length) {
            veteranStories.push(`W${f.start}–${next.week}: ${v.ringName ?? v.name} ${f.before.toFixed(1)} to ${power.toFixed(1)}, ${f.goodLosses} good losses to ${kid.ringName ?? kid.name} ${f.kidBefore.toFixed(1)} to ${kid.starPower.toFixed(1)}. ${f.lines.join(' ')}`);
          }
        }
      }
    }
    // The rotate loop's measures (I410).
    const played = new Map<string, { key: string; position: string; stars: number }>();
    for (const e of events) if (e.type === 'match_result' && e.payload.cardKind === 'loop') {
      played.set(String(e.payload.matchId), { key: pairKey(e.participants[0]!, e.participants[1]!), position: String(e.payload.position), stars: Number(e.payload.starsRaw) });
    }
    for (const x of played.values()) if (Number.isFinite(x.stars)) { rot.stars += x.stars; rot.starBouts++; }
    for (const { key, position } of played.values()) if (position in rot.bouts) {
      rot.bouts[position]!++;
      if (lastLoop.has(key)) rot.repeats[position]!++;
    }
    const main = [...played.values()].find((x) => x.position === 'main')?.key ?? null;
    if (main !== null && main === lastMain) run++;
    else { if (run) rot.runs.push(run); run = main === null ? 0 : 1; }
    lastMain = main;
    lastLoop = new Set([...played.values()].map((x) => x.key));
    const promoted = new Set((summary.cards.loop.segments ?? []).filter((x) => x.targetId !== undefined).map((x) => pairKey(x.wrestlerId, x.targetId!)));
    for (const e of events) if (e.type === 'program_start') feudWeeks.set(String(e.payload.key), { meet: 0, promo: 0 });
    for (const [key, f] of feudWeeks) {
      if (lastLoop.has(key)) f.meet++;
      else if (promoted.has(key)) f.promo++;
    }
    for (const e of events) {
      if (e.type === 'blowoff') rot.blowoffHeat.push(Number(e.payload.exponentBefore));
      if (e.type !== 'blowoff' && e.type !== 'program_end') continue;
      const f = feudWeeks.get(String(e.payload.key));
      if (!f) continue;
      feudWeeks.delete(String(e.payload.key));
      rot.meetWeeks.push(f.meet);
      rot.promoWeeks.push(f.promo);
    }
    w = next;
    if (w.week % 52 === 0 && w.status === 'running') totals.years.push(yearEnd(year, w));
  }
  if (run) rot.runs.push(run);
  return { ...totals, veteranStories, rot, night, towns, cash: w.promotion!.cash / 100, folded: w.status === 'folded' };
}

/** The towns' week (I418): where each stands, what its nights gave, and the gate on the road and on Saturdays. */
const townTotals = (w: World, play: Play) => ({
  seed: w.identity.seed, rules: w.townRules !== undefined, play, tastes: Object.fromEntries(w.towns.map((t) => [t.id, t.taste ?? null])),
  /** Each town's popularity at the start and after every week. */
  popularity: Object.fromEntries(w.towns.map((t) => [t.id, [t.popularity]])) as Record<string, number[]>,
  road: 0, saturday: 0, leanings: 0, leaned: 0, short: 0,
  score: { loop: emptyScore(), big: emptyScore() }, share: { loop: emptyShare(), big: emptyShare() }, nights: { loop: 0, big: 0 }, points: { loop: 0, big: 0 },
});
type Towns = ReturnType<typeof townTotals>;
const TASTES = Object.keys(TASTE_OF) as Taste[];
function emptyScore() { return Object.fromEntries(TASTE_PAIRS.map((p) => [p, 0])) as Record<TastePair, number>; }
function emptyShare() { return Object.fromEntries((Object.keys(TASTE_OF) as Taste[]).map((t) => [t, 0])) as Record<Taste, number>; }
function countTowns(t: Towns, next: World, summary: WeekSummary) {
  for (const town of next.towns) t.popularity[town.id]?.push(town.popularity);
  for (const n of summary.nights) t[n.day === 'Sat' ? 'saturday' : 'road'] += n.gate / 100;
  for (const x of summary.towns) if (x.taste) {
    const kind = x.taste.show;
    t.nights[kind]++;
    t.points[kind] += x.taste.points;
    for (const p of TASTE_PAIRS) t.score[kind][p] += x.taste.score[p];
    for (const k of TASTES) t.share[kind][k] += tasteShare(k, x.taste.score, kind);
  }
}

/** Popularity a named town has to reach to count as won over a good way. */
const WARM = 60;
/** The towns' measures (I418) across the runs. A career that folds counts for as far as it got. */
export function townMeasures(runs: readonly Pick<Run, 'towns'>[]) {
  const at = (r: Pick<Run, 'towns'>, id: string, year: number) => r.towns.popularity[id]?.[year * 52];
  const years = [1, 2, 3, 4, 5].filter((y) => runs.some((r) => Object.values(r.towns.popularity)[0]!.length > y * 52));
  const best = (r: Pick<Run, 'towns'>, year: number) => Object.keys(r.towns.popularity).sort((a, b) => at(r, b, year)! - at(r, a, year)! || (a < b ? -1 : 1))[0];
  const whole = runs.filter((r) => years.every((y) => at(r, 'T-A', y) !== undefined)), last = years.at(-1) ?? 0;
  const all = runs.flatMap((r) => Object.values(r.towns.popularity)), settledAt = Math.min(2, last) * 52;
  const settled = all.flatMap((xs) => (xs[settledAt] === undefined ? [] : [xs[settledAt]!]));
  const waits = (rs: readonly Pick<Run, 'towns'>[]) => rs.map((r) => { const k = r.towns.popularity[r.towns.play.name!]!.findIndex((x) => x >= WARM); return k < 0 ? null : k; });
  const named: Record<string, { byYear: number[]; weeks: number | null; reached: number }> = {};
  /** By what the named town loves. `waits`: each town's weeks to 60, null if it never got there, to pool several runs. */
  const loves: Record<string, { towns: number; weeks: number | null; reached: number; after: number; waits: (number | null)[] }> = {};
  const reach = (rs: readonly Pick<Run, 'towns'>[]) => {
    const weeks = waits(rs);
    return { weeks: median(weeks.map((x) => x ?? Infinity)), reached: weeks.filter((x) => x !== null).length / rs.length };
  };
  const after = (rs: readonly Pick<Run, 'towns'>[], y: number) => { const xs = rs.flatMap((r) => at(r, r.towns.play.name!, y) ?? []); return xs.length ? mean(xs) : NaN; };
  const over = runs.filter((r) => r.towns.play.name);
  for (const id of [...new Set(over.map((r) => r.towns.play.name!))].sort()) { const rs = over.filter((r) => r.towns.play.name === id); named[id] = { byYear: years.map((y) => after(rs, y)), ...reach(rs) }; }
  for (const t of TASTES) { const rs = over.filter((r) => r.towns.tastes[r.towns.play.name!]?.love === t); if (rs.length) loves[t] = { towns: rs.length, ...reach(rs), after: after(rs, Math.min(2, last)), waits: waits(rs) }; }
  const nights = (k: 'loop' | 'big') => Math.max(1, sum(runs.map((r) => r.towns.nights[k])));
  const per = <K extends string>(of: 'score' | 'share', k: 'loop' | 'big', keysOf: readonly K[]) =>
    Object.fromEntries(keysOf.map((x) => [x, sum(runs.map((r) => (r.towns[of][k] as Record<string, number>)[x]!)) / nights(k)])) as Record<K, number>;
  const weeks = Math.max(1, sum(runs.map((r) => r.towns.popularity['T-A']!.length - 1)));
  return {
    popularity: Object.fromEntries(Object.keys(runs[0]!.towns.popularity).map((id) => [id, mean(runs.flatMap((r) => at(r, id, last) ?? r.towns.popularity[id]!.at(-1)!))])) as Record<string, number>,
    settled: settled.length ? settled.filter((x) => x >= 43 && x <= 57).length / settled.length : 0,
    kept: last > 1 && whole.length ? whole.filter((r) => best(r, 1) === best(r, last)).length / whole.length : null,
    named, loves, road: sum(runs.map((r) => r.towns.road)) / weeks, saturday: sum(runs.map((r) => r.towns.saturday)) / weeks,
    /** What each world took at the gate over the whole run, in dollars, to count which plan wins where. */
    takings: Object.fromEntries(runs.map((r) => [r.towns.seed, Math.round(r.towns.road + r.towns.saturday)])) as Record<string, number>,
    leaned: sum(runs.map((r) => r.towns.leaned)) / Math.max(1, sum(runs.map((r) => r.towns.leanings))), short: sum(runs.map((r) => r.towns.short)) / Math.max(1, sum(runs.map((r) => r.towns.leanings))),
    score: { loop: per('score', 'loop', TASTE_PAIRS), big: per('score', 'big', TASTE_PAIRS) }, usual: { loop: per('share', 'loop', TASTES), big: per('share', 'big', TASTES) },
    points: { loop: sum(runs.map((r) => r.towns.points.loop)) / nights('loop'), big: sum(runs.map((r) => r.towns.points.big)) / nights('big') },
  };
}

/** One performance of a bout, as booked, as it ran and as the booker forecast it. */
interface Bout {
  id: string; loop: boolean; main: boolean; gamble: boolean; booked: number; ran: number; stars: number;
  /** The night's own part in stars, and the push on its roll. Null when nothing rolled. */
  moved: number | null; push: number | null;
  /** Null for a broken finish, which no forecast covers. */
  forecast: { low: number; mid: number; high: number } | null;
}
const nightTotals = () => ({
  bouts: 0, within3: 0, sixOff: 0, gaps: 0, gapMatches: 0, mains: {} as Record<number, number>, moved: 0, up: 0, down: 0, full: 0,
  gambles: 0, gambleHalf: 0, plains: 0, plainHalf: 0, push: 0, pushes: 0, stars: 0, loops: 0, loopStars: 0, forecasts: 0, covered: 0,
  /** Each week's average result over the forecast's centre. */
  luck: [] as number[],
});
function countNights(t: ReturnType<typeof nightTotals>, bouts: readonly Bout[]) {
  const towns = new Map<string, number[]>();
  for (const b of bouts) {
    const off = Math.abs(b.ran - b.booked), half = b.moved !== null && Math.abs(b.moved) >= NIGHT.SURPRISE_STARS;
    t.bouts++;
    t.stars += b.stars;
    if (b.loop) { t.loops++; t.loopStars += b.stars; }
    if (off <= 3) t.within3++;
    if (off >= NIGHT.SURPRISE_MINUTES) t.sixOff++;
    if (b.loop) towns.set(b.id, [...(towns.get(b.id) ?? []), b.ran]);
    if (b.loop && b.main) t.mains[b.ran] = (t.mains[b.ran] ?? 0) + 1;
    if (b.push !== null) { t.push += b.push; t.pushes++; }
    if (b.moved !== null) {
      t.moved++;
      if (half && b.moved > 0) t.up++;
      if (half && b.moved < 0) t.down++;
      if (Math.abs(b.moved) >= 1) t.full++;
      if (b.gamble) { t.gambles++; if (half) t.gambleHalf++; } else { t.plains++; if (half) t.plainHalf++; }
    }
    if (b.forecast) { t.forecasts++; if (b.stars >= b.forecast.low && b.stars <= b.forecast.high) t.covered++; }
  }
  for (const ran of towns.values()) if (ran.length > 1) { t.gaps += Math.max(...ran) - Math.min(...ran); t.gapMatches++; }
  const over = bouts.flatMap((b) => (b.forecast ? [b.stars - b.forecast.mid] : []));
  if (over.length) t.luck.push(mean(over));
}
/** How much better one week's card is booked than the next's, in stars a match, for `betterWeek`. */
const BETTER_CARD = 0.25;
/** The night's measures (I411) across the runs. `betterWeek`: how often a card booked a quarter star a match better comes out ahead. */
function nightMeasures(runs: Run[]) {
  const all = (k: Exclude<keyof ReturnType<typeof nightTotals>, 'mains' | 'luck'>) => sum(runs.map((r) => r.night[k]));
  const share = (k: Parameters<typeof all>[0], of: Parameters<typeof all>[0]) => (all(of) ? all(k) / all(of) : null);
  const mains: Record<number, number> = {};
  for (const r of runs) for (const [m, n] of Object.entries(r.night.mains)) mains[Number(m)] = (mains[Number(m)] ?? 0) + n;
  const mainAll = sum(Object.values(mains));
  const pairs = runs.flatMap((r) => r.night.luck.slice(1).map((x, i) => r.night.luck[i]! + BETTER_CARD > x));
  return {
    within3: share('within3', 'bouts') ?? 0, sixOff: share('sixOff', 'bouts') ?? 0, townGap: share('gaps', 'gapMatches') ?? 0,
    mainLengths: Object.fromEntries(Object.entries(mains).map(([m, n]) => [m, n / mainAll])),
    up: share('up', 'moved'), down: share('down', 'moved'), full: share('full', 'moved'),
    gamble: share('gambleHalf', 'gambles'), plain: share('plainHalf', 'plains'), pushMean: share('push', 'pushes'),
    stars: share('stars', 'bouts') ?? 0, loopStars: share('loopStars', 'loops') ?? 0, covered: share('covered', 'forecasts') ?? 0,
    betterWeek: pairs.length ? pairs.filter(Boolean).length / pairs.length : 0,
  };
}

type Run = ReturnType<typeof measureSeed>;
export function report(runs: Run[]) {
  const years = runs.flatMap(r => r.years);
  const rows = years.flatMap(y => y.both);
  const moves = years.flatMap(y => y.movement);
  const ranksChanged = moves.map(m => m.change);
  const rankSources = Object.fromEntries(['work', 'random', 'transfer', 'other'].map((k, j) =>
    [k, cov(moves.map(m => m.parts[j]!), ranksChanged) / cov(ranksChanged, ranksChanged)]));
  const delta = rows.map(x => x.after - x.before);
  rows.forEach((x, i) => assert(Math.abs(sum(Object.values(x.parts)) - delta[i]!) < 1e-7));
  const share = (s: keyof Sources) => cov(rows.map(x => x.parts[s]), delta) / cov(delta, delta);
  const total = (k: keyof Run) => sum(runs.map(r => Number(r[k])));
  const annual = (k: keyof typeof years[number]) => sum(years.map(y => Number(y[k])));
  function repeatTotals(key: 'threeWeeks' | 'fiveWeeks' | 'fiveNights') {
    const count = (field: keyof typeof years[number][typeof key]) => sum(years.map(y => y[key][field]));
    const challengers = count('challengers'), rose = count('rose');
    return { challengers, rose, riseRate: challengers ? rose / challengers : null, departed: count('departed'), slipped: count('slipped') };
  }
  const top = annual('topBreaks') / annual('featured');
  const rest = (annual('breakouts') - annual('topBreaks')) / (annual('eligible') - annual('featured'));
  return {
    seeds: runs.length, weeks: total('weeks'), matches: total('matches'), years: years.length, wrestlers: rows.length,
    breaks: annual('breakouts') / years.length, fades: annual('fades') / years.length, strict: annual('strict') / years.length,
    threeWeeks: repeatTotals('threeWeeks'), fiveWeeks: repeatTotals('fiveWeeks'), fiveNights: repeatTotals('fiveNights'),
    held: annual('held') / years.length, rho: annual('rho') / years.length, changes: total('changes') * 52 / total('weeks'),
    rankSources, delta: mean(delta), sources: Object.fromEntries(keys.map(k => [k, share(k)])),
    featured: annual('featured'), eligible: annual('eligible'), topBreaks: annual('topBreaks'),
    top, rest, ratio: top / rest, feuds: total('feuds'), veterans: total('veterans'), fell: total('fell') / total('veterans'),
    good: total('good'), veteranHeld: total('held') / total('good'),
    hot: total('hot') / (2 * total('matches')), cold: total('cold') / (2 * total('matches')), luck: total('luck') / total('swings'),
    swings: total('swings'), lines: total('lines'), shownLuck: total('luckyLines') / total('lines'),
    power: total('power') / total('wrestlerWeeks'), attendance: total('attendance') / total('shows'), gate: total('gate') / total('shows'),
    cash: median(runs.map(r => r.cash)), folds: total('folded'), titles: total('titles') * 52 / total('weeks'),
    departures: total('departures') * 52 / total('weeks'), pulls: total('pulls') / total('wrestlerWeeks'),
    ...rotateMeasures(runs), night: nightMeasures(runs), ...(runs.some((r) => r.towns.rules) ? { towns: townMeasures(runs) } : {}),
  };
}

/** The rotate loop's measures (I410) across the runs: repeat share in all and by slot, main-event runs, feud weeks, heat, loop stars. */
function rotateMeasures(runs: Run[]) {
  const bouts = (k: string) => sum(runs.map((r) => r.rot.bouts[k]!)), repeats = (k: string) => sum(runs.map((r) => r.rot.repeats[k]!));
  const all = sum(SLOTS.map(repeats)) / sum(SLOTS.map(bouts));
  const runsAll = runs.flatMap((r) => r.rot.runs);
  const per = (xs: number[]) => (xs.length ? mean(xs) : 0);
  return {
    repeatShare: { all, bySlot: Object.fromEntries(SLOTS.map((k) => [k, bouts(k) ? repeats(k) / bouts(k) : 0])) },
    mainRunMedian: runsAll.length ? median([...runsAll]) : 0, mainRunMean: per(runsAll),
    feudMeetWeeks: per(runs.flatMap((r) => r.rot.meetWeeks)), feudPromoWeeks: per(runs.flatMap((r) => r.rot.promoWeeks)),
    blowoffHeat: per(runs.flatMap((r) => r.rot.blowoffHeat)),
    // The amendment's balance (owner: "Balance cost and lift"): the average weeknight bout, in raw stars.
    loopStars: sum(runs.map((r) => r.rot.stars)) / Math.max(1, sum(runs.map((r) => r.rot.starBouts))),
  };
}

async function main() {
  const [mode = 'before', range = '1-100', length = '5'] = process.argv.slice(2);
  assert(mode === 'before' || mode === 'after' || mode === 'rotate' || mode === 'night' || mode === 'towns');
  const option = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? undefined : process.argv[i + 1]; };
  const name = option('name'), plan = option('plan'), style = option('style');
  assert(plan === undefined || PLANS[Number(plan) - 1], 'Expected --plan 1 to 5');
  assert(style === undefined || style === 'ring' || style === 'feud' || style === 'attraction' || style === 'balanced', 'Expected --style ring, feud, attraction or balanced');
  const play: Play = { ...(name ? { name } : {}), ...(plan ? { plan: Number(plan) } : {}), ...(style ? { style } : {}) };
  const seeds = parseSeeds(range);
  assert(seeds.length && Number.isInteger(Number(length)) && Number(length) > 0, 'Expected a seed range and a positive year count');
  if (process.send) {
    const c = loadPinnedConstants();
    process.send(seeds.map(seed => measureSeed(seed, mode, c, Number(length), play)));
    return;
  }
  const groups = Array.from({ length: Math.min(4, seeds.length) }, (_, i) => seeds.filter((_, j) => j % 4 === i));
  const runs = (await Promise.all(groups.map(group => new Promise<Run[]>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), [mode, group.join(','), length, ...process.argv.slice(5)]);
    let result: Run[] | undefined;
    child.on('message', data => { result = data as Run[]; });
    child.on('error', reject);
    child.on('exit', code => {
      if (code === 0 && result) resolve(result);
      else reject(new Error(`Worker exited without results (status ${code})`));
    });
  })))).flat().sort((a, b) => a.seed - b.seed);
  console.log(JSON.stringify(report(runs), null, 2));
  if (process.argv.includes('--stories')) for (const run of runs) {
    for (const y of run.years) for (const x of y.both) {
      if (x.breakout || (x.start <= 3 && x.end > y.size / 3)) {
        console.log(run.seed, y.year, x.name, x.start, x.end, x.before.toFixed(1), x.after.toFixed(1), `(best #${x.best}, worst #${x.worst})`, x.lines.join(' '));
      }
    }
    for (const story of run.veteranStories) console.log(run.seed, 'veteran', story);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
