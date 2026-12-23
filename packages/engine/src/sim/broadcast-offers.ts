/**
 * The week's offers for the broadcast (I439, docs/superpowers/specs/2026-12-23-broadcast-offers-design.md): one for
 * each reason to be on television, only when it fits, with the people it could use and what the office expects of it.
 *
 * Everything here comes from what the office knows: the booker's view, the week's cards, the station's record and the
 * towns' public facts. It never reads a true grade and draws nothing. The night uses the same rules with the truth
 * (`shiftsOf`, `markOf`, `sizesOf` in sim/broadcast.ts), so a card's odds are the odds of what will happen.
 */
import type { Constants } from '@payoff/constants';
import { boutForecast, type BoutForecast } from '../ai/forecast';
import { boutTaste } from '../ai/leaning';
import type { BookerRosterEntry, BookerView } from '../ai/view';
import type { Card, DialLevel, MatchBooking, Town } from '../model/types';
import { pairKey } from '../rel/relationships';
import { alongTaste, type Taste } from '../rel/tastes';
import {
  AIR, EIGHT_IN_TEN, chancesOf, knownOn, shiftsOf, signalOf, sizesOf, spreadOf,
  type AirFact, type AirFacts, type AirForm, type AirMeasure, type AirReason, type AirResult, type AirShow,
} from './broadcast';
import { calendarWeek, weekNights, type AddedSaturday, type CalendarWeek } from './calendar';
import { positionLabel } from './card';
import { PRESENCE } from './presence';
import { pacedMatch } from './stipulation';
import type { Cents } from '../core/money';
import { castOf, type Television } from './tv';

type Range = readonly [number, number];

/** What the office expects of a broadcast: the middle and width of its mark, the odds, and where 8 in 10 land. */
export interface AirRead {
  readonly mean: number;
  readonly spread: number;
  readonly chances: Readonly<Record<AirResult, number>>;
  /** The offer's own measure. */
  readonly range: Range;
  readonly audience: Range;
}

export interface AirOption {
  /** The same people doing the same thing have the same id, whatever else changes on the card. */
  readonly id: string;
  readonly form: AirForm;
  /** Whoever it's about first: the new star, or the one who does the calling out. */
  readonly names: readonly string[];
  readonly matchId: string | null;
  /** The towns in the signal that hate what goes out ("Win over a town"). */
  readonly hates?: readonly string[];
  readonly read: AirRead;
  /** What it does besides its own measure. `saturday`: what a match somebody wins free costs the next big Saturday they'd meet at. */
  readonly also: Readonly<Partial<Record<Exclude<AirMeasure, 'audience'> | 'saturday', Range>>>;
  /** What moved the chances, biggest first, and which way. */
  readonly why: readonly { readonly fact: AirFact; readonly up: boolean }[];
}

export interface AirOffer {
  readonly reason: AirReason;
  readonly show?: AirShow;
  readonly townId?: string;
  /** The booker's own first, then up to three others. */
  readonly options: readonly AirOption[];
}

export interface AirChoice { readonly reason: AirReason; readonly option: string; readonly moment?: 'bold' | 'safe' }

/** Why the booker would pick what he picks: the station's number, else what the offer does for the office. `average` is the station's count so far. */
export interface AirWhy {
  readonly kind: 'station' | AirReason;
  readonly average?: number;
  readonly names: readonly string[];
  readonly townId?: string;
}

export interface OfferContext {
  readonly calendar: CalendarWeek;
  readonly saturdays?: readonly AddedSaturday[];
  readonly view: BookerView;
  readonly card: Card;
  readonly big?: Card;
  readonly tv: Television;
  readonly towns: readonly Town[];
  /** The town the owner has asked the booker to win over. */
  readonly winOver?: string;
  /** What the office spends on each night's production. */
  readonly production?: DialLevel;
  /** What a ticket costs on the road and on a big Saturday, as things stand. */
  readonly prices: { readonly road: Cents; readonly saturday: Cents };
  /** How many the office expects to want in on a night without the broadcast, by `${week}/${day}`. */
  readonly wanted: Readonly<Record<string, number>>;
  readonly constants: Constants;
}

