/**
 * The builder's main event follows the booker's call (audit pass 3). The call panel shows Stan's main event — his pair,
 * winner and finish — so on the main event the builder offers that pair as "The booker's pairing" and marks his winner
 * and finish on it, instead of asking him afresh and getting a different answer. Every other slot, and a pair the call
 * did not name, keeps the fresh ask. Slot 0 is the main event in the builder.
 */
import { bookingReasons, pairKey, returnReason, type Card, type DecemberNote, type FinishType, type MatchBooking, type WeekCards, type World } from '@payoff/engine';
import { forDecember, rematchLine, thisWeek, waitForDecember } from './booker-lines';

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

/** A line of his about one pair on the proposed cards. */
export interface PairReason { readonly pair: readonly [string, string]; readonly text: string }

/** Why one feud waits for the Classic and why he starts another (I489): each said once, on the card where it shows. */
export function decemberReasons(notes: readonly DecemberNote[], cards: WeekCards, seed: number, week: number, name: (id: string) => string): Record<'loop' | 'big', PairReason[]> {
  const out: Record<'loop' | 'big', PairReason[]> = { loop: [], big: [] };
  for (const { why, pair } of notes) {
    const on = (card: Card | undefined) => !!card?.matches.some(m => samePair(m.wrestlers, pair));
    const which = why === 'waits' ? (on(cards.big) ? 'big' : 'loop') : on(cards.loop) || !on(cards.big) ? 'loop' : 'big';
    const words: Record<string, string> = { X: name(pair[0]), Y: name(pair[1]) };
    out[which].push({ pair, text: thisWeek(why === 'waits' ? waitForDecember : forDecember, seed, week).replace(/\b[XY]\b/g, token => words[token]!) });
  }
  return out;
}

/** Index the live proposal by pair. A missing bout alone never proves he passed it over.
 * The played result gets its own reading from the actual bill in report.ts. */
export function proposalLines(world: World, card: Card, name: (id: string) => string, december: readonly PairReason[] = []) {
  const { choices, skipped } = bookingReasons(card);
  const byPair = new Map<string, string[]>();
  const add = (key: string, text: string) => {
    const lines = byPair.get(key) ?? [];
    if (!lines.includes(text)) lines.push(text);
    byPair.set(key, lines);
  };
  for (const { pair, text } of choices) add(pairKey(...pair), text);
  const memory: string[] = [];
  for (const { pair, text } of december) { memory.push(text); add(pairKey(...pair), text); }
  if (world.settledMemory) {
    const week = world.week + 1, title = world.promotion?.title;
    const reign = title?.holder ? title.lineage.at(-1) : undefined;
    const booked = new Set(card.matches.map(m => pairKey(...m.wrestlers)));
    const passed = new Set(skipped.map(pair => pairKey(...pair)));
    for (const rel of world.relationships) {
      const leftOut = passed.has(rel.key);
      if (!leftOut && !booked.has(rel.key)) continue;
      const reason = leftOut ? rel.settled && { ...rel.settled, kind: 'passed' as const }
        : returnReason(rel, week, world.settledMemory, id => world.wrestlers[id]?.turnedWeek,
          reign && reign.holder === title?.holder ? reign : undefined);
      if (!reason || reason.week >= week || (reason.winner !== rel.a && reason.winner !== rel.b)) continue;
      const text = rematchLine(week, reason.week, name(reason.winner), name(reason.winner === rel.a ? rel.b : rel.a),
        reason.kind, 'who' in reason ? name(reason.who) : '');
      memory.push(text);
      add(rel.key, text);
    }
  }
  return { memory, forPair: (a: string, b: string) => byPair.get(pairKey(a, b)) ?? [] };
}
