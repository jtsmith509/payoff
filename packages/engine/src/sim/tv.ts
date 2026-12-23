/**
 * Local television (D166, docs/TV-PLAN.md): a station carries one show night a week, and the office decides what to
 * show people who've never bought a ticket.
 *
 * - **The station** reaches the towns unevenly (`reach`, 0–1 by town id): strong at home, usable in a stop or two,
 *   absent in at least one. It offers a pilot, reviews it halfway and renews or passes at its end.
 * - **The broadcast** is taped at the loop card's first night of the week: one bout and one interview chosen from that
 *   card (`BroadcastPick`), by the owner or, when he leaves it, the booker. Nobody is paid, worn or booked twice: it's
 *   the same match the house saw. It airs after the week's shows, so it sells the dates that follow.
 * - **Local recognition**, by wrestler and town: a good featured bout or interview makes him familiar where the signal
 *   reaches, with diminishing returns, fading off the air. It never feeds Star Power. When he's advertised in a town that
 *   knows him, his match draws more (`RECOGNITION_APPEAL`).
 * - **The free show and the paid one compete**, pair by pair, for two weeks after an episode: a pairing settled on the
 *   air draws less at its paid dates in covered towns, much less if it ended clean (`SPEND`) than dirty (`SPEND_DIRTY`);
 *   a disqualification, a draw or a no contest on the air builds the rematch instead (`BUILD`); an interview only builds,
 *   selling the speaker's next paid matches (`SELL`).
 * - **The deal's money:** the office pays production every week it's on the air, and the station pays a smaller fee for
 *   the pilot, so television costs a little; a renewal raises the station's fee so it pays for itself; a pass ends both.
 * - **The station's judgment:** its own audience figure per episode (from the bout's stars, a decisive result, the
 *   interview's talk, how familiar the faces are, and whether it's a rerun of last week's); the gates don't decide it.
 *   A halfway letter, and a renewal on the last six episodes of the pilot: one bad episode doesn't end it, one good one
 *   doesn't save it.
 *
 * - **TV Presence** (D178 slice 2, under the Presence rules: a deal with `presence`): how well a wrestler comes across on
 *   this broadcast scales what an appearance does (`presenceMult`); each episode records the Presence it aired with. Each
 *   town's exposure to the broadcast grows on the air and fades off it, and with it recognition's weight in the town's
 *   appeal (`SHIFT`): where the signal is strong and long-running, the wrestlers people know from the set start to outdraw
 *   the ones they know from the building.
 *
 * A world without a television deal (every world before 0.31.0, and every world that never takes one) is unchanged.
 * The magnitudes here are the first pass, to be tuned by the harness (the plan's step 2).
 */
import type { Cents } from '../core/money';
import type { Card, FinishType, MatchOutcome } from '../model/types';
import type { FrozenWeek } from './hooks';
import { pairKey } from '../rel/relationships';
import { calendarWeek, type AddedSaturday } from './calendar';
import type { AirForm, AirMeasure, AirReason, AirResult, AirShow } from './broadcast';

/** The station's terms and footprint (reusable: the scenario's dates are its own). */
export interface Station {
  /** "Channel 6". */
  readonly name: string;
  /** Its call letters: "WHCT". */
  readonly callSign: string;
  /** Signal strength by town id, 0–1; a town that isn't listed gets no signal. */
  readonly reach: Readonly<Record<string, number>>;
}

/** One week's broadcast: the bout and the interview, by the loop card's match id and a wrestler on that card. */
export interface BroadcastPick {
  /** A match on the week's loop card, or null for no bout (an interview-only episode). */
  readonly matchId: string | null;
  /** A wrestler on the week's loop card, or null for no interview. */
  readonly interview: string | null;
  /** An hour's second bout (D197): another match on the loop card, or null; only a slot with room for two bouts takes one. */
  readonly second?: string | null;
}

/**
 * A network's time slot (D197): its words for the listings, the episode's length, how many bouts it holds, and how much
 * an appearance in it teaches a viewer (× the recognition an appearance gives; a local station's slot is 1).
 */
export interface Slot {
  /** "Saturday 7:00–8:00 p.m." */
  readonly label: string;
  readonly minutes: number;
  readonly bouts: 1 | 2;
  readonly teach: number;
}

/**
 * A network deal's own terms (D197): who carries it, on which stations and in which slot, and the weeks it guarantees.
 * The deal's `station` is the network as a whole: its reach in a town is the best of its stations there.
 */
export interface NetworkTerms {
  /** Which offer it was: the challenger's hour or the network's half-hour. */
  readonly id: string;
  readonly name: string;
  readonly stations: readonly Station[];
  readonly slot: Slot;
  /** The broadcast weeks it guarantees, from its first. */
  readonly weeks: number;
}

/** One episode as it aired (D166). */
export interface Episode {
  readonly week: number;
  /** Where it was taped: the loop card's first night. */
  readonly day: string;
  readonly townId: string;
  /** Who chose it: the owner or the booker. */
  readonly pickedBy: 'owner' | 'booker';
  /** The featured bout as it was wrestled that night, or null (none picked, or it didn't run). */
  readonly bout: {
    readonly matchId: string;
    readonly wrestlers: readonly [string, string];
    readonly winnerId: string | null;
    readonly finish: FinishType | 'no_contest';
    readonly starsRaw: number | null;
    /** A winner by a clean or dirty finish: it settles the pairing on the air. */
    readonly decisive: boolean;
    /** The two wrestlers' TV Presence as it aired (0–100), under the Presence rules only. */
    readonly presence?: readonly [number, number];
  } | null;
  /** An hour's second bout (D197), as it was wrestled that night; absent in every episode of a one-bout slot. */
  readonly second?: EpisodeBout | null;
  /** The interviewed wrestler, and how well he talks (0–1: Talk, with some charisma); his Presence under the rules. */
  readonly interview: { readonly wrestlerId: string; readonly talk: number; readonly presence?: number } | null;
  /** The station's audience figure, in rating points. */
  readonly audience: number;
  /** Under the offers' rules (I439): what the broadcast was for, how it went and what it did. */
  readonly offer?: EpisodeOffer;
}

