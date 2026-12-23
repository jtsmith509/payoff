/** Q6. pnpm exec tsx packages/cli/src/early-match.ts */
import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, RngStream, seedStream, boutForecast, cardMinutes, occasionLift, pacedMatch, showMinutes, tick, withEarlyTrial,
  type BookerView, type EarlyTrial, type MatchBooking, type TickResult, type WeekCards, type World,
} from '@payoff/engine';
import { sandbox } from './sameness-harness';

const c = loadPinnedConstants();
const trials: Record<string, EarlyTrial | undefined> = {
  current: undefined, A20: { move: .2 }, A40: { move: .4 }, A60: { move: .6 },
  B25: { relief: .25 }, B50: { relief: .5 }, B100: { relief: 1 },
  C110: { opener: 1.10 }, C125: { opener: 1.25 }, C140: { opener: 1.40 },
};
type Rating = number | null;
type Slot = 'opener' | 'middle' | 'semi' | 'main';

export function bestSlot(stars: Rating[]): Slot | undefined {
  let best = -1, at = -1;
  stars.forEach((s, i) => { if (s !== null && s > best) { best = s; at = i; } });
  if (at === -1) return;
  if (at === stars.length - 1) return 'main';
  if (at === 0) return 'opener';
  return at === stars.length - 2 ? 'semi' : 'middle';
}

const counts = () => ({ opener: 0, middle: 0, semi: 0, main: 0, shows: 0 });
const ranks = (w: World) => [...w.promotion!.roster].sort((a, b) => w.wrestlers[b]!.starPower - w.wrestlers[a]!.starPower);
function nights(r: TickResult) {
  const events = r.events.filter(e => e.type === 'match_result');
  return r.summary.nights.map(n => {
    const bouts = events.filter(e => e.day === n.day);
    const stars = bouts.map(e => e.payload.starsRaw as Rating);
    return { n, bouts, stars, best: bestSlot(stars) };
  });
}
type Night = ReturnType<typeof nights>[number];
function count(total: ReturnType<typeof counts>, night: Night) {
  if (night.best) { total.shows++; total[night.best]++; }
}

function probe(w: World, cards: WeekCards, matches: MatchBooking[]) {
  return nights(tick(w, { constants: c, hooks: { ...ai, bookCards(x) {
    ai.bookCards(x); // keep the stream at the same point
    return { ...cards, loop: { ...cards.loop, matches } };
  } } })).filter(x => x.n.cardId === cards.loop.id);
}

function describeNight(w: World, night: Night) {
  return night.bouts.map((e, i) => ({
    pair: e.participants.map(id => w.wrestlers[id]?.ringName ?? w.wrestlers[id]?.name ?? id).join(' / '),
    minutes: e.payload.minutes, stars: night.stars[i],
  }));
}

