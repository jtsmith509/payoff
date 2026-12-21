/**
 * The promo rules (D211, docs/superpowers/specs/2026-12-12-promo-editor-design.md): the owner books each promo's speaker,
 * target, focus (himself or the match), tone (get over or get heat) and place (before or after a match), and a wrestler
 * may appear for a promo only.
 *
 * - Selling the match builds the feud's heat as today's promo does, and gives the speaker a little exposure.
 * - Selling himself gives the speaker much more exposure, fading with each one in a row, and nothing to the feud; aimed
 *   at a feud rival it shows him up, so the feud cools a little and the rival loses a little standing.
 * - On-side tone builds his own side's grade; off-side tone builds the other one and costs a little of his own.
 * - Before a match, a promo lifts that bout's heat tonight; after it, the winner's self push pays more and the loser's
 *   heat promo selling the rematch builds more heat.
 *
 * The promo ends (D218, docs/superpowers/specs/2026-12-14-promo-ends-design.md), their own rules on top: a promo before the
 * night's first bout lifts that bout's rating (the opener warms the house), and a promo after the main event lifts the
 * town's next show's crowd (the closer sells the next show).
 *
 * The constants live here, not in constants.json, so the constants hash (and every older world's) holds; `sim promos`
 * set them (docs/PROMOS-REPORT.md).
 */
import type { Constants } from '@payoff/constants';
import type { Alignment, Card, Division, FinishType, MatchBooking, SegmentBooking } from '../model/types';
import type { World } from '../model/world';
import { sameDivision } from '../sim/card';
import { starsFrom } from '../match/quality';

/** A self push's exposure, × today's segment exposure. */
export const PROMO_SELF_EXPOSURE = 5;
/** A match push's exposure, × today's segment exposure: a little, never nothing. */
export const PROMO_MATCH_EXPOSURE = 0.4;
/** Each self push in a row pays this much of the one before. */
export const PROMO_REPEAT_FADE = 0.6;
/** A self push aimed at a feud rival cools the pair's heat exponent by this share. */
export const PROMO_SHOWUP_COOL = 0.04;
/** A self push aimed at a feud rival costs the rival this share of the speaker's promo exposure, in Star Power. */
export const PROMO_SHOWUP_SP = 0.5;
/** A promo's tone driver on the grade it builds, × Charisma/100 (alignmentDriver is 0.06 a match). */
export const PROMO_TONE_DRIVER = 0.3;
/** An off-side promo's cost to his current side's grade, × Charisma/100. */
export const PROMO_OFFSIDE_COST = 0.12;
/** A promo before a match lifts that bout's heat multiplier tonight by this. */
export const PROMO_BEFORE_LIFT = 1.05;
/** The winner's self push after his match pays this much more. */
export const PROMO_AFTER_WIN = 1.5;
/** The loser's heat promo selling the match after it adds this to the promo term. */
export const PROMO_AFTER_LOSS_TERM = 0.5;
/** The booker's self push goes to a top-two-slot wrestler this far behind the others' Star Power. */
export const BOOKER_SELF_PUSH_GAP = 10;

/**
 * The promo ends (D218): a promo before the night's first bout multiplies that bout's rating by this, tonight. Sized to be
 * noticed (the owner's ruling, 2026-12-14: "Make it noticeable"): +0.05★ or more on a typical first bout, which on an
 * opener is more than one step of a feud's heat.
 */
export const PROMO_OPENER_LIFT = 1.08;
/** The promo ends (D218): a promo after the main event lifts its town's next show's demand by this share. */
export const PROMO_CLOSER_LIFT = 0.02;

/** The promo rules' version 1 (D211). */
export const withPromos = (world: World): World => ({ ...world, promos: { version: 1 } });

/** The promo ends' version 1 (D218); they do nothing without the promo rules. */
export const withPromoEnds = (world: World): World => ({ ...world, promoEnds: { version: 1 } });

/** The two lifts in a world with the promo rules and the promo ends (the harness's sweep values when set); null otherwise. */
export function promoLifts(world: Pick<World, 'promos' | 'promoEnds'>): { opener: number; closer: number } | null {
  if (!world.promos || !world.promoEnds) return null;
  return { opener: world.promoEnds.opener ?? PROMO_OPENER_LIFT, closer: world.promoEnds.closer ?? PROMO_CLOSER_LIFT };
}

/**
 * Which end of the card a promo is at (D218), by its place among `matches` in running order (the opener first): before
 * the first bout opens the show, after the main event closes it. A promo with no place is at neither.
 */
