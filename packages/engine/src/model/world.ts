import { sha256Hex } from '@payoff/constants';
import { openStreams, seedStreams, snapshotStreams, type RngStates, type RngStreams } from '../core/rng';
import type { RunIdentity } from './run-identity';
import type { Character, PastProspect, PoolEntry, YearRecord, YearToDate, Promotion, Relationship, Town, TownInput, WeekRecord, Weekday, WrestlerState } from './types';
import type { Disposition, OutsideContact } from '../info/contacts';
import type { InboxItem } from '../info/channels';
import type { EstimateEntry } from '../core/belief';
import type { Television, TvMarket } from '../sim/tv';
import type { PremiseRules } from '../rel/premise';
import type { TownRules } from '../rel/towns';
import type { SettledRules } from '../rel/settled';
import type { MoveRules } from '../sim/moves';
import type { StyleFitRules } from '../match/fit';
import type { PresenceRules } from '../sim/presence';
import type { AddedSaturday } from '../sim/calendar';
import type { BidsState } from '../sim/bids';

/** A feature a promotion career can have earned (Promotion Mode, D236). */
export type CareerFeature = 'championships' | 'succession' | 'touring' | 'flagshipPlanning' | 'localTV' | 'rights';
/** The standalone story that offers a locked feature, and the weeks (absolute) it's told in. */
export interface StoryWindow { readonly story: 'first-champion'; readonly feature: 'championships'; readonly introduction: number; readonly beats: readonly { readonly key: 'announce' | 'crown' | 'defend'; readonly week: number }[] }
/** The career record: the mode, the features earned, the last turn and the story window. (Not `Opening`: `withOpening` is the hall cash.) */
export interface CareerOpening { readonly draw?: 'names-v1'; readonly market?: 'living-v1'; readonly mode: 'promotion-1952-v1'; readonly openingPay?: 'trade-v1'; readonly features: readonly CareerFeature[]; readonly lastTurn: 416; readonly window: StoryWindow }

/** The December rules' versions (I489, I509). */
export type DecemberRules = 'feud-v1' | 'feud-v2';

/**
 * The world state (brief §5). Grows with each build step; character traits,
 * relationships and estimates arrive in steps 3, 4 and 8.
 *
 * The append-only event log and the ledger are not stored in the world: each
 * `tick` returns that week's events and ledger entries, and the runner keeps
 * them. The world carries the next sequence numbers so IDs stay unique and
 * stable across the whole run.
 */
