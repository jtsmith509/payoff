/** Q6. pnpm exec tsx packages/cli/src/early-match.ts */
import { fork } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS as ai, boutForecast, cardMinutes, occasionLift, pacedMatch, showMinutes, tick, withEarlyTrial,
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
  let net = 0, full = 0, titles = 0, years = 0, breakouts = 0, error = 0, predictions = 0, covered = 0;
  let draw = 0, straight = 0, comparisons = 0, eligible = new Set<string>(), risen = new Set<string>();
  const examples: { seed: number; week: number; town: string; base: ReturnType<typeof describeNight>; changed: ReturnType<typeof describeNight> }[] = [];
  while (w.status === 'running' && w.week < weeks) {
    if (w.week % 52 === 0) {
      const order = ranks(w);
      eligible = new Set(order.slice(Math.floor(order.length / 2)));
      risen = new Set();
    }
    const r = tick(w, { constants: c, hooks: { ...ai,
      bookCards(x) { view = x.view; return cards = ai.bookCards(x); },
      resolveMatch(x) {
        const out = ai.resolveMatch(x);
        const { match: m, frozen: f, cardKind: kind, position: label, matchCount, shares } = x;
        const occasion = kind === 'tentpole' && f.eventBudget?.year === f.calendar.year ? occasionLift(f.eventBudget.production / 100, c) : 1;
        const forecast = boutForecast(view, { kind, label, matchCount, shares, wrestlers: m.wrestlers, minutes: m.minutes,
          productionDial: f.dials.production, occasion, paced: pacedMatch(m, f.finishes), blowoff: m.blowoff === true, bout: m }, c);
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
  return { seed, weeks: w.week, years, ...total, top, net, full, titles, breakouts, predictions, error, covered, draw, straight, comparisons, examples };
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
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