/** What a broadcast was for and what it did (I439). */
export interface EpisodeOffer {
  readonly reason: AirReason;
  readonly form: AirForm;
  readonly names: readonly string[];
  /** The town it was to win over, or the show it was to sell. */
  readonly townId?: string;
  readonly show?: AirShow;
  readonly result: AirResult;
  /** The range the office was shown for its own measure, and the chance of a flop. */
  readonly hoped: readonly [number, number];
  readonly flopChance: number;
  /** What each measure really moved by. */
  readonly did: Readonly<Partial<Record<AirMeasure, number>>>;
  /** The tickets it sold and what it brought in, once the shows have run, and how much dearer the office made each seat for it. */
  readonly tickets?: { readonly count: number; readonly cents: Cents; readonly dearer?: Cents };
  /** Somebody it needed who wasn't there on the night: it never happened. */
  readonly missing?: string;
  /** The match it promised for a show never came off. */
  readonly lost?: true;
  /** The towns that hate what went out, and what it cost there. */
  readonly cooled?: readonly { readonly townId: string; readonly popularity: number }[];
  /** Everybody who talked or brawled, as an interview: the towns get to know them by it. Absent for a match. */
  readonly voices?: readonly NonNullable<Episode['interview']>[];
  /** What the show stopped to ask, and the answer. */
  readonly moment?: { readonly id: string; readonly answer: 'bold' | 'safe' };
}

/** What a broadcast leaves waiting for a big Saturday (I439). */
export interface AirWaiting {
  /** `sold`: a match promised for one Saturday. `given`: a match already seen free, which draws less there. */
  readonly kind: 'sold' | 'given';
  readonly pair: readonly [string, string];
  /** A share more, or less, who want in that night. */
  readonly lift: number;
  /** The broadcast's own week. */
  readonly from: number;
  /** Sold: that Saturday's week. Given: the last week it can count. */
  readonly week: number;
}

/** Everybody who went out on a broadcast. */
export const castOf = (e: Episode): readonly string[] => (e.offer
  ? e.offer.missing !== undefined ? [] : e.offer.names
  : [...(e.bout?.wrestlers ?? []), ...(e.second?.wrestlers ?? []), ...(e.interview ? [e.interview.wrestlerId] : [])]);

/** A featured bout as it aired. */
export type EpisodeBout = NonNullable<Episode['bout']>;

/** The station's halfway review and its renewal (D166). */
export interface StationReview {
  readonly week: number;
  readonly kind: 'review' | 'renewal';
  /** The episodes aired so far in the deal's window (the letter's "after episode N"). */
  readonly episodes: number;
  /**
   * The renewal count's weeks (D184): the score is the average of the `counted` episodes aired in weeks first–by, or,
   * when none has aired yet (the pilot's halfway review), of the auditions before them. Absent in older saves.
   */
  readonly first?: number;
  readonly by?: number;
  readonly counted?: number;
  /** The audience the station weighs (the later episodes count more), its first and last thirds, and its bar. */
  readonly score: number;
  readonly early: number;
  readonly late: number;
  readonly bar: number;
  /** review: on course or not; renewal: renewed or passed. */
  readonly ok: boolean;
}

/** A promotion's television deal (D166). */
export interface Television {
  readonly station: Station;
  /** The week the station's offer comes (its letter, at the start of the week). */
  readonly offered: number;
  /** The first broadcast week. */
  readonly from: number;
  /** The halfway review, at the end of this week. */
  readonly review: number;
  /** The pilot's last week: the station renews or passes at its end. */
  readonly decide: number;
  /** Renewed, the last broadcast week. */
  readonly until: number;
  /** The office's production expense per broadcast week. */
  readonly production: Cents;
  /** What the station pays per pilot week (less than production: the pilot costs the office a little). */
  readonly pilotFee: Cents;
  /** Renewed, what the station pays per broadcast week (at least production). */
  readonly fee: Cents;
  /**
   * offered: the letter is in, awaiting the owner's answer in week `offered` (the sandbox's offer, D174); pilot; renewed;
   * passed (the station's verdict); declined (the owner said no to the offer); cancelled (the owner took it off the air).
   */
  readonly status: 'offered' | 'pilot' | 'renewed' | 'passed' | 'declined' | 'cancelled';
  /**
   * Renewed seasons roll on (the sandbox, D174): a renewal runs to `until`, where the station judges that season's last
   * JUDGED_EPISODES episodes and renews for another SEASON_WEEKS or passes. Absent: the renewal runs to `until` and ends.
   */
  readonly rolling?: true;
  /** Every episode, oldest first. */
  readonly episodes: readonly Episode[];
  readonly reviews: readonly StationReview[];
  /** Local recognition by wrestler id, then town id (0–1); only nonzero entries are kept. */
  readonly recognition: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** The Presence rules' state (D178 slice 2); absent: a deal without them, which plays as before. */
  readonly presence?: TvPresenceState;
  /** A network's deal (D197): its stations, slot and guaranteed weeks. Absent: a local station's deal, which plays as before. */
  readonly network?: NetworkTerms;
  /** What its broadcasts left waiting for the next big Saturday (I439), after the deal too. Absent: nothing. */
  readonly waiting?: readonly AirWaiting[];
}

