/**
 * The week's report as the owner sees it (D113, D114): crowds, gates, results and the ringside critic's stars, named from
 * the world as it stands after the week (so a wrestler signed this week has his name). Pure: no DOM, tested directly.
 */
import type { Constants } from '@payoff/constants';
import { weeklyReactions, type Cents, type EpisodeOffer, type HouseCause, type HouseEffects, type HouseSource, type RatingCause, type RatingEffects, type NightCause, type NightResult, type Reaction, HOME_TOWN, HOME_PROMOTION, beatKind, JUDGED_EPISODES, pronounsOf, PACED_STAMINA, PREMISE_KINDS, calendarWeek, firstFallOf, pacedMatch, townFinishCost, type NightSummary, type WeekSummary, type FallScore, type FinishType, type StipulationKind, visitorDates, deliveredByStartOf, divisionOf, pairKey, type InboxItem, type PremiseKind, type PromoEffect, type PremiseVerdict, type ProgramPremise, type SimEvent, type TickResult, type Weekday, type World, returnReason } from '@payoff/engine';
import { rematchLine } from './booker-lines';
import { mentions, returnHeadline } from './courier';
import { RENDERED_CLAIMS, legacyPaper, letterFrom, paperName, paperText, pickIndex, renderItem, type Directory, type Paper } from '@payoff/media';
import { stretchClipping } from './free-agents';
import { premiseHeadline } from './premise';
import { feudEndOf, type FeudEndHow } from './plans';
import { titleLine } from './title';
import { visitorDateLine, visitorEventLine } from './saturdays';
import { bidsEventLine } from './bids';
import { dateFull, dateShort, morningAfter, nightDate, weekSpan } from './civil';
import { venueOf } from './bill';
import { promoResultLine } from './promos';
import type { AirLearned } from './air-words';
import { airSlot } from './broadcast-copy';
import { crowdHeard } from './styles';
import { saidOf } from './town-tastes';
import type { Turn } from './town-years';
import type { Difficulty } from './save';

import { rosterEvents } from './career-file';
import { ringside, type Scene, type BeltResult } from './official';

export interface MatchLine {
  /** On the pair's last appearance only. Heat is the booker's estimate for the whole week. */
  weekly?: { rematch?: string; heat?: [number, number]; ended?: true; note?: string; otherTowns?: string[] };
  scene?: Scene;
  belt?: BeltResult;
  /** The match's ID on its card (from 0.15.0 saves made after I125). */ id?: string; slot: string; a: string; b: string; winner: string | null; finish: string; minutes: number; blowoff: boolean; critic: number | null; official: number | null; broken: boolean; /** The two wrestlers' IDs, for their portraits (D152; absent in older saves). */ ids?: [string, string]; /** Minutes the pair could work before tiring, when the bout ran past it (D126 F4). */ tiredAfter?: number; /** The winner came in the smaller name: his public Star Power before the week under UPSET_SHARE of the loser's (D182; absent in older saves). */ upset?: true; /** The winner took the deciding fall with his signature move, this one (D196). */ fall?: string; /** The winner's ID as the result recorded it (the 0.57.0 review; absent in older reports, read from the billed names then). */ winnerId?: string; /** The stipulation (D207; absent on a plain bout and in older reports). */ stip?: StipulationKind; /** A falls match's score as it went (D207). */ falls?: FallScore; /** Who took the first fall of a falls match, by billed name (D207). */ firstFall?: string; /** The pair met on last week's weeknight card too, and it cost the bout (I410). */ repeat?: true; /** The minutes booked, when the match ran a different length (I411; absent in older reports). */ booked?: number; /** Which way the night turned the rating by half a star or more, and what made the difference (I411). Never its size. */ night?: { turn: -1 | 0 | 1; cause?: NightCause } }
export interface NightLine {
  crew?: 1;
  /** B08. The town's week and whether its finishes cost buzz, only when known at the time. */
  buzz?: { trend: 'up' | 'down' | 'steady', finishes: boolean };
  day: string; town: string; /** The town's ID (D162; absent in older saves), beside its name as it was that night. */ townId?: string; kind: string; attendance: number; capacity: number; gate: number; matches: MatchLine[];
  /** The night as the books settled it (the 0.53.0 review; absent in older saves): cents. */
  money?: NightMoney;
  /** Its promos under the promo rules (D211; absent without them and in older saves), in the card's order. */
  promos?: PromoNight[];
  /** The promo ends (D218): the share a closing promo on the town's last show added to this night's crowd (absent when none did). */
  closerLift?: number;
  /** Towns with tastes (I418): how much of what the town loves and hates the night gave, 0 to 1, kept only when it had something to say. */
  taste?: { love: number; hate: number };
  /** The town turned Hot or Cold this week, told once in half a year. */
  turn?: Turn;
}
/** Read just what this night kept, even after the owner has learned more about the town. */
export function buzzLine(n: NightLine, level: Difficulty): string | null {
  if (!n.buzz || level === 'hard') return null;
  const { trend, finishes } = n.buzz;
  if (!finishes) return `Interest in ${n.town} ${trend === 'up' ? 'rose' : trend === 'down' ? 'fell' : 'held steady'} this week.`;
  if (trend === 'up') return `The finishes cost ${n.town} some buzz, but interest still rose for the week.`;
  if (trend === 'down') return `The finishes hurt, and ${n.town} lost ground this week.`;
  return `The finishes hurt, but interest in ${n.town} held steady this week.`;
}

/**
 * A promo on a night (D211): what it did over the week (the engine sums a promo over the nights it ran), whether it went
 * on that night, and its speaker's and target's names as they were.
 */
export type PromoNight = PromoEffect & { who: string; target: string | null; /** A closer's towns by name as they were (D218), in its `closed.towns` order. */ closedTowns?: string[] };
/** A night's running order, opener first: each promo before or after the bout it was placed by, an unplaced one last. */
export function nightRows(n: NightLine): Array<{ kind: 'bout'; m: MatchLine } | { kind: 'promo'; p: PromoNight }> {
  const ps = n.promos ?? [];
  const at = (id: string | undefined, when: 'before' | 'after') => (id === undefined ? [] : ps.filter((p) => p.anchorId === id && p.at === when).map((p) => ({ kind: 'promo' as const, p })));
  const ids = new Set(n.matches.map((m) => m.id));
  return [
    ...n.matches.flatMap((m) => [...at(m.id, 'before'), { kind: 'bout' as const, m }, ...at(m.id, 'after')]),
    ...ps.filter((p) => !p.anchorId || !ids.has(p.anchorId) || p.at === null).map((p) => ({ kind: 'promo' as const, p })),
  ];
}
/** A promo's line in the results: what it did over the week, or that it didn't go on that night. */
export function promoNightLine(p: PromoNight, level: Difficulty): string {
  const townOf = (id: string) => p.closedTowns?.[p.closed?.towns.indexOf(id) ?? -1] ?? id;
  const line = promoResultLine(p, (id) => (id === p.wrestlerId ? p.who : id === p.targetId && p.target ? p.target : id), level, townOf);
  return p.ran && p.nights > 1 ? `${line} (over ${p.nights} nights)` : line;
}
/** The week's promo that moved Star Power most, of those that went on; null when none moved it. */
export function biggestPromo(r: Pick<WeekReport, 'nights'>): PromoNight | null {
  const weight = (p: PromoNight) => Math.abs(p.starPower) + Math.abs(p.targetStarPower);
  const all = r.nights.flatMap((n) => n.promos ?? []).filter((p) => p.ran && weight(p) >= 0.5);
  return all.reduce<PromoNight | null>((best, p) => (!best || weight(p) > weight(best) ? p : best), null);
}
/**
 * A night's settlement (the 0.53.0 review): the gate and concessions in, the payoffs, the hall's rent, travel, production and a
 * visiting star's terms out, and what was left: the night's profit or loss. The week's guarantees, staff and overhead are
 * the weekly books'.
 */
export interface NightMoney { concessions: number; payoffs: number; rent: number; travel: number; production: number; fee: number; net: number }
/** The settled night's money from the week's summary; the star's terms are what the net leaves unexplained. */
export function nightMoney(n: { gate: number; concessions: number; payoffPool: number; rent: number; travel: number; production: number; net: number }): NightMoney {
  const fee = n.gate + n.concessions - n.payoffPool - n.rent - n.travel - n.production - n.net;
  return { concessions: n.concessions, payoffs: n.payoffPool, rent: n.rent, travel: n.travel, production: n.production, fee, net: n.net };
}
/**
 * A piece of the week's mail as a report keeps it: the paper it came on (Parking lot 73), and the same as plain text, which
 * is all a report saved before the paper has. Draw it with `mailPaper`.
 */
