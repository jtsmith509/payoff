/**
 * Run identity (brief §3.3): recorded in every output. Same identity on a pinned
 * engine build → byte-identical outputs.
 */
export interface RunIdentity {
  readonly seed: number;
  readonly scenarioId: string;
  readonly engineVersion: string;
  readonly rulesetVersion: string;
  readonly constantsHash: string;
}

export function runIdentityKey(id: RunIdentity): string {
  return `seed=${id.seed} scenario=${id.scenarioId} engine=${id.engineVersion} ruleset=${id.rulesetVersion} constants=${id.constantsHash.slice(0, 12)}`;
}