/** Recognition by wrestler id, then town id. */
export type Recognition = Television['recognition'];

/** A deal's state under the Presence rules (D178 slice 2). */
export interface TvPresenceState {
  /** Each town's exposure to the broadcast, 0–1, by town id; only nonzero entries are kept. */
  readonly exposure: Readonly<Record<string, number>>;
  /** What the deal opened with: its weeks replay from here (`recognitionSeries`). */
  readonly start: { readonly recognition: Recognition; readonly exposure: Readonly<Record<string, number>> };
}

/** The week's TV state as the attendance model reads it (frozen with the week). */
export interface FrozenTv {
  readonly reach: Readonly<Record<string, number>>;
  readonly recognition: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Episodes still selling or spending a pairing, newest first: how many weeks ago they aired (1 = last week). */
  readonly aired: ReadonlyArray<{
    readonly age: number; readonly pair: readonly [string, string] | null; readonly finish: FinishType | 'no_contest' | null; readonly interview: string | null; readonly talk: number;
    /** Under the Presence rules: the pairing's mean Presence multiplier, and the speaker's. */
    readonly pairM?: number; readonly voiceM?: number;
  }>;
  /** Under the Presence rules: each town's exposure to the broadcast (0–1). */
  readonly exposure?: Readonly<Record<string, number>>;
  /** Under the Presence rules: the roster's mean recognition in each town, the level the shift redistributes around. */
  readonly meanRecognition?: Readonly<Record<string, number>>;
  /**
   * The Television Bids (I278): what the air has given away of each pairing's big-show rematch since the letters, by
   * `givenKey` (a share of its appeal at the tentpole, GIVEN_CLEAN a clean result, GIVEN_DIRTY a dirty one, to GIVEN_CAP).
   */
  readonly given?: Readonly<Record<string, number>>;
}

// ---- magnitudes (first pass; the harness tunes them) ---------------------------------------------------------------

/** A match's appeal in a town, × (1 + this × the sum of its two wrestlers' recognition there). */
export const RECOGNITION_APPEAL = 0.2;
/** Recognition a featured bout gives each wrestler in it, at full reach and a 4★ match: a share of what's left to 1. */
export const GAIN_BOUT = 0.22;
/** Recognition an interview gives at full reach and the best talk. */
export const GAIN_TALK = 0.2;
/** Recognition lost each week by everyone (off the air it only fades). */
export const FADE = 0.05;
/** How an episode's effect on a pairing's paid appeal lasts: weight by weeks since it aired (1, 2). */
export const AFTERGLOW = [1, 0.6] as const;
/** A clean result on the air spends this share of the pairing's paid appeal (at full reach, the week after). */
export const SPEND = 0.5;
/** A dirty result on the air spends this share: settled, but with a grievance left. */
export const SPEND_DIRTY = 0.25;
/**
 * The Television Bids (I278): the December Classic remembers. Every time a pairing was settled on the air since the
 * letters, its Classic draws this share less (a clean result) or GIVEN_DIRTY less (a dirty one), to GIVEN_CAP, at the
 * deal's reach in the Classic's town. Only that scenario's worlds have it.
 */
export const GIVEN_CLEAN = 0.15;
export const GIVEN_DIRTY = 0.075;
export const GIVEN_CAP = 0.6;
/** The `given` key of a pairing: its two ids, sorted. */
export const givenKey = (i: string, j: string): string => (i < j ? `${i}|${j}` : `${j}|${i}`);
/** A disqualification, a draw or a no contest on the air builds the pairing's paid appeal by this share. */
export const BUILD = 0.12;
/** An interview sells the speaker's next paid matches by up to this share. */
export const SELL = 0.1;
/** The station's audience: a base, per star, for a decisive result, for the interview at best talk, for familiar faces. */
export const AUDIENCE = { base: 8, perStar: 3, decisive: 2, talk: 6, familiar: 5, rerunPair: 2.5, rerunVoice: 1, presence: 2 } as const;
/** An hour's second bout (D197): its stars count toward the audience at this share of the first's. */
export const SECOND_BOUT = 0.5;
/** How many of the pilot's last episodes the station judges it on. */
export const JUDGED_EPISODES = 6;
/** The renewal bar on the station's audience over the judged episodes. */
export const RENEW_BAR = 20.5;
/** A renewed season in the sandbox (D174): weeks on the air before the station judges it again. */
export const SEASON_WEEKS = 13;
/** The sandbox's offer (D174): the earliest week, the home town's crowd it wants over HISTORY weeks, the cash it wants in production weeks, and the wait after a no. */
export const OFFER = { firstWeek: 12, homeShare: 0.6, cashWeeks: 13, retryWeeks: 52, minHomeShows: 2, leadWeeks: 2, reviewAfter: 6, decideAfter: 12 } as const;
/** Recognition below this is dropped (kept sparse). */
const FLOOR = 0.005;
/** Under the Presence rules (D178 slice 2): what a week on the air adds to a town's exposure (a share of what's left to 1, × its reach), and what a week off it takes away. */
export const EXPOSURE = { gain: 0.05, fade: 0.02 } as const;
/**
 * Under the Presence rules: a pairing's recognition in a town, against twice the roster's mean there, adds a further
 * RECOGNITION_APPEAL × SHIFT × the town's exposure to its appeal (negative when it's less known than the average).
 */
export const SHIFT = 3;
/** How much an appearance does for a wrestler of this Presence (0–100): 0.5 to 1.5, an average wrestler 1. */
export const presenceMult = (presence: number): number => 0.5 + Math.min(100, Math.max(0, presence)) / 100;