export function promoSpot(s: Pick<SegmentBooking, 'at'>, matches: readonly { readonly id: string }[]): 'opens' | 'closes' | null {
  const p = placeOf(s);
  if (!p || !matches.length) return null;
  if (p.when === 'before' && matches[0]!.id === p.matchId) return 'opens';
  if (p.when === 'after' && matches[matches.length - 1]!.id === p.matchId) return 'closes';
  return null;
}

/**
 * The stars a rating lift adds to a bout expected at `stars` (the rating read back from the star scale, then lifted).
 * Below about 0.82★ the scale reads back a negative rating, which no bout has (its rating is never below 0): none there.
 */
export function openerStars(stars: number, lift: number, c: Pick<Constants, 'STAR_MID' | 'STAR_WIDTH'>): number {
  if (!(stars > 0) || stars >= 5) return 0;
  const m = c.STAR_MID - c.STAR_WIDTH * Math.log(5.3 / stars - 1);
  return Math.max(0, starsFrom(m * lift, c as Constants) - stars);
}

/** A promo's focus, with the old rule's default. */
export const focusOf = (s: Pick<SegmentBooking, 'focus'>): 'self' | 'match' => s.focus ?? 'match';
/** A promo's tone, defaulting to his own side's. */
export const toneOf = (s: Pick<SegmentBooking, 'tone'>, side: Alignment): 'over' | 'heat' => s.tone ?? (side === 'face' ? 'over' : 'heat');
/** The match a promo is placed by, and on which side; null when it has no place (before the first match). */
export function placeOf(s: Pick<SegmentBooking, 'at'>): { readonly matchId: string; readonly when: 'before' | 'after' } | null {
  if (!s.at) return null;
  return 'before' in s.at ? { matchId: s.at.before, when: 'before' } : { matchId: s.at.after, when: 'after' };
}

/**
 * What one promo adds to its pair's heat chapter this week (D211), as the editor and the bout row both forecast it:
 * `term` (a self push adds nothing, a match push counts in full, more after his own loss with heat) and `showUp` (a self
 * push at a rival he's feuding with shows him up). `rival`: the pair has a running program. A drawn bout has no loser,
 * whatever winner it stores, as in the tick.
 */
export function promoHeatPart(
  s: Pick<SegmentBooking, 'wrestlerId' | 'focus' | 'tone' | 'at'>,
  matches: readonly { readonly id: string; readonly wrestlers: readonly string[]; readonly plannedWinner?: string; readonly finish?: FinishType }[],
  side: Alignment,
  rival: boolean,
): { term: number; showUp: number } {
  const focus = focusOf(s), tone = toneOf(s, side), p = placeOf(s);
  const anchor = p?.when === 'after' ? matches.find((m) => m.id === p.matchId && m.wrestlers.includes(s.wrestlerId)) : undefined;
  const afterLoss = anchor !== undefined && anchor.finish !== 'draw' && anchor.plannedWinner !== s.wrestlerId;
  return { term: promoTerm({ focus, afterLoss, tone }), showUp: focus === 'self' && rival ? 1 : 0 };
}

/** The speaker's promo exposure, × today's segment exposure. */
export function promoExposureMult(x: { focus: 'self' | 'match'; streak: number; afterWin: boolean }): number {
  if (x.focus === 'match') return PROMO_MATCH_EXPOSURE;
  return PROMO_SELF_EXPOSURE * PROMO_REPEAT_FADE ** Math.max(0, x.streak) * (x.afterWin ? PROMO_AFTER_WIN : 1);
}

/** The promo's part of the heat chapter, in place of [segment]. */
export function promoTerm(x: { focus: 'self' | 'match'; afterLoss: boolean; tone: 'over' | 'heat' }): number {
  if (x.focus === 'self') return 0;
  return 1 + (x.afterLoss && x.tone === 'heat' ? PROMO_AFTER_LOSS_TERM : 0);
}

/** The weekly drivers a promo adds to his Face and Heel grades. */
export function toneDrivers(x: { side: Alignment; tone: 'over' | 'heat'; charisma: number }): { face: number; heel: number } {
  const k = Math.min(100, Math.max(0, x.charisma)) / 100;
  const builds: Alignment = x.tone === 'over' ? 'face' : 'heel';
  const on = PROMO_TONE_DRIVER * k;
  const cost = builds === x.side ? 0 : -PROMO_OFFSIDE_COST * k;
  return builds === 'face' ? { face: on, heel: x.side === 'heel' ? cost : 0 } : { face: x.side === 'face' ? cost : 0, heel: on };
}

