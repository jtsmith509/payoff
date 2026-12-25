/**
 * The promo rows (D211), pure: a promo is a row in the running order, anchored to a bout (before or after it), so it
 * moves with its bout. This file places the rows, flips a promo between the bout above and the bout below, says what
 * a promo still needs, counts the show's minutes, and words a promo on the card and in the results.
 */
import type { Constants } from '@payoff/constants';
import type { CardKind, PromoEffect, SegmentBooking } from '@payoff/engine';
import type { Difficulty } from './save';

/** A promo being booked: every choice but its id may still be open. */
export interface PromoDraft {
  id: string;
  wrestlerId?: string;
  targetId?: string | null;
  focus?: 'self' | 'match';
  tone?: 'over' | 'heat';
  at?: { before: string } | { after: string };
  /** Its pairing left a rebuilt card, so it lost its place (the row says so until it has one again). */
  left?: true;
}

/** A row of the running order: a bout by its slot, or a promo by its id. */
export type OrderRow = { kind: 'bout'; slot: number; id: string } | { kind: 'promo'; id: string };

/** A bout as the promo rows read it: its id and, once booked, its two wrestlers. */
export interface BoutRef { readonly id: string; readonly wrestlers?: readonly string[] }

const anchorOf = (at: PromoDraft['at']): { id: string; when: 'before' | 'after' } | null =>
  !at ? null : 'before' in at ? { id: at.before, when: 'before' } : { id: at.after, when: 'after' };

/** The running order: a promo above its `before` bout or below its `after` bout, several at one place in their array order; unplaced ones last. */
export function orderRows(slots: readonly { id: string }[], promos: readonly PromoDraft[]): OrderRow[] {
  const ids = new Set(slots.map((s) => s.id));
  const at = (id: string, when: 'before' | 'after') => promos.filter((p) => { const a = anchorOf(p.at); return a?.id === id && a.when === when; });
  const rows: OrderRow[] = [];
  slots.forEach((s, slot) => {
    for (const p of at(s.id, 'before')) rows.push({ kind: 'promo', id: p.id });
    rows.push({ kind: 'bout', slot, id: s.id });
    for (const p of at(s.id, 'after')) rows.push({ kind: 'promo', id: p.id });
  });
  for (const p of promos) { const a = anchorOf(p.at); if (!a || !ids.has(a.id)) rows.push({ kind: 'promo', id: p.id }); }
  return rows;
}

const isBout = (r: OrderRow | undefined): r is { kind: 'bout'; slot: number; id: string } => r?.kind === 'bout';

/**
 * A new promo at row `index` (the number of rows above it): after the nearest bout above, or before the first bout at
 * the top. Its place in the array keeps it below the promos above it and above those below it at the same place.
 */
export function insertPromo(promos: readonly PromoDraft[], index: number, rows: readonly OrderRow[], id: string): PromoDraft[] {
  const above = rows.slice(0, index).reverse().find(isBout);
  const firstBout = rows.find(isBout);
  const at: PromoDraft['at'] = above ? { after: above.id } : firstBout ? { before: firstBout.id } : undefined;
  const draft: PromoDraft = { id, ...(at ? { at } : {}) };
  const next = rows.slice(index).find((r): r is { kind: 'promo'; id: string } => r.kind === 'promo');
  const pos = next ? promos.findIndex((p) => p.id === next.id) : -1;
  const out = [...promos];
  out.splice(pos < 0 ? out.length : pos, 0, draft);
  return out;
}

/** Between two bouts: after the one above ↔ before the one below. At the top or bottom of the card it stays. */
export function flipPlace(p: PromoDraft, rows: readonly OrderRow[]): PromoDraft {
  const a = anchorOf(p.at);
  if (!a) return p;
  const ids = rows.filter(isBout).map((r) => r.id);
  const k = ids.indexOf(a.id);
  if (k < 0) return p;
  if (a.when === 'after' && k + 1 < ids.length) return { ...p, at: { before: ids[k + 1]! } };
  if (a.when === 'before' && k > 0) return { ...p, at: { after: ids[k - 1]! } };
  return p;
}

