import { leaningView, type Leaning } from './leaning';
import type { TownTaste } from '../rel/tastes';
import { promoLifts } from '../rel/promos';
import { estimateIndex, estimateKey, estimateSigma, estimateValue, type EstimateBook } from '../core/belief';
import type { FinishRules, World } from '../model/world';
import { calendarOf } from '../sim/calendar';
import type { Constants } from '@payoff/constants';
import { turnShare } from '../rel/turn';
import { clamp } from '../core/numeric';
import { divisionOf, type Alignment, type BookerGrades, type Division, type FeatureStyle, type Meeting, type RosterStyle, type OwnerArchetype, type OwnerGrades, type Relationship, type WeekRecord, type WrestlerState, type SaturdayHouse, type StipulationKind } from '../model/types';
import type { Cents } from '../core/money';
import type { AddedSaturday, CalendarWeek } from '../sim/calendar';
import { attractionDatesLeft, attractionOpen, type Attraction } from '../sim/attraction';
import { billedWeight, ringStyleOf, type RingStyle } from '../gen/profile';
import { settledCost } from '../rel/settled';
import { cooling } from '../rel/feuds';
import { freshnessTable } from '../sim/stipulation';
import { presenceRead, type PresenceRead } from '../sim/presence';
import type { Television } from '../sim/tv';
import { firstSpotOwed } from '../econ/talks';

/**
 * AI views (brief §3.9): what each AI may see. Its own estimates (spec §1.6),
 * public records (results, Do Business, Star Power, the promotion's books) and
 * its own state, never true hidden grades or heat Bases. Built by the tick at
 * the start of the week; AI policies are pure functions of their view.
 */

export interface GradeEstimates {
  readonly physicality: number;
  readonly storytelling: number;
  readonly persona: number;
  readonly face: number;
  readonly heel: number;
}

export interface BookerRosterEntry {
  readonly id: string;
  readonly name: string;
  readonly alignment: Alignment;
  /** Public record. */
  readonly starPower: number;
  /** Public record (spec §6.3). */
  readonly doBusiness: number;
  /** Matches worked in his career, a public record like Star Power (D158): his experience band (`experienceBand`). */
  readonly careerMatches: number;
  /** The booker's estimates (skill: Talent Eval (creative)). */
  readonly est: GradeEstimates;
  /** The share of his skill for his side he works at this week: below 1 just after a turn [override O108]; 1 if absent. */
  readonly turnShare?: number;
  /** The wrestler's division, in a mixed world only (D143); absent is the men's (`sameDivision`). */
  readonly division?: Division;
  /** A Special Attraction in his window (D164 step 5), a public fact: the hook, the market, the window and the dates left. */
  readonly attraction?: BookerAttraction;
  /** His billed weight, under the premise rules only (D178): Cut Him Down to Size reads it. */
  readonly weightLb?: number;
  /** His ring style, the program's (a public fact), under the style rules for the ring only (D182 release 3). */
  readonly ringStyle?: RingStyle;
  /** Under the promo rules (D211): the weeks in a row he's talked himself up (his self-push streak); absent: none. */
  readonly selfPromos?: number;
  /** Under salary talks (D253): signed in the last few weeks and not on a card yet, so his first spot is owed him. */
  readonly fresh?: true;
}

/** A Special Attraction as the booker sees him (D164 step 5). */
export interface BookerAttraction {
  readonly hook: string;
  readonly market?: readonly string[];
  readonly from: number;
  readonly to: number;
  /** Dates left from this week on, this week's included (null: every week of the window). */
  readonly datesLeft: number | null;
  /** His own lift (D192), when it isn't ATTRACTION_APPEAL. */
  readonly appeal?: number;
  /** A visiting star with terms (D192): his manager protects him, and on a Saturday week he works the Saturday only. */
  readonly terms?: true;
  /** His manager agreed a loss this week (D192). */
  readonly lossAgreed?: true;
}

