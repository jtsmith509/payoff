/**
 * The booker harness (I204, `docs/BOOKER-PLAN.md`): how predictable the booker's cards are, and what a change to his
 * judgment costs. Each seed is a stock territory played by the AI office for a year; the booker's cards are read as he
 * booked them (one loop card a week, since the same card travels all week) and the nights as they ran.
 *
 * The five patterns (the designer's measurements, I204):
 * - loop cards with every bout at least as long as the bout below it;
 * - loop main events booked to end by DQ;
 * - Saturday cards (big shows and the Classic) with every bout at least as long as the bout below it;
 * - loop pairings back from last week's loop card given the same planned winner;
 * - Saturday blowoffs booked clean.
 * What a change must keep: show quality (stars on the loop and on Saturdays), legal cards (cards the week's rules accept
 * as booked, and nights short of the minimum), and December (the Classic's main event, its blowoffs and its house).
 * Also read: a program's DQ finishes in a row, and how far a slot's lengths spread.
 *
 * The 20-week window is the designer's sample (eight stock territories, weeks 1–20); the year adds December.
 * Read-only: worlds are played with the hooks given (the default office unless a variant says otherwise).
 */
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, calendarWeek, generateWorld, pairKey, tick,
  type Card, type SimHooks, type WeekCards, type World,
} from '@payoff/engine';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ensureDir } from './outputs';

const idOf = (seed: number, c: Constants) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

/** A count out of a total. */
export interface Share { n: number; of: number }
const share = (): Share => ({ n: 0, of: 0 });
const add = (s: Share, hit: boolean) => { s.of++; if (hit) s.n++; };

export interface BookerTally {
  loopDescending: Share;
  loopMainDq: Share;
  satDescending: Share;
  sameWinner: Share;
  cleanBlowoffs: Share;
  /** Every booked finish, by card kind. */
  finishes: Record<'loop' | 'sat', Record<string, number>>;
  /** Stars of the loop's matches as they ran, and of Saturday's main events. */
  loopStars: number[];
  satMainStars: number[];
  satStars: number[];
  /** Cards the week's rules turned away as booked, and nights short of the minimum. */
  rejected: Share;
  shortNights: Share;
  /** Booked minutes by slot (main, semi, other), and main events not the card's longest bout. */
  minutes: Record<'main' | 'semi' | 'other', number[]>;
  mainNotLongest: Share;
  /** A program's DQ finishes in a row, as each DQ is booked (1 for the first). */
  dqRun: number[];
}
export interface December {
  seed: number;
  ran: boolean;
  mainStars: number | null;
  blowoffs: number;
  bestBlowoff: number | null;
  house: number;
  cashEnd: number;
}

const tally = (): BookerTally => ({
  loopDescending: share(), loopMainDq: share(), satDescending: share(), sameWinner: share(), cleanBlowoffs: share(),
  finishes: { loop: {}, sat: {} }, loopStars: [], satMainStars: [], satStars: [], rejected: share(), shortNights: share(),
  minutes: { main: [], semi: [], other: [] }, mainNotLongest: share(), dqRun: [],
});

/** Every bout at least as long as the bout below it (a card runs opener first, main event last). */
const descending = (card: Card) => card.matches.every((m, k) => k === 0 || m.minutes >= card.matches[k - 1]!.minutes);

/** A variant: other hooks, or other constants (a prototype rule behind a constant, e.g. LENGTH_RULE). */
export type BookerVariant = { name: string; hooks: SimHooks; constants?: Partial<Constants> };
export const CURRENT: BookerVariant = { name: 'current', hooks: DEFAULT_HOOKS };
/** The length range (D165 step 3): bouts judged and booked by the pair's range instead of the slot's ladder (the default since 0.29.0). */
export const RANGE: BookerVariant = { name: 'range', hooks: DEFAULT_HOOKS, constants: { LENGTH_RULE: 1 } };
/** The slot's ladder (LENGTH_RULE 0), the rule before 0.29.0: for comparison. */
export const LADDER: BookerVariant = { name: 'ladder', hooks: DEFAULT_HOOKS, constants: { LENGTH_RULE: 0 } };
export const VARIANTS: Readonly<Record<string, BookerVariant>> = { current: CURRENT, range: RANGE, ladder: LADDER };

export interface BookerSeed { seed: number; window: BookerTally; year: BookerTally; december: December }

