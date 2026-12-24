/**
 * Picture cards (D194): a Port Quinlan Wrestling series handed out at Saturday shows. Each card is kept exactly as it
 * was issued (the name, billing, pitch and portrait of that week), so a later turn, a new ring name or a lost belt
 * never reprints it. Pure: the page gathers the facts and asks these functions what the printer issues.
 */

import { lineWords } from './finish-words';
import { billChanges, type ShowBill } from './bill';
import type { MatchLine, WeekReport } from './report';

/** How the portrait was drawn when the card was printed. */
export interface CardPortrait { alignment: 'face' | 'heel'; masked: boolean; age?: number }

export interface PictureCard {
  v: 1;
  /** The number in the run's checklist, from 1. */
  no: number;
  /** The series: the year of the run it was issued in (1952 → series 1). */
  series: number;
  /** The week of the Saturday that issued it, and that Saturday's civil date ("1952-04-26"). */
  week: number; date: string;
  /** The hall that handed it out. */
  venue: string; town: string;
  kind: 'portrait' | 'champion' | 'guest' | 'rivals';
  /** The wrestler, and everything printed, as of that week. */
  id: string; name: string;
  /** The line under the name: "Young Contender", "Technical Wrestler", or the title's name on a champion's card. */
  line: string;
  from: string; height: string; weight: string;
  /** The pitch, in the promotion's public voice: one or two sentences. */
  pitch: string[];
  portrait: CardPortrait;
  /** A champion's card: the week his reign began, so it's issued once a reign. */
  reign?: number;
  /** The rivals' card (I472): the other half of the Classic's main event, as he was billed that night. */
  other?: { id: string; name: string; portrait: CardPortrait };
  /** A new portrait's reason (I472): the side he has crossed to since his last card, or a new ring name. */
  change?: 'face' | 'heel' | 'name';
  /** A master's card (D196): the signature move it bills him with, so it's issued once a move. */
  move?: string;
}

/** One series ink per year, so a second year's cards look like a new issue. */
const SERIES_INKS = ['#7a2430', '#1f4e79', '#2f5d3a', '#5b3a8a', '#8a5a14', '#20605e'] as const;
export const seriesInk = (series: number): string => SERIES_INKS[(Math.max(1, series) - 1) % SERIES_INKS.length]!;
export const CARD_CREAM = '#efe6d2';
/** What a card's picture is printed in: its series' ink, or black for a new portrait (I472). */
export const pictureInk = (c: Pick<PictureCard, 'series' | 'change'>): string => (c.change ? '#241f1b' : seriesInk(c.series));

/** The opening series' size. */
export const OPENING_SERIES = 6;

/** A wrestler as the printer bills him that week. */
export interface CardSubject { id: string; name: string; line: string; from: string; height: string; weight: string; pitch: readonly string[]; portrait: CardPortrait }
/** The Saturday that hands the cards out. */
export interface CardNight { week: number; series: number; date: string; venue: string; town: string }

/**
 * The opening series (D194): the first Saturday's six, in billing order (the main event's pair first, then down the
 * card), topped up from `others` (best first) when the card has fewer than six names. Nothing once a card exists.
 */
export function openingSeries(cards: readonly PictureCard[], night: CardNight, billed: readonly CardSubject[], others: readonly CardSubject[]): PictureCard[] {
  if (cards.length) return [];
  const seen = new Set<string>(), pick: CardSubject[] = [];
  for (const s of [...billed, ...others]) {
    if (pick.length >= OPENING_SERIES) break;
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    pick.push(s);
  }
  return pick.map((s, i) => card(i + 1, night, 'portrait', s));
}

/** A champion's card (D194): once per reign, at the first Saturday on or after it began. */
export function championCard(cards: readonly PictureCard[], night: CardNight, holder: CardSubject, reign: number, title: string): PictureCard | null {
  if (cards.some((c) => c.kind === 'champion' && c.id === holder.id && c.reign === reign)) return null;
  return { ...card(nextNumber(cards), night, 'champion', { ...holder, line: title }), reign };
}

/** A visiting star's guest card (D192): once, at his first Saturday. */
export function guestCard(cards: readonly PictureCard[], night: CardNight, guest: CardSubject): PictureCard | null {
  if (cards.some((c) => c.kind === 'guest' && c.id === guest.id)) return null;
  return card(nextNumber(cards), night, 'guest', { ...guest, line: 'Guest Star' });
}

