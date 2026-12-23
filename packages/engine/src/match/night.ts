/**
 * The night decides (I411, sameness step 5, BACKLOG 123): a booked time is a plan. Each match in each town gets one roll,
 * and it sets both how long the match runs and how well it rates. The figures come from docs/SAMENESS-REPORT.md, step 5.
 * Module constants, not pinned constants, so a world without the rules keeps its constants hash and its saves.
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import { RngStream, seedKeyedStream } from '../core/rng';
import type { StipulationKind } from '../model/types';

export const NIGHT = {
  /** The share of nights drawn from a much wider spread, and how many times wider: the long tail. */
  WIDE_CHANCE: 0.08,
  WIDE: 3.75,
  /** The rating's spread, and its extra bad side; skill narrows both, as skewedNoise's are. */
  SIGMA: 0.19,
  KAPPA: 0.4,
  /** The length's spread as a share of the booking, and a falls match's share of that. */
  LENGTH: 0.27,
  FALLS_LENGTH: 1.5,
  /** The share of matches whose length goes the other way: short and hot, long and dragging. */
  AGAINST: 1 / 6,
  /** No DQ and cage: how much wider their rating swings. */
  GAMBLE: 1.5,
  /** What leans the roll, on the roll's own scale, and the average push taken back out. */
  FULL: 0.35,
  THIN: -0.35,
  AFTER: -0.35,
  PUSH_MEAN: -0.085,
  /** A nearly full house and a thin one, as shares of the building. */
  FULL_HOUSE: 0.95,
  THIN_HOUSE: 0.4,
  /** A surprise: the night moved the true rating this many stars, or the length this many minutes. */
  SURPRISE_STARS: 0.5,
  SURPRISE_MINUTES: 6,
  /** How much of a result's gap to the forecast moves Star Power under the rules. */
  SURPRISE_SHARE: 1,
} as const;

/** Never under this many minutes, unless it was booked for fewer. */
const MIN_MINUTES = 3;
/** The most a night can take from a match's quality, or add to it. */
const NOISE_LIMIT = 0.9;
/** E|z| / 2 for z ~ N(0, 1): the mean of one side. */
const HALF_MEAN = 0.3989422804;
/** The middle 80% of the roll: |z × (wide ? WIDE : 1)| stays inside it 80% of the time (night.test.ts holds it there). */
export const NIGHT_Z80 = 1.418;

export type NightCause = 'cut' | 'full' | 'thin' | 'after' | 'together' | 'apart';

/** The night's facts, gathered by the tick. */
export interface NightRoll {
  readonly wide: boolean;
  readonly against: boolean;
  /** Tonight's crowd as a share of the building. */
  readonly occupancy: number;
  /** The match before this one was a good surprise. */
  readonly afterHot: boolean;
  /** Minutes left on the show, for the card's last match only. */
  readonly left?: number;
}

export interface NightResult {
  /** How far the night itself moved the true rating, in stars. Never shown to the player. */
  readonly stars: number;
  /** Its direction when it's a surprise in stars, else 0. */
  readonly turn: -1 | 0 | 1;
  /** What made the difference, if something did. */
  readonly cause?: NightCause;
}

export const isGamble = (stip: StipulationKind | undefined): boolean => stip === 'nodq' || stip === 'cage';

/** The bout's own two draws, keyed by the week, the night and the match, so no other draw moves. */
export function nightDraw(seed: number, key: string): { wide: boolean; against: boolean } {
  const rng = new RngStream(seedKeyedStream(seed, 'night', key));
  return { wide: rng.nextFloat() < NIGHT.WIDE_CHANCE, against: rng.nextFloat() < NIGHT.AGAINST };
}

export function nightPushes(r: Pick<NightRoll, 'occupancy' | 'afterHot'>): { house: number; after: number } {
  return {
    house: r.occupancy >= NIGHT.FULL_HOUSE ? NIGHT.FULL : r.occupancy < NIGHT.THIN_HOUSE ? NIGHT.THIN : 0,
    after: r.afterHot ? NIGHT.AFTER : 0,
  };
}