export interface World {
  readonly identity: RunIdentity;
  /** Completed weeks; 0 = before the first simulated week. The next tick simulates week `week + 1`. */
  readonly week: number;
  /** Every named stream's state. Returned updated by `tick`. */
  readonly rng: RngStates;
  /** 'folded' is a valid terminal outcome (spec §5.7); no further ticks run. */
  readonly status: 'running' | 'folded';
  readonly nextEventSeq: number;
  readonly nextLedgerSeq: number;
  /** The loop's towns in loop order (Town A first). */
  readonly towns: readonly Town[];
  /** Every person ever in the world, keyed by stable ID (wrestlers and staff; retired and departed included). */
  readonly characters: Readonly<Record<string, Character>>;
  /** Wrestler state for every character who has wrestled, keyed by character ID. */
  readonly wrestlers: Readonly<Record<string, WrestlerState>>;
  /**
   * Prospects who left unsigned, oldest first (spec §9). Kept out of `characters` and `wrestlers` so the live
   * maps stay small (copying a large object every week dominated the tick) [override O75].
   */
  readonly pastProspects: readonly PastProspect[];
  readonly outside?: import('../sim/market').OutsideMarket;
  /** Unsigned prospects available to sign (spec §9; arrivals from step 10). */
  readonly talentPool: readonly PoolEntry[];
  /** Persistent estimate errors per (observer, target, attribute) (spec §1.6). */
  /** Every live estimate record, sorted by key (see `estimateIndex`). */
  readonly estimates: readonly EstimateEntry[];
  /**
   * Sparse, lazily created pair records (spec §3.1), each keyed by the sorted
   * pair of IDs and kept in key order. Look one up with `findRelationship`.
   * (An array rather than a key → record object: V8 handles a 100+-key object as
   * a slow dictionary, which dominated the weekly tick's cost.)
   */
  readonly relationships: readonly Relationship[];
  /** Relationships of people who have left the territory, archived in the week they left, oldest first [override O75]. */
  readonly pastRelationships: readonly Relationship[];
  readonly nextCharacterSeq: number;
  readonly promotion: Promotion | null;
  /** Year records for Method B scoring (spec §10), oldest first. */
  readonly years: readonly YearRecord[];
  /** The year in progress; null before the first tick (set from the promotion's cash then). */
  readonly yearToDate: YearToDate | null;
  /** The promotion's last eight weeks of books, oldest first (the owner's trailing data, spec §7.1) [override O56]. */
  readonly history: readonly WeekRecord[];
  /** Outside booking offices in neighbouring territories and the wrestlers tied to them [override O91]. */
  readonly contacts: readonly OutsideContact[];
  /** The owner's inbox: items routed from disclosed facts, oldest first; kept for 8 weeks after delivery and while their incident is open [override O91]. */
  readonly inbox: readonly InboxItem[];
  /** Broken finishes awaiting the owner's recovery decision (start of the next week; a week later if he asked the booker to look into it) [override O94]. */
  readonly pendingRecoveries: readonly PendingRecovery[];
  /**
   * A mixed world's divisions (D143, draft recipe 3): absent in every other world, which keeps its hashes. Its
   * presence marks the world as mixed (the women's prospect stream runs, and billed names are also reserved against
   * archived prospects').
   */
  readonly divisions?: Divisions;
  /**
   * The pay rules (D156, D157): absent is the legacy economy (a flat retainer, the split by Star Power), which keeps every
   * older world's hashes. Version 1 weights the nightly pool by deal. Version 2 pays each point one percent of the gate.
   */
  readonly economy?: Economy;
  /**
   * A local television deal (D166): the station, its dates and money, its episodes and reviews, and local recognition
   * by town. Absent in every world without one, which keeps its hashes.
   */
  readonly tv?: Television;
  /**
   * The station that would take the promotion on (the sandbox, D174): it makes an offer when the home town draws. Absent
   * in every world started without it (scenarios, older sandbox runs), which keeps their hashes and their play.
   */
  readonly tvMarket?: TvMarket;
  /**
   * The style rules (D158, docs/STYLE-PLAN.md): absent is the legacy booker, which keeps every older world's hashes;
   * version 1 lets the promotion's booking philosophy (`Promotion.featureStyle`) decide the booker's close calls.
   */
  readonly style?: StyleRules;
  /**
   * The premise rules (D178, docs/LEVERAGE-PLAN.md slice 1): absent is no premises anywhere, which keeps every older
   * world's hashes; version 1 lets a program be sold on a premise, chosen on the week's cards by the owner or the booker.
   */
  readonly premises?: PremiseRules;
  /**
   * The Presence rules (D178, docs/LEVERAGE-PLAN.md slice 2): absent is television as before (0.31.0–0.41.0), which keeps
   * every older world's hashes; version 1 adds TV Presence, each town's exposure to the broadcast and the shift it brings,
   * and a deal's replayable record.
   */
  readonly presence?: PresenceRules;
  /**
   * The town rules (D182 release 2, docs/VARIETY-PLAN.md): absent is no town memory, which keeps every older world's hashes;
   * version 1 lets each town remember the last beat it saw from a pair, and a repeat on its next visit costs a little heat.
   */
  readonly townMemory?: TownRules;
  /**
   * The settled rules (D187, docs/SETTLED-PLAN.md): absent is no memory of what a payoff settled, which keeps every older
   * world's hashes; version 1 has a clean blowoff settle the pair for a while, so the booker values its rematch less.
   */
  readonly settledMemory?: SettledRules;
  /**
   * The style rules for the ring (D182 release 3, docs/VARIETY-PLAN.md): absent is no style fit, which keeps every older
   * world's hashes; version 1 lets a few pairs of ring styles lift one phase of their match.
   */
  readonly styleFit?: StyleFitRules;
  /**
   * The move rules (D196, docs/MOVES-PLAN.md): absent is no signature moves, which keeps every older world's hashes;
   * version 1 gives every wrestler a move, its reliability and each town's recognition.
   */
  readonly moves?: MoveRules;
  /**
   * The hall rules (D198, docs/RENT-PLAN.md): absent is the flat rent a show (`RENT_PER_SHOW`), which keeps every older
   * world's hashes; version 1 sets each show's flat rent by its hall's seats, at `perSeat` dollars a seat, and the venue's share of the
   * gate at `gateShare`.
   */
  readonly halls?: HallRules;
  /**
   * The admission rules (D199, docs/SATURDAY-PRICE-PLAN.md): absent is one ticket price for the week, which keeps every
   * older world's hashes; version 1 lets Saturday's shows charge their own price (`Promotion.saturdayPrice`), prices
   * Port Adair's house, and has the AI owner judge a road price on the towns that played at both prices.
   */
  readonly admission?: AdmissionRules;
  /**
   * The finishes rules (D207): absent keeps every older world's hashes, falls on big shows only and every lift fading;
   * version 1 books two-out-of-three falls on any card with a fall score, paces falls matches and draws, and keeps falls
   * fresh on the loop.
   */
  readonly finishes?: FinishRules;
  /** Only a draft started with the walk draws reactions. Absence retains the symmetric transfer and old decay. */
  readonly starPowerRules?: 'walk-v1';
  /** The rotate loop (I410): weeknight repeats cost stars and a fresh pairing gets a lift. Absent: no adjustment. */
  readonly repeatRules?: 'rotate-v1';
  /** The night decides (I411): one roll per match per town sets its length and its rating. Absent: every match runs as booked, as before. */
  readonly nightRules?: 'night-v1';
  /** Towns with tastes (I418): each town loves one thing and hates another, dealt with the world. Absent: the circuit's fixed crowds, as before. */
  readonly townRules?: 'tastes-v1';
  /** The broadcast's offers (I439): each broadcast is for one thing, and can flop or catch fire. Absent: a match and an interview are picked, as before. */
  readonly tvRules?: 'offers-v1';
  /**
   * A payoff at every December Classic (D241, I489): the booker starts a third feud in time for it, or keeps one of his past
   * the usual ten weeks. Absent: he settles and drops feuds as before, which keeps every older world's hashes. He books the
   * same under both versions: 2 marks a Road to December begun since its goals went up (I509), so a season under way keeps
   * the ones it started with.
   */
  readonly decemberRules?: DecemberRules;
  /**
   * The feud rules (D209): absent keeps every older world's hashes, where any pair that works together is a program and a
   * week apart ends it; version 1 makes a feud something declared or grown past a heat line.
   */
  readonly feuds?: FeudRules;
  /**
   * The career record (Promotion Mode, D236): set once at creation. Absent is every older world: nothing is locked, no last
   * turn, no story window. Present, it names what the promotion has earned and when the story that earns the rest is offered.
   */
  readonly career?: CareerOpening;
  /**
   * The promo rules (D211): absent keeps every older world's hashes, where the booker's promos run before the matches
   * and push the match; version 1 gives each promo a focus, a tone and a place, and lets a wrestler appear for a promo only.
   */
  readonly promos?: PromoRules;
  /**
   * The promo ends (D218): absent keeps every older world's hashes, where an opening or closing promo has only a promo's
   * own effects; version 1 lets a promo before the first bout lift its rating and one after the main event lift the
   * town's next crowd. Only read with the promo rules.
   */
  readonly promoEnds?: PromoEndsRules;
  /**
   * Saturdays a scenario added to the calendar (D192), oldest first: each a big card in its town that week. Absent: the
   * monthly calendar only.
   */
  readonly saturdays?: readonly AddedSaturday[];
  /**
   * The Television Bids (D197): two networks' offers, the office's counter and answer, and the new market's Saturday.
   * Absent in every world without them, which keeps its hashes.
   */
  readonly bids?: BidsState;
  /**
   * A town outside the circuit (D197): the new market a network's stations reach. It's on no loop night; a scenario's
   * added Saturday at MARKET_INDEX puts a show there. Absent: the circuit's five towns only.
   */
  readonly market?: Town;
}