/** One stock territory, played a year by the office with the variant's hooks. */
export function bookerSeed(seed: number, base: Constants, variant: BookerVariant = CURRENT, windowWeeks = 20): BookerSeed {
  const c: Constants = { ...base, ...variant.constants };
  let w: World = generateWorld(idOf(seed, c), c);
  const win = tally(), year = tally();
  let lastLoop = new Map<string, string>(); // pair → planned winner on last week's loop card
  const dqRuns = new Map<string, number>(); // program pair → DQs in a row
  const december: December = { seed, ran: false, mainStars: null, blowoffs: 0, bestBlowoff: null, house: 0, cashEnd: 0 };
  for (let k = 0; k < 52 && w.status === 'running'; k++) {
    let booked: WeekCards | null = null, rejected = false;
    const hooks: SimHooks = {
      ...variant.hooks,
      bookCards: (input) => {
        const cards = variant.hooks.bookCards(input);
        try { input.check?.(cards); } catch { rejected = true; }
        booked = cards;
        return cards;
      },
    };
    const r = tick(w, { constants: c, hooks });
    const week = w.week + 1, cal = calendarWeek(week);
    const into = week <= windowWeeks ? [win, year] : [year];
    const cards = booked as WeekCards | null;
    const programs = new Set([...w.relationships.filter((x) => x.program)].map((x) => pairKey(x.a, x.b)));
    for (const t of into) add(t.rejected, rejected);
    if (cards) {
      const loop = cards.loop, sat = cards.big;
      const thisLoop = new Map<string, string>();
      for (const t of into) {
        if (loop.matches.length >= 2) add(t.loopDescending, descending(loop));
        const main = loop.matches.at(-1);
        if (main) add(t.loopMainDq, main.finish === 'dq');
      }
      for (const m of loop.matches) {
        const key = pairKey(m.wrestlers[0], m.wrestlers[1]);
        thisLoop.set(key, m.plannedWinner);
        const before = lastLoop.get(key);
        if (before !== undefined) for (const t of into) add(t.sameWinner, before === m.plannedWinner);
      }
      lastLoop = thisLoop;
      for (const card of [loop, ...(sat ? [sat] : [])]) {
        const kind = card.kind === 'loop' ? 'loop' : 'sat';
        const longest = Math.max(...card.matches.map((m) => m.minutes));
        card.matches.forEach((m, i) => {
          const slot = i === card.matches.length - 1 ? 'main' : i === card.matches.length - 2 ? 'semi' : 'other';
          for (const t of into) {
            t.finishes[kind][m.finish] = (t.finishes[kind][m.finish] ?? 0) + 1;
            t.minutes[slot].push(m.minutes);
            if (m.blowoff && kind === 'sat') add(t.cleanBlowoffs, m.finish === 'clean');
          }
          const key = pairKey(m.wrestlers[0], m.wrestlers[1]);
          if (programs.has(key) && !m.blowoff) {
            if (m.finish === 'dq') { const run = (dqRuns.get(key) ?? 0) + 1; dqRuns.set(key, run); for (const t of into) t.dqRun.push(run); }
            else dqRuns.set(key, 0);
          }
        });
        const main = card.matches.at(-1);
        if (main) for (const t of into) add(t.mainNotLongest, main.minutes < longest);
      }
      if (sat && sat.matches.length >= 2) for (const t of into) add(t.satDescending, descending(sat));
    }
    // The nights as they ran.
    const seenLoop = new Set<string>();
    for (const e of r.events) {
      if (e.type === 'show') for (const t of into) add(t.shortNights, e.payload.emergency === true);
      if (e.type !== 'match_result') continue;
      const p = e.payload as { cardKind: string; matchId: string; starsRaw: number | null; index: number; matchCount: number; booked?: { blowoff?: boolean } };
      if (p.starsRaw === null) continue;
      if (p.cardKind === 'loop') {
        // One loop night a week counts, as the booked card does.
        if (seenLoop.has(p.matchId)) continue;
        seenLoop.add(p.matchId);
        for (const t of into) t.loopStars.push(p.starsRaw);
      } else {
        for (const t of into) { t.satStars.push(p.starsRaw); if (p.index === p.matchCount - 1) t.satMainStars.push(p.starsRaw); }
        if (p.cardKind === 'tentpole') {
          december.ran = true;
          if (p.index === p.matchCount - 1) december.mainStars = p.starsRaw;
          if (p.booked?.blowoff) { december.blowoffs++; december.bestBlowoff = Math.max(december.bestBlowoff ?? 0, p.starsRaw); }
        }
      }
    }
    if (cal.isTentpole) {
      const show = r.events.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
      if (show) december.house = (show.payload.attendance as number) / Math.max(1, show.payload.capacity as number);
    }
    w = r.world;
  }
  december.cashEnd = w.promotion?.cash ?? 0;
  return { seed, window: win, year, december };
}

const pct = (s: Share) => (s.of ? `${s.n} of ${s.of} (${Math.round((100 * s.n) / s.of)}%)` : '—');
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '—');
const merge = (ts: BookerTally[]): BookerTally => {
  const out = tally();
  for (const t of ts) {
    for (const k of ['loopDescending', 'loopMainDq', 'satDescending', 'sameWinner', 'cleanBlowoffs', 'rejected', 'shortNights', 'mainNotLongest'] as const) { out[k].n += t[k].n; out[k].of += t[k].of; }
    for (const kind of ['loop', 'sat'] as const) for (const [f, n] of Object.entries(t.finishes[kind])) out.finishes[kind][f] = (out.finishes[kind][f] ?? 0) + n;
    out.loopStars.push(...t.loopStars); out.satMainStars.push(...t.satMainStars); out.satStars.push(...t.satStars); out.dqRun.push(...t.dqRun);
    for (const s of ['main', 'semi', 'other'] as const) out.minutes[s].push(...t.minutes[s]);
  }
  return out;
};

