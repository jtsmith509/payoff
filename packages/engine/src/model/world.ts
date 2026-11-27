import { openStreams, seedStreams, snapshotStreams, type RngStates, type RngStreams } from '../core/rng';
import type { RunIdentity } from './run-identity';
import type { Promotion, Town, WrestlerState } from './types';

/**
 * The world state (brief §5). Grows with each build step; character traits,
 * relationships and estimates arrive in steps 3, 4 and 8.
 *
 * The append-only event log and the ledger are not stored in the world: each
 * `tick` returns that week's events and ledger entries, and the runner keeps
 * them. The world carries the next sequence numbers so IDs stay unique and
 * stable across the whole run.
 */
export interface World {
  readonly identity: RunIdentity;
  /** Completed weeks; 0 = before the first simulated week. The next tick simulates week `week + 1`. */
  readonly week: number;
  /** Every named stream's state. Returned updated by `tick`. */
  readonly rng: RngStates;
  /** 'folded' is a valid terminal outcome (spec §5.7); no further ticks run. */
  readonly status: 'running' | 'folded';
  readonly nextEventSeq: number;
  readonly nextLedgerSeq: number;
  /** The loop's towns in loop order (Town A first). */
  readonly towns: readonly Town[];
  /** Every wrestler ever in the world, keyed by stable ID (retired and departed included). */
  readonly wrestlers: Readonly<Record<string, WrestlerState>>;
  readonly promotion: Promotion | null;
}

export interface Territory {
  readonly week?: number;
  readonly towns: readonly Town[];
  readonly wrestlers: readonly WrestlerState[];
  readonly promotion: Promotion;
}

/** Builds week 0. The identity is copied and frozen, so later edits to the caller's object can't change the world. */
export function createWorldShell(identity: RunIdentity): World {
  const id: RunIdentity = Object.freeze({
    seed: identity.seed,
    scenarioId: identity.scenarioId,
    engineVersion: identity.engineVersion,
    rulesetVersion: identity.rulesetVersion,
    constantsHash: identity.constantsHash,
  });
  return Object.freeze({
    identity: id,
    week: 0,
    rng: seedStreams(id.seed),
    status: 'running',
    nextEventSeq: 1,
    nextLedgerSeq: 1,
    towns: Object.freeze([]),
    wrestlers: Object.freeze({}),
    promotion: null,
  });
}

/**
 * A world with a hand-built territory (fixtures; step 3 adds procedural
 * generation). `week` lets a fixture start mid-run, e.g. at week 22 so the next
 * tick is the brief's worked week 23.
 */
export function createWorld(identity: RunIdentity, territory: Territory): World {
  const shell = createWorldShell(identity);
  const wrestlers: Record<string, WrestlerState> = {};
  for (const w of territory.wrestlers) {
    if (wrestlers[w.id]) throw new Error(`createWorld: duplicate wrestler id ${w.id}`);
    wrestlers[w.id] = Object.freeze({ ...w });
  }
  for (const id of territory.promotion.roster) if (!wrestlers[id]) throw new Error(`createWorld: roster id ${id} has no wrestler`);
  if (territory.towns.length !== 5) throw new Error(`createWorld: the loop needs 5 towns, got ${territory.towns.length}`);
  const week = territory.week ?? 0;
  if (!Number.isSafeInteger(week) || week < 0) throw new Error(`createWorld: week must be a non-negative integer, got ${week}`);
  return Object.freeze({
    ...shell,
    week,
    towns: Object.freeze(territory.towns.map((t) => Object.freeze({ ...t }))),
    wrestlers: Object.freeze(wrestlers),
    promotion: Object.freeze({ ...territory.promotion, roster: Object.freeze([...territory.promotion.roster].sort()) }),
  });
}

/**
 * Run `fn` with streams opened from `world.rng` and return the result plus a new
 * world carrying the advanced stream states. The input world is never mutated,
 * so calling this twice on the same world gives the same output.
 *
 * Intended use: once per tick, at the tick boundary, so a week opens one set of
 * streams and commits them once.
 */
export function withRng<T>(world: World, fn: (rng: RngStreams) => T): { world: World; result: T } {
  const streams = openStreams(world.rng);
  const result = fn(streams);
  return { world: Object.freeze({ ...world, rng: snapshotStreams(streams) }), result };
}