/** The bouts on either side of a promo's place. */
function sides(p: PromoDraft, slots: readonly BoutRef[]): { above?: BoutRef; below?: BoutRef } {
  const a = anchorOf(p.at);
  const k = a ? slots.findIndex((s) => s.id === a.id) : -1;
  if (!a || k < 0) return {};
  return a.when === 'after' ? { above: slots[k], below: slots[k + 1] } : { above: slots[k - 1], below: slots[k] };
}

/**
 * The place a promo's choices point to, between the same two bouts: after the bout above when its speaker worked it;
 * else before the bout below when he qualifies for it (he's in it, or he targets one of its wrestlers); else none
 * (anywhere there has no placement effect, so the caller keeps the promo where it is).
 */
export function defaultPlace(p: PromoDraft, slots: readonly BoutRef[]): PromoDraft['at'] {
  const { above, below } = sides(p, slots);
  const w = p.wrestlerId;
  if (!w) return undefined;
  if (above?.wrestlers?.includes(w)) return { after: above.id };
  if (below?.wrestlers && (below.wrestlers.includes(w) || (p.targetId && below.wrestlers.includes(p.targetId)))) return { before: below.id };
  return undefined;
}

/** A bout dropped from the card: the promos anchored to it lose their place (the editor asks for a new one). */
export function dropBout(promos: readonly PromoDraft[], boutId: string): PromoDraft[] {
  return promos.map((p) => { if (anchorOf(p.at)?.id !== boutId) return p; const { at: _at, ...rest } = p; return rest; });
}

/** Null when the promo is complete; else its first missing step, in words. */
export function promoReady(p: PromoDraft, slots: readonly { id: string }[]): string | null {
  if (!p.wrestlerId) return 'needs a speaker';
  if (!p.focus) return 'needs a focus';
  if (!p.tone) return 'needs a tone';
  const a = anchorOf(p.at);
  if (!a || !slots.some((s) => s.id === a.id)) return 'needs a place';
  return null;
}

/** The minutes n promos take from the show. */
export const promoMinutes = (n: number, c: Pick<Constants, 'PROMO_MINUTES'>): number => n * c.PROMO_MINUTES;

/** The show's minutes with its promos, and whether one more promo would go over (and so cost match minutes or a match). */
export function timeWithPromos(matchMinutes: readonly number[], promos: number, kind: CardKind, c: Pick<Constants, 'PROMO_MINUTES' | 'SHOW_MINUTES_LOOP' | 'SHOW_MINUTES_BIG'>): { used: number; limit: number; over: boolean; costsMatch: boolean } {
  const matches = matchMinutes.reduce((a, b) => a + b, 0);
  const used = matches + promoMinutes(promos, c);
  const limit = kind === 'loop' ? c.SHOW_MINUTES_LOOP : c.SHOW_MINUTES_BIG;
  return { used, limit, over: used > limit, costsMatch: used + c.PROMO_MINUTES > limit };
}

/** A promo's row on the card, e.g. "Promo · The Weasel on Sunny Sam Hale · sells the match · heat · 3 min · after Graves–Radford". */
export function promoRowWords(p: PromoDraft, nameOf: (id: string) => string, boutName: (id: string) => string, c: Pick<Constants, 'PROMO_MINUTES'>): string {
  const who = p.wrestlerId ? `${nameOf(p.wrestlerId)}${p.targetId ? ` on ${nameOf(p.targetId)}` : ''}` : 'no speaker yet';
  const a = anchorOf(p.at);
  return ['Promo', who,
    ...(p.focus ? [p.focus === 'self' ? 'a self-promo' : 'sells the match'] : []),
    ...(p.tone ? [p.tone === 'over' ? 'gets over' : 'heat'] : []),
    `${c.PROMO_MINUTES} min`,
    ...(a && p.wrestlerId ? [`${a.when} ${boutName(a.id)}`] : []),
  ].join(' · ');
}

