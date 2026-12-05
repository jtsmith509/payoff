import { sha256Hex } from '@payoff/constants';

/**
 * Seeded random numbers (Formula Spec §1.3, brief §3.2).
 *
 * One seed per world, split into independent NAMED STREAMS. Each stream is a
 * xoshiro128** generator whose 128-bit state is part of the world state, so
 * `tick` can return it updated and replay needs nothing but the world.
 *
 * Streams are seeded independently from SHA-256(world seed, stream name), so:
 *  - drawing from one stream never changes another stream's sequence;
 *  - adding a new stream later does not change any existing stream.
 */

/**
 * The named streams: the seven of Formula Spec §1.3, plus three added by
 * designer decision D7 so no stream is shared across subsystems (brief §3.2):
 *  - relationship: relationship creation (§3.1), Affinity random walk (§3.3)
 *  - development:  grade development noise (§6.1), Promoter Loyalty noise (§6.6)
 *  - town:         town-popularity noise (§5.8)
 *  - info:         outside contacts, their accounts and the booker's findings [override O91]
 * Suspension effects and owner threat/payoff resolution (§4.12–4.13) use `refusal`.
 * New streams go at the end; because each is seeded by name, adding one never
 * changes another stream's sequence.
 */
export const STREAM_NAMES = ['talent', 'match', 'longevity', 'draw', 'ai', 'belief', 'refusal', 'relationship', 'development', 'town', 'info', 'naming'] as const;
export type StreamName = (typeof STREAM_NAMES)[number];

/** Serializable state of one stream: four uint32 words, never all zero. */
export type RngStreamState = readonly [number, number, number, number];

/** All stream states for one world. Lives in `World.rng`. */
export type RngStates = Readonly<Record<StreamName, RngStreamState>>;

/** The draw interface every formula receives. Real streams and test scripts both implement it. */
export interface RngSource {
  /** Uniform uint32 in [0, 2^32). */
  nextUint32(): number;
  /** Uniform double in [0, 1) with 53 bits of precision. */
  nextFloat(): number;
  /** Standard normal N(0, 1). */
  normal(): number;
}

const TWO_POW_26 = 67108864;
const TWO_POW_53 = 9007199254740992;

function rotl(x: number, k: number): number {
  return (x << k) | (x >>> (32 - k));
}

/** A mutable xoshiro128** stream, opened from and snapshotted back to an RngStreamState. */
export class RngStream implements RngSource {
  private s0: number;
  private s1: number;
  private s2: number;
  private s3: number;
  /** Number of uint32 outputs drawn since this object was opened (diagnostics only). */
  draws = 0;

  constructor(state: RngStreamState) {
    const [a, b, c, d] = state;
    if ((a | b | c | d) === 0) throw new Error('RNG stream state must not be all zero');
    this.s0 = a >>> 0;
    this.s1 = b >>> 0;
    this.s2 = c >>> 0;
    this.s3 = d >>> 0;
  }

  nextUint32(): number {
    const result = Math.imul(rotl(Math.imul(this.s1, 5), 7), 9) >>> 0;
    const t = this.s1 << 9;
    this.s2 ^= this.s0;
    this.s3 ^= this.s1;
    this.s1 ^= this.s2;
    this.s0 ^= this.s3;
    this.s2 ^= t;
    this.s3 = rotl(this.s3, 11);
    this.s0 >>>= 0;
    this.s1 >>>= 0;
    this.s2 >>>= 0;
    this.s3 >>>= 0;
    this.draws++;
    return result;
  }

  nextFloat(): number {
    const hi = this.nextUint32() >>> 5; // 27 bits
    const lo = this.nextUint32() >>> 6; // 26 bits
    return (hi * TWO_POW_26 + lo) / TWO_POW_53;
  }