export interface MailItem { id?: string; channel?: string; subjects?: string[]; paper?: Paper; masthead: string; headline: string; body: string }
/** A paper as the report keeps it: the paper and its text. */
export const asMail = (id: string | undefined, channel: string, subjects: readonly string[], paper: Paper): MailItem =>
  ({ ...(id !== undefined ? { id } : {}), channel, subjects: [...subjects], paper, ...paperText(paper) });
/** The paper to draw a report's item on: its own, or (an older report's) its text on its channel's paper, dated by the report's week. */
export const mailPaper = (it: MailItem, reportWeek: number, firstNight: Weekday = 'Mon'): Paper => it.paper ?? legacyPaper(it, dateFull(nightDate(reportWeek, firstNight)));
/**
 * The pile's order (Parking lot 73: newest first, the newest lying open): by each paper's date, newest first. Two papers
 * of one day keep the order they arrived in, the later first; a paper whose date doesn't read takes the date of the one
 * handed over before it.
 */
export function newestFirst<T extends { paper: { date: string } }>(mail: readonly T[]): T[] {
  let last = Number.POSITIVE_INFINITY;
  return mail.map((m, k) => {
    const d = Date.parse(m.paper.date);
    if (!Number.isNaN(d)) last = d;
    return { m, k, d: Number.isNaN(d) ? last : d };
  }).sort((x, y) => y.d - x.d || y.k - x.k).map((x) => x.m);
}

export interface WeekReport {
  returnNews?: string;
  /** At most two reasons. The first town to give a repeated response owns the date and bout link. */
  /** What the crowds did, as printed; `why` says it plainly under a note (I546). */
  crowd?: { day: Weekday; matchId: string; line: string; why?: string }[];
  /** The crowd notes it ran, by number, kept when the words go. */
  notes?: number[];
  /** Dated personnel notices for the private Talent File. Earlier reports may have no notices. */
  rosterEvents?: ReturnType<typeof rosterEvents>;
  /** Public injury in the ring serious enough to interrupt the run. Older papers have no such record. */
  injured?: string;
  week: number; label: string; nights: NightLine[]; cancelled: string[]; cashBefore: number; cashAfter: number;
  budget: { production: number; promotion: number; /** The week changed a committed budget (D127 G4); the figures are the new totals. */ adjusted?: boolean; /** What an adjusted week paid, less any refund (I476); absent in older saves. */ paid?: number } | null; folded: boolean;
  /** The inbox items delivered this week; `id` (from 0.15.0 saves on) lets a broken finish's evidence link to its item. */
  items: MailItem[];
  /** The writers of each pay letter as grouped on the desk and the raises actually made. Inbox only. */
  payLetters?: Array<Array<{ id: string; name: string; raised: boolean; /** What he wrote (I544); a letter from before then hasn't kept its words. */ said?: string; /** Told no, or left on his old deal, under salary talks (D257). */ no?: true }>>;
  /** Feuds that ended this week: blown off, or ended because the pair stopped working together (I111). */
  feudsEnded: Array<{ a: string; b: string; how: FeudEndHow; /** The premise it was sold on (D178), and whether its blowoff was the payoff the crowd wanted. */ premise?: PremiseKind; paidOff?: boolean; /** The clipping it ran, by number (I546). */ clip?: number }>;
  /** The week's premise feuds (D178): how each week went against its premise, by name. */
  premises?: PremiseLine[];
  /** The forecasts the player saw before the week ran (D125 E5), kept to set the results against. */
  // These comparisons share the forecasts' retention window. Archived weeks drop both.
  forecast?: WeekForecast & { causes?: WeekCauses };
  /** The owner's plans this week settled (D132 K3). */
  plans?: Array<{ text: string; met: boolean; why: string }>;
  /** What the owner's decisions changed this week (D133 L3), each with a file worth opening, if any. */
  /** `bout` is the match the line is about, for Open bout on the paper (D159); absent on older reports. */
  decisions?: Array<{ text: string; go?: 'books' | 'inbox'; bout?: string; /** What the line is (the text pilot): absent on older reports, read as a call. */ kind?: 'call' | 'booker' | 'money' | 'territory' }>;
  /** An older week, kept without its inbox and forecasts (D135 S3). */
  archived?: true;
  /** What happened to the championship this week (D138), a line each. */
  title?: string[];
  /** The week's last change to the championship, as a fact (Codex R12): a new champion (by name) or a vacancy. */
  champ?: { kind: 'new' | 'vacant'; name: string | null; title: string };
  /** The Courier's lead when the owner called the main event (BACKLOG 78): the call against what happened, and next week's decision. */
  call?: { lead: string[]; next: string | null; heatPair?: string };
  /**
   * Each time a belt changed hands this week, as the title result settled it (absent in older saves and archived weeks):
   * the bout by its match ID and night, the new holder and the one he beat by wrestler ID (null: it was vacant). Only a
   * holder change is here: a defense, a DQ that keeps the belt and a vacancy are not. The ring shot reads it (D200).
   */
  titleChanges?: TitleChange[];
  /** Three Saturdays (D192): the owner's word on the visiting star, and his date's house, gate and cut. */
  visitor?: string[];
  /** The Television Bids (D197): the office's counter and answer, the networks' replies, the new market's Saturday. */
  bids?: string[];
  /** Loser leaves town (D207): who left and when they're back, and who came back, a line each. */
  town?: string[];
  /** Signature moves (D196): a switch to Stan's other suggestion, and the road's word when a town catches on or knows a move. Kept on saved reports; not printed while the move rules are parked (D203). */
  moves?: string[];
  /** Personal deals (D156, D157), an economy-1 week only: the payroll split, and the week's renewals and jumps. */
  payroll?: WeekPayroll;
  /** Television (D166, D172): the week's episode as it aired, and the station's review or renewal, if any. */
  tv?: WeekTv;
}

/** A belt changing hands in a bout: the match, the night, the new holder and the old one by wrestler ID. */
export interface TitleChange { matchId: string; day: string; to: string; from: string | null; finish: string; title: string }

/** A premise feud's week (D178): the pair by name and ID, its premise, and whether the week kept it on its route. */
export interface PremiseLine { a: string; b: string; ids: [string, string]; kind: PremiseKind; verdict: PremiseVerdict; opened?: true; paidOff?: boolean;
  /** The wording its clipping ran under (I546), so the paper can rest it. */ said?: string }

/** A week's television (D166): the station, its episode (the rundown) and its judgement, by name. */
export interface WeekTv {
  station: string;
  /** Aired on a network deal (D197): no station's bar to meet. */
  network?: boolean;
  /** The Saturday slot the week's broadcast aired in (the TV audit): a network's, or in the Television Bids the home station's; filmed on the loop card's night. */
  slot?: string;
  episode?: {
    commentator?: string;
    day: string; town: string; pickedBy: 'owner' | 'booker';
    bout: { a: string; b: string; winner: string | null; finish: string; stars: number | null; decisive: boolean } | null;
    /** A network hour's second bout (D197); absent on a one-bout episode. */
    second?: { a: string; b: string; winner: string | null; finish: string; stars: number | null; decisive: boolean } | null;
    interview: { name: string; talk: number } | null;
    audience: number; production: number; rights: number;
    /** Rebuilt from the station's own record of the deal, for a week an older save archived without it. */
    recovered?: true;
  };
  review?: { kind: 'review' | 'renewal'; score: number; bar: number; ok: boolean; episodes: number; early: number; late: number };
  /** What the broadcast was for and what it did, as it stood that week (I439). */
  offer?: WeekAir;
  /** Earlier broadcasts whose Saturday came this week: the tickets each sold or cost there, or a match that never came off. */
  late?: readonly WeekAir[];
}
/** A broadcast's own record, less what the towns keep of it, and what the page adds when the week is played. */
export interface WeekAir extends Omit<EpisodeOffer, 'voices'> {
  /** What it taught the office about somebody on it. */
  learned?: AirLearned;
  /** The town it was to win over, as it was that night. `usual`: what it drew on an ordinary one. */
  town?: { name: string; popularity: number; population: number; capacity: number; usual: number };
}

