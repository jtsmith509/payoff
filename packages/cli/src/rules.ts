/**
 * The scenario harnesses' shared rules switch (I276): with `--moves on|off`, each harness starts its scenario as a new
 * game does (Port Quinlan's style, the premise, town and style-fit rules, and Presence for Channel 6), with or without the
 * move rules (D196), so its two runs differ only in the moves. Without any flag a harness runs as it was built.
 *
 * `--halls on|off` (D198) does the same for the hall rules, and `--admission on|off` (D199) for the admission rules
 * (Saturday's own price), which bring the hall rules with them. Since 0.60.0 a new game runs the hall and admission
 * rules without the move rules (D203, I302), so neither brings the move rules on: `--moves on` asks for them, the rules
 * 0.59.0's New Game had.
 *
 * `--finishes on|off` (D207) does the same for the finishes rules; asked alone, it brings a new game's other rules (the
 * hall and admission rules, no moves) with it.
 *
 * `--feuds on|off` (D209) the same for the feud rules; asked alone, it brings a new game's other rules (the hall, admission
 * and finishes rules, no moves) with it.
 *
 * `--promos on|off` (D211) the same for the promo rules; asked alone, it brings a new game's other rules (the hall,
 * admission, finishes and feud rules, no moves) with it.
 *
 * `--promo-ends on|off` (D218) the same for the promo ends; asked alone, it brings a new game's other rules (the hall,
 * admission, finishes, feud and promo rules, no moves) with it.
 *
 * `--december on|off` (I489) the same for the December rules, which only Road to December reads.
 */
import { HARBOR_STYLE } from '@payoff/engine';

export interface PageRules { style?: typeof HARBOR_STYLE; premises?: 2; townMemory?: true; styleFit?: true; moves?: true; halls?: true; admission?: true; finishes?: true; feuds?: true; promos?: true; promoEnds?: true; decemberRules?: 'feud-v2' }
let mode: 'on' | 'off' | null = null;
let halls: 'on' | 'off' | null = null;
let admission: 'on' | 'off' | null = null;
let finishes: 'on' | 'off' | null = null;
let feuds: 'on' | 'off' | null = null;
let promos: 'on' | 'off' | null = null;
let promoEnds: 'on' | 'off' | null = null;
let offers = false;
let december = false;
export function setHarnessMoves(on: boolean): void { mode = on ? 'on' : 'off'; }
/** The hall rules' switch; the move rules stay off unless `--moves on` asked for them (a new game since 0.60.0, D203). */
export function setHarnessHalls(on: boolean): void { halls = on ? 'on' : 'off'; if (mode === null) mode = 'off'; }
/** The admission rules' switch; it brings the hall rules on with it unless `--halls` said otherwise, the move rules off. */
export function setHarnessAdmission(on: boolean): void { admission = on ? 'on' : 'off'; if (halls === null) halls = 'on'; if (mode === null) mode = 'off'; }
/** The finishes rules' switch (D207); asked alone, a new game's other rules come with it. */
export function setHarnessFinishes(on: boolean): void { finishes = on ? 'on' : 'off'; if (admission === null) admission = 'on'; if (halls === null) halls = 'on'; if (mode === null) mode = 'off'; }
/** The feud rules' switch (D209); asked alone, a new game's other rules come with it. */
export function setHarnessFeuds(on: boolean): void { feuds = on ? 'on' : 'off'; if (finishes === null) finishes = 'on'; if (admission === null) admission = 'on'; if (halls === null) halls = 'on'; if (mode === null) mode = 'off'; }
/** The promo rules' switch (D211); asked alone, a new game's other rules come with it. */
export function setHarnessPromos(on: boolean): void { promos = on ? 'on' : 'off'; if (feuds === null) feuds = 'on'; if (finishes === null) finishes = 'on'; if (admission === null) admission = 'on'; if (halls === null) halls = 'on'; if (mode === null) mode = 'off'; }
/** The promo ends' switch (D218); asked alone, a new game's other rules come with it. */
export function setHarnessPromoEnds(on: boolean): void { promoEnds = on ? 'on' : 'off'; if (promos === null) promos = 'on'; if (feuds === null) feuds = 'on'; if (finishes === null) finishes = 'on'; if (admission === null) admission = 'on'; if (halls === null) halls = 'on'; if (mode === null) mode = 'off'; }
/** `--offers on` (I439): Channel 6 on the broadcast's offers; asked alone, a new game's other rules come with it. */
export function setHarnessOffers(on: boolean): void { offers = on; if (promoEnds === null) setHarnessPromoEnds(true); }
export const harnessOffers = (): boolean => offers;
/** The December rules' switch (I489); asked alone, a new game's other rules come with it. */
export function setHarnessDecember(on: boolean): void { december = on; if (promoEnds === null) setHarnessPromoEnds(true); }
export const harnessDecember = (): boolean => december;
/** The promo ends' mode (null: not asked). */
export const harnessPromoEnds = (): 'on' | 'off' | null => promoEnds;
/** The promo rules' mode (null: not asked). */
export const harnessPromos = (): 'on' | 'off' | null => promos;
/** The feud rules' mode (null: not asked). */
export const harnessFeuds = (): 'on' | 'off' | null => feuds;
/** The finishes rules' mode (null: not asked). */
export const harnessFinishes = (): 'on' | 'off' | null => finishes;
/** The admission rules' mode (null: not asked). */
export const harnessAdmission = (): 'on' | 'off' | null => admission;
/** The move rules' mode (null: the harness runs as built). */
export const harnessMoves = (): 'on' | 'off' | null => mode;
/** The hall rules' mode (null: not asked). */
export const harnessHalls = (): 'on' | 'off' | null => halls;
/** The new game's rules to spread into a scenario start, or nothing when no `--moves`, `--halls` or `--admission` was given. */
export function pageRules(): PageRules {
  if (mode === null) return {};
  return { style: HARBOR_STYLE, premises: 2, townMemory: true, styleFit: true, ...(mode === 'on' ? { moves: true as const } : {}), ...(halls === 'on' ? { halls: true as const } : {}), ...(admission === 'on' ? { admission: true as const } : {}), ...(finishes === 'on' ? { finishes: true as const } : {}), ...(feuds === 'on' ? { feuds: true as const } : {}), ...(promos === 'on' ? { promos: true as const } : {}), ...(promos === 'on' && promoEnds === 'on' ? { promoEnds: true as const } : {}), ...(december ? { decemberRules: 'feud-v2' as const } : {}) };
}
/** What `barsOf` reads off a harness's runs: the rules they start under. */
export const pageWorld = (): { decemberRules?: 'feud-v2'; moves?: true; halls?: true; admission?: true; finishes?: true; feuds?: true; promos?: true; promoEnds?: true } => { const r = pageRules(); return { ...(r.decemberRules ? { decemberRules: r.decemberRules } : {}), ...(r.moves ? { moves: r.moves } : {}), ...(r.halls ? { halls: r.halls } : {}), ...(r.admission ? { admission: r.admission } : {}), ...(r.finishes ? { finishes: r.finishes } : {}), ...(r.feuds ? { feuds: r.feuds } : {}), ...(r.promos ? { promos: r.promos } : {}), ...(r.promoEnds ? { promoEnds: r.promoEnds } : {}) }; };