export function career(seed: number, weeks = 416, trial?: EarlyTrial) {
  let w = sandbox(seed, 'night', c), view: BookerView, cards: WeekCards;
  const total = counts(), top = counts();
  const bands = { good: counts(), ordinary: counts(), poor: counts(), strong: counts(), weak: counts(),
    strongGood: counts(), strongPoor: counts() };
  let net = 0, full = 0, titles = 0, years = 0, breakouts = 0, error = 0, predictions = 0, covered = 0;
  let draw = 0, straight = 0, comparisons = 0, eligible = new Set<string>(), risen = new Set<string>();
  const examples: { seed: number; week: number; town: string; base: ReturnType<typeof describeNight>; changed: ReturnType<typeof describeNight> }[] = [];
  while (w.status === 'running' && w.week < weeks) {
    if (w.week % 52 === 0) {
      const order = ranks(w);
      eligible = new Set(order.slice(Math.floor(order.length / 2)));
      risen = new Set();
    }
    const forecasts = new Map<string, number[]>();
    const r = tick(w, { constants: c, hooks: { ...ai,
      bookCards(x) { view = x.view; return cards = ai.bookCards(x); },
      resolveMatch(x) {
        const out = ai.resolveMatch(x);
        const { match: m, frozen: f, cardKind: kind, position: label, matchCount, shares } = x;
        const occasion = kind === 'tentpole' && f.eventBudget?.year === f.calendar.year ? occasionLift(f.eventBudget.production / 100, c) : 1;
        const forecast = boutForecast(view, { kind, label, matchCount, shares, wrestlers: m.wrestlers, minutes: m.minutes,
          productionDial: f.dials.production, occasion, paced: pacedMatch(m, f.finishes), blowoff: m.blowoff === true, bout: m }, c);
        // For card strength put production back on the original position weights. The
        // trial changes only production. Hype retains exactly that original weight.
        const reference = shares.production === shares.hype ? forecast :
          boutForecast(view, { kind, label, matchCount, shares: { ...shares, production: shares.hype }, wrestlers: m.wrestlers,
            minutes: m.minutes, productionDial: f.dials.production, occasion, paced: pacedMatch(m, f.finishes),
            blowoff: m.blowoff === true, bout: m }, c);
        const list = forecasts.get(x.night.day) ?? [];
        list.push(reference?.stars.mid ?? NaN);
        forecasts.set(x.night.day, list);
        if (forecast && out.starsRaw !== null && out.finish !== 'no_contest') {
          predictions++;
          error += Math.abs(forecast.stars.mid - out.starsRaw);
          if (out.starsRaw >= forecast.stars.low && out.starsRaw <= forecast.stars.high) covered++;
        }
        return out;
      },
    } });
    const played = nights(r);
    for (const night of played) {
      count(total, night);
      const pts = forecasts.get(night.n.day);
      if (pts?.length && pts.every(Number.isFinite)) {
        const mean = pts.reduce((a, b) => a + b, 0) / pts.length;
        const band = mean >= 2.5 ? 'good' : mean < 2 ? 'poor' : 'ordinary';
        count(bands[band], night);
        if (pts.at(-1)! >= 3) {
          count(bands.strong, night);
          if (band === 'good') count(bands.strongGood, night);
          if (band === 'poor') count(bands.strongPoor, night);
        } else if (pts.at(-1)! < 2.5) count(bands.weak, night);
      }
      if (night.n.attendance === w.towns.find(t => t.id === night.n.townId)?.capacity) full++;
    }
    net += (r.summary.closingCash - r.summary.openingCash) / 100;
    titles += r.events.filter(e => e.type === 'title_change' && e.payload.from != null).length;
    for (const id of ranks(r.world).slice(0, 3)) if (eligible.has(id)) risen.add(id);
    if (r.world.week % 52 === 0) { years++; breakouts += risen.size; }

    // Counterfactual weeks are discarded. Never take their cash or roster into the next week.
    const loop = cards!.loop, last = loop.matches.at(-1)!;
    if (w.week % 13 === 0 && loop.matches.length > 1) {
      const swapped = [...loop.matches];
      swapped[swapped.length - 1] = swapped[0]!;
      swapped[0] = last;
      for (const n of probe(w, cards!, swapped)) if (n.bouts[0]?.payload.matchId === last.id) count(top, n);
      const long = (finish: 'draw' | 'clean'): MatchBooking[] => [...loop.matches.slice(0, -1), { ...last, minutes: 25, finish }];
      if (!last.stip && cardMinutes({ ...loop, matches: long('draw') }, c) <= showMinutes('loop', c)) {
        const draws = probe(w, cards!, long('draw')), wins = probe(w, cards!, long('clean'));
        for (const d of draws) {
          const win = wins.find(x => x.n.day === d.n.day);
          const a = d.bouts.at(-1), b = win?.bouts.at(-1);
          if (a?.payload.matchId !== last.id || b?.payload.matchId !== last.id || a?.payload.finish !== 'draw' ||
            b?.payload.finish !== 'clean' || a.participants.join() !== b.participants.join()) continue;
          if (typeof a.payload.starsRaw === 'number' && typeof b.payload.starsRaw === 'number') {
            comparisons++; draw += a.payload.starsRaw; straight += b.payload.starsRaw;
          }
        }
      }
    }
    if (trial && seed <= 5 && examples.length < 3 && played.some(n => n.best === 'opener' || n.best === 'middle')) {
      const base = withEarlyTrial(undefined, () => nights(tick(w, { constants: c, hooks: ai })));
      for (const n of played) {
        if (n.best !== 'opener' && n.best !== 'middle') continue;
        const old = base.find(o => o.n.day === n.n.day);
        if (old?.best !== 'main' || old.bouts.map(e => e.participants).join() !== n.bouts.map(e => e.participants).join()) continue;
        examples.push({ seed, week: r.world.week, town: w.towns.find(t => t.id === n.n.townId)!.name,
          base: describeNight(w, old), changed: describeNight(w, n) });
        break;
      }
    }
    w = r.world;
  }
  return { seed, weeks: w.week, years, ...total, top, net, full, titles, breakouts, predictions, error, covered, draw, straight, comparisons, examples, bands };
}