/** The absolute week a wrestler who lost loser leaves town comes back (D207), or null if not away. `week` is the week just played. */
export function backWeek(x: { readonly status: string; readonly awayWeeksLeft?: number }, week: number): number | null {
  return x.status === 'away' ? week + (x.awayWeeksLeft ?? 0) + 1 : null;
}
/** Whether somebody run out of town is back before the story ends. A career that goes on has no such week. */
const missesSeason = (back: number, seasonEnd: number): boolean => back > seasonEnd;
/** The status of somebody run out of town, for the Roster, the Talent File and the booker: the same rule as the paper's line. */
export const awayWords = (back: number, seasonEnd: number): string =>
  missesSeason(back, seasonEnd) ? 'away for the rest of the season' : `away, back week ${calendarWeek(back).weekOfYear}`;
/** The week's loser-leaves-town lines (D207): who left, and when they're back; who came back. */
export function townLines(after: World, events: readonly SimEvent[], seasonEnd = Infinity): string[] {
  const returnLine = (week: number) => missesSeason(week, seasonEnd) ? 'out for the rest of the season' : `back week ${calendarWeek(week).weekOfYear}`;
  return events.flatMap((e) => e.type === 'left_town' && typeof e.payload.wrestlerId === 'string'
    ? [`${nameIn(after, e.payload.wrestlerId)} leaves town after the loss to ${nameIn(after, String(e.payload.winnerId))}, ${returnLine(Number(e.payload.returnWeek))}.`]
    : e.type === 'returned' && e.participants[0] ? [`${nameIn(after, e.participants[0])} is back in town.`] : []);
}
/** A week's payroll under personal deals: cents paid in guarantees and in payoffs; renewals by outcome; who jumped (by name). */
export interface WeekPayroll {
  guarantees: number; payoffs: number; renewed: number; countered: number; refused: number; letGo: number; jumped: string[];
  /** Calibration round 2 (D160), absent in older saves: wrestler-weeks paid a guarantee, and wrestler-nights paid a payoff. */
  paid?: number; nights?: number;
  /** Raises mid-term (D163), absent in older saves. */
  raised?: number;
  /** The deals signed: a renewal (the old guarantee beside the new) or a new signing, by name, in cents a week. */
  deals?: DealLine[];
}
/** One deal signed in a week: a renewal kept (`from` is the old guarantee) or a new signing (no `from`). */
export interface DealLine { name: string; to: number; from?: number }

// Save order, append only. Each bout carries just the effects that cleared a quarter star.
// The thousands digit gives the cause, the rest signed hundredths. No grade or extra copy of a name.
export const ratingKeys: readonly RatingCause[] = ['heat', 'partner', 'sides', 'repeat', 'time', 'pace', 'cut', 'luck'];

export function packRating(row: RatingEffects): number[] {
  const packed: number[] = [];
  for (let i = 0; i < ratingKeys.length; i++) {
    const value = row[ratingKeys[i]!];
    if (value !== undefined) packed.push(Math.sign(value) * i * 1000 + value);
  }
  return packed;
}

export function readRating(row: readonly number[]): RatingEffects | null {
  const effects: RatingEffects = {};
  for (const code of row) {
    if (!Number.isSafeInteger(code)) return null;
    const key = ratingKeys[Math.floor(Math.abs(code) / 1000)], value = code % 1000;
    if (!key || effects[key] !== undefined || Math.abs(value) < 25 || Math.abs(value) > 500) return null;
    effects[key] = value;
  }
  return effects;
}

export type CauseRest = [(HouseCause | RatingCause)[], (HouseCause | RatingCause)[]];

export interface WeekCauses {
  /** Leads one and two weeks ago. Preserve the reading when the earlier forecasts leave the archive window. */
  rest?: CauseRest;
  /** I491, absent in older reports. For each night, the matches behind each of its hall's reasons, by their place in the night's list. */
  readonly by?: readonly HouseSource[];
  /** One row per played night, house first, then one array per bout in card order. */
  readonly nights: readonly [HouseEffects, ...number[][]][];
  /** Public whole points, before the office opens and after the last adjustment (including decay). */
  readonly power: Record<string, [number, number]>;
}

function weekCauses(before: World, r: TickResult): WeekCauses {
  const power: WeekCauses['power'] = {};
  for (const [id, w] of Object.entries(r.world.wrestlers)) {
    const prior = before.wrestlers[id]?.starPower ?? r.summary.starPower[id]?.before;
    if (prior === undefined || prior === w.starPower) continue;
    const a = Math.round(prior), b = Math.round(w.starPower);
    if (a !== b) power[id] = [a, b];
  }
  return { nights: r.causes.map(({ house, ratings }) => [house, ...ratings.map(packRating)]), by: r.causes.map((n) => n.by ?? {}), power };
}

/** What the office and the booker forecast for a week: crowds by town name, and stars by match ID (I125). */
export interface WeekForecast {
  price?: number;
  towns?: Record<string, { low: number; mid: number; high: number; floorOnly: boolean }>;
  /** By match ID; `pair` names the booked wrestlers, so a substitute's results aren't set against it (I126). */
  bouts?: Record<string, { low: number; mid: number; high: number; recommended: number; pair?: [string, string] }>;
  /** The booker's heat estimate for each running feud, by pair key, as the week's cards were decided (for the Feuds board's change). */
  heat?: Record<string, number>;
  /** I500, absent in older reports. The heat each booked pair should reach by the week's end, by pair key; none for a feud due to end. */
  after?: Record<string, number>;
  /** I500, absent in older reports. How far the week's matches should move each wrestler's Drawing Power, by wrestler ID. */
  power?: Record<string, number>;
  /** Beside `power`, what those matches did. */
  moved?: Record<string, number>;
}

export function nameIn(w: World, id: string | null | undefined): string {
  if (!id) return 'nobody';
  const x = w.wrestlers[id] ?? (w.outside && (w.pastProspects.find(p => p.character.id === id)?.wrestler
    ?? w.outside.cast.find(p => p.listed && p.id === id)?.wrestler));
  return x?.ringName ?? x?.name ?? w.characters[id]?.name ?? id;
}
/** A town's name by its id: a circuit town, or the new market outside it (D197). */
export const townIn = (w: World, id: string): string => w.towns.find((t) => t.id === id)?.name ?? (w.market?.id === id ? w.market.name : id);
/**
 * A week as the desk names it (I202): its number in the year and its nights' civil dates, "Week 47 · Nov. 17–22, 1952 ·
 * big show"; without the year where the year is plain. Always worked out from the week, so a report saved before the
 * civil calendar reads the same as a new one.
 */
export const weekLabel = (week: number, withYear = true, quietMonday?: boolean): string => {
  const cal = calendarWeek(week), span = weekSpan(week, quietMonday);
  return `Week ${cal.weekOfYear} · ${withYear ? span : span.replace(/, \d{4}$/, '')}${cal.isTentpole ? ' · the tentpole' : cal.isBigShowWeek ? ' · big show' : ''}`;
};
/** What the inbox's prose needs from the world; a mixed world gives each wrestler's division for the pronouns (backlog 34). */
const dirs = new WeakMap<World, Directory>();
/**
 * What the mail needs from a world (Parking lot 73 adds the promotion, the town's building and every name in it, so a
 * made-up name never matches one), kept per world: a week's mail asks for it once per piece.
 */
export const directory = (w: World): Directory => {
  const had = dirs.get(w);
  if (had) return had;
  const home = w.towns[0];
  const taken = new Set<string>([...Object.values(w.characters).map((c) => c.name), ...Object.values(w.wrestlers).map((x) => x.ringName ?? '').filter(Boolean), ...w.contacts.map((x) => x.name ?? '').filter(Boolean)]);
  const d: Directory = {
    townName: (id) => townIn(w, id), officeOf: (id) => w.contacts.find((x) => x.id === id)?.office,
    ...(w.divisions ? { divisionOf: (id: string) => divisionOf(w.characters[id]) } : {}),
    office: { name: w.promotion?.name ?? HOME_PROMOTION, town: home?.name ?? '', building: home ? venueOf(home.id, home.name).name : '' },
    buildingOf: (id) => venueOf(id, townIn(w, id)).name,
    taken,
    gameTowns: new Set([...w.towns.map((t) => t.name), ...(w.market ? [w.market.name] : [])]),
  };
  dirs.set(w, d);
  return d;
};

/**
 * The ringside critic's estimate (D99 B4): the official rating plus his error, to the quarter star, clamped to 0–5. The
 * error comes from a hash of the seed and the match's occurrence (week, night and match), so each night of a loop match
 * gets its own estimate, and a reload shows the same one.
 */