/**
 * A local's next card (D192): a new printing for the man who faced the visiting star and headlines the first Saturday
 * after he left, its pitch saying so. Once a night for a man.
 */
export function nextCard(cards: readonly PictureCard[], night: CardNight, local: CardSubject, faced: string): PictureCard | null {
  if (cards.some((c) => c.id === local.id && c.week === night.week)) return null;
  return card(nextNumber(cards), night, 'portrait', { ...local, pitch: [faced, ...local.pitch] });
}

/**
 * The Classic's card of two (I472): both main eventers as the bill had them, once a Classic. A substitute on the night
 * never gets onto it, because the bill was printed first.
 */
export function rivalsCard(cards: readonly PictureCard[], night: CardNight, a: CardSubject, b: CardSubject, event: string, pitch: readonly string[]): PictureCard | null {
  if (cards.some((c) => c.kind === 'rivals' && c.week === night.week)) return null;
  return { ...card(nextNumber(cards), night, 'rivals', { ...a, line: event, from: '', height: '', weight: '', pitch }), other: { id: b.id, name: b.name, portrait: { ...b.portrait } } };
}

/** What the back of the Classic's card says: how the advertised match came out and what it was for. Null: it never ran as billed. */
export function classicPitch(m: Pick<MatchLine, 'a' | 'b' | 'winner' | 'finish' | 'minutes' | 'stip' | 'falls' | 'firstFall'> | null, stake: string | undefined): string[] {
  if (!m) return ['Printed before the change of bill. The Courier has who worked.'];
  const how = lineWords(m).long;
  return [`${m.winner ?? (m.finish === 'no_contest' ? 'The match' : 'The two')} ${how}.`, ...(stake ? [`${stake}.`] : [])];
}

/**
 * The rivals' card from the Classic's own bill and results (I472). The two are the ones advertised, under the names on
 * the bill. If a substitute worked, or the match never ran, the card says so and leaves the night to the Courier.
 */
export function classicCard(cards: readonly PictureCard[], night: CardNight, bill: ShowBill, rep: WeekReport, subjectOf: (id: string) => CardSubject | null): PictureCard | null {
  const top = bill.bouts[0];
  if (bill.kind !== 'tentpole' || !bill.advertised || !top) return null;
  const a = subjectOf(top.ids[0]), b = subjectOf(top.ids[1]);
  if (!a || !b) return null;
  const ran = billChanges(bill, rep).some((x) => x.id === top.id) ? null : rep.nights.find((n) => n.kind === 'tentpole')?.matches.find((m) => m.id === top.id) ?? null;
  return rivalsCard(cards, night, { ...a, name: top.a }, { ...b, name: top.b }, bill.event ?? 'The Classic', classicPitch(ran, top.title));
}

/**
 * New portraits (I472): anybody who has turned or changed his ring name since his last card gets a new one at the next
 * Saturday. The old card stays as it was issued, and the new one says which it is.
 */
export function newPortraits(cards: readonly PictureCard[], night: CardNight, roster: readonly CardSubject[]): PictureCard[] {
  const out: PictureCard[] = [];
  for (const s of roster) {
    const last = cards.findLast((c) => c.id === s.id && c.kind !== 'rivals');
    if (!last || last.kind === 'guest') continue;
    const change = last.name !== s.name ? 'name' as const : last.portrait.alignment !== s.portrait.alignment ? s.portrait.alignment : null;
    if (!change) continue;
    const was = change === 'name' ? `Billed as ${last.name} on card No. ${last.no}.` : `${change === 'heel' ? 'Cheered' : 'Booed'} here when card No. ${last.no} was printed.`;
    out.push({ ...card(nextNumber([...cards, ...out]), night, 'portrait', { ...s, pitch: [was, s.pitch[1] ?? s.pitch[0] ?? ''] }), change });
  }
  return out;
}

/** Every card a wrestler is on, oldest first. */
export const cardsWith = (cards: readonly PictureCard[], id: string): PictureCard[] => cards.filter((c) => c.id === id || c.other?.id === id);

export const nextNumber = (cards: readonly PictureCard[]): number => cards.reduce((m, c) => Math.max(m, c.no), 0) + 1;

