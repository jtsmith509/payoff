import type { TownInput } from '../model/types';

/**
 * The standard 1950s loop [override O27]: the same five towns in every seed,
 * spanning the spec's ranges (populations 20k–400k, capacities 600–4,000; Town A
 * the largest). Fictional names.
 */
export const STANDARD_LOOP: readonly TownInput[] = Object.freeze([
  { id: 'T-A', name: 'Port Quinlan', population: 400_000, capacity: 4_000 },
  { id: 'T-B', name: 'Millbrook', population: 150_000, capacity: 2_500 },
  { id: 'T-C', name: 'Fairview', population: 90_000, capacity: 1_800 },
  { id: 'T-D', name: 'Cedar Falls', population: 50_000, capacity: 1_200 },
  { id: 'T-E', name: 'Lone Pine', population: 20_000, capacity: 600 },
].map((t) => Object.freeze(t)));