export function criticStars(seed: number, occurrence: string, raw: number): number {
  let x = (2166136261 ^ seed) >>> 0;
  for (const ch of occurrence) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; }
  const u1 = (x + 1) / 4294967297;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 3266489909) >>> 0;
  const u2 = ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(0, Math.min(5, Math.round((raw + 0.35 * z) * 4) / 4));
}

/**
 * f_time's stamina (§4.6): past it, a bout loses quality by e^(−overrun/10). Named when it was booked 2+ minutes past it:
 * the booking is what the rating pays for, so a night that runs long or short changes nothing here (I411). A main event the
 * card cut is judged at what was left.
 * A paced bout (D207: falls or a draw under the finishes rules) has PACED_STAMINA times it, as the sim gives it.
 */
function ranLong(w: World, a: string | undefined, b: string | undefined, minutes: number, paced: boolean): { tiredAfter?: number } {
  const x = a ? w.wrestlers[a] : undefined, y = b ? w.wrestlers[b] : undefined;
  if (!x || !y) return {};
  const stamina = (10 + (25 * ((x.grades.physicality.value + y.grades.physicality.value) / 2)) / 100) * (paced ? PACED_STAMINA : 1);
  return minutes >= stamina + 2 ? { tiredAfter: Math.floor(stamina) } : {};
}

/** An upset, as the paper sees one (D182): the winner's Star Power going in at most this share of the loser's. */
export const UPSET_SHARE = 0.8;
export function matchLine(w: World, e: SimEvent, seed: number, before?: World): MatchLine {
  const p = e.payload as Record<string, unknown>;
  const booked = (p.booked ?? {}) as { blowoff?: boolean; minutes?: number };
  const planned = typeof booked.minutes === 'number' ? booked.minutes : Number(p.minutes);
  const raw = p.starsRaw as number | null;
  const [a, b] = e.participants;
  return {
    id: String(p.matchId), slot: String(p.position), a: nameIn(w, a), b: nameIn(w, b), winner: p.winnerId ? nameIn(w, p.winnerId as string) : null, finish: String(p.finish), minutes: Number(p.minutes),
    blowoff: booked.blowoff === true, critic: raw === null ? null : criticStars(seed, `${e.week}/${e.day ?? ''}/${String(p.matchId)}`, raw),
    official: (p.starsDisplay as number | null) ?? null, broken: ((p.offenders as string[] | undefined) ?? []).length > 0,
    ...(a && b ? { ids: [a, b] as [string, string] } : {}),
    ...(typeof p.winnerId === 'string' ? { winnerId: p.winnerId } : {}),
    ...ranLong(w, a, b, typeof p.judged === 'number' ? p.judged : planned, pacedMatch({ ...(typeof p.stip === 'string' ? { stip: p.stip as StipulationKind } : {}), finish: String(p.finish) as FinishType }, w.finishes)),
    ...(((p.repeat as { streak: number } | undefined)?.streak ?? 0) > 0 ? { repeat: true as const } : {}),
    ...(planned !== Number(p.minutes) ? { booked: planned } : {}),
    ...nightOf(p.night as NightResult | undefined),
    ...(upsetIn(before, p.winnerId, p.winnerId === a ? b : a) ? { upset: true as const } : {}),
    ...((f) => (f ? { fall: f.move } : {}))((p.moves as Array<{ move: string; deciding: boolean }> | undefined)?.find((x) => x.deciding)),
    ...fallsOf(w, e, p),
  };
}
/** What the page keeps of a night's roll (I411): its turn and cause, when it has either. The rating it added stays in the engine. */
function nightOf(n: NightResult | undefined): Pick<MatchLine, 'night'> {
  return n && (n.turn !== 0 || n.cause) ? { night: { turn: n.turn, ...(n.cause ? { cause: n.cause } : {}) } } : {};
}
/** A falls match's stipulation, score and first fall (D207), as the result kept them. The first fall uses no RNG. */
function fallsOf(w: World, e: SimEvent, p: Record<string, unknown>): Pick<MatchLine, 'stip' | 'falls' | 'firstFall'> {
  const stip = typeof p.stip === 'string' ? (p.stip as StipulationKind) : undefined;
  if (!stip) return {};
  const falls = typeof p.falls === 'string' ? (p.falls as FallScore) : undefined;
  const [a, b] = e.participants;
  const booked = (p.booked ?? {}) as { winner?: string };
  const winner = typeof p.winnerId === 'string' ? p.winnerId : booked.winner;
  const first = falls && a && b && winner ? firstFallOf(String(p.matchId), e.week, { wrestlers: [a, b], plannedWinner: winner, stip, finish: String(p.finish) as 'clean', falls }) : null;
  return { stip, ...(falls ? { falls } : {}), ...(first ? { firstFall: nameIn(w, first) } : {}) };
}
/** Whether `winner` came in the smaller name than `loser` by public Star Power (D182). */
function upsetIn(w: World | undefined, winner: unknown, loser: string | undefined): boolean {
  if (!w || typeof winner !== 'string' || !loser) return false;
  const x = w.wrestlers[winner]?.starPower, y = w.wrestlers[loser]?.starPower;
  return x !== undefined && y !== undefined && y > 0 && x <= UPSET_SHARE * y;
}

/**
 * Whether week `wk`'s report carries an inbox item: delivered by the next morning, and not already on the desk when the
 * week began (`had`, the items before it ran). Without `had` (an item seen only in the world, for an older report), a
 * start-of-week item is told by when it happened (Codex R15): a memo the week dated to its own start is that week's, and
 * a paper on the morning's desk about the week before is the week before's.
 */
export const ownsMail = (it: InboxItem, wk: number, had?: ReadonlySet<string>): boolean => {
  if (!deliveredByStartOf(it, wk + 1)) return false;
  if (had !== undefined) return !deliveredByStartOf(it, wk) || (!had.has(it.id) && it.deliveredWeek === wk);
  if (it.deliveredPhase !== 'start_of_week') return it.deliveredWeek === wk;
  // An item saved without when it happened keeps the older rule: the week before's.
  const own = typeof it.occurredWeek === 'number' && it.occurredWeek >= it.deliveredWeek ? it.deliveredWeek : it.deliveredWeek - 1;
  return own === wk;
};

/** A night's promos (D211): its segment events joined to the week's effects for its card; none without the rules. */
function promosOn(after: World, r: TickResult, day: string, cardId: unknown): PromoNight[] {
  const effects = r.events.filter((e) => e.type === 'promo_effect' && e.payload.cardId === cardId).map((e) => e.payload as unknown as PromoEffect);
  return r.events.filter((e) => e.type === 'segment' && e.day === day).flatMap((e) => {
    const x = effects.find((f) => f.segmentId === e.payload.segmentId);
    if (!x) return [];
    return [{ ...x, ran: e.payload.ran === true, placed: e.payload.placed === true, who: nameIn(after, x.wrestlerId), target: x.targetId ? nameIn(after, x.targetId) : null,
      ...(x.closed ? { closedTowns: x.closed.towns.map((t) => townIn(after, t)) } : {}) }];
  });
}

interface CrowdReport {
  estimate?: (world: World, key: string) => number | undefined;
  difficulty: Difficulty;
  priorNights: (townId: string) => number;
  constants: Constants;
}

/** Read the pair's settlement once. A sound, an empty seat or a critic's rating is no evidence of a reaction. */
function recordPairWeeks(nights: NightLine[], before: World, r: TickResult, estimate: CrowdReport['estimate']): void {
  const last = new Map<string, MatchLine>();
  for (const n of nights) for (const m of n.matches) if (m.ids) last.set(pairKey(...m.ids), m);
  for (const e of r.events) {
    if (e.type !== 'heat' || e.participants.length !== 2) continue;
    const key = pairKey(e.participants[0]!, e.participants[1]!);
    const match = last.get(key);
    if (!match) continue;
    const week: NonNullable<MatchLine['weekly']> = {};
    const end = r.events.find(x => feudEndOf(x) && x.participants.length === 2 && pairKey(x.participants[0]!, x.participants[1]!) === key);
    if (end?.type === 'blowoff') {
      week.ended = true;
      if (typeof e.payload.paidOff === 'boolean') week.note = e.payload.paidOff
        ? 'The crowd got the finish it wanted.' : 'The crowd wanted a different finish.';
    } else if (!end) {
      const from = estimate?.(before, key), to = estimate?.(r.world, key);
      if (from !== undefined && to !== undefined) week.heat = [from, to];
      // The town remembers only featured bouts, with dirty wins and DQs both counting as escapes.
      const repeats = e.payload.townRepeats as { townId: string; winner: string; kind: string; count: number }[] | undefined;
      for (const t of repeats ?? []) {
        const night = nights.find(n => n.townId === t.townId && n.matches.some(m => m.ids && pairKey(...m.ids) === key
          && (m.slot === 'main' || m.slot === 'semi') && m.winnerId === t.winner && beatKind(m.finish as FinishType) === t.kind));
        if (!night || t.count < 2) continue;
        const what = t.kind === 'escape' ? 'escape' : 'win clean';
        const line = `${night.town} has seen ${nameIn(r.world, t.winner)} ${what} ${t.count === 2 ? 'twice' : t.count + ' times'}.`;
        if (!week.note) week.note = line;
        else (week.otherTowns ??= []).push(line);
      }
      if (!week.note && e.payload.stale === true) week.note = 'This feud is wearing thin.';
    }
    if (week.heat || week.note || week.ended) match.weekly = week;
  }
}

