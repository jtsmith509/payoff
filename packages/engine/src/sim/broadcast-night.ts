/**
 * The night a broadcast goes out, and what it does to the rest of the week (I439): who was really on, how it went on
 * the truth of them, what it sells or costs on the later nights, and the record the week keeps.
 */
import type { MatchOutcome } from '../model/types';
import { pairKey } from '../rel/relationships';
import {
  AIR, knownOn, settleAir, signalOf,
  type AirMeasure, type AirNight, type AirResult,
} from './broadcast';
import type { AirOffer, AirOption } from './broadcast-offers';
import type { FrozenWeek } from './hooks';
import { castOf, talkOf, type EpisodeOffer, type Television } from './tv';

/** The match as it was wrestled that night, with any substitute. */
export interface AirTaped { readonly wrestlers: readonly [string, string]; readonly outcome: MatchOutcome }

/** The week's broadcast once it's gone out. */
export interface AirSettled {
  readonly offer: AirOffer;
  readonly option: AirOption;
  /** Who was on, as it went out: a substitute in the match counts. */
  readonly names: readonly string[];
  readonly night: AirNight;
  readonly mark: number;
  readonly result: AirResult;
  /** What it does, for a clear signal; the audience alone when it never happened. */
  readonly sizes: Readonly<Partial<Record<AirMeasure, number>>>;
  /** What each person on it teaches the towns about themselves, as an interview does. None for a match. */
  readonly voices: NonNullable<EpisodeOffer['voices']>;
}

const mean = (xs: readonly number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Settles the broadcast right after the show it went out from. `taste`: how far the match went along what the town loves. */
export function airTonight(i: {
  offer: AirOffer; option: AirOption; answer?: 'bold' | 'safe'; week: number; frozen: FrozenWeek; tv: Television; roll: number;
  /** The show ran, and the match on it if there was one. */
  ran: boolean; taped: AirTaped | null; taste: number; here: (id: string) => boolean;
}): AirSettled {
  const { offer, option, frozen, tv, taped } = i, match = option.form === 'match';
  const lead = option.names[0]!, wrestled = match && taped ? taped.wrestlers : null;
  const names = !wrestled ? option.names : wrestled[1] === lead ? [wrestled[1], wrestled[0]] : wrestled;
  const gone = option.names.find((id) => !i.here(id));
  // Whoever it needed and didn't have: the match that gave nothing to show, the new star, or anybody on it.
  const missing = !i.ran ? gone ?? lead
    : !match ? gone ?? null
      : !wrestled ? gone ?? lead
        : offer.reason === 'star' && !wrestled.includes(lead) ? lead
          : taped!.outcome.starsRaw === null ? taped!.outcome.offenders?.[0] ?? lead : null;
  const presence = (id: string) => frozen.presence?.[id] ?? AIR.SHIFT.PRESENCE.MID;
  const night: AirNight = {
    outcome: wrestled ? taped!.outcome : null, missing,
    talk: mean((option.form === 'faceoff' ? names : names.slice(0, 1)).map((id) => (frozen.wrestlers[id]?.grades.storytelling.value ?? 0) / 100)),
    presence: mean((offer.reason === 'star' ? names.slice(0, 1) : names).map(presence)),
    heat: names.length === 2 ? frozen.relationships.get(pairKey(names[0]!, names[1]!))?.heat ?? 1 : 1,
    known: knownOn(tv.station.reach, tv.recognition, names),
    taste: i.taste,
    first: offer.reason === 'star' && !tv.episodes.some((e) => castOf(e).includes(lead)),
  };
  const before = tv.episodes.at(-1), last = before?.week === i.week - 1 ? before.offer ?? null : null;
  const settled = settleAir(offer.reason, { ...option, names }, night, i.roll, { ...(i.answer ? { answer: i.answer } : {}), last });
  const voices = match || missing !== null ? [] : names.map((id) => ({ wrestlerId: id, talk: talkOf(frozen, id), ...(tv.presence && frozen.presence ? { presence: presence(id) } : {}) }));
  return Object.freeze({ offer, option, names: missing === null ? names : option.names, night, ...settled, voices });
}

/**
 * What it does to a later night's crowd that week, as a share more or less: the show it was for, a Saturday the two
 * rivals are on, or a road show whose match was already seen free. Only where the two do meet that night.
 */
export function airLiftOn(x: AirSettled, week: number, tonight: { day: string; townId: string; big: boolean; card: readonly { readonly wrestlers: readonly [string, string] }[] }, reach: Readonly<Record<string, number>>): number | undefined {
  const { want } = x.sizes, { reason, show } = x.offer;
  if (!want || x.names.length !== 2 || !tonight.card.some((m) => x.names.every((id) => m.wrestlers.includes(id)))) return undefined;
  if (reason === 'show' ? show!.week !== week || show!.day !== tonight.day || show!.townId !== tonight.townId : tonight.big !== (reason === 'feud')) return undefined;
  const signal = signalOf(reach[tonight.townId] ?? 0);
  return signal > 0 ? want * signal : undefined;
}

/** The week's record of it, once everything it did is known. */
export function airRecord(x: AirSettled, i: {
  week: number; reach: Readonly<Record<string, number>>; did: Readonly<Partial<Record<AirMeasure, number>>>;
  cooled: NonNullable<EpisodeOffer['cooled']>; tickets?: NonNullable<EpisodeOffer['tickets']>;
}): EpisodeOffer {
  const { offer, option, night } = x, { show } = offer, happened = night.missing === null;
  // A show it sells is worth its want whether it has run or is still to come, unless the two never met there.
  const own = happened && show ? x.sizes.want! * signalOf(i.reach[show.townId] ?? 0) : undefined;
  const lost = own !== undefined && own > 0 && show!.week === i.week && i.tickets === undefined;
  return {
    reason: offer.reason, form: option.form, names: x.names, ...(offer.townId !== undefined ? { townId: offer.townId } : {}), ...(show ? { show } : {}),
    result: x.result, hoped: option.read.range, flopChance: option.read.chances.flop,
    did: { ...i.did, ...(own !== undefined && !lost ? { want: own } : {}) },
    ...(i.tickets ? { tickets: i.tickets } : {}), ...(night.missing !== null ? { missing: night.missing } : {}), ...(lost ? { lost: true as const } : {}),
    ...(i.cooled.length ? { cooled: i.cooled } : {}), ...(x.voices.length ? { voices: x.voices } : {}),
  };
}

/** What it does to the towns' popularity: the one it was for, by its signal, and any that hate what went out. */
export function airTowns(x: AirSettled, reach: Readonly<Record<string, number>>): ReadonlyMap<string, number> {
  const { popularity } = x.sizes, town = x.offer.townId;
  if (popularity === undefined || town === undefined) return new Map();
  const gained = popularity * signalOf(reach[town] ?? 0);
  return new Map([[town, gained], ...(gained > 0 ? (x.option.hates ?? []).map((id) => [id, -AIR.ALSO.HATED * gained] as const) : [])]);
}
