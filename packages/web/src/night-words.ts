/**
 * The night on the page (I411): the booker's line for a match that surprised, its length beside its booking, and the
 * likely length before the show. A line says what happened, then why when something made the difference. It never gives a
 * rating or a size.
 */
import { NIGHT, type NightCause, type StipulationKind } from '@payoff/engine';
import type { MatchLine } from './report';

type Length = 'long' | 'short' | 'near';
type Turn = 'good' | 'even' | 'flat';
type Said = Partial<Record<Length, Partial<Record<Turn, string>>>>;

const WHAT: Said = {
  long: { good: 'It caught fire and kept going.', even: 'It ran long, and was no better or worse for it.', flat: 'It went long and dragged.' },
  short: { good: 'Short, and it tore the house down.', even: 'It ended early, and was no better or worse for it.', flat: 'It never got going.' },
  near: { good: 'Everything clicked.', flat: 'It fell flat.' },
};
/** With a cause. A cell left out reads as the line without one: some rolls go against what leaned them. */
const WHY: Readonly<Record<Exclude<NightCause, 'cut'>, Said>> = {
  full: {
    long: { good: 'They had a full house with them and kept going.', even: 'A full house kept them going.' },
    short: { good: 'Short, and it had a full house on its feet.' },
    near: { good: 'A full house lifted it.' },
  },
  thin: {
    long: { flat: 'It dragged in front of a thin house.' },
    short: { even: 'They finished early in front of a thin house.', flat: 'It never got going in front of a thin house.' },
    near: { flat: 'A thin house took the life out of it.' },
  },
  after: {
    long: { flat: 'It dragged after the match before it.' },
    short: { even: 'They had a hard act to follow and finished early.', flat: 'It never got going after the match before it.' },
    near: { flat: 'They had a hard act to follow.' },
  },
  // How the pair worked can't move the length, so it only ever explains a match that ran about as booked.
  together: { near: { good: 'They worked well together all night.' } },
  apart: { near: { flat: 'They worked against each other, and it showed.' } },
};
const CUT = 'The card ran long, so the main event was cut short.';

type Night = Pick<MatchLine, 'minutes' | 'booked' | 'night' | 'broken'>;
const minutesOff = (m: Pick<MatchLine, 'minutes' | 'booked'>): number => (m.booked === undefined ? 0 : m.minutes - m.booked);

/** The booker's line for a match that surprised, or null: an ordinary night, a broken finish, or an older report. */
export function nightLine(m: Night): string | null {
  if (m.broken) return null;
  const off = minutesOff(m), length: Length = off >= NIGHT.SURPRISE_MINUTES ? 'long' : off <= -NIGHT.SURPRISE_MINUTES ? 'short' : 'near';
  const turn: Turn = m.night?.turn === 1 ? 'good' : m.night?.turn === -1 ? 'flat' : 'even';
  const what = WHAT[length]?.[turn];
  if (!what) return null;
  const cause = m.night?.cause;
  if (cause === 'cut') return CUT;
  return (cause ? WHY[cause]?.[length]?.[turn] : undefined) ?? what;
}

/** The note on a match booked past the pair's stamina. Under the night's rules they tired only if it ran past it. */
export function tiredLine(m: Pick<MatchLine, 'minutes' | 'tiredAfter'>, night: boolean): string | null {
  if (m.tiredAfter === undefined) return null;
  if (!night) return 'Ran long: this pair tired before the end, and the match paid for the extra minutes.';
  return m.minutes > m.tiredAfter ? 'Booked long for this pair: they tired before the end, and the match paid for it.' : 'Booked long for this pair, and the match paid for it.';
}

/** A result's minutes, with the booking beside them when it ran 6 or more minutes off it: "24 (booked 18)". */
export const minutesText = (m: Pick<MatchLine, 'minutes' | 'booked'>): string => (Math.abs(minutesOff(m)) >= NIGHT.SURPRISE_MINUTES ? `${m.minutes} (booked ${m.booked})` : String(m.minutes));

/** Where most nights would run a booking: "Likely 13–23 minutes". */
export const likelyMinutes = (r: { readonly low: number; readonly high: number }): string =>
  r.low === r.high ? `Likely ${r.low} minute${r.low === 1 ? '' : 's'}` : `Likely ${r.low}–${r.high} minutes`;

/** The two stipulations whose rating swings widest. */
export function gambleLine(stip: StipulationKind | undefined): string | null {
  return stip === 'nodq' ? 'No DQ can go either way.' : stip === 'cage' ? 'A cage can go either way.' : null;
}