/** Buzz settles once per town, after the house has paid. Count this completed visit toward Normal's read. */
function nightBuzz(before: World, week: WeekSummary, n: NightSummary, results: readonly SimEvent[], crowd: CrowdReport): NightLine['buzz'] {
  if (crowd.difficulty === 'hard') return;
  if (crowd.difficulty === 'standard' && !crowdHeard(crowd.difficulty, crowd.priorNights(n.townId) + 1)) return;
  const [local, other] = week.towns.filter(t => t.townId === n.townId);
  if (!local || other || week.nights.filter(x => x.townId === n.townId).length !== 1) return;
  const { buzzBefore, buzzAfter } = local;
  if (!Number.isFinite(buzzBefore) || !Number.isFinite(buzzAfter)) return;
  const trend = buzzAfter > buzzBefore ? 'up' : buzzAfter < buzzBefore ? 'down' : 'steady';

  // Only a complete set of actual decisions supports a reason. At the limits the final clamp can mask the cost.
  const town = before.towns.find(t => t.id === n.townId);
  const dc = before.promotion?.staff.announcer.grades.damageControl;
  const finishes = results.map(e => e.payload.finish);
  const complete = results.length === n.matches
    && results.every(({ payload: p }, i) => p.townId === n.townId && p.cardId === n.cardId && p.index === i);
  if (!complete || !town || dc === undefined || Math.abs(buzzAfter) >= 1
    || !finishes.every((f): f is FinishType | 'no_contest' => f === 'clean' || f === 'dirty' || f === 'draw' || f === 'dq' || f === 'no_contest')) {
    return { trend, finishes: false };
  }
  return { trend, finishes: townFinishCost(finishes, dc, before.style ? town.smart : undefined, crowd.constants) < 0 };
}

export const townList = (xs: readonly string[]): string | undefined => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0];

/** Choose by size as before, then tell each story once in show order. A sharp move
 * without a crowd response belongs only to its own bout. Keep distinct upsets and classics apart. */
export function crowdLines(reactions: readonly Reaction[], nights: readonly NightLine[]) {
  const printed = new Set<Reaction>();
  /** Each line, whose reaction it is, whether it's the two of them, and every town that joined in (I546). */
  const lines: { day: Weekday; matchId: string; line: string; of: Reaction; both: boolean; towns: string[] }[] = [];
  // Only the paper needs a cause. The historical measures include unexplained swings.
  // Nor does a hall go quiet because the match was good or the town was home (I516): that night has no reason to print.
  const explained = reactions.filter(r => r.swing?.reason !== 'luck' && !(r.tail === 'cold' && ['classic', 'upset', 'home', 'signature', 'wins'].includes(r.swing?.reason ?? '')));
  for (const pick of weeklyReactions(explained)) {
    if (printed.has(pick)) continue;
    const { reason } = pick.swing!;
    const namesRival = reason === 'classic' || reason === 'upset';
    const same = pick.tail ? reactions.filter(r => r.id === pick.id && r.tail === pick.tail &&
      r.swing?.reason === reason && (!namesRival || r.opponent === pick.opponent)) : [pick];
    for (const r of same) printed.add(r);
    const first = same[0]!;
    // Both of them cheered for the one bout is one story (I516), not a line each with the names turned around.
    const both = pick.tail === 'hot' && reason === 'classic' ? same.filter(r => reactions.some(x => x.id === r.opponent && x.matchId === r.matchId && x.day === r.day && x.tail === 'hot' && x.swing?.reason === 'classic')) : [];
    const bout = both[0] && nights.find(n => n.day === both[0]!.day)?.matches.find(m => m.id === both[0]!.matchId);
    if (bout) {
      for (const x of reactions) if (x.id === pick.opponent && x.opponent === pick.id && x.tail === 'hot' && x.swing?.reason === 'classic') printed.add(x);
      const cheered = [...new Set(nights.filter(n => both.some(r => r.day === n.day)).map(n => n.town))];
      lines.push({ day: both[0]!.day, matchId: both[0]!.matchId, line: `${townList(cheered)} cheered ${bout.a} and ${bout.b} after their bout beat the booker’s forecast.`, of: both[0]!, both: true, towns: cheered });
      continue;
    }
    const towns = new Set(nights.filter(n => same.some(r => r.day === n.day)).map(n => n.town));
    const list = townList([...towns].slice(1));
    const line = first.swing!.line + (list ? ` So did ${list}.` : '');
    lines.push({ day: first.day, matchId: first.matchId, line, of: first, both: false, towns: [...towns] });
  }
  return lines;
}

/** Check the actual contestants on the last appearance, before this week's
 * turn of the belt or blowoff can erase the previous record. */
function recordReturns(before: World, nights: NightLine[], week: number): string | undefined {
  if (!before.settledMemory) return;
  const last = new Map<string, MatchLine>();
  for (const night of nights) for (const m of night.matches) if (m.ids) last.set(pairKey(...m.ids), m);
  const title = before.promotion?.title;
  const reign = title?.holder ? title.lineage.at(-1) : undefined;
  const name = (id: string) => nameIn(before, id);
  let headline: string | undefined;
  for (const rel of before.relationships) {
    const m = last.get(rel.key);
    if (!m) continue;
    const why = returnReason(rel, week, before.settledMemory, id => before.wrestlers[id]?.turnedWeek,
      reign && reign.holder === title?.holder ? reign : undefined);
    if (!why) continue;
    const winner = name(why.winner), loser = name(why.winner === rel.a ? rel.b : rel.a);
    const who = 'who' in why ? name(why.who) : '';
    m.weekly = { ...m.weekly, rematch: rematchLine(week, why.week, winner, loser, why.kind, who) };
    if (why.kind !== 'settled' && (!headline || m.slot === 'main')) {
      headline = returnHeadline(week, `${winner} and ${loser}`, why, who);
    }
  }
  return headline;
}

