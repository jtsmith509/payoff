/**
 * The full card in pictures (I528), pure: how a match is put into words, the night as one strip of minutes, and the
 * minutes a rushed match could still be given.
 */
import { STIPULATION_RULES, type FinishType, type StipulationKind } from '@payoff/engine';
import { numberWords } from './paper-tell';
import type { OrderRow } from './promos';

interface Booked { readonly plannedWinner?: string; readonly finish?: FinishType; readonly minutes: number; readonly stip?: StipulationKind; readonly falls?: string }

/** "Brandenhoff wins by disqualification": the result as it's booked, or null while nobody is down to win. */
export function verdictWords(m: Booked, name: (id: string) => string): string | null {
  if (m.finish === 'draw') return 'Nobody wins';
  if (!m.plannedWinner) return null;
  const how = m.finish === 'dq' ? ' by disqualification' : m.finish === 'dirty' ? ' by cheating' : m.finish === 'clean' ? ' clean' : '';
  return `${name(m.plannedWinner)} wins${how}`;
}

const FALLS: Readonly<Record<string, string>> = { '1-1': 'a fall apiece', '2-0': 'straight falls', '2-1': 'two falls to one' };

/** "Two out of three falls, two falls to one, 20 minutes": the kind of match and its length. */
export function matchForm(m: Booked): string {
  const kind = m.stip ? STIPULATION_RULES[m.stip].name : 'One fall';
  return [kind, m.falls ? FALLS[m.falls] ?? null : null, m.finish === 'draw' ? 'time-limit draw' : null, `${m.minutes} minute${m.minutes === 1 ? '' : 's'}`].filter(Boolean).join(', ');
}

export type StripPart =
  | { readonly kind: 'bout'; readonly id: string; readonly minutes: number; readonly share: number }
  | { readonly kind: 'promo'; readonly id: string; readonly minutes: number; readonly share: number }
  | { readonly kind: 'free'; readonly minutes: number; readonly share: number };

/**
 * The night from the first bell to the last, opener first: every match and promo by its minutes, then what's free. A card
 * that runs over fills the strip, and `over` is by how much.
 */
export function nightStrip(rows: readonly OrderRow[], minutesOf: (id: string) => number, promoMinutes: number, limit: number): { parts: StripPart[]; used: number; over: number } {
  const timed = rows.map((r) => ({ kind: r.kind, id: r.id, minutes: r.kind === 'promo' ? promoMinutes : Math.max(0, minutesOf(r.id)) }));
  const used = timed.reduce((n, x) => n + x.minutes, 0), whole = Math.max(limit, used, 1);
  const parts: StripPart[] = timed.map((x) => ({ ...x, share: x.minutes / whole }));
  if (used < limit) parts.push({ kind: 'free', minutes: limit - used, share: (limit - used) / whole });
  return { parts, used, over: Math.max(0, used - limit) };
}

/** The minutes that would take a rushed match to the length the booker would give it, when the night has them free. */
export function minutesToGive(f: { readonly length?: string | undefined; readonly recommended: number } | null, minutes: number, free: number): number | null {
  if (f?.length !== 'short') return null;
  const more = f.recommended - minutes;
  return more > 0 && more <= free ? more : null;
}

/** Why a match's length works against it, and what the booker would give it: null when it fits the two of them. */
export function lengthWords(f: { readonly length?: string | undefined; readonly recommended: number } | null, minutes: number, free: number, booker: string): string | null {
  if (f?.length !== 'short' && f?.length !== 'long') return null;
  const n = numberWords(minutes), give = minutesToGive(f, minutes, free) !== null;
  return `${n[0]!.toUpperCase()}${n.slice(1)} minutes is ${f.length} for these two. ${booker} would book ${numberWords(f.recommended)}${give ? `, and ${numberWords(free)} ${free === 1 ? 'is' : 'are'} free` : ''}.`;
}

const FINISH_BACK: Readonly<Record<string, string>> = { clean: 'a clean finish', dirty: 'a cheater’s win', dq: 'a disqualification', draw: 'a draw' };

/** What undoing an edit puts back in the match it changed: "Brandenhoff wins again, back to 20 minutes". Null when no match was changed in place. */
export function undoWords(before: readonly (Booked & { readonly id: string })[], now: readonly (Booked & { readonly id: string })[], name: (id: string) => string): string | null {
  for (const was of before) {
    const is = now.find((m) => m.id === was.id);
    if (!is) continue;
    const back = [
      was.finish !== is.finish && was.finish ? `back to ${FINISH_BACK[was.finish] ?? 'its old finish'}` : null,
      was.plannedWinner && was.finish !== 'draw' && is.finish !== 'draw' && was.plannedWinner !== is.plannedWinner ? `${name(was.plannedWinner)} wins again` : null,
      was.minutes !== is.minutes ? `back to ${was.minutes} minute${was.minutes === 1 ? '' : 's'}` : null].filter(Boolean);
    if (back.length) return back.join(', ');
  }
  return null;
}