/** The booker's entry for an attraction this week: absent when he has none; null when he can't be booked (outside his window, or his dates spent). */
export function bookerAttraction(a: Attraction | undefined, week: number): BookerAttraction | null | undefined {
  if (!a) return undefined;
  if (!attractionOpen(a, week)) return null;
  return Object.freeze({ hook: a.hook, ...(a.market ? { market: a.market } : {}), from: a.from, to: a.to, datesLeft: attractionDatesLeft(a, week), ...(a.appeal !== undefined ? { appeal: a.appeal } : {}), ...(a.deal ? { terms: true as const } : {}), ...(a.lossAgreed?.week === week ? { lossAgreed: true as const } : {}) });
}

export interface BookerPair {
  readonly a: string;
  readonly b: string;
  /** The booker's estimate of the heat Base B̂ (spec §1.6; skill: Match Making). */
  readonly estBase: number;
  /** The heat exponent: the crowd's visible investment so far [override O60: E is observable]. */
  readonly exponent: number;
  /** B̂ ^ E. */
  readonly estHeat: number;
  readonly program: Relationship['program'];
  /** A double-cross story angle is running for the pair (§4.13): the office set it up, so the booker knows. Set only when true. */
  readonly storyAngle?: true;
  /** The pair's last meetings, oldest first (D165): public results. Absent: none on record. */
  readonly recent?: readonly Meeting[];
  /** The rotate loop (I410): the program's last weeknight rating, which a promo-only week builds on. Only under the rules. */
  readonly lastLoopStars?: number;
  /**
   * Under the settled rules (D187): the share of the pair's value the booker takes off this week because a recent blowoff
   * settled it (0 < cost < 1). Absent: nothing settled, it has run its course, or it was reopened.
   */
  readonly settledCost?: number;
  /** Under the feud rules (D209): the pair is cooling down after a blowoff or a drop, so he won't declare it. */
  readonly cooling?: true;
}

/** What the booker may see when building the week's cards. */
export interface BookerView {
  readonly draw?: import('../econ/draw').DrawRule;
  readonly calendar: CalendarWeek;
  /** Active roster wrestlers, sorted by ID. */
  readonly roster: readonly BookerRosterEntry[];
  /** Wrestler pairs among the roster, by pair key. */
  readonly pairs: ReadonlyMap<string, BookerPair>;
  readonly booker: BookerGrades;
  /**
   * The promotion's booking philosophy under the style rules (D158): the close calls it decides. Absent is Balanced (and
   * every world without the style rules), which books exactly as before.
   */
  readonly style?: Exclude<FeatureStyle, 'balanced'>;
  /** How the promotion builds its roster under the style rules (D158, step 2); absent is Mixed, which books as before. */
  readonly rosterStyle?: Exclude<RosterStyle, 'mixed'>;
  /** The premise rules (D178): the booker may sell a program he starts on a premise, and books premises to their route. */
  readonly premises?: true | 2;
  /** The feud rules (D209): he declares the programs he starts and drops his stale ones; the owner's feuds come first. */
  readonly feuds?: true;
  /** The promo rules (D211): his promos name their focus, tone and place, and he may book a self push. */
  readonly promos?: true;
  /** The promo ends (D218), with the promo rules: the two lifts, so he opens the show when it pays. */
  readonly promoEnds?: { readonly opener: number; readonly closer: number };
  /**
   * Under the feud rules: everyone in a running feud, including one whose partner is out this week (injured, away), whose
   * pair isn't in `pairs`. He starts nothing with any of them.
   */
  readonly feuding?: readonly string[];
  /** The town rules (D182 release 2): each town remembers a pair's last beat, so the planner avoids repeating it. */
  readonly townMemory?: true;
  /** The settled rules (D187): a recent clean blowoff costs the pair's rematch some of its value (`BookerPair.settledCost`). */
  readonly settledMemory?: true;
  /** The style rules for the ring (D182 release 3): each roster entry carries its ring style. */
  readonly styleFit?: true;
  /** The rotate loop (I410): a weeknight repeat costs the bout; he weighs it from each pair's `recent` meetings. */
  readonly repeatRules?: 'rotate-v1';
  /**
   * Winning over a town (I418), under the town rules while the owner names one: which way he leans on each pair of tastes,
   * and the card that town sees this week ('both' is for measuring). `keep`: the wrestlers in the owner's own plans.
   */
  readonly leaning?: { readonly toward: Leaning; readonly cards: 'loop' | 'big' | 'both'; /** What the town loves and hates. */ readonly taste?: TownTaste };
  readonly keep?: readonly string[];
  /** The night decides (I411): his forecast gives a likely length, a gamble's wider range and a stipulation's lift. */
  readonly nightRules?: 'night-v1';
  /** A payoff at every December Classic (I489): he makes sure a feud is ready for it. */
  readonly decemberRules?: World['decemberRules'];
  /** The broadcast's offers (I439), with a deal: the office's read of each face on the air, and how far off (0–1) its read of their Talk could be. */
  readonly presence?: Readonly<Record<string, PresenceRead>>;
  readonly talkDoubt?: Readonly<Record<string, number>>;
  /** The two a broadcast sold this week's big Saturday on (I439): he puts them in its main event. */
  readonly sold?: readonly [string, string];
  /** The Saturdays a scenario added to the calendar (D192): the booker plans around them. */
  readonly saturdays?: readonly AddedSaturday[];
  /**
   * The finishes rules (D207): the booker books draws, falls and stipulations by habit (`finishesPass`), keyed by the
   * world's `seed`, and prefers the freshest stipulation (`stipFresh`). All three are absent without the rules.
   */
  readonly finishes?: FinishRules;
  readonly seed?: number;
  readonly stipFresh?: Readonly<Partial<Record<StipulationKind, number>>>;
  /** The promotion's championship, when it has one (D138): its ID, who holds it (null: vacant), and who may compete for it. */
  readonly title?: { readonly id: string; readonly holder: string | null; readonly eligible?: readonly string[]; /** Its advertised crowning week (D168): not on the line before it. */ readonly crowning?: number };
}

