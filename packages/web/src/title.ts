/**
 * The championship on the page (D138): which bout of a big card is for the title, and how its results read. Pure: no
 * DOM or storage. The engine's rules decide what counts; this only keeps the owner's cards legal and words the results.
 */
import { calendarWeek, isTitleBout, titleIdOf, type BookerView, type Card, type Championship, type MatchBooking, type SimEvent, type World } from '@payoff/engine';
import { nameIn, townIn, type WeekReport } from './report';

/** The promotion's title, if it has one. */
export const titleOf = (w: World | null | undefined): Championship | undefined => w?.promotion?.title;

/** The belt as this week's booking sees it, with who may compete. */
export type BookingBelt = Championship & { eligible?: readonly string[] };
/**
 * The title as the week's cards are booked: the world's belt with the holder from the booking-stage view (Codex R11). By
 * then the week has already vacated a champion released or fired at the Office, so the world before the week is stale.
 */
export function bookingBelt(t: Championship | undefined, view: (Pick<BookerView, 'title'> & { readonly calendar?: { readonly week: number } }) | null | undefined): BookingBelt | undefined {
  if (!t) return undefined;
  // A commissioned belt isn't on the line before its crowning night (D168): this week's cards book as if there were none.
  const crowning = view?.title?.crowning ?? t.crowning;
  if (crowning !== undefined && view?.calendar && view.calendar.week < crowning) return undefined;
  if (!view?.title) return t;
  return { ...t, holder: view.title.holder, ...(view.title.eligible ? { eligible: view.title.eligible } : {}) };
}

/** Whether this bout could be the title match: on a big card, both wrestlers eligible, with the champion in it (any bout while vacant). */
export const canBeTitleBout = (t: BookingBelt | undefined, kind: Card['kind'], m: Pick<MatchBooking, 'wrestlers'>): boolean =>
  !!t && kind !== 'loop' && (!t.eligible || m.wrestlers.every((x) => t.eligible!.includes(x))) && (t.holder === null || m.wrestlers.includes(t.holder));

/**
 * Keeps a card's title match legal after an edit: none on the loop or without a title; at most one; and if the champion
 * was swapped out of it, it moves to his bout on the card (or comes off). It never puts one on a card that had none.
 */
export function keepTitleLegal(kind: Card['kind'], matches: readonly MatchBooking[], t: BookingBelt | undefined): MatchBooking[] {
  const off = (m: MatchBooking): MatchBooking => { const { title: _t, ...rest } = m; return rest; };
  const flagged = matches.findIndex((m) => m.title);
  if (flagged < 0) return [...matches];
  if (!t || kind === 'loop') return matches.map(off);
  const keep = canBeTitleBout(t, kind, matches[flagged]!) ? flagged : matches.findIndex((m) => t.holder !== null && m.wrestlers.includes(t.holder) && canBeTitleBout(t, kind, m));
  return matches.map((m, k) => (k === keep ? { ...m, title: titleIdOf(t) } : off(m)));
}

/** A new big card's title match, the booker's way: the champion's bout, or the highest eligible bout while it's vacant. */
export function withTitleMatch(card: Card, t: BookingBelt | undefined): Card {
  if (!t || card.kind === 'loop' || card.matches.some((m) => m.title) || !card.matches.length) return card;
  const fits = card.matches.map((m, i) => (canBeTitleBout(t, card.kind, m) ? i : -1)).filter((i) => i >= 0);
  const k = fits.at(-1);
  if (k === undefined) return card;
  return { ...card, matches: card.matches.map((m, i) => (i === k ? { ...m, title: titleIdOf(t) } : m)) };
}

/** Sets or clears `t` on one bout; setting it clears any other. */
export const setTitleBout = (matches: readonly MatchBooking[], id: string, on: boolean, t: Championship): MatchBooking[] =>
  matches.map((m) => { const { title: _t, ...rest } = m; return m.id === id && on ? { ...rest, title: titleIdOf(t) } : rest; });
/** Whether `m` carries `t` (its ID, or 0.19.0's `true`). */
export const carriesTitle = (m: Pick<MatchBooking, 'title'>, t: Championship | undefined): boolean => !!t && !!m.title && isTitleBout(m, t);

const HOW: Record<string, string> = { clean: 'clean', dirty: 'with a dirty finish', dq: 'by disqualification', no_contest: 'in a no contest' };
const LEFT: Record<string, string> = { retired: 'retired', departed: 'left the promotion', released: 'was released' };