/** The Channel 6 station: strong at home (town A), usable at B, weak at C, nothing at D and E. */
export function channelSix(townIds: readonly string[]): Station {
  const reach: Record<string, number> = {};
  [1, 0.55, 0.3].forEach((r, k) => { if (townIds[k] !== undefined) reach[townIds[k]!] = r; });
  return Object.freeze({ name: 'Channel 6', callSign: 'WHCV', reach: Object.freeze(reach) });
}

/** A new deal on these terms: a pilot with no episodes yet. */
export function openTelevision(terms: Omit<Television, 'status' | 'episodes' | 'reviews' | 'recognition'>): Television {
  const { offered, from, review, decide, until } = terms;
  if (!(offered <= from && from <= review && review <= decide && decide <= until)) throw new Error('openTelevision: the dates must run offer ≤ first broadcast ≤ review ≤ decision ≤ last broadcast');
  return Object.freeze({ ...terms, status: 'pilot', episodes: Object.freeze([]), reviews: Object.freeze([]), recognition: Object.freeze({}) });
}

/** Whether the station broadcasts in `week`. */
export function onAir(tv: Television | undefined, week: number): boolean {
  if (!tv || week < tv.from || (tv.status !== 'pilot' && tv.status !== 'renewed')) return false;
  if (week <= tv.decide) return true;
  return tv.status === 'renewed' && week <= tv.until;
}

const reachOf = (reach: Readonly<Record<string, number>>, townId: string | undefined): number => (townId === undefined ? 0 : reach[townId] ?? 0);

/** What the air settled of each pairing in weeks `since` to `week` − 1 (the Television Bids' memory, I278), by `givenKey`. */
export function givenSince(tv: Television, since: number, week: number): Record<string, number> {
  const given: Record<string, number> = {};
  for (const e of tv.episodes) {
    if (e.week < since || e.week >= week) continue;
    for (const b of [e.bout, e.second ?? null]) {
      if (!b || (b.finish !== 'clean' && b.finish !== 'dirty')) continue;
      const k = givenKey(b.wrestlers[0], b.wrestlers[1]);
      given[k] = Math.min(GIVEN_CAP, (given[k] ?? 0) + (b.finish === 'clean' ? GIVEN_CLEAN : GIVEN_DIRTY));
    }
  }
  return given;
}

/**
 * The week's frozen TV state, for the attendance model; under the Presence rules, `roster` sets each town's mean
 * recognition. With `since` (the Television Bids' letters), it carries what the air has given away since (`given`).
 * `offers`: the world is on the broadcast's offers (I439).
 */
export function freezeTv(tv: Television, week: number, roster: readonly string[] = [], since?: number, offers = false): FrozenTv {
  // Under the offers' rules (I439) a broadcast does its work the week it airs, so nothing is left for these weeks.
  const aired = (offers ? [] : tv.episodes)
    .filter((e) => week - e.week >= 1 && week - e.week <= AFTERGLOW.length)
    .flatMap((e) => [{
      age: week - e.week, pair: e.bout ? e.bout.wrestlers : null, finish: e.bout?.finish ?? null, interview: e.interview?.wrestlerId ?? null, talk: e.interview?.talk ?? 0,
      ...(e.bout?.presence ? { pairM: (presenceMult(e.bout.presence[0]) + presenceMult(e.bout.presence[1])) / 2 } : {}),
      ...(e.interview?.presence !== undefined ? { voiceM: presenceMult(e.interview.presence) } : {}),
    },
    // An hour's second bout (D197) spends or builds its own pairing the same way.
    ...(e.second ? [{
      age: week - e.week, pair: e.second.wrestlers, finish: e.second.finish, interview: null, talk: 0,
      ...(e.second.presence ? { pairM: (presenceMult(e.second.presence[0]) + presenceMult(e.second.presence[1])) / 2 } : {}),
    }] : [])])
    .reverse();
  const given = since === undefined ? {} : { given: Object.freeze(givenSince(tv, since, week)) };
  if (!tv.presence) return { reach: tv.station.reach, recognition: tv.recognition, aired, ...given };
  const meanRecognition: Record<string, number> = {};
  for (const t of Object.keys(tv.station.reach).sort()) meanRecognition[t] = roster.length ? roster.reduce((a, id) => a + (tv.recognition[id]?.[t] ?? 0), 0) / roster.length : 0;
  return { reach: tv.station.reach, recognition: tv.recognition, aired, exposure: tv.presence.exposure, meanRecognition, ...given };
}

/**
 * What television does to one match's appeal in one town (D166): his recognition there, and the pairing's recent
 * episodes (spent by a clean or dirty result, built by one left unsettled, sold by an interview). 1 where there's no signal and
 * nobody knows them. At the `tentpole`, in the Television Bids, what the air gave away since the letters (`given`, I278).
 */
export function tvAppealMult(tv: FrozenTv, i: string, j: string, townId: string | undefined, tentpole = false): number {
  if (townId === undefined) return 1;
  const rec = (id: string) => tv.recognition[id]?.[townId] ?? 0;
  // Under the Presence rules (D178 slice 2), a town long exposed to the broadcast weighs what it knows from the set more:
  // a pairing better known there than the roster's average gains, one less known loses, and the average draws as before.
  const tilt = tv.exposure ? SHIFT * (tv.exposure[townId] ?? 0) * (rec(i) + rec(j) - 2 * (tv.meanRecognition?.[townId] ?? 0)) : 0;
  const known = Math.max(0.5, 1 + RECOGNITION_APPEAL * (rec(i) + rec(j) + tilt));
  const r = reachOf(tv.reach, townId);
  if (r <= 0) return known;
  let story = 0;
  for (const e of tv.aired) {
    const glow = AFTERGLOW[e.age - 1] ?? 0;
    if (e.pair && e.finish && ((e.pair[0] === i && e.pair[1] === j) || (e.pair[0] === j && e.pair[1] === i))) story += (e.finish === 'clean' ? -SPEND : e.finish === 'dirty' ? -SPEND_DIRTY : BUILD) * r * glow * (e.pairM ?? 1);
    if (e.interview === i || e.interview === j) story += SELL * e.talk * r * glow * (e.voiceM ?? 1);
  }
  const given = tentpole && tv.given ? (tv.given[givenKey(i, j)] ?? 0) * r : 0;
  return known * Math.max(0.4, 1 + story) * (1 - given);
}