/** A promo's week (D211), as the tick reports it in its `promo_effect` event: what it did, summed over the nights it ran. */
export interface PromoEffect {
  readonly segmentId: string;
  readonly cardId: string;
  readonly wrestlerId: string;
  readonly targetId: string | null;
  readonly focus: 'self' | 'match';
  readonly tone: 'over' | 'heat';
  readonly at: 'before' | 'after' | null;
  /** The bout it was placed before or after (its ID on the card), so the results can show it in the running order. */
  readonly anchorId: string | null;
  /** Whether its place counted on any night it ran. */
  readonly placed: boolean;
  readonly ran: boolean;
  readonly nights: number;
  /** The speaker's Star Power from the promo. */
  readonly starPower: number;
  /** The target's Star Power from it (a feud rival shown up: negative; anyone else: 0). */
  readonly targetStarPower: number;
  readonly feud: 'built' | 'cooled' | 'none';
  /** The drivers it put on his Face and Heel grades. */
  readonly face: number;
  readonly heel: number;
  /** Under the promo ends (D218): it opened the show, and the stars its lift added to the first bout, a mean over the nights it lifted it. */
  readonly opened?: number;
  /** Under the promo ends (D218): it closed the show, and the towns whose next crowd it lifts, by this share. */
  readonly closed?: { readonly lift: number; readonly towns: readonly string[] };
}

/**
 * A card's promos placed legally on these bouts (`promoProblems`' place rule), for bouts that changed under them: a place
 * that still holds stays; otherwise the promo goes to the same side of its speaker's own bout, or, with none, loses its
 * place (it runs before the first match, where anyone may speak). Nothing else about a promo changes. Used when the
 * owner's bouts come back after an Office change beside the booker's new promos.
 */
export function fitPromos(segments: readonly SegmentBooking[], matches: readonly Pick<MatchBooking, 'id' | 'wrestlers'>[]): SegmentBooking[] {
  return segments.map((s) => {
    const p = placeOf(s);
    if (!p) return s;
    const m = matches.find((x) => x.id === p.matchId);
    if (m && (m.wrestlers.includes(s.wrestlerId) || (p.when === 'before' && s.targetId !== undefined && m.wrestlers.includes(s.targetId)))) return s;
    const own = matches.find((x) => x.wrestlers.includes(s.wrestlerId));
    const { at: _at, ...rest } = s;
    return own ? { ...rest, at: p.when === 'after' ? { after: own.id } : { before: own.id } } : rest;
  });
}

/** What `promoProblems` reads about the world. */
export interface PromoCtx {
  /** Whether he can appear tonight: rostered, active, not held for an attraction's date. */
  bookable(id: string): boolean;
  division(id: string): Division | undefined;
}

/** What's wrong with a card's promos under the rules (D211), in words. Without the rules, only the new fields are refused. */
export function promoProblems(card: Pick<Card, 'id' | 'matches' | 'segments'>, rules: boolean, ctx: PromoCtx): string[] {
  const segs = card.segments ?? [];
  if (!rules) return segs.some((s) => s.focus !== undefined || s.tone !== undefined || s.at !== undefined) ? ["this world has no promo rules, so a promo can't choose its focus, tone or place"] : [];
  const out: string[] = [];
  const workers = new Set(card.matches.flatMap((m) => m.wrestlers));
  const speakers = new Set<string>();
  const seen = new Set<string>();
  for (const s of segs) speakers.add(s.wrestlerId);
  for (const s of segs) {
    const who = s.wrestlerId;
    if (seen.has(who)) out.push(`${card.id}: ${who} has two promos on one card`);
    seen.add(who);
    if (!workers.has(who) && !ctx.bookable(who)) out.push(`${card.id}: ${who} can't appear for promo ${s.id} tonight`);
    const t = s.targetId;
    if (t !== undefined) {
      if (t === who) out.push(`${card.id}: ${who} can't aim promo ${s.id} at himself`);
      else if (!sameDivision(ctx.division(who), ctx.division(t))) out.push(`${card.id}: ${who} can't target ${t}, who is in another division`);
      else if (!workers.has(t) && !speakers.has(t)) out.push(`${card.id}: promo ${s.id}'s target ${t} isn't on the card`);
    }
    const p = placeOf(s);
    if (p) {
      const m = card.matches.find((x) => x.id === p.matchId);
      if (!m) out.push(`${card.id}: promo ${s.id} is placed by ${p.matchId}, which isn't on the card`);
      else if (p.when === 'before' && !m.wrestlers.includes(who) && (t === undefined || !m.wrestlers.includes(t))) out.push(`${card.id}: promo ${s.id} is placed before ${m.id}, a bout without ${who} or ${who}'s target`);
      else if (p.when === 'after' && !m.wrestlers.includes(who)) out.push(`${card.id}: promo ${s.id} is placed after ${m.id}, a bout ${who} isn't in`);
    }
  }
  return out;
}
