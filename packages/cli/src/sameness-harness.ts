/**
 * SAMENESS-REPORT, Star Power. pnpm exec tsx packages/cli/src/sameness-harness.ts [before|after|feud-pay] [1-100] [5]
 * feud-pay is the Version 273 world (after) with the feud pay on (I410).
 * Append --stories after the year count to print runs with the two largest swings per week.
 * All the decisions are the default hooks'. Neither collecting nor reporting advances a stream.
 */
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  ageAt, boutForecast, FEUD_PAY_DECAY, lossQuality, occasionLift, pacedMatch, type BookerView, createDraftWorld, DEFAULT_HOOKS, draftContracts, generateDraftPool, officeDraft, pairKey, PAYROLL,
  positionWeight, starPowerGain, tick, weeklyReactions, withTvMarket, type SimHooks, type World,
} from '@payoff/engine';
import { parseSeeds, runIdentity } from './run';

/** before: the old Star Power; after: the Version 273 walk; feud-pay: the walk with the feud pay (I410). */
export type Mode = 'before' | 'after' | 'feud-pay';
const modeOf = (m: boolean | Mode): Mode => (m === true ? 'after' : m === false ? 'before' : m);
export function sandbox(seed: number, how: boolean | Mode, c: Constants): World {
  const mode = modeOf(how), walk = mode !== 'before';
  const pool = generateDraftPool(runIdentity(seed, c), c);
  const economy = { version: 1 } as const;
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy));
  return withTvMarket(createDraftWorld(pool, picks, c, {
    title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true,
    admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    ...(walk ? { starPowerRules: 'walk-v1' as const } : {}),
    ...(mode === 'feud-pay' ? { feudPay: 1 as const } : {}),
  }));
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
// feud: the feud pay's weekly takes and blowoff shares (I410), counted with the work.
const sources = () => ({ gain: 0, expected: 0, random: 0, transfer: 0, bonus: 0, exposure: 0, decay: 0, other: 0, feud: 0 });
type Sources = ReturnType<typeof sources>;
const keys = Object.keys(sources()) as (keyof Sources)[];

/** feud: the pair had a feud running that week (I410). */
interface WonNight { week: number; cardId: string; feud?: boolean }

function yearStart(w: World) {
  return ladder(w).map((id, index) => ({
    id, start: index + 1, before: w.wrestlers[id]!.starPower, best: index + 1, worst: index + 1,
    wins: Array.from({ length: 3 }, (): WonNight[] => []), breakout: false, strict: false, matches: 0, featured: 0, parts: sources(), lines: [] as string[],
  }));
}
/** The road card keeps its ID across towns. Saturday adds a win only on a separate card.
 * Each array follows one opening top-three rival. A challenger counts once, even after leaving.
 * feudWeeks counts only the weeks won while the pair had a feud running (I410). */