function card(no: number, n: CardNight, kind: PictureCard['kind'], s: CardSubject): PictureCard {
  return { v: 1, no, series: n.series, week: n.week, date: n.date, venue: n.venue, town: n.town, kind, id: s.id, name: s.name, line: s.line, from: s.from, height: s.height, weight: s.weight, pitch: [...s.pitch].slice(0, 2), portrait: { ...s.portrait } };
}

const isStr = (x: unknown): x is string => typeof x === 'string';
const isInt = (x: unknown): x is number => Number.isInteger(x);
const isPortrait = (x: unknown): x is CardPortrait => {
  const p = x as CardPortrait | null;
  return typeof p === 'object' && p !== null && (p.alignment === 'face' || p.alignment === 'heel') && typeof p.masked === 'boolean';
};
const isOther = (x: unknown): boolean => {
  const o = x as Record<string, unknown> | null;
  return typeof o === 'object' && o !== null && isStr(o.id) && isStr(o.name) && isPortrait(o.portrait);
};
/** A card from a save, checked field by field; anything damaged is left out. */
export function validCard(x: unknown): x is PictureCard {
  if (typeof x !== 'object' || x === null) return false;
  const c = x as Record<string, unknown>;
  return c.v === 1 && isInt(c.no) && (c.no as number) >= 1 && isInt(c.series) && isInt(c.week) && isStr(c.date) && isStr(c.venue) && isStr(c.town)
    && (c.kind === 'rivals' ? isOther(c.other) : c.other === undefined && (c.kind === 'portrait' || c.kind === 'champion' || c.kind === 'guest')) && isStr(c.id) && isStr(c.name) && isStr(c.line) && isStr(c.from) && isStr(c.height) && isStr(c.weight)
    && Array.isArray(c.pitch) && c.pitch.every(isStr) && isPortrait(c.portrait)
    && (c.reign === undefined || isInt(c.reign)) && (c.move === undefined || isStr(c.move)) && (c.change === undefined || c.change === 'face' || c.change === 'heel' || c.change === 'name');
}

/**
 * The run's sponsor, printed on every back (D194): a local business, the same for the whole run.
 */