export interface OwnerRosterEntry {
  readonly listing?: import('../sim/market').Listing;
  readonly id: string;
  /** The name he's billed under (public), so a prospect who arrived this week can be named (D114, D118). */
  readonly name?: string;
  /** His legal name, when the ring name hides or changes it: the office knows who is under the mask (D118). */
  readonly legalName?: string;
  /** Public details for the owner's roster file (I113): his side (none yet for a prospect), his age on the office's file (his true age: billed ages may diverge later, I116), and his record's band (O89). */
  readonly alignment?: Alignment;
  readonly age?: number;
  readonly record?: 'reliable' | 'doubts' | 'trouble';
  /** Career matches, a public record (D158), under a roster philosophy only: Develop prospects keeps its newcomers (I240). */
  readonly careerMatches?: number;
  readonly starPower: number;
  readonly status: WrestlerState['status'];
  /** The owner's estimates (skill: Talent Evaluation). */
  readonly est: Pick<GradeEstimates, 'physicality' | 'storytelling' | 'persona'>;
  /**
   * The booker's read of his work as a face and as a heel (D128 H4), when the booker has one on file; read without adding
   * records, so it draws nothing. Absent for prospects the booker hasn't seen.
   */
  readonly sides?: { readonly face: number; readonly heel: number };
  /** The week the owner last turned him, and the share of his new side's skill he works at this week [override O108]. */
  readonly turnedWeek?: number;
  readonly turnShare?: number;
  /** The wrestler's division, in a mixed world only (D143); absent is the men's. */
  readonly division?: Division;
  /** The points a mid-term raise would replace the current deal with, under the point limit. */
  readonly raisePoints?: number;
  /** The office's own paper for a wrestler on a personal deal (D156). */
  readonly deal?: {
    readonly guarantee: Cents; readonly points: number; readonly endsWeek: number; readonly traded?: Cents;
    /** His worth's guarantee now, at this week's market (D157): what he'd ask. The page shows it by level. */
    readonly worth: Cents;
    /** Weeks running his guarantee has been materially under his worth (D157); 0 when he isn't short. */
    readonly weeksShort: number;
    /** Salary talks (D257): the dollars he's gone without past the grace period, and the week he was last told no, both under this deal. */
    readonly owed?: number; readonly saidNo?: number;
  };
  /** A prospect's ask under personal deals (D157): the deal he would sign for this week. */
  readonly ask?: { readonly guarantee: Cents; readonly points: number };
  /**
   * Leaving at the week's end, his deal not renewed (D160): he works this week and is paid for it, but the roster the
   * owner plans with is next week's. The current deal still counts against any point limit.
   */
  readonly leaving?: true;
}