  /** Box–Muller, one normal per call (the paired value is discarded so the stream state alone defines the sequence). */
  normal(): number {
    const u1 = 1 - this.nextFloat(); // (0, 1]
    const u2 = this.nextFloat();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  /** Current state, for writing back into the world. */
  snapshot(): RngStreamState {
    return [this.s0, this.s1, this.s2, this.s3];
  }
}

// ---- seeding -------------------------------------------------------------

/**
 * Version tag of the (seed, stream name) → state mapping. Changing the mapping
 * changes every run, so it must come with an ENGINE_VERSION bump.
 */
export const RNG_SEEDING_VERSION = 'payoff-rng-v2';

function assertSeed(seed: number): void {
  if (!Number.isSafeInteger(seed) || seed < 0) {
    throw new Error(`World seed must be a non-negative safe integer, got ${seed}`);
  }
}

/**
 * Derive one stream's initial state from the world seed and the stream name.
 *
 * The full pair is encoded unambiguously as
 * "payoff-rng-v2|seed=<decimal seed>|stream=<name>" (names are [a-z_]+ only)
 * and hashed with SHA-256; the first 16 bytes become the four state words. No
 * information is compressed to 32 bits first, so two seeds give the same
 * stream state only by a 128-bit collision.
 */
export function seedStream(seed: number, name: string): RngStreamState {
  assertSeed(seed);
  if (!/^[a-z_]+$/.test(name)) throw new Error(`RNG stream name must match [a-z_]+, got ${JSON.stringify(name)}`);
  const hex = sha256Hex(`${RNG_SEEDING_VERSION}|seed=${seed}|stream=${name}`);
  const words = [0, 1, 2, 3].map((i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16) >>> 0);
  if ((words[0]! | words[1]! | words[2]! | words[3]!) === 0) words[0] = 1;
  return [words[0]!, words[1]!, words[2]!, words[3]!];
}

/**
 * A stream for one numbered draw of a named sequence (D143: the women's draft candidates, a week's women's prospect),
 * so each is fixed by the seed, the name and the number alone: "<seeding version>|seed=<seed>|stream=<name>|n=<n>".
 */
export function seedIndexedStream(seed: number, name: string, n: number): RngStreamState {
  assertSeed(seed);
  if (!/^[a-z_]+$/.test(name)) throw new Error(`RNG stream name must match [a-z_]+, got ${JSON.stringify(name)}`);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`RNG stream index must be a non-negative integer, got ${n}`);
  const hex = sha256Hex(`${RNG_SEEDING_VERSION}|seed=${seed}|stream=${name}|n=${n}`);
  const words = [0, 1, 2, 3].map((i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16) >>> 0);
  if ((words[0]! | words[1]! | words[2]! | words[3]!) === 0) words[0] = 1;
  return [words[0]!, words[1]!, words[2]!, words[3]!];
}

/**
 * A stream for one draw keyed by a stable string (D157: a wrestler's personal pay factor by his ID, a counter's answer by
 * its deal's key), fixed by the seed, the name and the key alone: "<seeding version>|seed=<seed>|stream=<name>|key=<key>".
 * It touches no world stream, so drawing it never moves another draw.
 */
export function seedKeyedStream(seed: number, name: string, key: string): RngStreamState {
  assertSeed(seed);
  if (!/^[a-z_]+$/.test(name)) throw new Error(`RNG stream name must match [a-z_]+, got ${JSON.stringify(name)}`);
  if (!/^[A-Za-z0-9_/.-]+$/.test(key)) throw new Error(`RNG stream key must match [A-Za-z0-9_/.-]+, got ${JSON.stringify(key)}`);
  const hex = sha256Hex(`${RNG_SEEDING_VERSION}|seed=${seed}|stream=${name}|key=${key}`);
  const words = [0, 1, 2, 3].map((i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16) >>> 0);
  if ((words[0]! | words[1]! | words[2]! | words[3]!) === 0) words[0] = 1;
  return [words[0]!, words[1]!, words[2]!, words[3]!];
}

/** Initial states for every named stream of a world. */
export function seedStreams(seed: number): RngStates {
  const out = {} as Record<StreamName, RngStreamState>;
  for (const name of STREAM_NAMES) out[name] = seedStream(seed, name);
  return Object.freeze(out);
}

/** Open stream objects from states (copies; the input is never mutated). */
export type RngStreams = Readonly<Record<StreamName, RngStream>>;

export function openStreams(states: RngStates): RngStreams {
  const out = {} as Record<StreamName, RngStream>;
  for (const name of STREAM_NAMES) out[name] = new RngStream(states[name]);
  return out;
}

export function snapshotStreams(streams: RngStreams): RngStates {
  const out = {} as Record<StreamName, RngStreamState>;
  for (const name of STREAM_NAMES) out[name] = streams[name].snapshot();
  return Object.freeze(out);
}

/** Records every draw it hands out from `src`, unchanged, so the same draws can be replayed to a second computation. */
export class RngRecorder implements RngSource {
  readonly log: Array<['u' | 'f' | 'n', number]> = [];
  constructor(private readonly src: RngSource) {}
  nextUint32(): number { const v = this.src.nextUint32(); this.log.push(['u', v]); return v; }
  nextFloat(): number { const v = this.src.nextFloat(); this.log.push(['f', v]); return v; }
  normal(): number { const v = this.src.normal(); this.log.push(['n', v]); return v; }
}
/** Hands out a recorded sequence again, refusing any other order of calls. */
export class RngReplay implements RngSource {
  private i = 0;
  constructor(private readonly log: ReadonlyArray<readonly ['u' | 'f' | 'n', number]>) {}
  private next(kind: 'u' | 'f' | 'n'): number {
    const e = this.log[this.i++];
    if (!e || e[0] !== kind) throw new Error('RngReplay: drawn in a different order from the recording');
    return e[1];
  }
  nextUint32(): number { return this.next('u'); }
  nextFloat(): number { return this.next('f'); }
  normal(): number { return this.next('n'); }
}