/**
 * A Star Power change as a number: whole points, one decimal under one (a week's match push is a few tenths, which
 * "+0" would hide), "+0" only when it rounds to nothing.
 */
export const starPowerText = (x: number): string => {
  const r = Math.abs(x) < 0.95 ? Math.round(x * 10) / 10 : Math.round(x);
  const t = Math.abs(r) < 1 && r !== 0 ? Math.abs(r).toFixed(1) : String(Math.abs(r));
  return r < 0 ? `−${t}` : `+${t}`;
};
const signed = starPowerText;
const muchly = (x: number): string => (Math.abs(x) < 0.05 ? 'unchanged' : `${x < 0 ? 'down' : 'up'} ${Math.abs(x) >= 3 ? 'a lot' : 'a little'}`);

/**
 * What a promo did, for the results: "The Weasel's promo: Star Power +2; the feud cooled; Sunny Sam Hale −1 Star
 * Power". On Hard the numbers are words ("up a little", "down a lot").
 */
export function promoResultLine(e: PromoEffect, nameOf: (id: string) => string, level: Difficulty, townOf: (id: string) => string = (id) => id): string {
  const who = nameOf(e.wrestlerId);
  if (!e.ran) return `${who}'s promo didn't go on: ${who} wasn't there`;
  const hard = level === 'hard';
  const parts = [`Drawing Power ${hard ? muchly(e.starPower) : signed(e.starPower)}`];
  if (e.feud !== 'none') parts.push(`the feud ${e.feud}`);
  if (e.targetId && e.targetStarPower !== 0) parts.push(`${nameOf(e.targetId)} ${hard ? muchly(e.targetStarPower) : `${signed(e.targetStarPower)} Drawing Power`}`);
  // The promo ends (D218): the lift where it landed.
  if (e.opened !== undefined) parts.push(`opened the show, ${hard ? 'warmed the house for the first bout' : `first bout ${openerText(e.opened)}`}`);
  if (e.closed && e.closed.towns.length) parts.push(`closed the show, ${hard ? 'sent the crowd home wanting the next show' : `next crowd ${liftShare(e.closed.lift)} in ${andList(e.closed.towns.map(townOf))}`}`);
  return `${who}'s promo: ${parts.join('; ')}`;
}

/** A first bout's lift in stars, to the hundredth (the opener's lift is a few hundredths of a star). */
const liftStars = (x: number): string => `${x < -0.005 ? '−' : '+'}${(Math.round(Math.abs(x) * 100) / 100).toFixed(2)}★`;
/** Under this an opener's lift would read "+0.00★" or "+0.01★": a weak first bout, which the lift barely moves (D218). */
const OPENER_SHOWN = 0.015;
/** An opener's lift: to the hundredth from +0.02★, "under +0.02★" below it (never "+0.00★" for a lift that counts). */
const openerText = (x: number): string => (x < OPENER_SHOWN ? 'under +0.02★' : liftStars(x));
/** A crowd's lift as a whole percent. */
const liftShare = (x: number): string => `+${Math.round(x * 100)}%`;
/** "A", "A and B", "A, B and C". */
const andList = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The promo ends (D218), the editor's line for a promo at an end of the card: before the first bout it opens the show
 * and lifts that bout; after the main event it closes the show and lifts each of the card's towns' next crowd. Normal
 * gives the numbers (the first bout's lift at the booker's forecast), Easy the range (the forecast's low and high; a crowd
 * already at the doors gains nothing), Hard the words. A promo at an end whose place doesn't count (`counts` false: the
 * speaker, or before the first bout his target, isn't in that bout) says what it needs instead.
 */
