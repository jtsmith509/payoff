/**
 * The live moment (I439): now and then a broadcast stops once and asks. The bold answer makes a flop and catching fire
 * both likelier, the safe one neither; the night's own luck stays as it was. The words are the page's.
 */
import { RngStream, seedKeyedStream } from '../core/rng';
import type { AirReason } from './broadcast';
import type { AirRead } from './broadcast-offers';
import type { Episode } from './tv';

export type MomentAnswer = 'bold' | 'safe';

export const MOMENTS: Readonly<Record<AirReason, readonly string[]>> = {
  audience: ['running-long', 'crowd-cuts-in'], feud: ['lost-the-words', 'wont-stop'], star: ['frozen', 'ad-libs'],
  show: ['off-script', 'swings-first'], town: ['station-wants-a-fight', 'hall-drowns-it'],
};

/** One week in this many stops for one. */
const ONE_IN = 3;
/** Weeks before the same question can come again. */
export const MOMENT_REST = 6;
/** The office's mean this far from the middle says which way to lean. */
const LEAN = 0.25;

/** The question a broadcast for this reason stops to ask, or null: never on the first, and never one asked lately. */
export function momentFor(seed: number, week: number, reason: AirReason, aired: readonly Episode[]): string | null {
  if (!aired.length) return null;
  const luck = new RngStream(seedKeyedStream(seed, 'broadcast', `moment/${week}`));
  if (luck.nextFloat() * ONE_IN >= 1) return null;
  const lately = new Set(aired.filter((e) => week - e.week < MOMENT_REST).map((e) => e.offer?.moment?.id));
  const left = MOMENTS[reason].filter((id) => !lately.has(id));
  return left[Math.floor(luck.nextFloat() * left.length)] ?? null;
}

/** Which way the office would lean, on what it expected before the show; null when it's anyone's guess. */
export const leanOf = (read: Pick<AirRead, 'mean'>): MomentAnswer | null => (read.mean >= LEAN ? 'bold' : read.mean <= -LEAN ? 'safe' : null);