const SPONSORS = [
  ['Kessler\'s Drug Store', 'Water Street'], ['Ritter Brothers Meat Market', 'Market Square'], ['Dolan\'s Tavern', 'Pier Road'],
  ['Harmon Shoe Repair', 'Front Street'], ['Union Lunch', 'Depot Street'], ['Marsh Radio & Appliance', 'Main Street'],
  ['Brandt\'s Bakery', 'Elm Street'], ['Corrigan Motor Sales', 'Bridge Street'],
] as const;
export function sponsorLine(seed: number, town: string): string {
  const [name, street] = SPONSORS[((seed % SPONSORS.length) + SPONSORS.length) % SPONSORS.length]!;
  return `Compliments of ${name}, ${street}, ${town}`;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let texN = 0;
/**
 * The card's front (viewBox 128×176): the series ink on cream, a large portrait with a coarse print screen, the ring
 * name, the line under it, and the number. `portrait` is the ink portrait's markup, drawn to fill 112×112; `belt`
 * draws the champion's belt across the portrait's shoulders. The rivals' card takes the second man's portrait as `other`:
 * each gets a slanted half of the frame, his face at its middle. A new portrait is a closer picture, turned the other way
 * and printed in black, so nobody mistakes it for the card before it.
 */
export function cardFrontSvg(c: PictureCard, portrait: string, label: string, stock?: string, other?: string): string {
  const ink = seriesInk(c.series), id = `pc${++texN}`, sid = `pcs${texN}`;
  const rivals = c.kind === 'rivals';
  /** The size at which a name fits the card's width: about .66em a capital in the bold serif, never wider than 112. */
  const sizeOf = (text: string) => Math.max(7, Math.floor((112 / (text.length * 0.66)) * 2) / 2);
  const nameAt = (text: string, y: number, most: number) => {
    const name = text.toUpperCase(), size = Math.min(most, sizeOf(text));
    const fit = name.length * 0.66 * size > 112 ? ' textLength="112" lengthAdjust="spacingAndGlyphs"' : '';
    return `<text x="64" y="${y}" text-anchor="middle" class="pc-name" font-size="${size}"${fit} fill="${ink}">${esc(name)}</text>`;
  };
  let s = `<svg class="pc-front" viewBox="0 0 128 176" role="img" aria-label="${esc(label)}">`;
  s += `<defs><pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".55" fill="${CARD_CREAM}"/></pattern>`;
  // the painted stock (BACKLOG 76, scenes batch 4), tiled, when the page passes it; plain cream otherwise
  if (stock) s += `<pattern id="${sid}" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${stock}" x="0" y="0" width="256" height="256" preserveAspectRatio="none"/></pattern>`;
  if (rivals) s += `<clipPath id="${id}a"><path d="M8 8h61L57 120H8z"/></clipPath><clipPath id="${id}b"><path d="M72 8h48v112H60z"/></clipPath>`;
  else if (c.change) s += `<clipPath id="${id}a"><path d="M8 8h112v112H8z"/></clipPath>`;
  s += '</defs>';
  s += `<rect width="128" height="176" rx="5" fill="${stock ? `url(#${sid})` : CARD_CREAM}"/>`;
  s += `<rect x="6" y="6" width="116" height="116" fill="${ink}"/>`;
  if (rivals) s += `<g clip-path="url(#${id}a)"><g transform="translate(-23 8)">${portrait}</g></g><g clip-path="url(#${id}b)"><g transform="translate(38 8)">${other ?? ''}</g></g><path d="M69 6h3L60 122h-3z" fill="${CARD_CREAM}"/>`;
  else if (c.change) s += `<g clip-path="url(#${id}a)"><g transform="translate(134 -1) scale(-1.25 1.25)">${portrait}</g></g>`;
  else s += `<g transform="translate(8 8)">${portrait}</g>`;
  // the coarse screen: the portrait carries the print texture, the lettering stays crisp
  s += `<rect x="8" y="8" width="112" height="112" fill="url(#${id})" opacity=".35"/>`;
  if (c.kind === 'champion') {
    s += `<path d="M14 104q50-14 100 0v9q-50-14-100 0z" fill="${ink}" stroke="${CARD_CREAM}" stroke-width=".8"/>`;
    s += `<ellipse cx="64" cy="104" rx="15" ry="10" fill="${CARD_CREAM}"/><ellipse cx="64" cy="104" rx="12" ry="7.6" fill="${ink}"/><ellipse cx="64" cy="103" rx="6.5" ry="3.6" fill="${CARD_CREAM}" opacity=".85"/>`;
  }
  // the number, in a white circle on the portrait's corner
  s += `<circle cx="113" cy="15" r="9" fill="${CARD_CREAM}" stroke="${ink}" stroke-width="1.2"/><text x="113" y="18.6" text-anchor="middle" class="pc-no" fill="${ink}">${c.no}</text>`;
  if (c.kind === 'guest') {
    // the guest's ribbon across the portrait's top corner
    s += `<path d="M6 30L30 6h14L6 44z" fill="${CARD_CREAM}"/><text x="18" y="26" transform="rotate(-45 18 26)" text-anchor="middle" class="pc-line" fill="${ink}">GUEST</text>`;
  }
  // Neither rival is billed over the other: both names print at the longer one's size, down to 9.
  if (rivals) s += `${nameAt(c.name, 135, Math.min(11, Math.max(9, sizeOf(c.other!.name))))}<text x="64" y="143.5" text-anchor="middle" class="pc-line pc-title" fill="${ink}">VS.</text>${nameAt(c.other!.name, 154, Math.min(11, Math.max(9, sizeOf(c.name))))}`;
  else s += nameAt(c.name, c.kind === 'champion' ? 141 : 143, 13);
  s += `<text x="64" y="${rivals ? 166 : c.kind === 'champion' ? 155 : 158}" text-anchor="middle" class="pc-line" fill="${ink}">${esc(c.kind === 'champion' ? 'CHAMPION' : (rivals && c.line.startsWith(`${c.town} `) ? c.line.slice(c.town.length + 1) : c.line).toUpperCase())}</text>`;
  if (c.kind === 'champion') s += `<text x="64" y="166" text-anchor="middle" class="pc-line pc-title" fill="${ink}">${esc(c.line)}</text>`;
  s += `<rect x="2.5" y="2.5" width="123" height="171" rx="4" fill="none" stroke="${ink}" stroke-width=".8" opacity=".5"/>`;
  return `${s}</svg>`;
}