/** How well a wrestler talks on the air, 0–1: his Talk, with some of his charisma. */
export function talkOf(frozen: FrozenWeek, id: string): number {
  const x = frozen.wrestlers[id];
  if (!x) return 0;
  return Math.min(1, Math.max(0, (0.7 * x.grades.storytelling.value + 0.3 * x.charisma) / 100));
}

/** A pair as the booker's view holds it: his estimate of its heat, and its running program (null when there's none). */
export interface HeadlinerPair { readonly a: string; readonly b: string; readonly estHeat: number; readonly program: unknown }

/**
 * The likely headliners of the next big show (I228, I234): the two hottest running feuds by the booker's estimate of
 * their heat. The desk names them and the booker keeps them off a result on the air.
 */
export function likelyHeadliners(pairs: ReadonlyMap<string, HeadlinerPair>): Array<readonly [string, string]> {
  return [...pairs.values()].filter((p) => p.program)
    .sort((x, y) => y.estHeat - x.estHeat || (x.a < y.a ? -1 : x.a > y.a ? 1 : x.b < y.b ? -1 : x.b > y.b ? 1 : 0))
    .slice(0, 2).map((p) => [p.a, p.b] as const);
}

/**
 * The pairs the booker won't settle on the air this week (I234): once the station has renewed, the likely headliners of
 * the next big show while this week's episode still reaches its gate (the two weeks of AFTERGLOW before it, in a town
 * the station reaches). Empty during the pilot, when the station's audience comes first.
 */
export function protectedOnAir(tv: Television, week: number, bigTownId: string | undefined, pairs: ReadonlyMap<string, HeadlinerPair>, saturdays?: readonly AddedSaturday[]): Array<readonly [string, string]> {
  if (tv.status !== 'renewed' || reachOf(tv.station.reach, bigTownId) <= 0) return [];
  const reaches = AFTERGLOW.some((_, k) => calendarWeek(week + k + 1, saturdays).isBigShowWeek);
  return reaches ? likelyHeadliners(pairs) : [];
}

/**
 * The booker's pick when the owner leaves it (D166): the semi-main event (the main event's result is the house's to
 * sell), and an interview with the best talker in the week's hottest pairing on the card (the best talker on the card
 * when no pairing is hot). A bout that would settle a protected pair (`protectedOnAir`) with a clean or dirty result
 * gives way to the next one down the card, and to no bout when every one below the main event would (I234). Pure: the
 * frozen week, the card and the protected pairs.
 */
export function bookerBroadcast(card: Card, frozen: FrozenWeek, protect: ReadonlyArray<readonly [string, string]> = [], bouts: 1 | 2 = 1): BroadcastPick {
  const ms = card.matches;
  if (!ms.length) return { matchId: null, interview: null, ...(bouts === 2 ? { second: null } : {}) };
  const settles = (m: Card['matches'][number]) => (m.finish === 'clean' || m.finish === 'dirty') && protect.some((p) => samePair(p, m.wrestlers));
  const order = ms.length >= 2 ? ms.slice(0, -1).reverse() : [ms[0]!];
  const bout = order.find((m) => !settles(m)) ?? null;
  // An hour's second bout (D197): the next one down the card that doesn't settle a protected pair.
  const second = bouts === 2 ? order.find((m) => m !== bout && !settles(m)) ?? null : undefined;
  const heatOf = (a: string, b: string) => frozen.relationships.get(pairKey(a, b))?.heat ?? 0;
  const hottest = [...ms].sort((x, y) => heatOf(...y.wrestlers) - heatOf(...x.wrestlers) || (x.id < y.id ? -1 : 1))[0]!;
  const pool = heatOf(...hottest.wrestlers) > 1 ? [...hottest.wrestlers] : ms.flatMap((m) => [...m.wrestlers]);
  const voice = [...pool].sort((a, b) => talkOf(frozen, b) - talkOf(frozen, a) || (a < b ? -1 : 1))[0] ?? null;
  return { matchId: bout?.id ?? null, interview: voice, ...(second !== undefined ? { second: second?.id ?? null } : {}) };
}

/** What's wrong with a pick against the week's loop card (empty: nothing). */
export function broadcastProblems(pick: BroadcastPick, card: Card, bouts: 1 | 2 = 1): string[] {
  const out: string[] = [];
  if (pick.matchId !== null && !card.matches.some((m) => m.id === pick.matchId)) out.push(`${pick.matchId} isn't on the week's loop card`);
  if (pick.second != null) {
    if (bouts < 2) out.push('the slot has room for one bout');
    else if (!card.matches.some((m) => m.id === pick.second)) out.push(`${pick.second} isn't on the week's loop card`);
    else if (pick.second === pick.matchId) out.push('the second bout is the first one again');
  }
  if (pick.interview !== null && !card.matches.some((m) => m.wrestlers.includes(pick.interview!))) out.push(`${pick.interview} isn't on the week's loop card`);
  return out;
}