/** What the owner may see when making the week's decisions. */
export interface MarketView {
  readonly stretch: import('../sim/market').Stretch;
  readonly joined: readonly string[];
  readonly gone: import('../sim/market').MarketWeek['gone'];
  readonly last?: import('../sim/market').OutsideMarket['last'];
  readonly offices: Readonly<Record<string, string>>;
}
export interface OwnerView {
  readonly market?: MarketView;
  readonly calendar: CalendarWeek;
  readonly cash: Cents;
  readonly ticketPrice: Cents;
  readonly archetype: OwnerArchetype;
  readonly owner: OwnerGrades;
  readonly payoffPct: number;
  /** Economy 2 limits points on all contracts, including the bench. */
  readonly pointLimit?: number;
  /** The owner's own cap on points (I525), when there is one: `promiseLimit` is the lower of the two. */
  readonly pointsCap?: number;
  readonly roster: readonly OwnerRosterEntry[];
  /** Unsigned prospects the owner could hire, with his estimates. */
  readonly pool: readonly OwnerRosterEntry[];
  /** The promotion's books for the last eight weeks, oldest first. */
  readonly history: readonly WeekRecord[];
  /** The most recent tentpole's crowd, if any [override O104]. */
  readonly lastTentpole?: { readonly attendance: number; readonly capacity: number } | null;
  /** The sandbox's opening allowance while signings draw on it (D135): what's left, and each prospect's charge. */
  readonly allowance?: { readonly left: Cents; readonly charges: Readonly<Record<string, Cents>> };
  /** How the promotion builds its roster under the style rules (D158, step 2): it steers his close calls in hiring. Absent is Mixed. */
  readonly rosterStyle?: Exclude<RosterStyle, 'mixed'>;
  /** The hall rules (D198): each hall's flat rent by its seats. Absent: the flat rent a show. */
  readonly halls?: { readonly version: 1; readonly perSeat: number; readonly gateShare: number };
  /** The admission rules (D199): Saturday may charge its own price, and the owner prices the road on the same towns. */
  readonly admission?: { readonly version: 1 };
  /** Saturday's own price (D199), when one is set; absent, Saturday charges `ticketPrice`. */
  readonly saturdayPrice?: Cents;
  /** Who set Saturday's price (the 0.54.0 review): the office reprices only its own. */
  readonly saturdayBy?: 'office' | 'owner';
  /** This week's Saturday town (D199), under the admission rules in a big show's week. */
  readonly saturdayTown?: string;
  /** That town's last two Saturdays, oldest first, from the office's record (the 0.54.0 review). */
  readonly saturdayHouses?: readonly SaturdayHouse[];
  /** The share more who want in this week's big Saturday since a broadcast sold it (I439), if the two it named meet there. */
  readonly sold?: number;
  /** The two promised for this Saturday, even if the crowd increase was offset by a free match (I461). */
  readonly soldPair?: readonly [string, string];
}

const GRADES = ['physicality', 'storytelling', 'persona', 'face', 'heel'] as const;

/** Estimates of a wrestler's grades by one observer, drawn in a fixed order. */
export function estimateGrades(book: Pick<EstimateBook, 'estimate'>, observer: string, w: WrestlerState, skill01: number): GradeEstimates {
  const out = {} as Record<(typeof GRADES)[number], number>;
  for (const g of GRADES) out[g] = book.estimate(observer, w.id, g, w.grades[g].value, skill01);
  return out;
}

/** B̂ = B + e × 0.08 × (1.1 − MatchMaking/100), with e drawn once per (booker, pair) (spec §1.6). */
export function estimateHeatBase(book: Pick<EstimateBook, 'record'>, booker: string, r: Pick<Relationship, 'a' | 'b' | 'heat'>, matchMaking: number): number {
  if (!r.heat) throw new Error('estimateHeatBase: not a wrestler pair');
  const e = book.record(booker, `${r.a}&${r.b}`, 'heatBase').e;
  return Math.max(1.0001, r.heat.base + e * 0.08 * (1.1 - clamp(matchMaking, 0, 100) / 100));
}

