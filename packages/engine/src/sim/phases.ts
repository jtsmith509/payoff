/**
 * The four match phases (spec §4.2): opening, heat/control, comeback, finish,
 * with their weights w_k (Σ = 1). Shared by the match model (step 5) and the
 * relationship updates that read per-phase choices (spec §3.3, §3.4).
 */
export const PHASES = ['opening', 'heat', 'comeback', 'finish'] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_WEIGHTS: readonly [number, number, number, number] = [0.1, 0.25, 0.25, 0.4];