/** The Presence an episode airs with under the Presence rules (D178 slice 2): it's kept, so its weeks replay exactly. */
const presenceOn = (tv: Television, frozen: FrozenWeek): ((id: string) => number) | null => (tv.presence && frozen.presence ? (id) => frozen.presence![id] ?? 50 : null);

/** A match as it aired. */
const boutAired = (matchId: string, t: { readonly wrestlers: readonly [string, string]; readonly outcome: MatchOutcome }, pres: ((id: string) => number) | null): EpisodeBout => ({
  matchId, wrestlers: t.wrestlers, winnerId: t.outcome.winnerId, finish: t.outcome.finish, starsRaw: t.outcome.starsRaw,
  decisive: t.outcome.winnerId !== null && (t.outcome.finish === 'clean' || t.outcome.finish === 'dirty'),
  ...(pres ? { presence: Object.freeze([pres(t.wrestlers[0]), pres(t.wrestlers[1])] as const) } : {}),
});

/** A broadcast under the offers' rules (I439): the match when one went out, and what it was for and did. */
export function offerEpisode(input: {
  week: number; day: string; townId: string; pickedBy: 'owner' | 'booker'; matchId: string | null;
  taped: { readonly wrestlers: readonly [string, string]; readonly outcome: MatchOutcome } | null; offer: EpisodeOffer; frozen: FrozenWeek; tv: Television;
}): Episode {
  const { taped, matchId, offer, frozen, tv } = input;
  const bout = taped && matchId !== null && offer.missing === undefined ? Object.freeze(boutAired(matchId, taped, presenceOn(tv, frozen))) : null;
  return Object.freeze({ week: input.week, day: input.day, townId: input.townId, pickedBy: input.pickedBy, bout, interview: null, audience: round2(offer.did.audience!), offer: Object.freeze(offer) });
}

/** The episode as it aired, from what was taped (the featured bout's outcome that night, if it ran) and the pick. */
export function makeEpisode(input: {
  week: number; day: string; townId: string; pickedBy: 'owner' | 'booker'; pick: BroadcastPick;
  taped: { readonly wrestlers: readonly [string, string]; readonly outcome: MatchOutcome } | null;
  /** An hour's second bout as it was wrestled (D197), if one was picked and ran. */
  tapedSecond?: { readonly wrestlers: readonly [string, string]; readonly outcome: MatchOutcome } | null;
  frozen: FrozenWeek; tv: Television;
}): Episode {
  const { taped, pick, frozen, tv } = input;
  const pres = presenceOn(tv, frozen);
  const bout = taped && pick.matchId !== null ? boutAired(pick.matchId, taped, pres) : null;
  const hour = (tv.network?.slot.bouts ?? 1) === 2;
  const second = hour && input.tapedSecond && pick.second != null ? boutAired(pick.second, input.tapedSecond, pres) : null;
  const interview = pick.interview !== null ? { wrestlerId: pick.interview, talk: talkOf(frozen, pick.interview), ...(pres ? { presence: pres(pick.interview) } : {}) } : null;
  // The faces' familiarity where the signal is strongest.
  const home = Object.entries(tv.station.reach).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  const faces = [...(bout ? bout.wrestlers : []), ...(second ? second.wrestlers : []), ...(interview ? [interview.wrestlerId] : [])];
  const familiar = faces.length && home ? faces.reduce((a, id) => a + (tv.recognition[id]?.[home] ?? 0), 0) / faces.length : 0;
  const last = tv.episodes.at(-1);
  const rerunPair = !!(bout && last?.bout && last.week === input.week - 1 && samePair(bout.wrestlers, last.bout.wrestlers));
  const rerunVoice = !!(interview && last?.interview && last.week === input.week - 1 && last.interview.wrestlerId === interview.wrestlerId);
  const audience = AUDIENCE.base
    + (bout ? AUDIENCE.perStar * Math.max(0, bout.starsRaw ?? 0) + (bout.decisive ? AUDIENCE.decisive : 0) : 0)
    + (interview ? AUDIENCE.talk * interview.talk : 0)
    // An hour's second bout (D197) holds the audience by its own stars, at SECOND_BOUT of the first's weight.
    + (second ? SECOND_BOUT * AUDIENCE.perStar * Math.max(0, second.starsRaw ?? 0) : 0)
    + AUDIENCE.familiar * familiar
    - (rerunPair ? AUDIENCE.rerunPair : 0) - (rerunVoice ? AUDIENCE.rerunVoice : 0)
    // Under the Presence rules (D178 slice 2): faces that read well on a small screen hold the audience; an average face is 0.
    + (pres && faces.length ? AUDIENCE.presence * (faces.reduce((a, id) => a + presenceMult(pres(id)), 0) / faces.length - 1) : 0);
  return Object.freeze({ week: input.week, day: input.day, townId: input.townId, pickedBy: input.pickedBy, bout: bout ? Object.freeze(bout) : null, ...(hour ? { second: second ? Object.freeze(second) : null } : {}), interview: interview ? Object.freeze(interview) : null, audience: round2(audience) });
}

const samePair = (x: readonly [string, string], y: readonly [string, string]) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
const round2 = (x: number) => Math.round(x * 100) / 100;
const round4 = (x: number) => Math.round(x * 10_000) / 10_000;

/**
 * Recognition after a week (D166): everyone fades by FADE, then the episode's faces gain where the signal reaches, a share
 * of what's left to 1: a featured bout by its stars (the winner more, the loser less), an interview by the talk.
 */