/** The report of a played week. Names come from the world after. Rebuilding leaves later presentation facts out. */
export function weekReport(before: World, r: TickResult, mode: 'live' | 'rebuild' = 'live', crowd?: CrowdReport, turns: Readonly<Record<string, Turn>> = {}, seasonEnd = Infinity): WeekReport {
  const after = r.world, seed = before.identity.seed;
  const town = townLines(after, r.events, seasonEnd);
  const nights: NightLine[] = r.summary.nights.map((n) => {
    const show = r.events.find((e) => e.type === 'show' && e.day === n.day);
    const results = r.events.filter((e) => e.type === 'match_result' && e.day === n.day).sort((x, y) => (x.payload.index as number) - (y.payload.index as number));
    const got = r.summary.towns.find((t) => t.townId === n.townId)?.taste, taste = got && saidOf(got), turn = turns[n.townId];
    const buzz = mode === 'live' && crowd ? nightBuzz(before, r.summary, n, results, crowd) : undefined;
    return {
      day: n.day, town: townIn(after, n.townId), townId: n.townId, kind: String(show?.payload.kind ?? 'loop'), attendance: n.attendance, capacity: Number(show?.payload.capacity ?? 0), gate: n.gate, money: nightMoney(n),
      ...(mode === 'live' ? { crew: 1 as const } : {}),
      ...(buzz ? { buzz } : {}),
      matches: results.map((e) => {
        const m = matchLine(after, e, seed, before);
        if (mode === 'rebuild' || !show || show.payload.kind === 'loop') return m;
        const belt = r.events.find((x) => x.day === n.day && x.payload.matchId === m.id && (x.type === 'title_change' || x.type === 'title_defense'));
        return ringside(m, belt, (id) => nameIn(after, id), after.promotion?.title?.lineage.length === 1);
      }),
      ...((ps) => (ps.length ? { promos: ps } : {}))(promosOn(after, r, n.day, show?.payload.cardId)),
      ...(typeof show?.payload.closerLift === 'number' ? { closerLift: show.payload.closerLift } : {}),
      ...(taste ? { taste } : {}), ...(turn ? { turn } : {}),
    };
  });
  if (mode === 'live') recordPairWeeks(nights, before, r, crowd?.estimate);
  const returnNews = mode === 'live' ? recordReturns(before, nights, r.summary.calendar.week) : undefined;
  const cancelled = r.events.filter((e) => e.type === 'show_cancelled').map((e) => `${e.day ?? ''} · ${townIn(after, String(e.payload.townId))}`);
  const budget = r.events.find((e) => e.type === 'event_budget');
  // The week's mail: what arrived during it, what's on the desk the next morning (a Saturday's clipping, Codex R13), and
  // what the week itself dated to its own start (a booker's finding, Codex R14). Mail on the desk before it ran was the
  // last week's.
  const wk = r.summary.calendar.week, had = new Set(before.inbox.map((it) => it.id));
  const items = after.inbox.filter((it) => ownsMail(it, wk, had) && RENDERED_CLAIMS.includes(it.claim)).map((it: InboxItem) => asMail(it.id, it.channel, it.subjects, renderItem(it, directory(after))));
  const prem = premisesOf(before, r.events, after);
  const stretch = after.outside?.stretch;
  const news = r.events.find(e => e.type === 'market_stretch');
  const marketMail: WeekReport['items'] = [];
  if (stretch && news && typeof news.payload.office === 'string') {
    const text = stretchClipping(stretch, news.payload.office);
    const masthead = paperName(after.towns[0]?.name ?? HOME_TOWN);
    marketMail.push(asMail(`market-${news.week}`, 'sports_page', [], { kind: 'clipping', date: dateFull(morningAfter(news.week)),
      subject: text.headline, from: masthead, paper: masthead, headline: text.headline, story: [text.body] }));
  }
  const feudsEnded = r.events.flatMap((e) => ((how) => (how ? [{ how, e }] : []))(feudEndOf(e)))
    .map(({ how, e }) => {
      const p = prem.lines.find((x) => pairKey(...x.ids) === pairKey(e.participants[0]!, e.participants[1]!));
      return { a: nameIn(after, e.participants[0]), b: nameIn(after, e.participants[1]), how,
        ...(p ? { premise: p.kind } : {}), ...(p?.paidOff !== undefined ? { paidOff: p.paidOff } : {}) };
    });
  const title = r.events.filter((e) => e.type.startsWith('title_')).map((e) => titleLine(after, e)).filter((x): x is string => x !== null);
  // Three Saturdays (D192): the owner's word on the visiting star, then his date this week.
  const visitor = [
    ...r.events.filter((e) => e.type === 'visitor').map((e) => visitorEventLine(e.payload as Parameters<typeof visitorEventLine>[0], (id) => nameIn(after, id), (i) => after.towns[i]?.name ?? `town ${i + 1}`)),
    ...Object.keys(after.wrestlers).filter((id) => after.wrestlers[id]!.attraction?.deal).flatMap((id) => visitorDates(after, id).filter((d) => d.week === after.week).map((d) => visitorDateLine(nameIn(after, id), { ...d, townName: townIn(after, d.townId) }, pronounsOf(after.characters[id]).his))),
  ].filter(Boolean);
  // The Television Bids (D197): the counter, the answers and the new market's Saturday, in the order they happened.
  const offerOf = (id: string) => after.bids?.offers.find((o) => o.id === id);
  const bids = r.events.filter((e) => e.type.startsWith('tv_bid_')).map((e) => bidsEventLine(e.type, e.payload, (id) => offerOf(id)?.name ?? id,
    (offer, term) => offerOf(offer)?.counters.find((c) => c.id === term)?.label ?? term, after.market?.name ?? 'the new market', (wk) => `week ${calendarWeek(wk).weekOfYear}`, after.bids?.deadline)).filter((x): x is string => !!x);
  const last = r.events.filter((e) => e.type === 'title_change' || e.type === 'title_vacated').at(-1);
  const champ = !last ? undefined : { kind: last.type === 'title_change' ? 'new' as const : 'vacant' as const, name: last.type === 'title_change' ? nameIn(after, String(last.payload.to)) : null, title: String(last.payload.title ?? 'championship') };
  const titleChanges: TitleChange[] = r.events.filter((e) => e.type === 'title_change' && typeof e.payload.to === 'string' && e.payload.matchId !== undefined)
    .map((e) => ({ matchId: String(e.payload.matchId), day: String(e.day ?? ''), to: String(e.payload.to), from: typeof e.payload.from === 'string' ? e.payload.from : null, finish: String(e.payload.finish), title: String(e.payload.title ?? 'championship') }));
  // The payroll (D157): the week's books split into guarantees and payoffs, its renewals and anyone who jumped.
  const rec = after.economy ? after.history.at(-1) : undefined;
  const how = (h: string) => r.events.filter((e) => e.type === 'deal' && e.payload.how === h).length;
  const payroll: WeekPayroll | undefined = rec ? {
    guarantees: rec.guarantees ?? 0, payoffs: Object.values(rec.pay).reduce((a, x) => a + x, 0) - (rec.guarantees ?? 0),
    renewed: how('accepted'), countered: how('countered'), refused: how('refused'), letGo: how('let_go'), raised: how('raised'),
    jumped: r.events.filter((e) => e.type === 'departure' && e.payload.reason === 'jumped').map((e) => nameIn(after, e.participants[0]!)),
    paid: r.ledger.filter((e) => e.account === 'guarantee').length,
    nights: r.ledger.filter((e) => e.account === 'payoff').length,
    deals: r.events.flatMap((e): DealLine[] => {
      if (e.type !== 'deal') return [];
      const p = e.payload as { kind?: string; wrestlerId?: string; guarantee?: number; from?: number };
      const id = p.wrestlerId ?? e.participants.at(-1);
      if (p.kind === 'renewed' && typeof p.guarantee === 'number' && typeof p.from === 'number') return [{ name: nameIn(after, id), from: p.from, to: p.guarantee }];
      if (p.kind === 'signed' && typeof p.guarantee === 'number') return [{ name: nameIn(after, id), to: p.guarantee }];
      return [];
    }),
  } : undefined;
  const tv = tvOf(after, r.events, mode, before);
  const reactions = crowdLines(r.summary.reactions ?? [], nights).map(({ day, matchId, line }) => ({ day, matchId, line }));
  const changes = rosterEvents(r.events);
  // Only the name goes to print. A minor knock or a change of opponents alone is no injury story.
  const injury = r.events.find(e => e.type === 'injury' && e.participants[0] && e.payload.unavailableRestOfWeek === true);
  return {
    ...(returnNews ? { returnNews } : {}),
    ...(reactions.length ? { crowd: reactions } : {}),
    ...(injury ? { injured: nameIn(after, injury.participants[0]) } : {}),
    ...(changes.length ? { rosterEvents: changes } : {}),
    ...(title.length ? { title } : {}),
    ...(visitor.length ? { visitor } : {}),
    ...(bids.length ? { bids } : {}),
    ...(town.length ? { town } : {}),
    ...(payroll ? { payroll } : {}),
    ...(tv ? { tv: tv.week } : {}),
    ...(champ ? { champ } : {}),
    ...(titleChanges.length ? { titleChanges } : {}),
    ...(r.causes ? { forecast: { causes: weekCauses(before, r) } } : {}),
    ...(prem.lines.length ? { premises: prem.lines } : {}),
    week: r.summary.calendar.week, label: weekLabel(r.summary.calendar.week, true, r.summary.calendar.quietMonday), nights, cancelled, cashBefore: r.summary.openingCash, cashAfter: r.summary.closingCash,
    budget: budget ? { production: Number(budget.payload.production), promotion: Number(budget.payload.promotion), ...(budget.payload.change ? { adjusted: true, paid: -r.ledger.filter((e) => e.account === 'event_budget').reduce((x, e) => x + e.amount, 0) } : {}) } : null, folded: after.status === 'folded' || !after.promotion, items: [...(tv?.letters ?? []), ...marketMail, ...prem.clips, ...items], feudsEnded,
  };
}