type Run = ReturnType<typeof career>;
function combine(rows: Run[]) {
  const sum = (f: (x: Run) => number) => rows.reduce((a, r) => a + f(r), 0);
  const rate = (n: number, d: number) => +(n / d).toFixed(4);
  const slots = (top: boolean) => {
    const values = rows.map(r => top ? r.top : r);
    const shows = values.reduce((s, r) => s + r.shows, 0);
    const pct = (k: Slot) => rate(100 * values.reduce((s, r) => s + r[k], 0), shows);
    return { shows, opener: pct('opener'), middle: pct('middle'), semi: pct('semi'), main: pct('main') };
  };
  const years = sum(r => r.years), weeks = sum(r => r.weeks), predictions = sum(r => r.predictions), comparisons = sum(r => r.comparisons);
  return { weeks, years, ...slots(false), top: slots(true), money: rate(sum(r => r.net), weeks),
    full: rate(100 * sum(r => r.full), sum(r => r.shows)), titles: rate(sum(r => r.titles), weeks / 52),
    rising: rate(sum(r => r.breakouts), years), predictions, mae: rate(sum(r => r.error), predictions),
    coverage: rate(100 * sum(r => r.covered), predictions), comparisons,
    draw: rate(sum(r => r.draw), comparisons), clean: rate(sum(r => r.straight), comparisons) };
}

async function main() {
  const file = fileURLToPath(import.meta.url);
  if (process.send) {
    const trial = trials[process.argv[2]!];
    process.send(withEarlyTrial(trial, () => process.argv.slice(3).map(Number).map(s => career(s, 416, trial))));
    return;
  }
  const dir = 'design/early-match';
  mkdirSync(dir, { recursive: true });
  const results = [];
  for (const key of Object.keys(trials)) {
    const groups = Array.from({ length: 4 }, (_, i) => Array.from({ length: 10 }, (_, j) => String(1 + i + j * 4)));
    const rows = (await Promise.all(groups.map(seeds => new Promise<Run[]>((resolve, reject) => {
      const worker = fork(file, [key, ...seeds]);
      let answer: Run[] | undefined;
      worker.on('message', msg => { answer = msg as Run[]; });
      worker.on('error', reject);
      worker.on('exit', code => code === 0 && answer ? resolve(answer) : reject(Error('Incomplete trial ' + key)));
    })))).flat().sort((a, b) => a.seed - b.seed);
    const summary = { key, ...combine(rows) };
    results.push(summary);
    console.log(JSON.stringify(summary));
    writeFileSync(dir + '/' + key + '.json', JSON.stringify(rows, null, 2) + '\n');
  }
  writeFileSync(dir + '/summary.json', JSON.stringify(results, null, 2) + '\n');
}

// Q19. pnpm exec tsx packages/cli/src/early-match.ts --opener-share
const shares = [0, 30, 40, 50] as const;
export function fresh(seed: number) {
  return shares.map(share => {
    const trial = share ? { move: share / 100 } : undefined;
    return withEarlyTrial(trial, () => career(seed, 416, trial));
  });
}

const bandNames = ['good', 'ordinary', 'poor', 'strong', 'weak', 'strongGood', 'strongPoor'] as const;
const iterations = 2000;
type Totals = Record<string, number>;
function metrics(arms: Run[][], index: number, bands: boolean): Totals {
  const rows = arms.map(pair => pair[index]!);
  const result = combine(rows);
  const total = (key: 'net' | 'weeks' | 'breakouts' | 'years' | 'shows' | Slot, i: number) =>
    arms.reduce((s, pair) => s + pair[i]![key], 0);
  const money = (i: number) => total('net', i) / total('weeks', i);
  const rising = (i: number) => total('breakouts', i) / total('years', i);
  const early = (i: number) => 100 * (total('opener', i) + total('middle', i)) / total('shows', i);
  const ended = (r: Run) => Number(r.weeks < 416);
  const folds = rows.reduce((s, r) => s + ended(r), 0);
  // Both sides have the same number of active weeks in this subset.
  const kept = arms.filter(p => p[0]!.weeks === 416 && p[index]!.weeks === 416);
  const keptNet = (i: number) => kept.reduce((s, pair) => s + pair[i]!.net, 0);
  const values: Totals = {
    bothOpenPct: 100 * (keptNet(index) / keptNet(0) - 1),
    opener: result.opener, middle: result.middle, semi: result.semi, main: result.main,
    early: early(index), earlyChange: early(index) - early(0),
    topOpener: result.top.opener, topMiddle: result.top.middle, topSemi: result.top.semi, topMain: result.top.main,
    money: money(index), moneyPct: 100 * (money(index) / money(0) - 1), full: result.full, titles: result.titles,
    rising: rising(index), risingChange: rising(index) - rising(0),
    mae: result.mae, coverage: result.coverage, draw: result.draw, clean: result.clean,
    drawMargin: result.draw - result.clean, folds, extraFolds: folds - arms.reduce((s, p) => s + ended(p[0]!), 0),
  };
  if (bands) for (const key of bandNames) {
    const slice = rows.map(r => r.bands[key]);
    const sum = (k: Slot | 'shows') => slice.reduce((s, r) => s + r[k], 0);
    values[key + 'Main'] = 100 * sum('main') / sum('shows');
    values[key + 'Early'] = 100 * (sum('opener') + sum('middle')) / sum('shows');
  }
  return values;
}