export function nextRecognition(tv: Television, episode: Episode | null): Television['recognition'] {
  const out: Record<string, Record<string, number>> = {};
  for (const [id, byTown] of Object.entries(tv.recognition)) {
    for (const [t, v] of Object.entries(byTown)) {
      const f = v * (1 - FADE);
      if (f >= FLOOR) (out[id] ??= {})[t] = f;
    }
  }
  // A network's slot (D197) teaches a viewer more or less than a local station's evening (1).
  const teach = tv.network?.slot.teach ?? 1;
  const gain = (id: string, g: number) => {
    for (const [t, r] of Object.entries(tv.station.reach)) {
      if (r <= 0) continue;
      const v = out[id]?.[t] ?? 0;
      (out[id] ??= {})[t] = v + (1 - v) * Math.min(1, g * teach * r);
    }
  };
  const featured = (b: EpisodeBout) => {
    const q = Math.min(1.25, Math.max(0, (b.starsRaw ?? 0) / 4));
    b.wrestlers.forEach((id, k) => {
      const m = b.presence ? presenceMult(b.presence[k]!) : 1;
      gain(id, GAIN_BOUT * q * m * (b.winnerId === null ? 1 : b.winnerId === id ? 1.25 : 0.75));
    });
  };
  if (episode?.bout) featured(episode.bout);
  if (episode?.second) featured(episode.second);
  for (const v of [...(episode?.interview ? [episode.interview] : []), ...(episode?.offer?.voices ?? [])]) gain(v.wrestlerId, GAIN_TALK * v.talk * (v.presence !== undefined ? presenceMult(v.presence) : 1));
  const sorted: Record<string, Readonly<Record<string, number>>> = {};
  for (const id of Object.keys(out).sort()) {
    const byTown: Record<string, number> = {};
    for (const t of Object.keys(out[id]!).sort()) byTown[t] = round4(out[id]![t]!);
    sorted[id] = Object.freeze(byTown);
  }
  return Object.freeze(sorted);
}

/**
 * Each town's exposure after a week (D178 slice 2): a week on the air adds EXPOSURE.gain of what's left to 1, × the
 * town's reach; a week off it takes EXPOSURE.fade away.
 */
export function nextExposure(tv: Pick<Television, 'station'> & { readonly presence?: Pick<TvPresenceState, 'exposure'> }, aired: boolean): Readonly<Record<string, number>> {
  const before = tv.presence?.exposure ?? {};
  const out: Record<string, number> = {};
  for (const t of [...new Set([...Object.keys(before), ...Object.keys(tv.station.reach)])].sort()) {
    const e = before[t] ?? 0, r = reachOf(tv.station.reach, t);
    const v = aired && r > 0 ? e + (1 - e) * EXPOSURE.gain * r : e * (1 - EXPOSURE.fade);
    if (v >= FLOOR) out[t] = round4(v);
  }
  return Object.freeze(out);
}

/** One week of a deal's replayed history (D178 slice 2): recognition and exposure after it. */
export interface TvWeek { readonly week: number; readonly recognition: Recognition; readonly exposure: Readonly<Record<string, number>> }

/**
 * A deal's weeks replayed from what it opened with and its episodes (D178 slice 2): recognition and exposure after each
 * week from its first broadcast week through `toWeek`, as the tick computed them. Null for a deal without the Presence
 * rules (it has no opening record).
 */
export function recognitionSeries(tv: Television, toWeek: number): TvWeek[] | null {
  if (!tv.presence) return null;
  const byWeek = new Map(tv.episodes.map((e) => [e.week, e] as const));
  let recognition = tv.presence.start.recognition, exposure = tv.presence.start.exposure;
  const out: TvWeek[] = [];
  for (let week = tv.from; week <= toWeek; week++) {
    const episode = byWeek.get(week) ?? null;
    const state = { ...tv, recognition, presence: { ...tv.presence, exposure } };
    recognition = nextRecognition(state, episode);
    exposure = nextExposure(state, episode !== null);
    out.push({ week, recognition, exposure });
  }
  return out;
}

/** A deal under the Presence rules: its exposure and opening record, carried from the deal before it when there was one. */
export function withTvPresence(tv: Television, before?: Television): Television {
  if (tv.presence) return tv;
  const exposure = before?.presence?.exposure ?? {};
  return Object.freeze({ ...tv, presence: Object.freeze({ exposure, start: Object.freeze({ recognition: tv.recognition, exposure }) }) });
}

/**
 * The station's read of the pilot so far (D166): its audience over the last JUDGED_EPISODES episodes, against RENEW_BAR,
 * with the first episodes' for the trend (as many, or half the run while it's shorter than twice that).
 */
export function stationScore(episodes: readonly Episode[]): { score: number; early: number; late: number; episodes: number } {
  const n = episodes.length;
  if (!n) return { score: 0, early: 0, late: 0, episodes: 0 };
  const mean = (xs: readonly Episode[]) => xs.reduce((a, e) => a + e.audience, 0) / xs.length;
  const k = Math.min(JUDGED_EPISODES, Math.max(1, Math.floor(n / 2)));
  const late = mean(episodes.slice(-JUDGED_EPISODES));
  return { score: round2(late), early: round2(mean(episodes.slice(0, k))), late: round2(late), episodes: n };
}

/** The pilot's episodes: those aired from the first broadcast week through the decision week. */
export const pilotEpisodes = (tv: Television): Episode[] => tv.episodes.filter((e) => e.week >= tv.from && e.week <= tv.decide);
/** A renewed season's episodes (D174): those aired since the station's last renewal verdict. */
export const seasonEpisodes = (tv: Television): Episode[] => {
  const last = tv.reviews.filter((r) => r.kind === 'renewal').at(-1)?.week ?? tv.decide;
  return tv.episodes.filter((e) => e.week > last);
};