export function spotLine(spot: 'opens' | 'closes', level: Difficulty, o: { readonly opener: { readonly low: number; readonly mid: number; readonly high: number } | null; readonly closer: number; readonly towns: readonly string[]; readonly counts?: boolean }): string {
  // At an end, but its place doesn't count there (D211): what it needs.
  if (o.counts === false) return spot === 'opens' ? 'At the top of the show: opens it only with the speaker or his target in the first bout' : 'At the end of the show: closes it only with the speaker in the main event';
  if (spot === 'opens') {
    if (level === 'hard' || !o.opener) return 'Opens the show: warms the house for the first bout';
    const { low, mid, high } = o.opener;
    // A weak first bout gains little: the line says so rather than "+0.00★".
    if (level === 'easy' ? high < OPENER_SHOWN : mid < OPENER_SHOWN) return 'Opens the show: first bout under +0.02★ (a weak bout gains little)';
    if (level !== 'easy') return `Opens the show: first bout ${liftStars(mid)}`;
    return `Opens the show: first bout ${low < OPENER_SHOWN ? `up to ${liftStars(high)}` : `${liftStars(low)} to ${liftStars(high)}`}`;
  }
  if (level === 'hard') return 'Closes the show: sends the crowd home wanting the next show';
  const where = o.towns.length ? `in ${andList(o.towns)}` : 'here';
  return `Closes the show: next crowd ${where} ${level === 'easy' ? `+0% to ${liftShare(o.closer)}` : liftShare(o.closer)}`;
}

/**
 * The promo ends (D218): the line of a night whose crowd a closing promo lifted. The lift is on demand, before the house
 * cap: a night already full held no more, so its line claims no extra crowd and gives the house as it was.
 */
export function closerNightLine(lift: number, level: Difficulty, attendance?: number, capacity?: number): string {
  if (attendance !== undefined && capacity !== undefined && capacity > 0 && attendance >= capacity) {
    return level === 'hard' ? 'A full house: the last closing promo here had no room to bring more'
      : `A full house, ${attendance.toLocaleString('en-US')} of ${capacity.toLocaleString('en-US')}: the last closing promo here lifted demand ${liftShare(lift)}, but the hall held no more`;
  }
  return level === 'hard' ? 'The last closing promo here brought them back' : `Crowd ${liftShare(lift)} from the last closing promo here`;
}

/** A booked segment as a draft to edit. */
export function toDraft(s: SegmentBooking): PromoDraft {
  return { id: s.id, wrestlerId: s.wrestlerId, ...(s.targetId ? { targetId: s.targetId } : {}), ...(s.focus ? { focus: s.focus } : {}), ...(s.tone ? { tone: s.tone } : {}), ...(s.at ? { at: { ...s.at } as PromoDraft['at'] } : {}) };
}

/** A finished draft as the card's segment; null while a step is open. */
export function toSegment(p: PromoDraft): SegmentBooking | null {
  if (!p.wrestlerId || !p.focus || !p.tone || !p.at) return null;
  return { id: p.id, wrestlerId: p.wrestlerId, ...(p.targetId ? { targetId: p.targetId } : {}), focus: p.focus, tone: p.tone, at: { ...p.at } as SegmentBooking['at'] & object };
}

/**
 * The booker's promos as drafts: a placed one as it is; an unplaced one after its speaker's bout, else before its target's,
 * else after the last bout (where it has no placement effect).
 */
export function seedDrafts(segments: readonly SegmentBooking[], bouts: readonly BoutRef[]): PromoDraft[] {
  return segments.map((s) => {
    const d = toDraft(s);
    if (d.at) return d;
    const own = bouts.find((b) => b.wrestlers?.includes(s.wrestlerId));
    const theirs = s.targetId ? bouts.find((b) => b.wrestlers?.includes(s.targetId!)) : undefined;
    const last = bouts[bouts.length - 1];
    const at: PromoDraft['at'] = own ? { after: own.id } : theirs ? { before: theirs.id } : last ? { after: last.id } : undefined;
    return at ? { ...d, at } : d;
  });
}

