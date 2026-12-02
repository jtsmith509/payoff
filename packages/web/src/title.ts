/**
 * The championship on the page (D138): which bout of a big card is for the title, and how its results read. Pure: no
 * DOM or storage. The engine's rules decide what counts; this only keeps the owner's cards legal and words the results.
 */
import type { Card, Championship, MatchBooking, SimEvent, World } from '@payoff/engine';
import { nameIn, townIn } from './report';

/** The promotion's title, if it has one. */
export const titleOf = (w: World | null | undefined): Championship | undefined => w?.promotion?.title;

/** Whether this bout could be the title match: on a big card, with the champion in it, or any bout while it's vacant. */
export const canBeTitleBout = (t: Championship | undefined, kind: Card['kind'], m: Pick<MatchBooking, 'wrestlers'>): boolean =>
  !!t && kind !== 'loop' && (t.holder === null || m.wrestlers.includes(t.holder));

/**
 * Keeps a card's title match legal after an edit: none on the loop or without a title; at most one; and if the champion
 * was swapped out of it, it moves to his bout on the card (or comes off). It never puts one on a card that had none.
 */
export function keepTitleLegal(kind: Card['kind'], matches: readonly MatchBooking[], t: Championship | undefined): MatchBooking[] {
  const off = (m: MatchBooking): MatchBooking => { const { title: _t, ...rest } = m; return rest; };
  const flagged = matches.findIndex((m) => m.title);
  if (flagged < 0) return [...matches];
  if (!t || kind === 'loop') return matches.map(off);
  const keep = canBeTitleBout(t, kind, matches[flagged]!) ? flagged : matches.findIndex((m) => t.holder !== null && m.wrestlers.includes(t.holder));
  return matches.map((m, k) => (k === keep ? { ...m, title: true as const } : off(m)));
}

/** A new big card's title match, the booker's way: the champion's bout, or the main event while it's vacant. */
export function withTitleMatch(card: Card, t: Championship | undefined): Card {
  if (!t || card.kind === 'loop' || card.matches.some((m) => m.title) || !card.matches.length) return card;
  const k = t.holder === null ? card.matches.length - 1 : card.matches.findIndex((m) => m.wrestlers.includes(t.holder!));
  if (k < 0) return card;
  return { ...card, matches: card.matches.map((m, i) => (i === k ? { ...m, title: true as const } : m)) };
}

/** Sets or clears the title on one bout; setting it clears any other. */
export const setTitleBout = (matches: readonly MatchBooking[], id: string, on: boolean): MatchBooking[] =>
  matches.map((m) => { const { title: _t, ...rest } = m; return m.id === id && on ? { ...rest, title: true as const } : rest; });

const HOW: Record<string, string> = { clean: 'clean', dirty: 'with a dirty finish', dq: 'by disqualification', no_contest: 'in a no contest' };
const LEFT: Record<string, string> = { retired: 'retired', departed: 'left the promotion', released: 'was released' };

/** One line for a title event, as the week's results tell it. */
export function titleLine(w: World, e: SimEvent): string | null {
  const p = e.payload as { title?: string; from?: string | null; to?: string; holder?: string | null; challenger?: string | null; finish?: string; reason?: string; townId?: string };
  const name = (id: string | null | undefined) => nameIn(w, id);
  const belt = `the ${p.title ?? 'championship'}`;
  const where = p.townId ? ` in ${townIn(w, p.townId)}` : '';
  const loser = (winner: string) => e.participants.find((x) => x !== winner) ?? null;
  switch (e.type) {
    case 'title_change':
      return p.from == null
        ? `${name(p.to)} won the vacant ${p.title ?? 'championship'}, beating ${name(loser(p.to!))} ${HOW[p.finish ?? ''] ?? ''}${where}: a new champion.`.replace(/ {2,}/g, ' ')
        : `${name(p.to)} beat ${name(p.from)} ${HOW[p.finish ?? ''] ?? ''}${where} and won ${belt}: a new champion.`.replace(/ {2,}/g, ' ');
    case 'title_defense':
      if (p.holder == null) return `${Cap(belt)} is still vacant: the match ended ${HOW[p.finish ?? ''] ?? p.finish}, and a title is only won on a clean or a dirty win.`;
      if (p.finish === 'dq') return `${name(p.challenger)} won by disqualification${where}, but a title doesn't change hands on a DQ: ${name(p.holder)} is still champion.`;
      if (p.finish === 'no_contest') return `${name(p.holder)} vs ${name(p.challenger)}${where} ended in a no contest: ${name(p.holder)} is still champion.`;
      return `${name(p.holder)} kept ${belt}, beating ${name(p.challenger)} ${HOW[p.finish ?? ''] ?? ''}${where}.`.replace(/ {2,}/g, ' ');
    case 'title_vacated':
      return `${name(p.holder)} ${LEFT[p.reason ?? ''] ?? 'left'}: ${belt} is vacant until it's won at a big show.`;
    default:
      return null;
  }
}
const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The reigns that began in absolute weeks [from, to]. */
export const reignsWon = (t: Championship | undefined, from: number, to: number) => (t?.lineage ?? []).filter((r) => r.won >= from && r.won <= to);