/**
 * Where the station's next verdict stands (the Channel 6 playtest, D184): the JUDGED_EPISODES weeks it will judge (to
 * `by`, the pilot's decision or a renewed season's end), the episodes among them aired before `now` (the week about to
 * run) and their average, the window's earlier episodes as auditions, and the average the episodes still to come need for
 * the six to reach RENEW_BAR. One count for every screen; null when no verdict is pending.
 */
export interface RenewalCount {
  readonly by: number;
  readonly first: number;
  readonly season: boolean;
  readonly counted: readonly Episode[];
  readonly auditions: readonly Episode[];
  readonly average: number | null;
  /** Judged episodes still to air, this week's included. */
  readonly toCome: number;
  /** The average they need, or null when none are left. */
  readonly need: number | null;
}
export function renewalCount(tv: Television, now: number): RenewalCount | null {
  const season = !!tv.rolling && tv.status === 'renewed';
  const by = tv.status === 'pilot' ? tv.decide : season ? tv.until : null;
  if (by === null) return null;
  const first = by - JUDGED_EPISODES + 1;
  const window = (season ? seasonEpisodes(tv) : pilotEpisodes(tv)).filter((e) => e.week < now);
  const counted = window.filter((e) => e.week >= first && e.week <= by), auditions = window.filter((e) => e.week < first);
  const sum = counted.reduce((a, e) => a + e.audience, 0);
  const toCome = Math.max(0, Math.min(JUDGED_EPISODES - counted.length, by - Math.max(now, first) + 1));
  return { by, first, season, counted, auditions, average: counted.length ? round2(sum / counted.length) : null, toCome,
    need: toCome ? round2((JUDGED_EPISODES * RENEW_BAR - sum) / toCome) : null };
}

/**
 * The station's verdict this week (D166, D184), on the renewal count: a renewal averages the judged weeks; a review
 * averages the judged weeks aired so far, or the auditions when none has. `tv` holds this week's episode; `week` is now.
 */
export function stationVerdict(tv: Television, week: number, kind: StationReview['kind']): StationReview {
  const r = renewalCount(tv, week + 1), all = r ? (r.season ? seasonEpisodes(tv) : pilotEpisodes(tv)) : pilotEpisodes(tv);
  const s = stationScore(all);
  const pool = !r ? all.slice(-JUDGED_EPISODES) : kind === 'renewal' || r.counted.length ? r.counted : r.auditions;
  const score = pool.length ? round2(pool.reduce((a, e) => a + e.audience, 0) / pool.length) : 0;
  return { week, kind, episodes: s.episodes, score, early: s.early, late: s.late, bar: RENEW_BAR, ok: score >= RENEW_BAR,
    ...(r ? { first: r.first, by: r.by, counted: r.counted.length } : {}) };
}

/**
 * A station that would take a promotion on (the sandbox, D174): its footprint and terms, and the earliest week it can
 * make an offer. It offers when the promotion draws at home (the town the signal reaches best) and can carry production
 * for a season; a no, a pass or a show taken off the air puts the next offer a year off.
 */
export interface TvMarket {
  readonly station: Station;
  readonly production: Cents;
  readonly pilotFee: Cents;
  readonly fee: Cents;
  /** The earliest absolute week its next offer can arrive. */
  readonly next: number;
}

/** The town the station reaches best: its home. */
export const homeTown = (station: Station): string | undefined => Object.entries(station.reach).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];

/** The home town's crowd over these weeks' shows, as a share of its seats, and how many shows it had (D174). */
export function homeShare(history: readonly { readonly shows: readonly { readonly townId: string; readonly attendance: number; readonly capacity: number }[] }[], station: Station): { share: number; shows: number } {
  const home = homeTown(station);
  let att = 0, cap = 0, n = 0;
  for (const w of history) for (const s of w.shows) if (s.townId === home && s.capacity > 0) { att += s.attendance; cap += s.capacity; n++; }
  return { share: cap > 0 ? att / cap : 0, shows: n };
}

/** Whether a deal is still running or waiting on an answer (no new offer while it is). */
export const tvActive = (tv: Television | undefined, week: number): boolean =>
  !!tv && (tv.status === 'offered' || tv.status === 'pilot' || (tv.status === 'renewed' && week <= tv.until));

/**
 * Whether the station makes an offer for week `week` (D174): from the market's next week, with no deal running, the home
 * town at least OFFER.homeShare full over the given weeks' shows (at least OFFER.minHomeShows of them), and cash for
 * OFFER.cashWeeks weeks of production.
 */
export function offerDue(market: TvMarket, tv: Television | undefined, week: number, history: Parameters<typeof homeShare>[0], cash: number): boolean {
  if (week < market.next || tvActive(tv, week)) return false;
  const h = homeShare(history, market.station);
  return h.shows >= OFFER.minHomeShows && h.share >= OFFER.homeShare && cash >= OFFER.cashWeeks * market.production;
}

/** The offer's deal (D174): its letter in `week`, the first broadcast OFFER.leadWeeks later, a 13-week pilot, rolling seasons. */
export function offerFor(market: TvMarket, week: number, before?: Television, presence = false): Television {
  const from = week + OFFER.leadWeeks, decide = from + OFFER.decideAfter;
  const deal = openTelevision({ station: market.station, offered: week, from, review: from + OFFER.reviewAfter, decide, until: decide + SEASON_WEEKS, production: market.production, pilotFee: market.pilotFee, fee: market.fee });
  // What the signal made familiar before still fades from where it was.
  const offer: Television = Object.freeze({ ...deal, status: 'offered' as const, rolling: true as const, recognition: before?.recognition ?? deal.recognition, ...(before?.waiting ? { waiting: before.waiting } : {}) });
  // Under the Presence rules (D178 slice 2) the towns' exposure carries over too, fading from where it was.
  return presence ? withTvPresence(offer, before) : offer;
}