/** The roll itself: the match's one normal draw, a few of them much wider, leaned by the night. */
export const nightValue = (z: number, wide: boolean, push: number): number => z * (wide ? NIGHT.WIDE : 1) + push - NIGHT.PUSH_MEAN;

/** What `skewedNoise` averages for a skill: its bad side is the wider, so the average is a little under zero. */
function averageToday(s: number, c: Constants): number {
  const up = c.SIGMA_BASE * (1 - 0.6 * s);
  return HALF_MEAN * (up - up * (1 + c.KAPPA * (1 - s)));
}

/** The rating's two sides for a skill, before any gamble. */
export function nightSides(s: number): { up: number; down: number } {
  const up = NIGHT.SIGMA * (1 - 0.6 * s);
  return { up, down: up * (1 + NIGHT.KAPPA * (1 - s)) };
}

/**
 * The roll as a share of the match's quality, in place of skewedNoise's: skill narrows both sides, the bad side most.
 * Its average is taken out and today's put back, so any swing averages what a match averages without the rules.
 */
export function nightNoise(v: number, s: number, swing: number, c: Constants): number {
  const { up, down } = nightSides(s);
  const shaped = v >= 0 ? v * up : v * down;
  const mean = HALF_MEAN * (up - down) * (1 - NIGHT.WIDE_CHANCE + NIGHT.WIDE_CHANCE * NIGHT.WIDE);
  return clamp(swing * (shaped - mean) + averageToday(s, c), -NOISE_LIMIT, NOISE_LIMIT);
}

/** The noise of an average night: what the night's own part is measured from. */
export const averageNoise = averageToday;

/** The shortest and longest a booking can run. One booked under the minimum runs as booked. */
function bounds(booked: number): { lo: number; hi: number } {
  if (booked < MIN_MINUTES) return { lo: booked, hi: booked };
  const lo = Math.max(MIN_MINUTES, Math.ceil(booked / 2));
  return { lo, hi: Math.max(lo, Math.floor(booked * 1.5)) };
}
const lengthSwing = (falls: boolean | undefined): number => NIGHT.LENGTH * (falls ? NIGHT.FALLS_LENGTH : 1);

/** Minutes worked: the booking moved by the roll, inside its bounds and what's left of the show. A draw runs its limit. */
export function nightMinutes(booked: number, v: number, o: { against: boolean; falls?: boolean; draw?: boolean; left?: number }): number {
  if (o.draw) return booked;
  const { lo, hi } = bounds(booked);
  const ran = clamp(Math.round(booked * (1 + lengthSwing(o.falls) * (o.against ? -v : v))), lo, hi);
  return o.left === undefined ? ran : Math.min(ran, Math.max(lo, o.left));
}

/** The minutes the length factor judges: the booking, or what's left of the show when the main event was cut. */
export function plannedMinutes(booked: number, o: { draw?: boolean; left?: number }): number {
  return o.draw || o.left === undefined || o.left >= booked ? booked : Math.max(bounds(booked).lo, o.left);
}

/** What can be taken out of a night to ask whether it made the difference. */
export type NightFactor = 'cut' | 'house' | 'after' | 'work';

/**
 * How far the night moved a match, and why. `rerun` works the match out again with one factor taken out (null: as it went);
 * `inForce` lists the factors that acted, with their causes. A cut comes first: it's the cause when the surprise it left, a
 * match 6 or more minutes short or one that turned, goes without it, even if the roll would have run the match long. Any
 * other factor is a cause only when the match stops being a surprise of any kind without it; the one that did the most is named.
 */