/** The engine's placement rule: after a bout its speaker works; before one he works or his target works. */
export function placeHolds(p: PromoDraft, bouts: readonly BoutRef[]): boolean {
  const a = anchorOf(p.at);
  const b = a ? bouts.find((x) => x.id === a.id) : undefined;
  if (!a || !b || !p.wrestlerId) return false;
  const has = (w: string | null | undefined) => !!w && !!b.wrestlers?.includes(w);
  return has(p.wrestlerId) || (a.when === 'before' && has(p.targetId));
}

/** The card's promos: every ready draft, its place kept only where it holds (elsewhere a row has no placement effect). */
export function segmentsOf(drafts: readonly PromoDraft[], bouts: readonly BoutRef[]): SegmentBooking[] {
  return drafts.flatMap((p) => {
    const s = toSegment(p);
    if (!s) return [];
    if (placeHolds(p, bouts)) return [s];
    const { at: _at, ...rest } = s;
    return [rest];
  });
}

const pairOf = (b: BoutRef | undefined) => (b?.wrestlers ? [...b.wrestlers].sort().join('|') : null);

/**
 * A card rebuilt with new bout ids: each promo goes to its pairing's new bout, the same side of it. With that pairing gone,
 * one between two who still meet goes after their own bout (I475); any other is unplaced and marked `left` (not anchored
 * to the old id, which the new card may give another bout).
 */
export function remapPromos(drafts: readonly PromoDraft[], from: readonly BoutRef[], to: readonly BoutRef[]): PromoDraft[] {
  return drafts.map((p) => {
    const a = anchorOf(p.at);
    if (!a) return p;
    const key = pairOf(from.find((b) => b.id === a.id));
    const next = key ? to.find((b) => pairOf(b) === key) : undefined;
    const { at: _at, left: _left, ...rest } = p;
    if (next) return { ...rest, at: a.when === 'after' ? { after: next.id } : { before: next.id } };
    const own = p.wrestlerId && p.targetId ? to.find((b) => b.wrestlers?.includes(p.wrestlerId!) && b.wrestlers.includes(p.targetId!)) : undefined;
    return own ? { ...rest, at: { after: own.id } } : { ...rest, left: true };
  });
}

/** A target must be on the card (in a bout, or speaking): one who left is dropped from the promo, and the promo named. */
export function fitTargets(drafts: readonly PromoDraft[], workers: ReadonlySet<string>): { drafts: PromoDraft[]; dropped: string[] } {
  const speakers = new Set(drafts.flatMap((p) => (p.wrestlerId ? [p.wrestlerId] : [])));
  const dropped: string[] = [];
  const out = drafts.map((p) => {
    if (!p.targetId || workers.has(p.targetId) || speakers.has(p.targetId)) return p;
    dropped.push(p.id);
    const { targetId: _t, ...rest } = p;
    return rest;
  });
  return { drafts: out, dropped };
}

/** A new promo's id on card `cardId`: one past the highest of its owner promos. */
export function newPromoId(cardId: string, drafts: readonly { id: string }[]): string {
  const re = new RegExp(`^${cardId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-P(\\d+)$`);
  const n = Math.max(0, ...drafts.map((p) => Number(re.exec(p.id)?.[1] ?? 0)));
  return `${cardId}-P${n + 1}`;
}

/**
 * The promo one of a pair cuts on the other, and the card it's on (the bout row's heat forecast reads its focus and
 * place from it), or null. The first found, across the cards in order.
 */
export function pairPromoOf<K extends { readonly segments?: readonly SegmentBooking[] }>(cards: readonly (K | undefined)[], a: string, b: string): { seg: SegmentBooking; card: K } | null {
  for (const card of cards) {
    const seg = card?.segments?.find((s) => s.targetId !== undefined && ((s.wrestlerId === a && s.targetId === b) || (s.wrestlerId === b && s.targetId === a)));
    if (card && seg) return { seg, card };
  }
  return null;
}
