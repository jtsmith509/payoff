/**
 * Book this feud (D209): a feud's match this week, put into the builder's card. Pure; main.ts owns the builder.
 */
import { pairKey, type BoutPlan, type MatchBooking } from '@payoff/engine';
import type { ScriptBeat } from './plans';

export type BookFeudResult =
  | { kind: 'placed'; slots: Array<BoutPlan | null>; at: number }
  | { kind: 'ask'; bouts: Array<{ at: number; wrestlers: readonly [string, string] | undefined; locked: boolean }> }
  | { kind: 'booked'; at: number };

/** The feud's bout: this week's beat locked when it has one (the blowoff on its big-show week), else the booker's to call. */
function feudBout(pair: readonly [string, string], beat: ScriptBeat | null, blowoff: boolean): BoutPlan {
  if (!beat) return { wrestlers: [pair[0], pair[1]] };
  return { wrestlers: [pair[0], pair[1]], plannedWinner: beat.winner, finish: beat.finish, locked: true, ...(blowoff && beat.finish !== 'draw' ? { blowoff: true, blowoffBy: 'owner' as const } : {}) };
}

/**
 * Book a feud into a card's slots (top-down, the main event first): the first open bout; the bout it's already in; or,
 * on a full card, the bouts to choose one to replace (locked ones flagged, so the page can ask first).
 */
export function bookFeudSlot(slots: ReadonlyArray<BoutPlan | null>, pair: readonly [string, string], beat: ScriptBeat | null, blowoff: boolean): BookFeudResult {
  const key = pairKey(pair[0], pair[1]);
  const had = slots.findIndex((x) => !!x?.wrestlers && pairKey(x.wrestlers[0], x.wrestlers[1]) === key);
  if (had >= 0) return { kind: 'booked', at: had };
  const at = slots.findIndex((x) => x === null);
  if (at < 0) return { kind: 'ask', bouts: slots.map((x, k) => ({ at: k, wrestlers: x?.wrestlers, locked: !!x?.locked })) };
  return { kind: 'placed', slots: replaceFeudSlot(slots, at, pair, beat, blowoff), at };
}

/**
 * The slots with the feud's bout in slot `at` (the owner chose which bout it replaces). A wrestler works one bout a card:
 * another bout that books one of the pair is cleared, for the booker to fill again, unless the owner locked it.
 */
export function replaceFeudSlot(slots: ReadonlyArray<BoutPlan | null>, at: number, pair: readonly [string, string], beat: ScriptBeat | null, blowoff: boolean): Array<BoutPlan | null> {
  const books = (x: BoutPlan) => [...(x.wrestlers ?? []), ...(x.one ? [x.one] : [])].some((w) => w === pair[0] || w === pair[1]);
  const out = slots.map((x, k) => (k !== at && x && !x.locked && books(x) ? null : x));
  out[at] = feudBout(pair, beat, blowoff);
  return out;
}

/**
 * A full card's bouts as the builder's slots (D209), the main event first (a card lists its matches opener first): each
 * as the booker booked it, his to change, so booking a feud into one keeps the rest of his card.
 */
export function cardSlots(matches: readonly MatchBooking[]): BoutPlan[] {
  return [...matches].reverse().map((m) => ({
    wrestlers: m.wrestlers, plannedWinner: m.plannedWinner, finish: m.finish, minutes: m.minutes, minutesBy: 'booker' as const,
    ...(m.blowoff ? { blowoff: true, blowoffBy: 'booker' as const } : {}),
    ...(m.stip ? { stip: m.stip } : {}), ...(m.falls ? { falls: m.falls } : {}), ...(m.moves ? { moves: m.moves } : {}),
  }));
}