export function nightResult(booked: number, base: number, rerun: (gone: NightFactor | null) => { stars: number; minutes: number }, inForce: ReadonlyArray<readonly [NightFactor, NightCause]>): NightResult {
  const moved = (gone: NightFactor | null): { stars: number; turn: -1 | 0 | 1; short: boolean; surprise: boolean } => {
    const r = rerun(gone), stars = r.stars - base, turn = Math.abs(stars) < NIGHT.SURPRISE_STARS ? 0 : stars > 0 ? 1 : -1;
    return { stars, turn, short: booked - r.minutes >= NIGHT.SURPRISE_MINUTES, surprise: turn !== 0 || Math.abs(r.minutes - booked) >= NIGHT.SURPRISE_MINUTES };
  };
  const ran = moved(null), turn = ran.turn;
  if (!ran.surprise) return { stars: ran.stars, turn };
  const causes = inForce.map(([factor, cause]) => ({ cause, ...moved(factor) }))
    .filter((x) => (x.cause === 'cut' ? (ran.short ? !x.short : x.turn !== turn) : !x.surprise))
    .sort((x, y) => Number(y.cause === 'cut') - Number(x.cause === 'cut') || Math.abs(x.stars) - Math.abs(y.stars));
  return { stars: ran.stars, turn, ...(causes[0] ? { cause: causes[0].cause } : {}) };
}

/** Where 80% of its lengths fall, for the booker's forecast. Null for a draw, which always runs its limit. */
export function nightRange(booked: number, o: { falls?: boolean; draw?: boolean }): { low: number; high: number } | null {
  if (o.draw) return null;
  const { lo, hi } = bounds(booked), r = lengthSwing(o.falls) * NIGHT_Z80;
  return { low: clamp(Math.round(booked * (1 - r)), lo, hi), high: clamp(Math.round(booked * (1 + r)), lo, hi) };
}

/**
 * Chance the undercard takes a surprising length off the main event (or as much as can be cut from a short one).
 * Matches in running order, promos already deducted. Like nightRange, forecast an average house and predecessor:
 * the centred roll is symmetric, so reversing its sign doesn't change the odds. No draws from the world's streams.
 */
export function mainCutChance(matches: readonly { minutes: number; finish?: string; stip?: StipulationKind | null }[], room: number): number {
  const main = matches.at(-1);
  if (!main || main.finish === 'draw') return 0;
  const cut = Math.min(NIGHT.SURPRISE_MINUTES, main.minutes - bounds(main.minutes).lo);
  if (!cut) return 0;
  const target = room - main.minutes + cut;
  const earlier = matches.slice(0, -1);
  if (earlier.reduce((sum, m) => sum + (m.finish === 'draw' ? m.minutes : bounds(m.minutes).hi), 0) < target) return 0;

  // Integrate both normal spreads through the real clock, then combine their whole-minute distributions.
  let totals = [1];
  for (const m of earlier) {
    const times: number[] = [];
    if (m.finish === 'draw') times[m.minutes] = 1;
    else {
      const clock = { against: false, falls: m.stip === 'falls' };
      // Midpoints 0.01 standard deviations apart, covering over 99.9999% of the normal mass.
      for (let i = -500; i < 500; i++) {
        const z = (i + 0.5) / 100, mass = Math.exp(-z * z / 2) / (100 * Math.sqrt(2 * Math.PI));
        const usual = nightMinutes(m.minutes, z, clock), wide = nightMinutes(m.minutes, z * NIGHT.WIDE, clock);
        times[usual] = (times[usual] ?? 0) + mass * (1 - NIGHT.WIDE_CHANCE);
        times[wide] = (times[wide] ?? 0) + mass * NIGHT.WIDE_CHANCE;
      }
    }
    const next: number[] = [];
    totals.forEach((a, i) => times.forEach((b, j) => { next[i + j] = (next[i + j] ?? 0) + a * b; }));
    totals = next;
  }
  return totals.slice(Math.max(0, target)).reduce((sum, p) => sum + p, 0);
}
