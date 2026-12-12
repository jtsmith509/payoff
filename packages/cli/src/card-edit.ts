/**
 * A harness's edit of a card's bouts (the belt and Three Saturdays harnesses). The promos on the card follow: one
 * whose speaker or target is no longer on the card is dropped, and under the promo rules (D211) one whose place no
 * longer holds (its bout gone, or its speaker, or for a promo before a bout his target, no longer in it) loses its
 * place and runs at the old default, before the first match, so the card stays valid.
 */
import { placeOf, type Card, type MatchBooking, type SegmentBooking } from '@payoff/engine';

/** Whether a promo's place still holds on these bouts (the rule `promoProblems` checks). */
function placeHolds(s: SegmentBooking, matches: readonly MatchBooking[]): boolean {
  const p = placeOf(s);
  if (!p) return true;
  const m = matches.find((x) => x.id === p.matchId);
  if (!m) return false;
  return p.when === 'after' ? m.wrestlers.includes(s.wrestlerId) : m.wrestlers.includes(s.wrestlerId) || (s.targetId !== undefined && m.wrestlers.includes(s.targetId));
}

/** The card with these bouts, its promos kept valid. */
export function withMatches(card: Card, matches: MatchBooking[]): Card {
  const on = new Set(matches.flatMap((m) => m.wrestlers));
  const segments = card.segments
    ?.filter((g) => on.has(g.wrestlerId) && (g.targetId === undefined || on.has(g.targetId)))
    .map((g) => { if (placeHolds(g, matches)) return g; const { at: _at, ...rest } = g; return rest; });
  return { ...card, matches, ...(card.segments ? { segments } : {}) };
}
