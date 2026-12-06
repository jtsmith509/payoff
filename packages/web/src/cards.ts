/**
 * Picture cards (D194): a Harbor City Wrestling series handed out at Saturday shows. Each card is kept exactly as it
 * was issued (the name, billing, pitch and portrait of that week), so a later turn, a new ring name or a lost belt
 * never reprints it. Pure: the page gathers the facts and asks these functions what the printer issues.
 */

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
  kind: 'portrait' | 'champion' | 'guest';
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
  /** A master's card (D196): the signature move it bills him with, so it's issued once a move. */
  move?: string;
}

/** One series ink per year, so a second year's cards look like a new issue. */
const SERIES_INKS = ['#7a2430', '#1f4e79', '#2f5d3a', '#5b3a8a', '#8a5a14', '#20605e'] as const;
export const seriesInk = (series: number): string => SERIES_INKS[(Math.max(1, series) - 1) % SERIES_INKS.length]!;
export const CARD_CREAM = '#efe6d2';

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
 * A master's card (D196 step 4): the next printing for a man who ended a feud with his move, billed "Master of the
 * Airplane Spin" and its pitch saying how. Once a move for a man, and once a night.
 */
export function masterCard(cards: readonly PictureCard[], night: CardNight, s: CardSubject, move: string, line: string, pitch: string): PictureCard | null {
  if (cards.some((c) => c.id === s.id && (c.move === move || c.week === night.week))) return null;
  return { ...card(nextNumber(cards), night, 'portrait', { ...s, line, pitch: [pitch, ...s.pitch] }), move };
}

export const nextNumber = (cards: readonly PictureCard[]): number => cards.reduce((m, c) => Math.max(m, c.no), 0) + 1;

function card(no: number, n: CardNight, kind: PictureCard['kind'], s: CardSubject): PictureCard {
  return { v: 1, no, series: n.series, week: n.week, date: n.date, venue: n.venue, town: n.town, kind, id: s.id, name: s.name, line: s.line, from: s.from, height: s.height, weight: s.weight, pitch: [...s.pitch].slice(0, 2), portrait: { ...s.portrait } };
}

const isStr = (x: unknown): x is string => typeof x === 'string';
const isInt = (x: unknown): x is number => Number.isInteger(x);
/** A card from a save, checked field by field; anything damaged is left out. */
export function validCard(x: unknown): x is PictureCard {
  if (typeof x !== 'object' || x === null) return false;
  const c = x as Record<string, unknown>, p = c.portrait as Record<string, unknown> | null;
  return c.v === 1 && isInt(c.no) && (c.no as number) >= 1 && isInt(c.series) && isInt(c.week) && isStr(c.date) && isStr(c.venue) && isStr(c.town)
    && (c.kind === 'portrait' || c.kind === 'champion' || c.kind === 'guest') && isStr(c.id) && isStr(c.name) && isStr(c.line) && isStr(c.from) && isStr(c.height) && isStr(c.weight)
    && Array.isArray(c.pitch) && c.pitch.every(isStr) && typeof p === 'object' && p !== null && (p.alignment === 'face' || p.alignment === 'heel') && typeof p.masked === 'boolean'
    && (c.reign === undefined || isInt(c.reign)) && (c.move === undefined || isStr(c.move));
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
 * draws the champion's belt across the portrait's shoulders.
 */
export function cardFrontSvg(c: PictureCard, portrait: string, label: string): string {
  const ink = seriesInk(c.series), id = `pc${++texN}`;
  const name = c.name.toUpperCase();
  // The name fits the card's width: about .66em a capital in the bold serif, never wider than 112.
  const size = Math.max(7, Math.min(13, Math.floor((112 / (name.length * 0.66)) * 2) / 2));
  const fit = name.length * 0.66 * size > 112 ? ' textLength="112" lengthAdjust="spacingAndGlyphs"' : '';
  let s = `<svg class="pc-front" viewBox="0 0 128 176" role="img" aria-label="${esc(label)}">`;
  s += `<defs><pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".55" fill="${CARD_CREAM}"/></pattern></defs>`;
  s += `<rect width="128" height="176" rx="5" fill="${CARD_CREAM}"/>`;
  s += `<rect x="6" y="6" width="116" height="116" fill="${ink}"/>`;
  s += `<g transform="translate(8 8)">${portrait}</g>`;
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
  s += `<text x="64" y="${c.kind === 'champion' ? 141 : 143}" text-anchor="middle" class="pc-name" font-size="${size}"${fit} fill="${ink}">${esc(name)}</text>`;
  s += `<text x="64" y="${c.kind === 'champion' ? 155 : 158}" text-anchor="middle" class="pc-line" fill="${ink}">${esc(c.kind === 'champion' ? 'CHAMPION' : c.line.toUpperCase())}</text>`;
  if (c.kind === 'champion') s += `<text x="64" y="166" text-anchor="middle" class="pc-line pc-title" fill="${ink}">${esc(c.line)}</text>`;
  s += `<rect x="2.5" y="2.5" width="123" height="171" rx="4" fill="none" stroke="${ink}" stroke-width=".8" opacity=".5"/>`;
  return `${s}</svg>`;
}
