/**
 * What television has done (I439), for the Books and the year's review: each broadcast with what was hoped for and what
 * came of it, counted in what it was for, and what each reason brought in over a season.
 */
import type { AirMeasure, AirReason, Episode, EpisodeOffer } from '@payoff/engine';
import { rangeText, signed } from './air-words';
import type { Difficulty } from './save';

type Range = readonly [number, number];
export interface AirRow {
  readonly week: number;
  readonly offer: EpisodeOffer;
  readonly audience: number;
  /** An audience, heat, Star Power, people who'd want in, or people a night. */
  readonly hoped: Range;
  /** The same, but tickets for a show it sold; null while its Saturday is still to come. */
  readonly got: number | null;
  /** What it did at the gate, in cents. */
  readonly cents: number;
}
/** How many more would come out each night to a town that liked you `by` more, as the town was that week. */
export type Nightly = (townId: string, week: number, by: number) => number;

const MEASURE: Readonly<Record<AirReason, AirMeasure>> = { audience: 'audience', feud: 'heat', star: 'power', show: 'want', town: 'popularity' };
/** Decimals each is told to, so the totals add up to the rows as they're read. */
const PLACES: Readonly<Record<AirReason, number>> = { audience: 1, feud: 2, star: 0, show: 0, town: 0 };
const round = (x: number, reason: AirReason): number => Number(x.toFixed(PLACES[reason])) || 0;

/** The broadcasts made for a reason, newest first. */
export function airBooks(episodes: readonly Episode[], nightly: Nightly): readonly AirRow[] {
  return episodes.flatMap((e): AirRow[] => {
    const o = e.offer;
    if (!o) return [];
    const { did, tickets: sold, show, townId } = o;
    const people = (by: number) => (show ? show.wanted * by : nightly(townId!, e.week, by));
    const got = { audience: () => e.audience, feud: () => did.heat ?? 0, star: () => did.power ?? 0, town: () => people(did.popularity ?? 0),
      show: () => (o.lost || sold?.dearer ? 0 : sold ? sold.count : (did.want ?? 0) > 0 ? null : 0) }[o.reason]();
    const hoped: Range = o.reason === 'show' || o.reason === 'town' ? [people(o.hoped[0]), people(o.hoped[1])] : o.hoped;
    return [{ week: e.week, offer: o, audience: e.audience, hoped, got: got === null ? null : round(got, o.reason), cents: sold?.cents ?? 0 }];
  }).reverse();
}

export interface AirTotal {
  readonly broadcasts: number;
  readonly got: number;
  /** How many of them did some good. */
  readonly up: number;
  readonly cents: number;
  /** Some of it came from a Saturday the office charged more for. */
  readonly dearer?: true;
}
export function seasonTotals(rows: readonly AirRow[]): Readonly<Partial<Record<AirReason, AirTotal>>> {
  const out: Partial<Record<AirReason, AirTotal>> = {};
  for (const { offer: { reason, tickets: sold }, got, cents } of rows) {
    const t = out[reason] ?? { broadcasts: 0, got: 0, up: 0, cents: 0 };
    out[reason] = { broadcasts: t.broadcasts + 1, got: round(t.got + (got ?? 0), reason), up: t.up + ((got ?? 0) > 0 || sold?.dearer ? 1 : 0), cents: t.cents + cents, ...(t.dearer || sold?.dearer ? { dearer: true as const } : {}) };
  }
  return out;
}

/** What the office hoped for. Champion isn't told. */
export function hopedText({ offer: { reason }, hoped }: AirRow, level: Difficulty): string | null {
  const text = rangeText(MEASURE[reason], hoped, level);
  return text === null ? null : `${text}${reason === 'show' ? ' people' : reason === 'town' ? ' a night' : ''}`;
}

const tickets = (n: number): string => (n === 0 ? 'No tickets' : `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('en-US')} ${Math.abs(n) === 1 ? 'ticket' : 'tickets'}`);
const dollars = (c: number): string => `$${Math.round(Math.abs(c) / 100).toLocaleString('en-US')}`;
const word = (n: number, up: string, down: string): string => (n > 0 ? up : n < 0 ? down : 'No change');

/** What a broadcast did. Champion hears heat and a town's feeling in a word. */
export function gotText({ offer: { reason, tickets: sold }, got, cents }: AirRow, level: Difficulty): string {
  if (got === null) return 'Still to come';
  switch (reason) {
    case 'audience': return got.toFixed(1);
    case 'feud': return level === 'hard' ? word(got, 'Hotter', 'Cooler') : `${signed(got, 2)} heat`;
    case 'star': return `${signed(got)} Drawing Power`;
    case 'show': return sold?.dearer ? `Price and tickets, ${cents < 0 ? '−' : ''}${dollars(cents)}` : tickets(got);
    case 'town': return level === 'hard' ? word(got, 'Warmer', 'Colder') : `${signed(got)} a night`;
  }
}

export const REASON_TITLE: Readonly<Record<AirReason, string>> = { audience: 'Win the audience', feud: 'Heat up a feud', star: 'Make a star', show: 'Sell a show', town: 'Win over a town' };

/** What a reason brought in over the season, and what it did at the gate. */
export function totalText(reason: AirReason, t: AirTotal, level: Difficulty): string {
  const money = dollars(t.cents);
  if (reason === 'show') return `${t.dearer ? (t.got ? `${tickets(t.got)} and dearer seats` : 'Price and tickets') : tickets(t.got)}${t.got || t.dearer ? `, ${t.cents < 0 ? '−' : ''}${money}` : ''}`;
  const worked = (how: string) => `${t.up} of ${t.broadcasts} left it ${how}`;
  const did = {
    audience: () => `${(t.got / t.broadcasts).toFixed(1)} on average`,
    star: () => `${signed(t.got)} Drawing Power`,
    feud: () => (level === 'hard' ? worked('hotter') : `${signed(t.got, 2)} heat`),
    town: () => (level === 'hard' ? worked('warmer') : `${signed(t.got)} a night`),
  }[reason]();
  return Math.abs(t.cents) < 50 ? did : `${did}, and ${t.cents < 0 ? 'cost you' : 'sold'} ${money} in tickets`;
}