/** Up to this many people or matches for one offer. */
const MOST = 4;
/** A match has to give a town this much of what it loves, or hates, to count. */
const SERVES = 0.5;
/** Saturday is for sale in its own week only with this many seats going empty. */
const EMPTY = 100;
/** A newcomer wrestles on the air only in a match worth this many stars; otherwise it's an interview. */
const WORTH_SHOWING = 3;
/** The biggest names on the roster aren't new stars, nor is anybody on one of the last few broadcasts. */
const TOP = 4, LATELY = 3;
/** A shift smaller than this isn't worth a word on the card. */
const NOTICED = 0.1;

type Draft = Pick<AirOption, 'form' | 'names' | 'matchId' | 'hates'>;
type Subject = Pick<AirOffer, 'reason' | 'show' | 'townId'>;

const reachOf = (ctx: OfferContext, townId: string | undefined): number => (townId === undefined ? 0 : ctx.tv.station.reach[townId] ?? 0);
const entryOf = (ctx: OfferContext, id: string): BookerRosterEntry | undefined => ctx.view.roster.find((r) => r.id === id);
const mean = (xs: readonly number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const range = (a: number, b: number): Range => (a <= b ? [a, b] : [b, a]);
const heatOf = (ctx: OfferContext, names: readonly string[]): number => (names.length === 2 ? ctx.view.pairs.get(pairKey(names[0]!, names[1]!))?.estHeat ?? 1 : 1);
const rivals = (ctx: OfferContext, a: string, b: string): boolean => !!ctx.view.pairs.get(pairKey(a, b))?.program;
const met = (card: Card | undefined, names: readonly string[]): boolean => names.length === 2 && !!card?.matches.some((m) => names.every((id) => m.wrestlers.includes(id)));

/** Things about a week that several offers ask for: worked out once for each context, which never changes. */
const once = <T>(of: (ctx: OfferContext, key: string) => T) => {
  const seen = new WeakMap<OfferContext, Map<string, T>>();
  return (ctx: OfferContext, key = ''): T => {
    let mine = seen.get(ctx);
    if (!mine) seen.set(ctx, (mine = new Map()));
    if (!mine.has(key)) mine.set(key, of(ctx, key));
    return mine.get(key)!;
  };
};

/** The office's forecast of a match on the week's road card, in stars. */
export const airForecast = once((ctx: OfferContext, matchId: string): BoutForecast['stars'] | null => {
  const n = ctx.card.matches.length, k = ctx.card.matches.findIndex((m) => m.id === matchId), m = ctx.card.matches[k];
  if (!m) return null;
  return boutForecast(ctx.view, {
    kind: 'loop', wrestlers: m.wrestlers, label: positionLabel(k, n), minutes: m.minutes, matchCount: n, blowoff: m.blowoff === true, bout: m,
    ...(ctx.card.allocation?.[k] ? { shares: ctx.card.allocation[k] } : {}), ...(ctx.production ? { productionDial: ctx.production } : {}), ...(pacedMatch(m, ctx.view.finishes) ? { paced: true } : {}),
  }, ctx.constants)?.stars ?? null;
});

/** The nights after this one that the signal reaches, road and Saturday. */
const later = once((ctx) => weekNights(ctx.calendar).slice(1).map((n) => ({ ...n, town: ctx.towns[n.townIndex]! })).filter((n) => n.town && reachOf(ctx, n.town.id) > 0));

/** How far the office expects a match to go along a taste, −1 to 1. */
const serves = (ctx: OfferContext, m: MatchBooking, t: Taste): number => alongTaste(boutTaste(ctx.view, m), t);

/** The same show last week, if there was one. */
const lastOf = (ctx: OfferContext) => { const e = ctx.tv.episodes.at(-1); return e && e.week === ctx.calendar.week - 1 ? e : null; };

/** What the office knows about a broadcast before it goes out. */
function factsOf(ctx: OfferContext, subject: Subject, d: Draft): AirFacts {
  const m = d.matchId === null ? undefined : ctx.card.matches.find((x) => x.id === d.matchId), last = lastOf(ctx);
  const about = subject.reason === 'star' ? d.names.slice(0, 1) : d.names;
  const love = ctx.towns.find((t) => t.id === subject.townId)?.taste?.love;
  const lately = last ? castOf(last) : [];
  return {
    talk: mean((d.form === 'faceoff' ? d.names : d.names.slice(0, 1)).map((id) => (entryOf(ctx, id)?.est.storytelling ?? 0) / 100)),
    presence: mean(about.map((id) => { const p = ctx.view.presence?.[id]; return p ? (p.low + p.high) / 2 : AIR.SHIFT.PRESENCE.MID; })),
    heat: heatOf(ctx, d.names),
    known: knownOn(ctx.tv.station.reach, ctx.tv.recognition, d.names),
    taste: m && love ? serves(ctx, m, love) : 0,
    winner: !!m && (m.finish === 'clean' || m.finish === 'dirty'),
    sameNames: d.names.every((id) => lately.includes(id)),
    sameReason: last?.offer?.reason === subject.reason,
  };
}

/** Whether whoever it's about has never been on. */
const firstTime = (ctx: OfferContext, subject: Subject, d: Draft): boolean => subject.reason === 'star' && !ctx.tv.episodes.some((e) => castOf(e).includes(d.names[0]!));

/** How far off the office's own reads of these people could put the mean: their Talk and their Presence. */
function doubtOf(ctx: OfferContext, subject: Subject, d: Draft): number {
  const together = (ids: readonly string[], of: (id: string) => number) => Math.sqrt(ids.reduce((a, id) => a + of(id) ** 2, 0)) / Math.max(1, ids.length);
  const speaks = d.form === 'faceoff' ? d.names : d.form === 'interview' || d.form === 'challenge' ? d.names.slice(0, 1) : [];
  const seen = subject.reason === 'star' ? d.names.slice(0, 1) : d.form === 'brawl' ? d.names : [];
  // The office's Presence read is centred up to `bias` of its half-width off the truth, evenly.
  const presence = (id: string) => { const p = ctx.view.presence?.[id]; return p ? ((p.high - p.low) / 2) * PRESENCE.bias / Math.sqrt(3) : 0; };
  return Math.hypot(AIR.SHIFT.TALK.PER * together(speaks, (id) => ctx.view.talkDoubt?.[id] ?? 0), AIR.SHIFT.PRESENCE.PER * together(seen, presence));
}

/** The mark the office expects: its middle, its width, and what moved it. */
function expect(ctx: OfferContext, subject: Subject, d: Draft, answer?: 'bold' | 'safe'): { mean: number; spread: number; shifts: readonly { fact: AirFact; by: number }[] } {
  const wide = spreadOf(firstTime(ctx, subject, d), answer), shifts = [...shiftsOf(subject.reason, d.form, factsOf(ctx, subject, d))];
  let own = 1;
  const stars = d.matchId === null ? null : airForecast(ctx, d.matchId);
  if (stars) {
    // The night weighs the match's real stars (`markOf`): their forecast moves the middle, and its range the width.
    const { SHARE, MID, SD } = AIR.MATCH;
    shifts.push({ fact: 'forecast', by: wide * SHARE * (stars.mid - MID) / SD });
    own = Math.sqrt(1 - SHARE * SHARE + (SHARE * ((stars.high - stars.low) / 2 / EIGHT_IN_TEN) / SD) ** 2);
  }
  return { mean: shifts.reduce((a, s) => a + s.by, 0), spread: Math.hypot(wide * own, doubtOf(ctx, subject, d)), shifts };
}

const OWN: Readonly<Record<AirReason, AirMeasure>> = { audience: 'audience', feud: 'heat', star: 'power', show: 'want', town: 'popularity' };

/** An offer's own measure at the ends of the range, for the signal its town gets. */
function readAt(ctx: OfferContext, subject: Subject, d: Draft, middle: number, spread: number): AirRead {
  const finish = d.matchId === null ? null : ctx.card.matches.find((m) => m.id === d.matchId)?.finish ?? null;
  const ends = [middle - EIGHT_IN_TEN * spread, middle + EIGHT_IN_TEN * spread].map((x) => sizesOf(subject.reason, d.form, x, finish));
  const at = (m: AirMeasure, k = 1) => range(ends[0]![m]! * k, ends[1]![m]! * k);
  const signal = subject.reason === 'show' || subject.reason === 'town' ? signalOf(reachOf(ctx, subject.show?.townId ?? subject.townId)) : 1;
  return { mean: middle, spread, chances: chancesOf(middle, spread), range: at(OWN[subject.reason], signal), audience: at('audience') };
}

/** A show whose tickets a broadcast moves: who'd want in without it, and how much of the broadcast's `want` counts there. */
export interface AirReach {
  readonly wanted: number;
  readonly seats: number;
  readonly share: number;
  readonly big: boolean;
  /** It's next week's, so the office can still price it. */
  readonly ahead: boolean;
}

/** The next big Saturday these two are expected to meet at, soon enough to remember: this week's if they're on its card, or the next if their feud is running. */
function nextBig(ctx: OfferContext, [a, b]: readonly string[]): { in_: number; n: ReturnType<typeof weekNights>[number] } | null {
  const { week } = ctx.calendar;
  for (let in_ = week; in_ <= week + AIR.GIVEAWAY.WEEKS; in_++) {
    const n = weekNights(calendarWeek(in_, ctx.saturdays)).find((x) => x.card === 'big');
    if (n) return (in_ === week ? met(ctx.big, [a!, b!]) : rivals(ctx, a!, b!)) ? { in_, n } : null;
  }
  return null;
}
/** Later nights this week whose tickets it moves (`airLiftOn`): a feud sells the big Saturday the two are on, and a match seen free loses the road's. */
const ticketNights = (ctx: OfferContext, d: Draft) => later(ctx).filter((n) => (d.form === 'match' ? n.card === 'loop' && met(ctx.card, d.names) : n.card === 'big' && met(ctx.big, d.names)));

/**
 * Every show whose tickets a broadcast would move: the one it sells, the big Saturday a feud's two are on that week, or
 * the later road shows of a match seen free. A match somebody wins on the air also costs the next big Saturday they'd
 * meet at.
 */
export function reachesAt(ctx: OfferContext, subject: Subject, d: Draft): readonly AirReach[] {
  const { week } = ctx.calendar, { ROAD, BIG } = AIR.GIVEAWAY, { show } = subject;
  const at = (n: { day: string; card: 'loop' | 'big' }, town: Town | undefined, in_: number, k = 1): AirReach[] => {
    const share = town ? signalOf(reachOf(ctx, town.id)) * k : 0, wanted = ctx.wanted[`${in_}/${n.day}`] ?? (in_ > week ? town?.capacity : undefined);
    return share > 0 && wanted !== undefined ? [{ wanted, seats: town!.capacity, share, big: n.card === 'big', ahead: in_ > week }] : [];
  };
  if (show) return at({ day: show.day, card: show.big ? 'big' : 'loop' }, ctx.towns.find((t) => t.id === show.townId), show.week).map((s) => ({ ...s, wanted: ctx.wanted[`${show.week}/${show.day}`] ?? show.wanted }));
  if (d.names.length !== 2) return [];
  const next = d.form === 'match' ? nextBig(ctx, d.names) : null;
  return [
    ...ticketNights(ctx, d).flatMap((n) => at(n, n.town, week)),
    // Seen free, not sold: the office won't charge less for it.
    ...(next ? at(next.n, ctx.towns[next.n.townIndex], next.in_, BIG / ROAD).map((s) => ({ ...s, ahead: false })) : []),
  ];
}

/** What the office expects of an option, with a live moment's answer when there is one. */
export function readOption(ctx: OfferContext, offer: Subject, option: Draft, answer?: 'bold' | 'safe'): AirRead {
  const x = expect(ctx, offer, option, answer);
  return readAt(ctx, offer, option, x.mean, x.spread);
}

/** What comes with it, at the ends of the same range, and only what it can touch this week. */
function alsoOf(ctx: OfferContext, subject: Subject, d: Draft, read: AirRead): AirOption['also'] {
  const { reason } = subject, finish = d.matchId === null ? null : ctx.card.matches.find((m) => m.id === d.matchId)?.finish ?? null;
  const [low, high] = [-1, 1].map((s) => sizesOf(reason, d.form, read.mean + s * EIGHT_IN_TEN * read.spread, finish)) as [Partial<Record<AirMeasure, number>>, Partial<Record<AirMeasure, number>>];
  const at = (m: AirMeasure, k = 1): Range => range(low[m]! * k, high[m]! * k);
  // Later nights where these two meet: what a grudge sells there, or what a match already seen free loses.
  const signal = Math.max(0, ...ticketNights(ctx, d).map((n) => signalOf(reachOf(ctx, n.town.id))));
  const { ROAD, BIG } = AIR.GIVEAWAY, next = d.form === 'match' ? nextBig(ctx, d.names) : null, free = next ? signalOf(reachOf(ctx, ctx.towns[next.n.townIndex]?.id)) : 0;
  return {
    ...(reason !== 'feud' && low.heat !== undefined && rivals(ctx, d.names[0]!, d.names[1] ?? '') ? { heat: at('heat') } : {}),
    ...(reason !== 'star' && low.power !== undefined ? { power: at('power') } : {}),
    ...(reason !== 'show' && low.want !== undefined && signal > 0 ? { want: at('want', signal) } : {}),
    ...(low.want !== undefined && free > 0 ? { saturday: at('want', (BIG / ROAD) * free) } : {}),
    ...(d.hates?.length ? { popularity: range(-AIR.ALSO.HATED * Math.max(0, read.range[1]), -AIR.ALSO.HATED * Math.max(0, read.range[0])) } : {}),
  };
}

const idOf = (d: Draft): string => `${d.form}/${d.names.join('/')}`;

function optionOf(ctx: OfferContext, subject: Subject, d: Draft, x = expect(ctx, subject, d)): AirOption {
  const read = readAt(ctx, subject, d, x.mean, x.spread);
  const why: { fact: AirFact; up: boolean }[] = [...x.shifts].filter((s) => Math.abs(s.by) >= NOTICED).sort((a, b) => Math.abs(b.by) - Math.abs(a.by) || cmp(a.fact, b.fact)).map((s) => ({ fact: s.fact, up: s.by > 0 }));
  if (firstTime(ctx, subject, d)) why.push({ fact: 'first', up: true });
  return { id: idOf(d), ...d, read, also: alsoOf(ctx, subject, d, read), why };
}

/** The best few, by what the office expects of them. Only these are read in full. */
const best = (ctx: OfferContext, subject: Subject, drafts: readonly Draft[]) => drafts.map((d) => ({ d, id: idOf(d), x: expect(ctx, subject, d) }))
  .sort((a, b) => b.x.mean - a.x.mean || cmp(a.id, b.id)).slice(0, MOST);
const read = (ctx: OfferContext, subject: Subject, few: ReturnType<typeof best>): AirOption[] => few.map(({ d, x }) => optionOf(ctx, subject, d, x));

const matchDraft = (m: MatchBooking, first?: string): Draft => ({ form: 'match', names: first === undefined || first === m.wrestlers[0] ? m.wrestlers : [m.wrestlers[1], m.wrestlers[0]], matchId: m.id });

/** The running feuds with both on the road card. */
function feudsOn(ctx: OfferContext, on: readonly string[]): (readonly [string, string])[] {
  const here = new Set(on);
  return [...ctx.view.pairs.values()].filter((p) => p.program && here.has(p.a) && here.has(p.b)).sort((x, y) => cmp(pairKey(x.a, x.b), pairKey(y.a, y.b))).map((p) => [p.a, p.b] as const);
}

function feudOffer(ctx: OfferContext, feuds: readonly (readonly [string, string])[]): AirOffer | null {
  const talk = (id: string) => entryOf(ctx, id)?.est.storytelling ?? 0;
  const drafts = [...feuds].sort((x, y) => heatOf(ctx, x) - heatOf(ctx, y)).slice(0, MOST).map(([a, b]): Draft => {
    const m = ctx.card.matches.find((x) => x.wrestlers.includes(a) && x.wrestlers.includes(b));
    return m ? { form: 'brawl', names: m.wrestlers, matchId: null } : { form: 'challenge', names: talk(a) >= talk(b) ? [a, b] : [b, a], matchId: null };
  });
  return drafts.length ? { reason: 'feud', options: drafts.map((d) => optionOf(ctx, { reason: 'feud' }, d)) } : null;
}

function starOffer(ctx: OfferContext, on: readonly string[]): AirOffer | null {
  const top = new Set([...ctx.view.roster].sort((a, b) => b.starPower - a.starPower || cmp(a.id, b.id)).slice(0, TOP).map((r) => r.id));
  const lately = new Set(ctx.tv.episodes.slice(-LATELY).flatMap((e) => castOf(e)));
  const subject: Subject = { reason: 'star' }, drafts = on.filter((id) => !top.has(id) && !lately.has(id)).map((id): Draft => {
    const m = ctx.card.matches.find((x) => x.wrestlers.includes(id))!;
    // Nobody is made on television by losing.
    const shown = (m.finish === 'draw' || m.plannedWinner === id) && (airForecast(ctx, m.id)?.mid ?? 0) >= WORTH_SHOWING;
    return shown ? matchDraft(m, id) : { form: 'interview', names: [id], matchId: null };
  });
  return drafts.length ? { reason: 'star', options: read(ctx, subject, best(ctx, subject, drafts)) } : null;
}

/** The show worth selling this week, and the rivals who meet there: next week's big Saturday, then this one, then the road. */
function showOffer(ctx: OfferContext, feuds: readonly (readonly [string, string])[]): AirOffer | null {
  const { week } = ctx.calendar, good = AIR.SIZES.want.good[0];
  const offer = (n: { day: string; town: Town; card: 'loop' | 'big' }, in_: number, wanted: number, pairs: readonly (readonly [string, string])[]): AirOffer | null => {
    const subject: Subject = { reason: 'show', show: { week: in_, day: n.day, townId: n.town.id, big: n.card === 'big', wanted, seats: n.town.capacity } };
    const hottest = [...pairs].sort((x, y) => heatOf(ctx, y) - heatOf(ctx, x)).slice(0, MOST);
    return hottest.length ? { ...subject, options: hottest.map(([a, b]) => optionOf(ctx, subject, { form: 'faceoff', names: [a, b], matchId: null })) } : null;
  };
  const next = weekNights(calendarWeek(week + 1, ctx.saturdays)).find((n) => n.card === 'big'), town = next && ctx.towns[next.townIndex];
  if (next && town && reachOf(ctx, town.id) > 0) {
    // Its hall may be full by then: the office can charge more, so it's always worth selling.
    const ahead = offer({ ...next, town }, week + 1, ctx.wanted[`${week + 1}/${next.day}`] ?? town.capacity, feuds);
    if (ahead) return ahead;
  }
  const nights = later(ctx).flatMap((n) => { const wanted = ctx.wanted[`${week}/${n.day}`]; return wanted === undefined ? [] : [{ ...n, wanted }]; });
  const saturday = nights.find((n) => n.card === 'big');
  if (saturday && saturday.town.capacity - saturday.wanted >= EMPTY) {
    const own = offer(saturday, week, saturday.wanted, feuds.filter((p) => met(ctx.big, p)));
    if (own) return own;
  }
  const more = (n: (typeof nights)[number]) => Math.min(n.town.capacity, n.wanted * (1 + good * signalOf(reachOf(ctx, n.town.id)))) - Math.min(n.town.capacity, n.wanted);
  const road = nights.filter((n) => n.card === 'loop' && more(n) >= 1).sort((a, b) => more(b) - more(a))[0];
  return road ? offer(road, week, road.wanted, feuds.filter((p) => met(ctx.card, p))) : null;
}

function townOffer(ctx: OfferContext, on: readonly string[]): AirOffer | null {
  const inSignal = ctx.towns.filter((t) => t.taste && reachOf(ctx, t.id) > 0);
  const towns = inSignal.filter((t) => ctx.winOver === undefined || t.id === ctx.winOver).flatMap((town) => {
    const { love } = town.taste!, subject: Subject = { reason: 'town', townId: town.id };
    const hates = (hated: (t: Taste) => boolean) => { const ids = inSignal.filter((t) => t !== town && hated(t.taste!.hate)).map((t) => t.id); return ids.length ? { hates: ids } : {}; };
    const drafts: Draft[] = love === 'talk'
      ? on.map((id) => ({ form: 'interview' as const, names: [id], matchId: null, ...hates((t) => t === 'talk') }))
      : ctx.card.matches.filter((m) => serves(ctx, m, love) >= SERVES).map((m) => ({ ...matchDraft(m), ...hates((t) => serves(ctx, m, t) >= SERVES) }));
    return drafts.length ? [{ subject, few: best(ctx, subject, drafts) }] : [];
  });
  const pick = towns.sort((a, b) => b.few[0]!.x.mean - a.few[0]!.x.mean || reachOf(ctx, b.subject.townId) - reachOf(ctx, a.subject.townId) || cmp(a.subject.townId!, b.subject.townId!))[0];
  return pick ? { ...pick.subject, options: read(ctx, pick.subject, pick.few) } : null;
}

/** The week's offers: the audience first, then every other reason that fits the card. None when nobody is on it. */
export function airOffers(ctx: OfferContext): readonly AirOffer[] {
  const matches = ctx.card.matches;
  if (!matches.length) return [];
  const on = matches.flatMap((m) => [...m.wrestlers]), feuds = feudsOn(ctx, on);
  const audience: AirOffer = { reason: 'audience', options: read(ctx, { reason: 'audience' }, best(ctx, { reason: 'audience' }, matches.map((m) => matchDraft(m)))) };
  return [audience, feudOffer(ctx, feuds), starOffer(ctx, on), showOffer(ctx, feuds), townOffer(ctx, on)].filter((o): o is AirOffer => o !== null);
}