export function repeatedUpsets(rows: readonly { start: number; best: number; end: number; wins: readonly WonNight[][] }[], size: number) {
  const eligible = rows.filter(x => x.start > size / 2).map(x => ({
    best: x.best, end: x.end,
    weeks: Math.max(...x.wins.map(wins => new Set(wins.map(w => `${w.week}/${w.cardId}`)).size)),
    nights: Math.max(...x.wins.map(wins => wins.length)),
    feudWeeks: Math.max(...x.wins.map(wins => new Set(wins.filter(w => w.feud).map(w => `${w.week}/${w.cardId}`)).size)),
  }));
  function count(unit: 'weeks' | 'nights' | 'feudWeeks', minimum: number) {
    const group = eligible.filter(x => x[unit] >= minimum);
    return {
      challengers: group.length, rose: group.filter(x => x.end >= 1 && x.end <= 3).length,
      departed: group.filter(x => !x.end).length, slipped: group.filter(x => x.best <= 3 && x.end > 3).length,
    };
  }
  return { threeWeeks: count('weeks', 3), fiveWeeks: count('weeks', 5), fiveNights: count('nights', 5), feudWeeks: count('feudWeeks', 3) };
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
  const grouped = both.map(({ parts: p }) => [p.gain + p.expected + p.feud, p.random, p.transfer, p.decay + p.exposure + p.bonus + p.other]);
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
export function measureSeed(seed: number, how: boolean | Mode, c: Constants, years = 5) {
  const mode = modeOf(how), walk = mode !== 'before';
  let w = sandbox(seed, mode, c);
  assert.equal(w.starPowerRules, walk ? 'walk-v1' : undefined);
  const totals = {
    seed, weeks: 0, matches: 0, years: [] as ReturnType<typeof yearEnd>[], power: 0, wrestlerWeeks: 0,
    shows: 0, attendance: 0, gate: 0, titles: 0, departures: 0, pulls: 0, changes: 0,
    // tracked: feuds that ended with both sides still on the books; bothUp: of those, both ended above where they started.
    feuds: 0, tracked: 0, bothUp: 0, veterans: 0, fell: 0, good: 0, held: 0, hot: 0, cold: 0, luck: 0, swings: 0, lines: 0, luckyLines: 0,
  };
  const open = new Map<string, Feud>();
  const feudStart = new Map<string, readonly [string, number, string, number]>();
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
  while (w.status === 'running' && w.week < years * 52) {
    if (w.week % 52 === 0) year = yearStart(w);
    wins.length = losses.length = 0;
    const { world: next, events, summary } = tick(w, { constants: c, hooks: walk ? DEFAULT_HOOKS : hooks });
    const before = ladder(w), after = ladder(next);
    const feudsRunning = new Set(w.relationships.filter(r => r.program).map(r => r.key));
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
    const feudPay: Record<string, number> = {};
    for (const e of events) {
      if (e.type === 'feud_pay') for (const [id, n] of Object.entries(e.payload.take as Record<string, number>)) feudPay[id] = (feudPay[id] ?? 0) + n;
      const final = e.type === 'blowoff' ? (e.payload.pay as { final: number; winner: string | null } | undefined) : undefined;
      if (final?.winner) feudPay[final.winner] = (feudPay[final.winner] ?? 0) + final.final;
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
      p.feud += feudPay[x.id] ?? 0;
      const post = d?.after ?? w.wrestlers[x.id]!.starPower;
      const decay = summary.folded ? 0 : -post * (mode === 'feud-pay' ? FEUD_PAY_DECAY : walk ? c.WALK_DECAY : 0.005);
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
              x.wins[rank]!.push({ week: next.week, cardId, feud: feudsRunning.has(pairKey(id, other!)) });
            }
          }
          x.matches++;
          if (e.payload.position === 'main' || e.payload.position === 'semi') x.featured++;
        }
      }
      if (e.type === 'program_start') {
        const [a, b] = e.participants as readonly [string, string];
        const power = (id: string) => w.wrestlers[id]?.starPower ?? summary.starPower[id]?.before ?? 0;
        feudStart.set(pairKey(a, b), [a, power(a), b, power(b)]);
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
      const s0 = feudStart.get(key);
      feudStart.delete(key);
      const end = (id: string) => (next.promotion!.roster.includes(id) ? next.wrestlers[id]!.starPower : null);
      if (s0 && end(s0[0]) !== null && end(s0[2]) !== null) {
        totals.tracked++;
        if (end(s0[0])! > s0[1] && end(s0[2])! > s0[3]) totals.bothUp++;
      }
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
    w = next;
    if (w.week % 52 === 0 && w.status === 'running') totals.years.push(yearEnd(year, w));
  }
  const feudRepeat = { challengers: sum(totals.years.map(y => y.feudWeeks.challengers)), rose: sum(totals.years.map(y => y.feudWeeks.rose)) };
  return { ...totals, feudRepeat, veteranStories, cash: w.promotion!.cash / 100, folded: w.status === 'folded' };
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
  function repeatTotals(key: 'threeWeeks' | 'fiveWeeks' | 'fiveNights' | 'feudWeeks') {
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
    feudWeeks: repeatTotals('feudWeeks'), bothUp: total('bothUp') / total('tracked'), tracked: total('tracked'),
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
  };
}

async function main() {
  const [mode = 'before', range = '1-100', length = '5'] = process.argv.slice(2);
  assert(mode === 'before' || mode === 'after' || mode === 'feud-pay');
  const seeds = parseSeeds(range);
  assert(seeds.length && Number.isInteger(Number(length)) && Number(length) > 0, 'Expected a seed range and a positive year count');
  if (process.send) {
    const c = loadPinnedConstants();
    process.send(seeds.map(seed => measureSeed(seed, mode as Mode, c, Number(length))));
    return;
  }
  const groups = Array.from({ length: Math.min(4, seeds.length) }, (_, i) => seeds.filter((_, j) => j % 4 === i));
  const runs = (await Promise.all(groups.map(group => new Promise<Run[]>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), [mode, group.join(','), length]);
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