/**
 * The booker's view as it stands between weeks (D130), rebuilt from the estimate records already in the world: no
 * record is added and nothing is drawn. A wrestler or pair the booker has no record for yet is left out. Read-only; for
 * the page's planning when no week's decision has handed it a view.
 */
export function bookerViewOf(world: World, c: Constants): BookerView | null {
  const p = world.promotion;
  if (!p) return null;
  const idx = estimateIndex(world.estimates);
  const bookerId = p.staff.booker.id, g = p.staff.booker.grades, skill = g.talentEvaluation / 100;
  const cal = calendarOf(world, world.week + 1);
  const roster: BookerRosterEntry[] = [];
  for (const id of [...p.roster].sort()) {
    const x = world.wrestlers[id];
    if (!x || x.status !== 'active') continue;
    const att = bookerAttraction(x.attraction, cal.week);
    if (att === null) continue;
    const est: Partial<Record<(typeof GRADES)[number], number>> = {};
    for (const gr of GRADES) { const r = idx.get(estimateKey(bookerId, id, gr)); if (r) est[gr] = estimateValue(x.grades[gr].value, r, skill); }
    if (GRADES.some((gr) => est[gr] === undefined)) continue;
    roster.push({ id, name: x.ringName ?? x.name, alignment: x.alignment, starPower: x.starPower, doBusiness: x.doBusiness, careerMatches: x.careerMatches, est: est as GradeEstimates, ...(x.turnedWeek !== undefined ? { turnShare: turnShare(x.turnedWeek, cal.week, c) } : {}), ...(world.divisions ? { division: divisionOf(world.characters[id]) } : {}), ...(att ? { attraction: att } : {}), ...(world.premises ? { weightLb: billedWeight(world.identity.seed, world.characters[id]!, x.attraction?.kind === 'giant') } : {}), ...(world.styleFit ? { ringStyle: ringStyleOf(world.identity.seed, world.characters[id]!, x.attraction?.kind === 'giant') } : {}), ...(world.promos && x.selfPromos ? { selfPromos: x.selfPromos } : {}), ...(world.economy?.talks && firstSpotOwed(world.history, id, x.deal, cal.week) ? { fresh: true as const } : {}) });
  }
  const here = new Set(roster.map((r) => r.id));
  const pairs = new Map<string, BookerPair>();
  for (const r of world.relationships) {
    if (!r.heat || !here.has(r.a) || !here.has(r.b)) continue;
    const rec = idx.get(estimateKey(bookerId, `${r.a}&${r.b}`, 'heatBase'));
    if (!rec) continue;
    const estBase = Math.max(1.0001, r.heat.base + rec.e * 0.08 * (1.1 - clamp(g.matchMaking, 0, 100) / 100));
    pairs.set(r.key, { a: r.a, b: r.b, estBase, exponent: r.heat.exponent, estHeat: Math.pow(estBase, r.heat.exponent), program: r.program, ...(r.storyAngleWeeksLeft > 0 ? { storyAngle: true as const } : {}), ...(r.meetings?.length ? { recent: r.meetings } : {}), ...(r.lastLoopStars !== undefined ? { lastLoopStars: r.lastLoopStars } : {}), ...(settledOf(world, r, cal.week)), ...(world.feuds && cooling(r, cal.week) ? { cooling: true as const } : {}) });
  }
  const onRoster = new Set(p.roster);
  const feuding = world.feuds ? [...new Set(world.relationships.filter((r) => r.program && onRoster.has(r.a) && onRoster.has(r.b)).flatMap((r) => [r.a, r.b]))].sort() : [];
  const style = styleOf(world), rosterStyle = rosterStyleOf(world);
  return { calendar: cal, roster, pairs, booker: g, ...(world.saturdays ? { saturdays: world.saturdays } : {}), ...(style ? { style } : {}), ...(rosterStyle ? { rosterStyle } : {}), ...(world.premises ? { premises: world.premises.version === 2 ? 2 as const : true as const } : {}), ...(world.feuds ? { feuds: true as const, feuding } : {}), ...(world.promos ? { promos: true as const } : {}), ...((e) => (e ? { promoEnds: e } : {}))(promoLifts(world)), ...(world.townMemory ? { townMemory: true as const } : {}), ...(world.settledMemory && world.settledMemory.booker !== false ? { settledMemory: true as const } : {}), ...(world.styleFit ? { styleFit: true as const } : {}), ...(world.repeatRules ? { repeatRules: world.repeatRules } : {}), ...(world.career?.draw ? { draw: world.career.draw } : {}), ...(world.nightRules ? { nightRules: world.nightRules } : {}), ...(world.decemberRules ? { decemberRules: world.decemberRules } : {}), ...leaningView(world, cal), ...airView(world, roster.map((r) => r.id), (id) => idx.get(estimateKey(bookerId, id, 'storytelling'))?.nObs ?? 0), ...finishesView(world, cal.week) };
}