/** A world's economy version (D156). */
export interface Economy {
  readonly version: 1 | 2;
  /** Salary talks (D253, I523): he names his last price. Absent: one counter, answered by one draw, as before 0.80.0. */
  readonly talks?: 1;
}

/** The hall rules' version (D198): each hall's flat rent a show is `perSeat` dollars a seat, and it takes `gateShare` of the gate. */
export interface HallRules {
  readonly version: 1;
  readonly perSeat: number;
  readonly gateShare: number;
}

/** The admission rules' version (D199). */
/** The finishes rules (D207). */
export interface FinishRules {
  readonly version: 1;
}

/** The feud rules (D209). `growHeat`: the harness's sweep of the growth line only; absent uses FEUD_GROW_HEAT. */
export interface FeudRules {
  readonly version: 1;
  readonly growHeat?: number;
}

/** The promo rules (D211). */
export interface PromoRules {
  readonly version: 1;
}

/** The promo ends (D218). `opener`/`closer`: the harness's sweep only; absent uses PROMO_OPENER_LIFT and PROMO_CLOSER_LIFT. */
export interface PromoEndsRules {
  readonly version: 1;
  readonly opener?: number;
  readonly closer?: number;
}

export interface AdmissionRules {
  readonly version: 1;
}

/** The style rules' version (D158). */
export interface StyleRules {
  readonly version: 1;
}