/** One line for a title event, as the week's results tell it. */
export function titleLine(w: World, e: SimEvent): string | null {
  const p = e.payload as { title?: string; from?: string | null; to?: string; holder?: string | null; challenger?: string | null; winnerId?: string | null; finish?: string; reason?: string; townId?: string };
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
      if (p.finish === 'draw') return p.holder == null
        ? `The match ended in a draw${where}. ${Cap(belt)} is still vacant.`
        : `${name(p.holder)} and ${name(p.challenger)} went to a draw${where}. ${name(p.holder)} is still champion.`;
      if (p.holder == null) return `${Cap(belt)} is still vacant: the match ended ${HOW[p.finish ?? ''] ?? p.finish}, and a title is only won on a clean or a dirty win.`;
      // The night's winner is in the event from 0.19.1 (Codex R11); before that, don't guess who won the DQ.
      if (p.finish === 'dq') {
        if (p.winnerId === undefined) return `${name(p.holder)} vs ${name(p.challenger)}${where} ended in a disqualification, and a title doesn't change hands on a DQ: ${name(p.holder)} is still champion.`;
        return p.winnerId === p.holder
          ? `${name(p.holder)} kept ${belt}, beating ${name(p.challenger)} by disqualification${where}.`
          : `${name(p.challenger)} won by disqualification${where}, but a title doesn't change hands on a DQ: ${name(p.holder)} is still champion.`;
      }
      if (p.finish === 'no_contest') return `${name(p.holder)} vs ${name(p.challenger)}${where} ended in a no contest: ${name(p.holder)} is still champion.`;
      return `${name(p.holder)} kept ${belt}, beating ${name(p.challenger)} ${HOW[p.finish ?? ''] ?? ''}${where}.`.replace(/ {2,}/g, ' ');
    case 'title_vacated':
      return `${name(p.holder)} ${LEFT[p.reason ?? ''] ?? 'left'}: ${belt} is vacant until it's won at a big show.`;
    case 'title_commissioned': {
      const c = (e.payload as { crowning?: number }).crowning;
      return `The office announced ${belt}: its first champion is crowned ${c !== undefined ? `at the big show in week ${calendarWeek(c).weekOfYear}` : 'at a big show'}.`;
    }
    default:
      return null;
  }
}
const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The reigns that began in absolute weeks [from, to]. */
export const reignsWon = (t: Championship | undefined, from: number, to: number) => (t?.lineage ?? []).filter((r) => r.won >= from && r.won <= to);

/**
 * 0.19.0 wrote every title DQ as the challenger's win (Codex R11), and its reports kept that sentence. Where the week's
 * own result shows the champion won the DQ, say so; where it can't tell, don't name a winner (Codex R12).
 */
export function legacyDqLine(r: WeekReport, line: string): string {
  const m = /^(.+?) won by disqualification( in [^,]+)?, but a title doesn't change hands on a DQ: (.+?) is still champion\.$/.exec(line);
  if (!m) return line;
  const [, challenger, where = '', holder] = m;
  // Title bouts are Saturday's or the Classic's, never a loop night's (Codex R13): the pair may have met on both.
  const bouts = r.nights.filter((n) => n.kind !== 'loop').flatMap((n) => n.matches).filter((x) => x.finish === 'dq' && [x.a, x.b].includes(challenger!) && [x.a, x.b].includes(holder!));
  if (bouts.length && bouts.every((x) => x.winner === holder)) return `${holder} kept the championship, beating ${challenger} by disqualification${where}.`;
  if (bouts.length && bouts.every((x) => x.winner === challenger)) return line;
  return `${holder} vs ${challenger}${where} ended in a disqualification, and a title doesn't change hands on a DQ: ${holder} is still champion.`;
}

/**
 * What a title bout does to the belt, for a card's preview (BACKLOG 95): a decisive win (clean or dirty) by anyone but
 * the champion changes hands, or crowns a first champion while it's vacant; anything else is only a title match.
 */
export function titleNote(m: Pick<MatchBooking, 'title' | 'finish'> & { plannedWinner?: string }, holder: string | null | undefined, hadChampion = false): string {
  if (!m.title) return '';
  const decisive = (m.finish === 'clean' || m.finish === 'dirty') && !!m.plannedWinner;
  if (decisive && holder === null) return hadChampion ? ' · title match: a new champion' : ' · title match: a first champion';
  if (decisive && holder !== undefined && m.plannedWinner !== holder) return ' · title match: the title changes hands';
  return ' · title match';
}