/** The headline figures of a tally, as numbers, for comparing variants. */
export function figures(t: BookerTally) {
  const r = (s: Share) => (s.of ? s.n / s.of : NaN);
  return {
    loopDescending: r(t.loopDescending), loopMainDq: r(t.loopMainDq), satDescending: r(t.satDescending), sameWinner: r(t.sameWinner), cleanBlowoffs: r(t.cleanBlowoffs),
    loopStars: mean(t.loopStars), satMainStars: mean(t.satMainStars), satStars: mean(t.satStars), rejected: r(t.rejected), shortNights: r(t.shortNights),
    mainNotLongest: r(t.mainNotLongest), dqRepeat: t.dqRun.length ? t.dqRun.filter((x) => x >= 2).length / t.dqRun.length : NaN,
  };
}

function section(title: string, t: BookerTally): string[] {
  const fin = (kind: 'loop' | 'sat') => Object.entries(t.finishes[kind]).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f} ${n}`).join(', ');
  return [
    `### ${title}`, '',
    '| What | Count |', '|---|---:|',
    `| Loop cards with every bout at least as long as the bout below | ${pct(t.loopDescending)} |`,
    `| Loop main events booked to end by DQ | ${pct(t.loopMainDq)} |`,
    `| Saturday cards with descending lengths | ${pct(t.satDescending)} |`,
    `| Returning loop pairings given last week's planned winner | ${pct(t.sameWinner)} |`,
    `| Saturday blowoffs booked clean | ${pct(t.cleanBlowoffs)} |`,
    `| Main events shorter than another bout on their card | ${pct(t.mainNotLongest)} |`,
    `| A program's DQ that follows a DQ | ${t.dqRun.length ? pct({ n: t.dqRun.filter((x) => x >= 2).length, of: t.dqRun.length }) : '—'} |`,
    `| Loop stars, mean (one night a week) | ${f2(mean(t.loopStars))} |`,
    `| Saturday stars, mean / main events | ${f2(mean(t.satStars))} / ${f2(mean(t.satMainStars))} |`,
    `| Cards the week's rules turned away | ${pct(t.rejected)} |`,
    `| Nights short of the minimum card | ${pct(t.shortNights)} |`,
    `| Booked minutes, main / semi / other (mean ± sd) | ${f2(mean(t.minutes.main))} ± ${f2(sd(t.minutes.main))} / ${f2(mean(t.minutes.semi))} ± ${f2(sd(t.minutes.semi))} / ${f2(mean(t.minutes.other))} ± ${f2(sd(t.minutes.other))} |`,
    '', `Finishes booked on the loop: ${fin('loop')}. On Saturdays: ${fin('sat')}.`, '',
  ];
}

export function bookerReport(seeds: BookerSeed[], variant: string): string {
  const d = seeds.map((s) => s.december);
  const ran = d.filter((x) => x.ran);
  return [
    `## The booker: ${variant}`, '',
    `${seeds.length} stock territories (seeds ${seeds[0]?.seed}–${seeds.at(-1)?.seed}), played by the office for a year.`, '',
    ...section('Weeks 1–20 (the designer\'s window)', merge(seeds.map((s) => s.window))),
    ...section('The year', merge(seeds.map((s) => s.year))),
    '### December', '',
    `| What | Value |`, '|---|---:|',
    `| Classics run | ${ran.length} of ${d.length} |`,
    `| Classic main event, mean stars | ${f2(mean(ran.map((x) => x.mainStars ?? NaN).filter(Number.isFinite)))} |`,
    `| Classic blowoffs, mean / best blowoff mean | ${f2(mean(ran.map((x) => x.blowoffs)))} / ${f2(mean(ran.map((x) => x.bestBlowoff ?? NaN).filter(Number.isFinite)))} |`,
    `| Classic house, mean share | ${f2(mean(ran.map((x) => x.house)))} |`,
    `| Cash at the year's end, mean | $${Math.round(mean(d.map((x) => x.cashEnd)) / 100).toLocaleString('en-US')} |`,
    '',
  ].join('\n');
}

export function runBookerHarness(seeds: number[], c: Constants, out: string, variants: BookerVariant[] = [CURRENT]): { report: string; results: Record<string, BookerSeed[]> } {
  ensureDir(out);
  const results: Record<string, BookerSeed[]> = {};
  const parts: string[] = ['# Booker harness', '', `Engine ${ENGINE_VERSION}, constants ${constantsHash(c).slice(0, 12)}.`, ''];
  for (const v of variants) {
    results[v.name] = seeds.map((s) => bookerSeed(s, c, v));
    parts.push(bookerReport(results[v.name]!, v.name));
  }
  const report = parts.join('\n');
  writeFileSync(join(out, 'booker-report.md'), report);
  writeFileSync(join(out, 'booker-figures.json'), JSON.stringify(Object.fromEntries(Object.entries(results).map(([k, v]) => [k, { window: figures(merge(v.map((s) => s.window))), year: figures(merge(v.map((s) => s.year))), december: v.map((s) => s.december) }])), null, 2) + '\n');
  return { report, results };
}