/** A mixed world's division setup (D143). `prospects`: a women's prospect arrives at absolute week `from`, then every `every` weeks. */
export interface Divisions {
  readonly version: 1;
  readonly prospects: { readonly version: 1; readonly from: number; readonly every: number };
}

/** A broken finish the owner hasn't yet answered [override O94]. */
export interface PendingRecovery {
  /** The match occurrence, `<show id>/<match id>`. */
  readonly incident: string;
  readonly week: number;
  readonly day: Weekday;
  readonly townId: string;
  readonly matchId: string;
  readonly offenders: readonly string[];
  /** Each offender's Do Business at the start of the incident's week: his public record before this incident, which the owner's band shows. */
  readonly record: Readonly<Record<string, number>>;
  /** Each offender's disposition at the start of the incident's week (record, Ego, Promoter Loyalty): the hidden truth the
   *  outside account, the booker's finding and the locker room judge him by [override O95]. */
  readonly disposition: Readonly<Record<string, Disposition>>;
  readonly victim: string | null;
  /** The night's crew (wrestlers paid + staff), for the cost of a free return show. */
  readonly crew: number;
  /** The start of which week he decides. */
  readonly decideWeek: number;
  /** He asked the booker to look into it; the finding arrives when he decides. */
  readonly verifying: boolean;
}

export interface Territory {
  readonly week?: number;
  readonly towns: readonly TownInput[];
  readonly characters?: readonly Character[];
  readonly wrestlers: readonly WrestlerState[];
  readonly promotion: Omit<Promotion, 'prestige' | 'rosterPrecedent' | 'eventBudget' | 'lastTentpole'> & Partial<Pick<Promotion, 'prestige' | 'rosterPrecedent' | 'eventBudget' | 'lastTentpole'>>;
  readonly talentPool?: readonly PoolEntry[];
  readonly estimates?: readonly EstimateEntry[];
  readonly relationships?: readonly Relationship[];
  /** Overrides the shell's RNG state (generation advances the streams before week 0). */
  readonly rng?: World['rng'];
  readonly nextCharacterSeq?: number;
  readonly contacts?: readonly OutsideContact[];
  readonly divisions?: Divisions;
}

/** Builds week 0. The identity is copied and frozen, so later edits to the caller's object can't change the world. */
export function createWorldShell(identity: RunIdentity): World {
  const id: RunIdentity = Object.freeze({
    seed: identity.seed,
    scenarioId: identity.scenarioId,
    engineVersion: identity.engineVersion,
    rulesetVersion: identity.rulesetVersion,
    constantsHash: identity.constantsHash,
  });
  return Object.freeze({
    identity: id,
    week: 0,
    rng: seedStreams(id.seed),
    status: 'running',
    nextEventSeq: 1,
    nextLedgerSeq: 1,
    towns: Object.freeze([]),
    characters: Object.freeze({}),
    wrestlers: Object.freeze({}),
    talentPool: Object.freeze([]),
    pastProspects: Object.freeze([]),
    pastRelationships: Object.freeze([]),
    estimates: Object.freeze([]),
    relationships: Object.freeze([]),
    nextCharacterSeq: 1,
    promotion: null,
    history: Object.freeze([]),
    years: Object.freeze([]),
    yearToDate: null,
    contacts: Object.freeze([]),
    inbox: Object.freeze([]),
    pendingRecoveries: Object.freeze([]),
  });
}

