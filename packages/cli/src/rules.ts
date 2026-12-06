/**
 * The scenario harnesses' shared rules switch (I276): with `--moves on|off`, each harness starts its scenario as a new
 * game does (Harbor City's style, the premise, town and style-fit rules, and Presence for Channel 6), with or without the
 * move rules (D196), so its two runs differ only in the moves. Without the flag a harness runs as it was built.
 *
 * `--halls on|off` (D198) does the same for the hall rules, on top of the move rules (a new game has both): `--halls
 * off` is a new game's rules before the hall rent, `--halls on` today's.
 */
import { HARBOR_STYLE } from '@payoff/engine';

export interface PageRules { style?: typeof HARBOR_STYLE; premises?: true; townMemory?: true; styleFit?: true; moves?: true; halls?: true }
let mode: 'on' | 'off' | null = null;
let halls: 'on' | 'off' | null = null;
export function setHarnessMoves(on: boolean): void { mode = on ? 'on' : 'off'; }
/** The hall rules' switch; it brings the move rules on with it unless `--moves` said otherwise. */
export function setHarnessHalls(on: boolean): void { halls = on ? 'on' : 'off'; if (mode === null) mode = 'on'; }
/** The move rules' mode (null: the harness runs as built). */
export const harnessMoves = (): 'on' | 'off' | null => mode;
/** The hall rules' mode (null: not asked). */
export const harnessHalls = (): 'on' | 'off' | null => halls;
/** The new game's rules to spread into a scenario start, or nothing when no `--moves` or `--halls` was given. */
export function pageRules(): PageRules {
  if (mode === null) return {};
  return { style: HARBOR_STYLE, premises: true, townMemory: true, styleFit: true, ...(mode === 'on' ? { moves: true as const } : {}), ...(halls === 'on' ? { halls: true as const } : {}) };
}
/** What `barsOf` reads off a harness's runs: the rules they start under. */
export const pageWorld = (): { moves?: true; halls?: true } => { const r = pageRules(); return { ...(r.moves ? { moves: r.moves } : {}), ...(r.halls ? { halls: r.halls } : {}) }; };
