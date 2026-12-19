/**
 * The held Cards after an Office change (D180): the owner's edited bouts stay, the ones left as the booker had them are
 * the booker's new ones. The promos come with the bouts: the owner's own when changed, else the booker's new ones, each kept
 * legal on the bouts that came back (`fitPromos`). Before this the booker's new promos were pinned beside the owner's bouts
 * unchanged, and the week refused to run (the 0.66.0 iPad playtest: "promo after C5-L-4 must be by one of its two").
 */
import { fitPromos, type BoutPlan, type Card, type MatchBooking, type WeekAnswers } from '@payoff/engine';
import { cardSlots } from './book-feud';
import { fitTargets, seedDrafts, toSegment, type PromoDraft } from './promos';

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

interface RestoredCard extends HeldMerge {
  lost: Array<readonly [string, string]>;
  slots?: Array<BoutPlan | null>;
  promos?: PromoDraft[];
}

/**
 * New promotions can lose several wrestlers in one Office change. Keep each legal edit independently. If a replacement
 * would double-book someone, let the booker fill around the owner's locks, or return those locks to the builder.
 */
export function restoreEditedCard(mine: Card, was: Card | undefined, now: Card, sig: (m: MatchBooking) => string,
  works: (ids: readonly string[]) => boolean, options: {
    owned?: (m: MatchBooking) => boolean;
    promos?: PromoDraft[];
    rebook?: (slots: Array<BoutPlan | null>, promoRows?: number) => Card | null;
  } = {}): RestoredCard {
  const lost: RestoredCard['lost'] = [];
  const edits = mine.matches.map((m, i) => {
    const before = was?.matches[i];
    if (before && sig(m) === sig(before) && !options.owned?.(m)) return null;
    if (!works(m.wrestlers)) { lost.push(m.wrestlers); return null; }
    return m;
  });
  const kept = edits.filter(Boolean).length;
  const rows = options.promos?.filter(p => !p.wrestlerId || works([p.wrestlerId]));
  const own = JSON.stringify(mine.segments ?? []) !== JSON.stringify(was?.segments ?? [])
    ? (mine.segments ?? []).filter(s => works([s.wrestlerId])) : undefined;
  let base = now, slots: RestoredCard['slots'];
  if (kept) {
    const matches = now.matches.map((m, i) => edits[i] ?? m);
    const ids = matches.flatMap(m => m.wrestlers);
    if (edits.length === matches.length && new Set(ids).size === ids.length && new Set(matches.map(m => m.id)).size === matches.length) {
      base = { ...now, matches };
    } else {
      // The builder counts down from the main event. Remove empty positions first on a smaller card.
      slots = cardSlots(mine.matches).map((s, k) => edits[edits.length - 1 - k]
        ? { ...s, locked: true, minutesBy: 'owner' as const, blowoffBy: 'owner' as const } : null);
      while (slots.length > Math.max(kept, now.matches.length)) slots.splice(slots.lastIndexOf(null), 1);
      while (slots.length < now.matches.length) slots.push(null);
      const booked = options.rebook?.(slots, rows?.length ?? own?.length);
      if (booked) { base = booked; slots = undefined; }
    }
    // Builder slots omit the title and a shorter card renumbers the bouts. Restore the owner's checkbox by pair
    // before the Office checks eligibility against this week's champion.
    const choice = mine.matches.some(m => m.title) ? edits.find(m => m?.title) : edits.find((m, i) => m && was?.matches[i]?.title);
    if (choice && !slots) {
      const bout = base.matches.find(m => choice.wrestlers.every(id => m.wrestlers.includes(id)));
      if (bout) base = { ...base, matches: base.matches.map(({ title: _title, ...m }) =>
        m.id === bout.id && choice.title ? { ...m, title: choice.title } : m) };
    }
  }
  const workers = new Set(base.matches.flatMap(m => m.wrestlers));
  // A speaker can appear solely for a promo. Targets can be speakers too. Fit places after dropping unavailable targets.
  const fitted = fitTargets(rows ?? own ?? [], workers);
  // An approved segment with no place still runs. Only an unfinished editor row needs all its steps first.
  const selected = rows ? fitted.drafts.flatMap(p => toSegment(p) ?? []) : own ? own.map(s => {
    if (!fitted.dropped.includes(s.id)) return s;
    const { targetId: _t, ...rest } = s;
    return rest;
  }) : (base.segments ?? []).filter(s => workers.has(s.wrestlerId) && (!s.targetId || workers.has(s.targetId)));
  const segments = fitPromos(selected, base.matches);
  const placed = seedDrafts(segments, base.matches);
  const promos = rows ? fitted.drafts.map(p => placed.find(s => s.id === p.id) ?? p) : undefined;
  const { segments: _s, ...rest } = base;
  return { card: { ...rest, ...(segments.length ? { segments } : {}) }, kept, again: slots ? 0 : base.matches.length - kept,
    lost, ...(slots ? { slots } : {}), ...(promos ? { promos } : {}) };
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