/**
 * A world with a hand-built territory (fixtures; step 3 adds procedural
 * generation). `week` lets a fixture start mid-run, e.g. at week 22 so the next
 * tick is the brief's worked week 23.
 */
export function createWorld(identity: RunIdentity, territory: Territory): World {
  const shell = createWorldShell(identity);
  const wrestlers: Record<string, WrestlerState> = {};
  for (const w of territory.wrestlers) {
    if (wrestlers[w.id]) throw new Error(`createWorld: duplicate wrestler id ${w.id}`);
    wrestlers[w.id] = deepFreezeCopy(w);
  }
  for (const id of territory.promotion.roster) if (!wrestlers[id]) throw new Error(`createWorld: roster id ${id} has no wrestler`);
  if (territory.towns.length !== 5) throw new Error(`createWorld: the loop needs 5 towns, got ${territory.towns.length}`);
  const week = territory.week ?? 0;
  if (!Number.isSafeInteger(week) || week < 0) throw new Error(`createWorld: week must be a non-negative integer, got ${week}`);
  const characters: Record<string, Character> = {};
  for (const ch of territory.characters ?? []) {
    if (characters[ch.id]) throw new Error(`createWorld: duplicate character id ${ch.id}`);
    characters[ch.id] = deepFreezeCopy(ch);
  }
  return Object.freeze({
    ...shell,
    week,
    rng: territory.rng ?? shell.rng,
    towns: Object.freeze(territory.towns.map((t) => Object.freeze({ buzz: 0, popularity: 50, reputation: 50, ...t }))),
    characters: Object.freeze(characters),
    wrestlers: Object.freeze(wrestlers),
    talentPool: deepFreezeCopy([...(territory.talentPool ?? [])].sort((x, y) => (x.id < y.id ? -1 : 1))),
    estimates: deepFreezeCopy([...(territory.estimates ?? [])].sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0))),
    relationships: deepFreezeCopy([...(territory.relationships ?? [])].sort((x, y) => (x.key < y.key ? -1 : x.key > y.key ? 1 : 0))),
    nextCharacterSeq: territory.nextCharacterSeq ?? shell.nextCharacterSeq,
    contacts: deepFreezeCopy([...(territory.contacts ?? [])]),
    promotion: Object.freeze({ prestige: 0, rosterPrecedent: 0, eventBudget: null, lastTentpole: null, ...territory.promotion, roster: Object.freeze([...territory.promotion.roster].sort()) }),
    ...(territory.divisions ? { divisions: deepFreezeCopy(territory.divisions) } : {}),
  });
}

function deepFreezeCopy<T>(o: T): T {
  if (o === null || typeof o !== 'object') return o;
  const copy = (Array.isArray(o) ? o.map((v) => deepFreezeCopy(v)) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, deepFreezeCopy(v)]))) as T;
  return Object.freeze(copy);
}

/**
 * Run `fn` with streams opened from `world.rng` and return the result plus a new
 * world carrying the advanced stream states. The input world is never mutated,
 * so calling this twice on the same world gives the same output.
 *
 * Intended use: once per tick, at the tick boundary, so a week opens one set of
 * streams and commits them once.
 */
export function withRng<T>(world: World, fn: (rng: RngStreams) => T): { world: World; result: T } {
  const streams = openStreams(world.rng);
  const result = fn(streams);
  return { world: Object.freeze({ ...world, rng: snapshotStreams(streams) }), result };
}

/**
 * A fingerprint of the whole world state: SHA-256 of its JSON. Key order is deterministic (insertion order, IDs
 * sorted where it matters), so equal worlds hash equal. Used by replay to check a run reproduces exactly.
 */
export function worldHash(world: World): string {
  return sha256Hex(JSON.stringify(world));
}