/**
 * The week's premise feuds (D178), from its heat events: each pair's verdict, the premise it opened on or ran on, and a
 * blowoff's payoff; and the Courier's clipping after a payoff, a blowoff that wasn't one, or a stalled week. Who the
 * premise favours is its program's going into the week, or the one it opened on this week.
 */
export function premisesOf(before: World, events: readonly SimEvent[], after: World): { lines: PremiseLine[]; clips: WeekReport['items'] } {
  const lines: PremiseLine[] = [], clips: WeekReport['items'] = [], told = new Map<string, number>();
  const masthead = paperName(after.towns[0]?.name ?? HOME_TOWN);
  for (const e of events) {
    if (e.type !== 'heat' || typeof e.payload.premise !== 'string' || !(PREMISE_KINDS as readonly unknown[]).includes(e.payload.premise) || e.participants.length !== 2) continue;
    const [a, b] = [e.participants[0]!, e.participants[1]!], k = pairKey(a, b);
    const kind = e.payload.premise as PremiseKind, verdict = String(e.payload.verdict) as PremiseVerdict;
    const running: ProgramPremise | undefined = before.relationships.find((x) => x.key === k)?.program?.premise;
    const start = events.find((x) => x.type === 'program_start' && x.participants.length === 2 && pairKey(x.participants[0]!, x.participants[1]!) === k);
    const favoured = running?.favoured ?? (typeof start?.payload.favoured === 'string' ? start.payload.favoured : null);
    const paidOff = typeof e.payload.paidOff === 'boolean' ? e.payload.paidOff : undefined;
    lines.push({ a: nameIn(after, a), b: nameIn(after, b), ids: [a, b], kind, verdict: verdict === 'route' || verdict === 'stall' ? verdict : 'neither',
      ...(e.payload.opened ? { opened: true as const } : {}), ...(paidOff !== undefined ? { paidOff } : {}) });
    if (!favoured || (paidOff === undefined && verdict !== 'stall')) continue;
    const won = events.find((x) => x.type === 'match_result' && x.participants.length === 2 && pairKey(x.participants[0]!, x.participants[1]!) === k && (x.payload.booked as { blowoff?: boolean } | undefined)?.blowoff === true);
    const winner = typeof won?.payload.winnerId === 'string' ? won.payload.winnerId : null;
    // A feud about a man nobody can beat stalls two ways, and the paper has to know which: he was beaten clean, or he won clean again (I534).
    const met = paidOff === undefined && kind === 'size' ? events.filter((x) => x.type === 'match_result' && x.participants.length === 2 && pairKey(x.participants[0]!, x.participants[1]!) === k && (x.payload.booked as { blowoff?: boolean } | undefined)?.blowoff !== true) : [];
    const beaten = met.filter((x) => x.payload.winnerId === favoured && x.payload.finish === 'clean'), early = beaten.length > 0 && beaten.at(-1) === met.at(-1), last = early ? beaten.at(-1) : won;
    // Three wordings, and the next one along when two feuds of a kind end the same week (I516).
    const sort = `${kind}/${early ? 'early' : paidOff ?? 'stall'}`, again = told.get(sort) ?? 0;
    told.set(sort, again + 1);
    const turn = pickIndex(`clipping/${e.week}/${sort}`, 3) + again;
    lines.at(-1)!.said = `${sort}/${turn % (paidOff === undefined && !early ? 2 : 3)}`;
    const text = premiseHeadline({ kind, favoured }, a, b, early ? 'early' : paidOff === undefined ? 'stall' : { paidOff, winner }, (id) => nameIn(after, id), {
      town: after.towns.find((t) => t.id === last?.payload.townId)?.name ?? masthead, minutes: Number(last?.payload.minutes ?? 0), wins: beaten.length, variant: turn });
    const read = mentions([nameIn(after, a), nameIn(after, b)]);
    text.headline = read(text.headline); text.body = read(text.body);
    clips.push(asMail(`premise-${e.week}-${k}`, 'sports_page', [a, b], { kind: 'clipping', date: dateFull(morningAfter(e.week)), subject: text.headline, from: masthead, paper: masthead, headline: text.headline, story: [text.body] }));
  }
  return { lines, clips };
}

const usd = (c: number) => `$${Math.round(c / 100).toLocaleString('en-US')}`;
/** A week as a letter dates it: "the week of March 31". */
const lettered = (week: number) => `the week of ${dateShort(nightDate(week, 'Mon'))}`;
/** The station's letters speak the renewal count (D184): the weeks it judges, by their dates. */
type Judged = { score: number; bar: number; episodes: number; first?: number; by?: number; counted?: number };
const judgedSpan = (p: Judged) => `${lettered(p.first!)} through ${lettered(p.by!)}`;
const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
export const countWord = (n: number) => COUNT_WORDS[n] ?? String(n);
function judgedWords(p: Judged): string {
  if (p.first === undefined || p.by === undefined || p.counted === undefined) return 'Your last six programs';
  return `The ${countWord(p.counted)} programs we judged, ${judgedSpan(p)},`;
}
function reviewWords(p: Judged, trend: string): string {
  const head = `With ${countWord(p.episodes)} program${p.episodes === 1 ? '' : 's'} on the air,`;
  if (p.first === undefined || p.by === undefined || p.counted === undefined)
    return `${head} your last programs have averaged an audience of ${p.score.toFixed(2)}, ${trend}. We renew at ${p.bar.toFixed(2)} or better over the last six programs we judge.`;
  if (!p.counted)
    return `${head} your trial programs have averaged an audience of ${p.score.toFixed(2)}, ${trend}. They do not count toward our decision: we judge the six programs from ${judgedSpan(p)}, and renew if they average ${p.bar.toFixed(2)} or better.`;
  return `${head} ${p.counted === 1 ? 'the first of the six programs we judge drew' : `${countWord(p.counted)} of the six programs we judge have averaged`} an audience of ${p.score.toFixed(2)}, ${trend}. We renew if the six, ${judgedSpan(p)}, average ${p.bar.toFixed(2)} or better.`;
}
export const FINISH_TEXT: Record<string, string> = { clean: 'clean', dirty: 'dirty', dq: 'by DQ', draw: 'a draw', no_contest: 'no contest' };

/**
 * The week's television (D166, D172), from its events: the rundown of the episode, the station's judgement, and its
 * letters to the owner (the offer, the halfway review, the renewal), filed in the Inbox like the rest of the mail.
 */
