/**
 * The builder's main event follows the booker's call (audit pass 3). The call panel shows Stan's main event — his pair,
 * winner and finish — so on the main event the builder offers that pair as "The booker's pairing" and marks his winner
 * and finish on it, instead of asking him afresh and getting a different answer. Every other slot, and a pair the call
 * did not name, keeps the fresh ask. Slot 0 is the main event in the builder.
 */
import type { FinishType, MatchBooking } from '@payoff/engine';

const samePair = (x: readonly string[], y: readonly string[]) => x.length === 2 && y.length === 2 && ((x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]));

/** The pair offered as the booker's: his called main event on slot 0 while it can still be booked, else the fresh suggestion. */
export function bookersPair(active: number, proposalMain: Pick<MatchBooking, 'wrestlers'> | undefined,
  usable: (a: string, b: string) => boolean, suggested: readonly [string, string] | undefined): readonly [string, string] | null {
  const w = proposalMain?.wrestlers;
  if (active === 0 && w && w.length === 2 && usable(w[0]!, w[1]!)) return [w[0]!, w[1]!];
  return suggested ?? null;
}

/** The winner and finish marked as the booker's: his call's on slot 0 for the pair he called, else the fresh ask's. */
export function bookersMarks(active: number, pair: readonly [string, string],
  proposalMain: Pick<MatchBooking, 'wrestlers' | 'plannedWinner' | 'finish'> | undefined,
  asked: { plannedWinner?: string; finish?: FinishType } | null): { winner?: string; finish?: FinishType } {
  if (active === 0 && proposalMain && samePair(proposalMain.wrestlers, pair)) return { winner: proposalMain.plannedWinner, finish: proposalMain.finish };
  return { winner: asked?.plannedWinner, finish: asked?.finish };
}

type Suggestable = { wrestlers?: readonly [string, string]; one?: string; plannedWinner?: string; finish?: FinishType };

/**
 * "Suggest this bout" in the booker's one voice (final review): on the main event, an empty slot takes his called pair
 * while it can be booked, and his called pair takes his called winner and finish where the owner hasn't chosen them.
 * `ask` is the fresh suggestion for a slot as it stands; every other case is left to it.
 */
export function bookersSuggestion<T extends Suggestable>(active: number, cur: T | null,
  proposalMain: Pick<MatchBooking, 'wrestlers' | 'plannedWinner' | 'finish'> | undefined,
  usable: (a: string, b: string) => boolean, ask: (slot: T | null) => T | null): T | null {
  const empty = !cur?.wrestlers && !cur?.one;
  const pair = empty ? bookersPair(active, proposalMain, usable, undefined) : cur?.wrestlers ?? null;
  if (active !== 0 || !pair || !proposalMain || !samePair(proposalMain.wrestlers, pair)) return ask(cur);
  const sg = ask({ ...(cur ?? {}), wrestlers: pair } as T);
  if (!sg) return null;
  const m = bookersMarks(active, pair, proposalMain, null);
  return { ...sg, plannedWinner: cur?.plannedWinner ?? m.winner, finish: cur?.finish ?? m.finish };
}