/** The office's own read of a wrestler's Talk as it stands between weeks (I439), the one its roster shows. Null: it hasn't read them. */
export function officeTalk(world: Pick<World, 'promotion' | 'estimates' | 'wrestlers'>, id: string): number | null {
  const owner = world.promotion?.staff.owner, w = world.wrestlers[id];
  const key = owner && estimateKey(owner.id, id, 'storytelling'), read = world.estimates.find((r) => r.key === key);
  return owner && read && w ? estimateValue(w.grades.storytelling.value, read, owner.grades.talentEvaluation / 100) : null;
}

/** The broadcast's part of the booker's view (I439): empty without its rules or a deal. `seen`: how much of them the booker has seen. */
export function airView(world: World, ids: readonly string[], seen: (id: string) => number): Pick<BookerView, 'presence' | 'talkDoubt' | 'sold'> {
  if (!world.tvRules || !world.tv) return {};
  const sold = soldFor(world.tv, world.week + 1);
  const skill = (world.promotion?.staff.booker.grades.talentEvaluation ?? 0) / 100, reads = ids.flatMap((id) => { const r = presenceRead(world, id); return r ? [[id, r] as const] : []; });
  return { presence: Object.freeze(Object.fromEntries(reads)), talkDoubt: Object.freeze(Object.fromEntries(ids.map((id) => [id, estimateSigma(skill, seen(id)) / 100]))), ...(sold ? { sold } : {}) };
}

/** The two a broadcast sold a week's big Saturday on (I439). */
export const soldFor = (tv: Pick<Television, 'waiting'> | undefined, week: number): readonly [string, string] | undefined => tv?.waiting?.find((w) => w.kind === 'sold' && w.week === week)?.pair;

/** The finishes rules' part of the booker's view (D207): empty without them. */
export function finishesView(world: Pick<World, 'finishes' | 'identity' | 'promotion'>, week: number): Pick<BookerView, 'finishes' | 'seed' | 'stipFresh'> {
  if (!world.finishes) return {};
  return { finishes: world.finishes, seed: world.identity.seed, stipFresh: freshnessTable(week, world.promotion?.stipLastRun) };
}

/** The pair's settled cost in `week` under the settled rules (D187), as a BookerPair field: empty when there is none. */
function settledOf(world: World, r: Relationship, week: number): { settledCost?: number } {
  if (!world.settledMemory) return {};
  const cost = settledCost(r.settled, week, world.settledMemory, [r.a, r.b], (id) => world.wrestlers[id]?.turnedWeek, world.promotion?.title?.holder ?? null);
  return cost > 0 ? { settledCost: cost } : {};
}

/** The booking philosophy the booker follows in `world` (D158): only under the style rules, and never Balanced. */
export function styleOf(world: Pick<World, 'style' | 'promotion'>): Exclude<FeatureStyle, 'balanced'> | undefined {
  const s = world.style ? world.promotion?.featureStyle : undefined;
  return s && s !== 'balanced' ? s : undefined;
}

/** How the promotion builds its roster in `world` (D158, step 2): only under the style rules, and never Mixed. */
export function rosterStyleOf(world: Pick<World, 'style' | 'promotion'>): Exclude<RosterStyle, 'mixed'> | undefined {
  const s = world.style ? world.promotion?.rosterStyle : undefined;
  return s && s !== 'mixed' ? s : undefined;
}
