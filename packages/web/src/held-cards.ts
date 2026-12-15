/**
 * The held Cards after an Office change (D180): the owner's edited bouts stay, the ones left as the booker had them are
 * the booker's new ones. The promos come with the bouts: the owner's own when changed, else the booker's new ones, each kept
 * legal on the bouts that came back (`fitPromos`). Before this the booker's new promos were pinned beside the owner's bouts
 * unchanged, and the week refused to run (the 0.66.0 iPad playtest: "promo after C5-L-4 must be by one of its two").
 */
import { fitPromos, type Card, type MatchBooking, type WeekAnswers } from '@payoff/engine';

export interface HeldMerge { readonly card: Card; readonly kept: number; readonly again: number }

/**
 * `mine` the owner's held card, `was` the proposal that was edited, `now` the booker's proposal for the new office. Null when it
 * can't be merged: a different number of bouts, someone booked twice, or someone who can no longer work.
 */
export function mergeHeld(mine: Card, was: Card | undefined, now: Card, sig: (m: MatchBooking) => string, works: (ids: readonly string[]) => boolean): HeldMerge | null {
  if (!was || mine.matches.length !== now.matches.length || was.matches.length !== now.matches.length) return null;
  let kept = 0, again = 0;
  const matches = mine.matches.map((m, i) => (sig(m) === sig(was.matches[i]!) ? (again++, now.matches[i]!) : (kept++, m)));
  const ids = matches.flatMap((m) => [...m.wrestlers]);
  if (new Set(ids).size !== ids.length || !works(ids)) return null;
  const own = JSON.stringify(mine.segments ?? []) !== JSON.stringify(was.segments ?? []);
  // A promo whose speaker or target came off the card goes with them, as when any bout is changed (keptSegments).
  const on = new Set(ids);
  const segments = fitPromos(((own ? mine.segments : now.segments) ?? []).filter((g) => on.has(g.wrestlerId) && (g.targetId === undefined || on.has(g.targetId))), matches);
  const { segments: _s, ...rest } = now;
  return { card: { ...rest, matches, ...(segments.length ? { segments } : {}) }, kept, again };
}

/** This week's cards answer with each card's promos kept legal on its bouts: how a save made before the fix is repaired. */
export function fitHeldPromos(answers: WeekAnswers): WeekAnswers {
  const cards = answers.cards;
  if (!cards) return answers;
  const fit = (c: Card): Card => {
    if (!c.segments) return c;
    const segments = fitPromos(c.segments, c.matches);
    const { segments: _s, ...rest } = c;
    return { ...rest, ...(segments.length ? { segments } : {}) };
  };
  return { ...answers, cards: { ...cards, loop: fit(cards.loop), ...(cards.big ? { big: fit(cards.big) } : {}) } };
}
