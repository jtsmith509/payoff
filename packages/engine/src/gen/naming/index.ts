/**
 * Naming generator: coherent real names, ring names and gimmicks, venues,
 * promotions, territories, shows, feuds and real cities for the 1950s US
 * territory era (docs/NAMING.md).
 *
 * Every generator is pure: it takes an `RngSource` and a small
 * `NamingContext` ({ era, region }) and returns plain data. The same stream
 * state and inputs always give the same output. Nothing here is wired into
 * world generation yet.
 */
export * from './types';
export * from './text';
export { NamePool, TIER_WEIGHTS, chance, drawUnique, pick, pickWeighted, randomIndex, tiered, words, type Weighted } from './random';
export { CULTURES, AMERICAN_FIRST_FEMALE, AMERICAN_FIRST_MALE, americanFirstPool, heritageFirstPool, type CultureData } from './cultures/index';
export * from './regions';
export * from './blocklist';
export * from './people';
export * from './ring-names';
export * from './venues';
export * from './organizations';
export * from './events';
export * from './cities';