/** Each resampled index carries the entire career for all settings, including any early close.
 * Match Q6's ratios of totals. Do not average per-territory percentages. */
export function summarizeShares(pairs: Run[][], bands: boolean) {
  const keys = bands ? shares : [0, 40];
  if (!pairs.length || pairs.some(p => p.length !== keys.length || p.some(r => r.seed !== p[0]!.seed)) ||
    new Set(pairs.map(p => p[0]!.seed)).size !== pairs.length) throw Error('unpaired or duplicate seed');
  const rng = new RngStream(seedStream(19, 'territories'));
  const samples = Array.from({ length: iterations }, () => pairs.map(() => pairs[Math.floor(rng.nextFloat() * pairs.length)]!));
  return keys.map((share, i) => {
    const estimate = metrics(pairs, i, bands);
    const draws = samples.map(sample => metrics(sample, i, bands));
    const intervals: Record<string, number[]> = {};
    for (const [key, point] of Object.entries(estimate)) {
      const distribution = draws.map(s => s[key]!).filter(Number.isFinite).sort((a, b) => a - b);
      if (distribution.length && Number.isFinite(point)) {
        const quantile = (p: number) => distribution[Math.round((distribution.length - 1) * p)]!;
        intervals[key] = [point, quantile(.025), quantile(.975)].map(v => +v.toFixed(5));
      }
    }
    const runs = pairs.map(p => p[i]!);
    const count = (f: (r: Run) => number) => runs.reduce((s, r) => s + f(r), 0);
    return { share, territories: pairs.length, weeks: count(r => r.weeks), years: count(r => r.years),
      shows: count(r => r.shows), swapped: count(r => r.top.shows), forecasts: count(r => r.predictions),
      longPairs: count(r => r.comparisons), breakouts: count(r => r.breakouts),
      bothOpen: pairs.filter(p => p[0]!.weeks === 416 && p[i]!.weeks === 416).length,
      newClosures: pairs.filter(p => p[0]!.weeks === 416 && p[i]!.weeks < 416).length,
      savedOffices: pairs.filter(p => p[0]!.weeks < 416 && p[i]!.weeks === 416).length,
      bandShows: bands ? Object.fromEntries(bandNames.map(k => [k, count(r => r.bands[k].shows)])) : undefined,
      intervals };
  });
}

export function writeSummary(pairs: Run[][]) {
  pairs.sort((a, b) => a[0]!.seed - b[0]!.seed);
  if (pairs.length !== 200 || pairs.some((p, i) => p[0]!.seed !== 101 + i)) throw Error('expected seeds 101 through 300');
  const dir = 'design/early-match/';
  const original = (key: string) => JSON.parse(readFileSync(dir + key + '.json', 'utf8')) as Run[];
  const old = original('A40');
  const q6 = summarizeShares(original('current').map((r, i) => [r, old[i]!]), false);
  const summary = { iterations, interval: 'point, paired bootstrap 2.5%, 97.5%', q6, fresh: summarizeShares(pairs, true) };
  writeFileSync(dir + 'opener-share.json', JSON.stringify(summary, null, 2) + '\n');
}

async function openerShare() {
  if (process.send) {
    for (const seed of process.argv.slice(3)) process.send(fresh(Number(seed)));
    return;
  }
  const pairs: Run[][] = [];
  const file = fileURLToPath(import.meta.url);
  await Promise.all(Array.from({ length: 4 }, (_, i) => new Promise<void>((resolve, reject) => {
    const seeds = Array.from({ length: 50 }, (_, j) => String(101 + i + 4 * j));
    const worker = fork(file, ['--opener-share', ...seeds]);
    worker.on('message', m => {
      pairs.push(m as Run[]);
      if (pairs.length % 10 === 0) console.log(pairs.length, 'paired territories');
    });
    worker.on('error', reject);
    worker.on('exit', code => code === 0 ? resolve() : reject(Error('Incomplete opener-share trial')));
  })));
  writeSummary(pairs);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv[2] === '--opener-share') await openerShare();
  else await main();
}