const airOf = ({ voices: _v, ...row }: EpisodeOffer): WeekAir => row;
/** The earlier broadcasts whose tickets came in this week, or whose promise was broken in it. */
function lateAir(before: World | undefined, after: World): WeekAir[] {
  const was = new Map((before?.tv?.episodes ?? []).map((e) => [e.week, e.offer]));
  return (after.tv?.episodes ?? []).flatMap((e) => {
    const old = was.get(e.week);
    return e.offer && old && (e.offer.lost !== old.lost || e.offer.tickets?.count !== old.tickets?.count) ? [airOf({ ...e.offer, ...(e.offer.tickets && old.tickets ? { tickets: { count: e.offer.tickets.count - old.tickets.count, cents: (e.offer.tickets.cents - old.tickets.cents) as Cents } } : {}) })] : [];
  });
}
export function tvOf(after: World, events: readonly SimEvent[], mode: 'live' | 'rebuild' = 'live', before?: World): { week: WeekTv; letters: WeekReport['items'] } | null {
  const offer = events.find((e) => e.type === 'tv_offer'), ep = events.find((e) => e.type === 'tv_episode');
  const judged = events.find((e) => e.type === 'tv_review' || e.type === 'tv_renewal');
  const answer = events.find((e) => e.type === 'tv_answer'), off = events.find((e) => e.type === 'tv_cancelled');
  const late = lateAir(before, after);
  if (!offer && !ep && !judged && !answer && !off && !late.length) return null;
  const named = String((offer ?? ep ?? judged ?? answer ?? off)?.payload.station ?? after.tv!.station.name);
  // A network deal (D197) airs under the network's own name, and no station judges its audience.
  const network = !!after.tv?.network && named === after.tv.station.name;
  const station = network ? after.tv!.network!.name.replace(/^the /, 'The ') : named;
  const call = after.tv?.station.callSign ?? '';
  const dir = directory(after);
  // The station's letters on its letterhead (Parking lot 73), signed by its manager; a network's by its programs man.
  const letter = (id: string, week: number, subject: string, ...paragraphs: string[]): MailItem => asMail(id, 'tv_letter', [], letterFrom({
    seed: network ? `network:${station}` : `station:${call || station}`, org: station, sub: network ? 'Program Department' : call ? `${call}-TV` : 'Television',
    town: network ? 'New York' : dir.office.town, signerTitle: network ? 'Vice President, Programs' : 'Station Manager', to: dir.office,
    date: dateFull(nightDate(week, 'Mon')), subject, paragraphs, taken: dir.taken,
  }));
  const letters: MailItem[] = [];
  // The slot it aired in: a network's; in the Television Bids the home station's Saturday half-hour (the bug release's review).
  const slot = airSlot(network ? after.tv!.network!.slot.label : null, !!after.bids);
  const week: WeekTv = { station, ...(network ? { network: true } : {}), ...(slot ? { slot } : {}), ...(late.length ? { late } : {}) };
  if (offer) {
    const p = offer.payload as { reach: Record<string, number>; offered?: number; from: number; review: number; decide: number; until: number; production: number; pilotFee: number; fee: number };
    const towns = Object.entries(p.reach).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).map(([id]) => townIn(after, id));
    const where = towns.length <= 1 ? towns.join('') : `${towns.slice(0, -1).join(', ')} and ${towns.at(-1)}`;
    // The sandbox's offer (D174) asks for an answer at the next Office and runs on in seasons.
    const asked = p.offered !== undefined;
    letters.push(letter('tv-offer', offer.week, 'A weekly wrestling program',
      ...(asked ? [`Your crowds in ${towns[0] ?? 'your territory'} have caught our attention, and we should like to put your wrestling on ${station}.`] : []),
      `Beginning ${lettered(p.from)}, we would carry ${after.tvRules ? 'half an hour of your wrestling' : 'one bout and one interview'} each week, live from the opening night of your week's card, free to viewers in ${where}. ${after.tvRules ? 'What goes on it is for you to say, one thing a week. ' : ''}Your office would bear the cost of production, ${usd(p.production)} a week, and we would pay you ${usd(p.pilotFee)} a week while we try the program.`,
      `We will write to you ${lettered(p.review)} with our view of how it is going, and decide at the end of ${lettered(p.decide)} on the audience of the six programs from ${lettered(p.decide - JUDGED_EPISODES + 1)} on. The programs before then are a trial and do not count.`,
      asked ? `If we renew, we will pay you ${usd(p.fee)} a week, and the program will run in seasons of thirteen weeks, each judged the same way. We need your answer this week. You are free to take the program off the air whenever you wish.`
        : `If we renew, the fee rises and the program runs to ${lettered(p.until)}.`));
  }
  if (ep) {
    const p = ep.payload as { day: string; townId: string; pickedBy: 'owner' | 'booker'; audience: number; production: number; rights: number;
      bout: { wrestlers: [string, string]; winnerId: string | null; finish: string; starsRaw: number | null; decisive: boolean } | null; interview: { wrestlerId: string; talk: number } | null;
      second?: { wrestlers: [string, string]; winnerId: string | null; finish: string; starsRaw: number | null; decisive: boolean } | null };
    const boutOf = (x: NonNullable<typeof p.bout>) => ({ a: nameIn(after, x.wrestlers[0]), b: nameIn(after, x.wrestlers[1]), winner: x.winnerId ? nameIn(after, x.winnerId) : null, finish: x.finish, stars: x.starsRaw, decisive: x.decisive });
    week.episode = {
      ...(mode === 'live' && after.promotion ? { commentator: nameIn(after, after.promotion.staff.announcer.id) } : {}),
      day: p.day, town: townIn(after, p.townId), pickedBy: p.pickedBy, audience: p.audience, production: p.production, rights: p.rights,
      bout: p.bout ? boutOf(p.bout) : null,
      ...(p.second !== undefined ? { second: p.second ? boutOf(p.second) : null } : {}),
      interview: p.interview ? { name: nameIn(after, p.interview.wrestlerId), talk: p.interview.talk } : null,
    };
    const row = after.tv?.episodes.find((e) => e.week === ep.week)?.offer;
    if (row) week.offer = airOf(row);
  }
  if (judged) {
    const p = judged.payload as { score: number; bar: number; ok: boolean; episodes: number; early: number; late: number; fee?: number; until?: number | null; first?: number; by?: number; counted?: number };
    const kind = judged.type === 'tv_renewal' ? 'renewal' as const : 'review' as const;
    week.review = { kind, score: p.score, bar: p.bar, ok: p.ok, episodes: p.episodes, early: p.early, late: p.late };
    const trend = p.late > p.early + 0.5 ? 'and it has been growing' : p.late < p.early - 0.5 ? 'and it has been slipping' : 'and it has held steady';
    const late = 'Stronger bouts, and better talkers in the interview, would help.';
    letters.push(kind === 'review'
      ? letter('tv-review', judged.week, p.ok ? 'The program so far' : 'The program is short of where we need it', reviewWords(p, trend), p.ok ? 'We are pleased with it so far.' : late)
      : p.ok
      ? letter('tv-renewal', judged.week, 'We are renewing the program', `${judgedWords(p)} averaged ${p.score.toFixed(2)} against the ${p.bar.toFixed(2)} we asked for.`, `We are renewing the program${p.until ? ` to ${lettered(p.until)}` : ''} at ${usd(p.fee ?? 0)} a week. Your office goes on bearing the cost of production.`)
      : letter('tv-renewal', judged.week, 'We will not be renewing', `${judgedWords(p)} averaged ${p.score.toFixed(2)} against the ${p.bar.toFixed(2)} we asked for.`, `We will not be renewing. The program ends with this week's broadcast.`));
  }
  if (answer) {
    const p = answer.payload as { accepted: boolean; answered: boolean; from: number };
    letters.push(p.accepted
      ? letter('tv-answer', answer.week, 'Welcome to ' + station, `We are glad to have you with us. Our crew will be at the opening night of your week's card ${lettered(p.from)} for the first broadcast.`)
      : letter('tv-answer', answer.week, 'Our offer is withdrawn', `${p.answered ? 'Thank you for your answer.' : 'We did not hear from you, and so we take it the answer is no.'} We will look at your crowds again in a year.`));
  }
  if (off) {
    const p = off.payload as { episodes: number };
    letters.push(letter('tv-cancelled', off.week, 'The program comes off the air', `As you asked, this week's broadcast was the last, after ${countWord(p.episodes)} in all. There is nothing further to pay.`, 'We will not be looking for wrestling again for a year.'));
  }
  return { week, letters };
}

/**
 * The current deal's broadcasts a save lost (Codex, channel-6 review): weeks archived by an older version dropped their
 * television, though the station keeps every episode of its deal and every judgement. Each such week gets its episode
 * and the station's review back from the world: the money exactly (production, and the pilot fee up to the pilot's last
 * week, the full fee after), the names as the world bills them now, marked recovered. Weeks that kept theirs are left
 * as they are. Episodes of an earlier deal aren't in the world any more, so they can't come back. Returns how many
 * weeks were filled in.
 */
export function recoverTv(reports: WeekReport[], world: World): number {
  const tv = world.tv;
  if (!tv) return 0;
  let filled = 0;
  const at = new Map(reports.map((r, k) => [r.week, k]));
  for (const e of tv.episodes) {
    const k = at.get(e.week);
    if (k === undefined || reports[k]!.tv?.episode) continue;
    const r = reports[k]!;
    reports[k] = { ...r, tv: { ...(r.tv ?? { station: tv.station.name }), episode: {
      day: e.day, town: townIn(world, e.townId), pickedBy: e.pickedBy, audience: e.audience, production: tv.production, rights: e.week <= tv.decide ? tv.pilotFee : tv.fee,
      bout: e.bout ? { a: nameIn(world, e.bout.wrestlers[0]), b: nameIn(world, e.bout.wrestlers[1]), winner: e.bout.winnerId ? nameIn(world, e.bout.winnerId) : null, finish: e.bout.finish, stars: e.bout.starsRaw, decisive: e.bout.decisive } : null,
      interview: e.interview ? { name: nameIn(world, e.interview.wrestlerId), talk: e.interview.talk } : null,
      recovered: true,
    }, ...(e.offer ? { offer: airOf(e.offer) } : {}) } };
    filled++;
  }
  for (const v of tv.reviews) {
    const k = at.get(v.week);
    if (k === undefined || reports[k]!.tv?.review) continue;
    const r = reports[k]!;
    reports[k] = { ...r, tv: { ...(r.tv ?? { station: tv.station.name }), review: { kind: v.kind, score: v.score, bar: v.bar, ok: v.ok, episodes: v.episodes, early: v.early, late: v.late } } };
  }
  return filled;
}

