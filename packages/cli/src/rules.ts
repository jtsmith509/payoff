/**
 * The scenario harnesses' shared rules switch (I276): with `--moves on|off`, each harness starts its scenario as a new
 * game does (Harbor City's style, the premise, town and style-fit rules, and Presence for Channel 6), with or without the
 * move rules (D196), so its two runs differ only in the moves. Without the flag a harness runs as it was built.
 */
import { HARBOR_STYLE } from '@payoff/engine';

export interface PageRules { style?: typeof HARBOR_STYLE; premises?: true; townMemory?: true; styleFit?: true; moves?: true }
let mode: 'on' | 'off' | null = null;
export function setHarnessMoves(on: boolean): void { mode = on ? 'on' : 'off'; }
/** The move rules' mode (null: the harness runs as built). */
export const harnessMoves = (): 'on' | 'off' | null => mode;
/** The new game's rules to spread into a scenario start, or nothing when no `--moves` was given. */
export function pageRules(): PageRules {
  if (mode === null) return {};
  return { style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, ...(mode === 'on' ? { moves: true as const } : {}) };
}
