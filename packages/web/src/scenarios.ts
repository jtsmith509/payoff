/**
 * The scenarios the page can run (D135 S1). Each says how a run starts, the first week played, how far ahead it can be
 * played, when it's over and how it's judged: a verdict at its end, or a scorecard each year. Dates of events come from
 * the calendar (`nextTentpole`, `yearEnd`), never from a scenario's end, so a run longer than one year reads the same
 * way as Road to December. Pure: no DOM or storage.
 */
import { constantsHash, type Constants } from '@payoff/constants';
import {
  CHANNEL_SIX, judgeChannelSix, RENEW_BAR, JUDGED_EPISODES, startChannelSix, withTvMarket,
  DRAFT, DRAFT_POOL_VERSION, ENGINE_VERSION, FIRST_CHAMPION, judgeFirstChampion, startFirstChampion, createDraftWorld, draftCover, isDraftRecipe, draftFingerprint, generateDraftPool, officeDraft, ROAD_TO_DECEMBER, RULESET_VERSION, barsOf, STANDARD_SCENARIO, WEEKS_PER_YEAR, calendarWeek, judgeRoadToDecember, startRoadToDecember, draftContracts, draftTerms,
  HARBOR_STYLE, VACANT_BELT, judgeVacantBelt, startVacantBelt, THREE_SATURDAYS, judgeThreeSaturdays, startThreeSaturdays,
  TV_BIDS, judgeTelevisionBids, startTelevisionBids, MARKET_TOWN,
  type DraftPool, type PremiseVersion, type Economy, type CareerFeature, type CareerOpening, careerOpening, CAREER_LAST_TURN, type ScenarioState, type StyleChoice, type ScenarioVerdict, type SimEvent, type World, type HallRate, type SettledTune,
} from '@payoff/engine';
import { nightLabel, yearName } from './civil';
import { broadcastDate, championSchedule, goalMoney as money, roadGoals } from './story-goals';

/** A sandbox run's draft, kept in its save (D135 S2). */
export interface Drafted { picks: string[]; poolVersion: number; fingerprint: string; /** The player changed Booker's picks. */ mine?: true; /** The run opened with a vacant championship (D138, engine 0.19.0); runs drafted before it rebuild without one. */ title?: true; /** A promotion's career record as it was created (Promotion Mode, D236): features, last turn and story window, kept in its save so a rebuild never changes them (decision 4, §6.4). */ careerRecord?: CareerOpening; /** Saves from release 1's earlier builds kept only the earned features: read as release 1's opening (`releaseOneOpening`). */ career?: CareerFeature[] }

export interface ScenarioDef {
  readonly id: string;
  readonly title: string;
  readonly badge: string;
  readonly era: string;
  readonly span: string;
  /** One introduction on the selected story, with the exact terms under Victory conditions. */
  readonly premise: string;
  readonly requirement?: string;
  readonly schedule?: readonly string[];
  /** The Classic has to clear this gate as well as one of the listed targets. */
  readonly requiredGate?: string;
  /** What the start button says (D154): "Start Road to December", or "Go to the draft" when the run opens with one. */
  readonly startLabel: string;
  /** What New Game screen lists under "Victory conditions" (a scorecard's scenario lists what it scores). */
  readonly victory: readonly string[];
  /** How a run is judged: a verdict when it's over, or a year-end scorecard (D135). */
  readonly goals: 'verdict' | 'scorecard';
  /** The first week played (absolute). */
  readonly firstWeek: number;
  /** The last week played (absolute), for a campaign that ends; absent for the sandbox (New Game's catalog, D230). */
  readonly lastWeek?: number;
  /** The final show on a completed storyline's save. */
  readonly lastShow?: string;
  /** Whether the first-week guide is offered. */
  readonly guide: boolean;
  /** The player drafts the roster before the run starts (D135 S4). */
  readonly drafts?: boolean;
  /**
   * The promotion's style under the style rules (D158): authored for a scenario in a written territory (Port Quinlan is
   * Feud-first). Absent: the player chooses it at New Game.
   */
  readonly style?: StyleChoice;
  /** The booking philosophy New Game starts on when the player chooses it (absent: Balanced and Mixed). */
  readonly defaultStyle?: StyleChoice;
  /**
   * Set up a run in territory `seed`. A drafted scenario returns its draft, and is given it back to rebuild the same
   * world (D135 S2: the picks, with the pool's version and fingerprint, so a changed pool is caught, not replayed).
   */
  start(seed: number, c: Constants, saved?: { drafted?: Drafted; moneyGate?: number }, opts?: StartOptions): { world: World; scenario: ScenarioState; drafted?: Drafted };
  /**
   * Why a run saved by an older version can't be rebuilt here, when that's known without replaying it (the review after
   * I218): a sandbox draft whose pool this version no longer generates. Null when a rebuild can be tried.
   */
  rebuildProblem?(seed: number, c: Constants, saved: { drafted?: Drafted }): string | null;
  /** The last week the run can be played to from `now` (absolute): Play ahead and the pins stop there. */
  horizon(scenario: ScenarioState, now: number): number;
  /** The run is over once this world has been played (a fold, or its last week). */
  over(scenario: ScenarioState, world: World): boolean;
  /** The verdict when it's over (a scorecard scenario still has one for the fold). */
  judge(scenario: ScenarioState, world: World, events: readonly SimEvent[]): ScenarioVerdict;
}

/**
 * How a run is set up beyond its territory (D157): `economy` is the run's pay rules, carried from the save on a rebuild,
 * Replay or Restart from the same draft, so a run never changes economy under the player. Omitted is the legacy economy.
 */
export interface StartOptions {
  readonly economy?: Economy;
  /**
   * Road to December's opening (D164), carried from the save on a rebuild so the run keeps its roster: a save without
   * one opened before the specialist (opening 1). Omitted on a new run: the latest.
   */
  readonly opening?: number;
  /** Promotion Mode's earned features at creation (the wins record); a rebuild uses the save's own (`Drafted.career`). */
  readonly career?: readonly CareerFeature[];
  /**
   * The sandbox's station (D174): a run started on this version hears from it; a rebuild keeps what its save had, so an
   * older run never gets an offer. Omitted: no station.
   */
  readonly tvOffers?: boolean;
  /**
   * The style rules and the promotion's choices (D158, the style plan's step 3), carried from the save on a rebuild,
   * Replay or Restart from the same draft. Omitted: the legacy rules.
   */
  readonly style?: StyleChoice;
  /** The premise rules (D178), with the style rules on a new game, and carried from the save like them. */
  readonly premises?: boolean | PremiseVersion;
  /** The Presence rules (D178 slice 2), with the style rules on a new game, carried from the save like them; only Channel 6 and the sandbox take them. */
  readonly presence?: boolean;
  /** The town rules (D182 release 2), with the style rules on a new game, and carried from the save like them. */
  readonly townMemory?: boolean;
  /** The style rules for the ring (D182 release 3), with the style rules on a new game, and carried from the save like them. */
  readonly styleFit?: boolean;
  /** The settled rules (D187): the sandbox only for now; the authored scenarios' goals were measured without them. */
  readonly settledMemory?: boolean | SettledTune;
  /** The move rules (D196), with the style rules on a new game, and carried from the save like them: every scenario takes them, its goals retuned to the old win rates (I276). */
  readonly moves?: boolean;
  /** The hall rules (D198), on a new game, and carried from the save (its own rate) like them: every scenario takes them, its goals retuned to the old win rates; a year from scratch opens with less cash under them. */
  readonly halls?: boolean | HallRate;
  /** The admission rules (D199): Saturday's own price, with the hall rules on a new game, and carried from the save like them. */
  readonly admission?: boolean;
  /** The finishes rules (D207): draws, stipulations and falls, on a new game, and carried from the save like them: every scenario takes them, its goals retuned to the old win rates. */
  readonly finishes?: boolean;
  /** The feud rules (D209): a feud is declared or grows, on a new game, and carried from the save like them: every scenario takes them, its goals retuned to the old win rates. */
  readonly feuds?: boolean;
  /** The promo rules (D211): a promo has a focus, a tone and a place on the card, on a new game, and carried from the save like them: every scenario takes them, its goals retuned to the old win rates. */
  readonly promos?: boolean;
  /** The promo ends (D218): an opening promo warms the first bout, a closing one the town's next crowd, on a new game, and carried from the save like them. */
  readonly promoEnds?: boolean;
  /** Only draft openings take these rules. Stories keep their original ladder. */
  readonly starPowerRules?: World['starPowerRules'];
  /** The rotate loop (I410): a weeknight repeat costs and a fresh pairing lifts, on the same draft openings. */
  readonly repeatRules?: World['repeatRules'];
  /** The night decides (I411): one roll per match per town sets its length and its rating, on the same draft openings. */
  readonly nightRules?: World['nightRules'];
  /** Towns with tastes (I418): each loves one thing and hates another, dealt for the world, on the same draft openings. */
  readonly townRules?: World['townRules'];
  /** The broadcast is chosen from offers, each for a reason of its own (I439). */
  readonly tvRules?: World['tvRules'];
  /** The booker keeps or starts a feud for the Classic (I489), in Road to December. */
  readonly decemberRules?: World['decemberRules'];
}

/** The identity a run is set up with on this build. */
export const runIdentity = (seed: number, c: Constants) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

/** The bars a new game is judged on: a new game starts under the hall rules (D198), the admission rules (D199), the finishes rules (D207), the feud rules (D209), the promo rules (D211) and the promo ends (D218), so its goals are theirs (I276); the move rules are parked (D203). */
export const NEW_GAME = { halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1', tvRules: 'offers-v1' } as const;
/** Road to December's own on top of them: a payoff ready for every Classic (I489), judged on the goals raised for it (I509). */
export const ROAD_RULES = { ...NEW_GAME, decemberRules: 'feud-v2' } as const;
const NEW_ROAD = roadGoals(ROAD_RULES);
const TOUR = barsOf(THREE_SATURDAYS, NEW_GAME);
const BIDS_BARS = barsOf(TV_BIDS, NEW_GAME);
const count = (n: number) => n === 3 ? 'three' : n === 6 ? 'six' : String(n);
const saturday = (week: number) => nightLabel(week, 'Sat');

export const ROAD: ScenarioDef = {
  id: ROAD_TO_DECEMBER.id, title: ROAD_TO_DECEMBER.title, badge: 'Beta scenario', era: 'The 1950s', span: 'October to December, year one',
  premise: 'The Lamplight Classic is in December. You need a feud that can fill the hall.',
  startLabel: `Start ${ROAD_TO_DECEMBER.title}`,
  requirement: 'All three.',
  victory: [
    `${NEW_ROAD.house} ${saturday(ROAD_TO_DECEMBER.endWeek)}`,
    NEW_ROAD.payoff,
    'Finish with more cash than you started with.',
  ],
  goals: 'verdict',
  firstWeek: ROAD_TO_DECEMBER.startWeek,
  lastWeek: ROAD_TO_DECEMBER.endWeek, lastShow: 'Classic',
  guide: true,
  style: HARBOR_STYLE,
  start: (seed, c, _saved, opts) => startRoadToDecember(runIdentity(seed, c), c, { ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.opening !== undefined ? { opening: opts.opening } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}), ...(opts?.decemberRules ? { decemberRules: opts.decemberRules } : {}) }),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeRoadToDecember,
};

/**
 * The First Champion (D168, docs/CHAMPION-PLAN.md): Road to December's territory in April, before it has ever had a
 * champion. Over three big Saturdays the player announces the belt, crowns its first champion and books the first
 * defense; the verdict asks whether the crowd paid to see it.
 */
export const FIRST: ScenarioDef = {
  id: FIRST_CHAMPION.id, title: FIRST_CHAMPION.title, badge: 'Beta scenario', era: 'The 1950s', span: 'April to June, year one',
  premise: 'Port Quinlan’s never had a champion. Crown one in May. The first defense is in June.',
  startLabel: `Start ${FIRST_CHAMPION.title}`,
  requirement: 'All three.',
  schedule: championSchedule({ now: FIRST_CHAMPION.startWeek }),
  victory: [
    'Crown the first champion.',
    `Book a June title defense worth at least ${barsOf(FIRST_CHAMPION, NEW_GAME).defenseStars} official stars. A June title change counts.`,
    'Finish above opening cash.',
  ],
  goals: 'verdict',
  firstWeek: FIRST_CHAMPION.startWeek,
  lastWeek: FIRST_CHAMPION.endWeek, lastShow: 'June show',
  guide: true,
  style: HARBOR_STYLE,
  start: (seed, c, _saved, opts) => startFirstChampion(runIdentity(seed, c), c, { ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}) }),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeFirstChampion,
};

/** Wrestling on Channel 6 (D166, D172): a television pilot on Port Quinlan's circuit, January to September. */
export const CHANNEL6: ScenarioDef = {
  id: CHANNEL_SIX.id, title: CHANNEL_SIX.title, badge: 'Beta scenario', era: 'The 1950s', span: 'January to September, year one',
  premise: 'Channel 6 wants half an hour every week, and you pick what goes on it. Give away too much and September’s gate could suffer.',
  startLabel: `Start ${CHANNEL_SIX.title}`,
  requirement: 'All three.',
  victory: [
    `Earn renewal with a ${RENEW_BAR.toFixed(2)} average over the last ${count(JUDGED_EPISODES)} broadcasts, Weeks ${CHANNEL_SIX.decideWeek - JUDGED_EPISODES + 1}–${CHANNEL_SIX.decideWeek} (${broadcastDate(CHANNEL_SIX.decideWeek - JUDGED_EPISODES + 1)} to ${broadcastDate(CHANNEL_SIX.decideWeek)}).`,
    `Gross at least ${money(barsOf(CHANNEL_SIX, NEW_GAME).houseGate)} at the Week ${CHANNEL_SIX.endWeek} show (${saturday(CHANNEL_SIX.endWeek)}).`,
    'Finish above opening cash.',
  ],
  goals: 'verdict',
  firstWeek: CHANNEL_SIX.startWeek,
  lastWeek: CHANNEL_SIX.endWeek, lastShow: 'September show',
  guide: true,
  style: HARBOR_STYLE,
  start: (seed, c, _saved, opts) => startChannelSix(runIdentity(seed, c), c, { ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.presence ? { presence: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}), ...(opts?.tvRules ? { tvRules: opts.tvRules } : {}) }),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeChannelSix,
};

/**
 * The Vacant Belt (D177, the style plan's step 5b): Port Quinlan in spring, its champion gone to another office and the
 * belt vacant after three Saturdays at falling prices. Two Saturdays to crown a champion the crowd will pay to see: a
 * reliable veteran, or a prospect worth building. The booking philosophy is the player's, Port Quinlan's own to start.
 */
export const VACANT: ScenarioDef = {
  id: VACANT_BELT.id, title: VACANT_BELT.title, badge: 'Beta scenario', era: 'The 1950s', span: 'April and May, year one',
  premise: 'Your champion left for another promotion. You’ve been cutting ticket prices to fill the hall. Who can bring the gate back up?',
  startLabel: `Start ${VACANT_BELT.title}`,
  requirement: 'All three.',
  victory: [
    `Have a champion by the end of the Week ${VACANT_BELT.endWeek} show (${saturday(VACANT_BELT.endWeek)}).`,
    `Take at least ${money(VACANT_BELT.houseGate)} at that gate.`,
    `Finish the show with a champion at ${VACANT_BELT.starPower} Drawing Power or higher.`,
  ],
  goals: 'verdict',
  firstWeek: VACANT_BELT.startWeek,
  lastWeek: VACANT_BELT.endWeek, lastShow: 'May show',
  guide: true,
  defaultStyle: HARBOR_STYLE,
  start: (seed, c, _saved, opts) => startVacantBelt(runIdentity(seed, c), c, { ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}) }),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeVacantBelt,
};

/**
 * Three Saturdays (D192, docs/THREE-SATURDAYS-PLAN.md): Port Quinlan in early summer, and a national star's manager
 * offering three Saturdays in a row for a guarantee and a share of the gate. Decide what the territory has when he
 * leaves: money, a local star, or a second Saturday town. Judged on the Saturday after his last date.
 */
export const SATURDAYS: ScenarioDef = {
  id: THREE_SATURDAYS.id, title: THREE_SATURDAYS.title, badge: 'Beta scenario', era: 'The 1950s', span: 'June and July, year one',
  premise: 'A national star has three Saturdays free. Who’ll draw a crowd on the fourth?',
  startLabel: `Start ${THREE_SATURDAYS.title}`,
  requirement: `Any one in Week ${THREE_SATURDAYS.endWeek} · ${saturday(THREE_SATURDAYS.endWeek)}`,
  victory: [
    `After the visitor’s cut, beat ${count(THREE_SATURDAYS.dates.length)} full Port Quinlan houses at the original price by at least ${money(TOUR.money)}.`,
    `Or have a local who faced the visitor gain at least ${TOUR.starGain} Drawing Power since takeover and headline the return before ${TOUR.starHouse.toLocaleString('en-US')} or more.`,
    `Or run one of the visitor’s dates in Millbrook and draw at least ${TOUR.townHouse.toLocaleString('en-US')} there on the return.`,
  ],
  goals: 'verdict',
  firstWeek: THREE_SATURDAYS.startWeek,
  lastWeek: THREE_SATURDAYS.endWeek, lastShow: 'July show',
  guide: false,
  defaultStyle: HARBOR_STYLE,
  start: (seed, c, _saved, opts) => startThreeSaturdays(runIdentity(seed, c), c, { ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.settledMemory ? { settledMemory: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}) }),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeThreeSaturdays,
};

/**
 * The Television Bids (D197, docs/TV-BIDS-PLAN.md): Channel 6 renewed, and two networks write in October for the
 * telecast. Take the challenger's early hour, the network's late half-hour (one counter on one of them first, if the
 * office likes), or stay local. Judged at the December Classic: money, a face across the towns, or a new market, each
 * with the Classic's home gate held.
 */
export const BIDS: ScenarioDef = {
  id: TV_BIDS.id, title: TV_BIDS.title, badge: 'Beta scenario', era: 'The 1950s', span: 'October to December, year one',
  premise: 'Keystone offers a full hour on three stations. Meridian offers half an hour on twelve. Or you can stick with Channel 6.',
  startLabel: `Start ${TV_BIDS.title}`,
  requirement: `Required in Week ${TV_BIDS.endWeek} · ${saturday(TV_BIDS.endWeek)}`,
  requiredGate: 'Match or beat the gate from a full house at the price when the letters came.',
  victory: [
    `Net at least ${money(TV_BIDS.classicMoney.net)} including the net from guaranteed future weeks and gross ${money(TV_BIDS.classicMoney.extra)} above the required gate at the Classic.`,
    `Get one wrestler to ${Math.round(BIDS_BARS.faceRecognition * 100)}% recognition in ${count(BIDS_BARS.faceTowns)} other towns.`,
    `Draw at least ${BIDS_BARS.marketHouse.toLocaleString('en-US')} on a Saturday in ${MARKET_TOWN.name}.`,
  ],
  goals: 'verdict',
  firstWeek: TV_BIDS.startWeek,
  lastWeek: TV_BIDS.endWeek, lastShow: 'Classic',
  guide: false,
  style: HARBOR_STYLE,
  start: (seed, c, _saved, opts) => startTelevisionBids(runIdentity(seed, c), c, { legacyMoney: !!_saved && _saved.moneyGate === undefined, ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.presence ? { presence: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}) }),
  horizon: (scenario) => scenario.endWeek,
  over: (scenario, world) => world.status === 'folded' || world.week >= scenario.endWeek,
  judge: judgeTelevisionBids,
};

/**
 * The scenarios New Game offers (D120), in order. One today; the screen lays out a list, so the sandbox (D135) slots in
 * without a redesign. A save names its scenario by `id`; only these load.
 */
/** The sandbox run's last possible week: a hundred years, so the scenario never ends by date. */
const SANDBOX_HORIZON = 5200;

/**
 * The draft start a sandbox and a promotion share: the same pool, picks and rules, differing only in the career record
 * (Promotion Mode: no vacant title at the opening, features from the wins record). `career` absent is the sandbox,
 * byte-for-byte what it was.
 */
function draftStart(def: ScenarioDef, seed: number, c: Constants, saved: { drafted?: Drafted } | undefined, opts: StartOptions | undefined, career?: CareerOpening): { world: World; scenario: ScenarioState; drafted: Drafted } {
  const d = saved?.drafted;
  const pool = savedPool(seed, c, d);
  const why = saved ? savedDraftProblem(seed, c, d) : null;
  if (why) throw new Error(`${why}, so the run can't be rebuilt`);
  const picks = d ? [...d.picks] : officeDraft(pool, 'booker', draftContracts(pool, c, opts?.economy, career?.openingPay));
  // A new run opens with a vacant championship (D138); a rebuild follows its own record. A career opens without one.
  const title = career ? false : d ? d.title === true : true;
  const drafted = createDraftWorld(pool, picks, c, { title, ...(opts?.starPowerRules ? { starPowerRules: opts.starPowerRules } : {}), ...(opts?.repeatRules ? { repeatRules: opts.repeatRules } : {}), ...(opts?.nightRules ? { nightRules: opts.nightRules } : {}), ...(opts?.townRules ? { townRules: opts.townRules } : {}), ...(opts?.tvRules ? { tvRules: opts.tvRules } : {}), ...(career ? { career } : {}), ...(opts?.economy ? { economy: opts.economy } : {}), ...(opts?.style ? { style: opts.style } : {}), ...(opts?.premises ? { premises: opts.premises } : {}), ...(opts?.townMemory ? { townMemory: true } : {}), ...(opts?.styleFit ? { styleFit: true } : {}), ...(opts?.settledMemory ? { settledMemory: true } : {}), ...(opts?.moves ? { moves: true } : {}), ...(opts?.halls ? { halls: opts.halls } : {}), ...(opts?.admission ? { admission: true } : {}), ...(opts?.finishes ? { finishes: true } : {}), ...(opts?.feuds ? { feuds: true } : {}), ...(opts?.promos ? { promos: true } : {}), ...(opts?.promoEnds ? { promoEnds: true } : {}), ...(opts?.presence ? { presence: true } : {}) });
  const world = opts?.tvOffers ? withTvMarket(drafted) : drafted;
  return {
    world, scenario: { id: def.id, seed, startWeek: 1, endWeek: career ? CAREER_LAST_TURN : SANDBOX_HORIZON, startCash: world.promotion!.cash },
    drafted: { picks, poolVersion: pool.version, fingerprint: pool.fingerprint, ...(d?.mine ? { mine: true as const } : {}), ...(title ? { title: true as const } : {}), ...(career ? { careerRecord: career } : {}) },
  };
}

/**
 * Sandbox · a year from scratch (D135). A fresh territory in January with a roster the booker drafts from a pool of
 * veterans (S3: Booker's picks; S4 lets the player draft), every feud started from scratch, and a year-end review
 * each December against the year before. No win or loss: folding ends the run.
 */
export const SANDBOX: ScenarioDef = {
  id: 'sandbox-year', title: 'A year from scratch', badge: 'Sandbox', era: 'The 1950s', span: 'January 1952 onward',
  premise: 'Pick your roster or take Stan’s picks. The belt is vacant.',
  startLabel: 'Go to the draft',
  victory: ['Each December, compare your year with the last. The run ends if the promotion folds.'],
  goals: 'scorecard',
  firstWeek: 1,
  guide: true,
  drafts: true,
  rebuildProblem: (seed, c, saved) => savedDraftProblem(seed, c, saved.drafted),
  start: (seed, c, saved, opts) => draftStart(SANDBOX, seed, c, saved, opts),
  horizon: (_scenario, now) => yearEnd(now),
  over: (_scenario, world) => world.status === 'folded' || !world.promotion,
  judge: (_scenario, world) => {
    const year = yearOf(Math.max(1, world.week));
    return { finished: true, won: false, goals: [{ id: 'cash', label: 'Stay in business', met: false, detail: `the promotion folded in week ${calendarWeek(Math.max(1, world.week)).weekOfYear} of ${yearName(year)}` }] };
  },
};

/**
 * Release 1's opening record, written out (Promotion Mode, D236): what a promotion begun in release 1 was born with. A save
 * from this release's earlier builds kept only its earned features, and reads as this, whatever a later release opens with.
 */
export function releaseOneOpening(earned: readonly CareerFeature[]): CareerOpening {
  const features = Object.freeze([...new Set<CareerFeature>([...earned, 'touring', 'flagshipPlanning', 'localTV'])].sort());
  const window = Object.freeze({ story: 'first-champion' as const, feature: 'championships' as const, introduction: 2,
    beats: Object.freeze([{ key: 'announce' as const, week: 4 }, { key: 'crown' as const, week: 8 }, { key: 'defend' as const, week: 12 }]) });
  return Object.freeze({ mode: 'promotion-1952-v1' as const, features, lastTurn: 416 as const, window });
}
/** The career record a saved draft carries: its own, else a bare earned list read as release 1's, else none. */
export const savedCareer = (d: Drafted | undefined): CareerOpening | undefined => d?.careerRecord ?? (d?.career ? releaseOneOpening(d.career) : undefined);

/**
 * Promotion Mode (release 1): the full game, eight seasons from Tuesday, January 1, 1952 to January 1, 1960. The same
 * draft as the sandbox, but the championship is not there to start: a promotion earns the right to titles by winning
 * The First Champion standalone, and the record of it lives outside every save.
 */
export const PROMOTION: ScenarioDef = {
  id: 'promotion-1952', title: 'Promotion Mode', badge: 'Career', era: 'The 1950s', span: 'January 1, 1952 to January 1, 1960 · 416 weeks',
  premise: 'Pick your roster or take Stan’s picks. Build the territory over eight seasons.',
  startLabel: 'Go to the draft',
  victory: ['Each December, compare your year with the last. The run ends on January 1, 1960, or earlier if the promotion folds.'],
  goals: 'scorecard',
  firstWeek: 1,
  lastWeek: CAREER_LAST_TURN,
  guide: true,
  drafts: true,
  rebuildProblem: (seed, c, saved) => savedDraftProblem(seed, c, saved.drafted),
  start: (seed, c, saved, opts) => draftStart(PROMOTION, seed, c, saved, opts, savedCareer(saved?.drafted)
    ?? careerOpening(opts?.career ?? [], saved ? null : 'trade-v1', saved ? null : 'living-v1')),
  horizon: (_scenario, now) => Math.min(yearEnd(now), CAREER_LAST_TURN),
  over: (_scenario, world) => world.status === 'folded' || !world.promotion || world.week >= CAREER_LAST_TURN,
  judge: (scenario, world, events) => (world.status === 'folded' || !world.promotion ? SANDBOX.judge(scenario, world, events) : { finished: true, won: false, goals: [] }),
};

/**
 * The pool a saved draft is rebuilt from: its own recipe, not the latest (D143). A mixed run (3) rebuilds its own pool, a
 * run with specialists (4) its own; versions 1 and 2 both draft from recipe 2's pool, a version 1 draft checked by its
 * candidates-only print. Kept per territory and recipe, so the Load Game list can check every save cheaply.
 */
const poolCache = new Map<string, DraftPool>();
function savedPool(seed: number, c: Constants, d: Drafted | undefined): DraftPool {
  const recipe = !d ? DRAFT_POOL_VERSION : d.poolVersion === 1 ? 2 : isDraftRecipe(d.poolVersion) ? d.poolVersion : DRAFT_POOL_VERSION;
  const key = `${seed}|${recipe}|${constantsHash(c)}`;
  const hit = poolCache.get(key);
  if (hit) return hit;
  const pool = generateDraftPool(runIdentity(seed, c), c, { recipe });
  if (poolCache.size > 24) poolCache.clear();
  poolCache.set(key, pool);
  return pool;
}
/**
 * Pre-5 draft records have no separate list of names or ranks. Only translate a different old print
 * if we observed it for this exact canonical pool. Q18 recorded four readings of the same draft.
 * A seed or a list of legal picks alone would also admit a changed wrestler.
 */
const earlierPrints = new Map<string, readonly string[]>([
  ['5-2baf2da0bd911c18', ['253d83b0a00d00fd', '2094256a0b7ca39e', '86a2e6defe9775ad', 'f2242c532376e69f']],
]);

export const MISSING_DRAFT = "its draft isn't recorded, so the roster it started with can't be known";

/** Both the save row and replay ask here before offering a rebuild (I218, I430). */
export function savedDraftProblem(seed: number, c: Constants, d: Drafted | undefined): string | null {
  if (!d) return MISSING_DRAFT;
  const pool = savedPool(seed, c, d);
  const different = 'this version drafts from a different pool of wrestlers';
  if (d.poolVersion !== 1 && !isDraftRecipe(d.poolVersion)) return different;
  if (!Array.isArray(d.picks) || d.picks.length < DRAFT.MIN || new Set(d.picks).size !== d.picks.length ||
      !d.picks.every(id => pool.candidates.some(x => x.id === id))) return 'its draft picks no longer fit this pool of wrestlers';
  // The save's rules are checked before replay. createDraftWorld prices the picks on that economy.
  if (d.poolVersion === pool.version && d.fingerprint === pool.fingerprint) return null;
  if (d.poolVersion === 4 && earlierPrints.get(pool.fingerprint)?.includes(d.fingerprint)) return null;
  return draftFingerprint(pool, d.poolVersion, 'legacy') === d.fingerprint ? null : different;
}

/** Only a fresh Promotion Mode draft uses direct points and salary talks (D253). Earlier drafts without stored rules used version 1. */
export function openingEconomy(scenarioId: string, legacy: boolean, oldDraft = false): Economy | null {
  return legacy ? null : scenarioId === PROMOTION.id && !oldDraft ? { version: 2, talks: 1 } : { version: 1 };
}

/** The weekly guarantees on a personal-deal draft, in cents. */
const openingPayCache = new WeakMap<DraftPool, Map<number, Readonly<Record<string, number>>>>();
export function draftOpeningPay(pool: DraftPool, _c: Constants, economy: Economy): Readonly<Record<string, number>> {
  const cache = openingPayCache.get(pool) ?? new Map<number, Readonly<Record<string, number>>>();
  const hit = cache.get(economy.version);
  if (hit) return hit;
  const pay = Object.freeze(Object.fromEntries(Object.entries(draftTerms(pool, economy)).map(([id, deal]) => [id, deal.guarantee])));
  cache.set(economy.version, pay);
  openingPayCache.set(pool, cache);
  return pay;
}

export const SCENARIOS: readonly ScenarioDef[] = [PROMOTION, ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS, SANDBOX];
/** The Storylines menu lists every scenario but the sandbox, which stays registered so its saves load. */
export const menuListed = (d: ScenarioDef): boolean => d !== SANDBOX;
export const scenarioDef = (id: string | undefined): ScenarioDef | undefined => SCENARIOS.find((x) => x.id === id);
export const scenarioIds = (): string[] => SCENARIOS.map((x) => x.id);

/** The first tentpole week (the Classic) at or after absolute week `from`. */
export function nextTentpole(from: number): number {
  let wk = Math.max(1, from);
  while (!calendarWeek(wk).isTentpole) wk++;
  return wk;
}
/** The last week (week 52) of the year absolute week `week` falls in. */
export function yearEnd(week: number): number {
  const c = calendarWeek(Math.max(1, week));
  return week + (WEEKS_PER_YEAR - c.weekOfYear);
}
/** The year (1, 2, …) absolute week `week` falls in. */
export const yearOf = (week: number): number => calendarWeek(Math.max(1, week)).year;

/**
 * The draft's injury cover by division (D143): legal pairs, the show's most bouts, and what one absence leaves, as
 * "10 men and 4 women can form 7 legal pairs. This show uses up to 6. With one woman unavailable, you can still book
 * one women's bout."
 */
export function coverLine(divisions: readonly ('men' | 'women')[], maxBouts: number): string {
  const x = draftCover(divisions, maxBouts);
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const word = (k: number, one: string, many: string) => `${numberWord(k)} ${k === 1 ? one : many}`;
  const out = [`${n(x.men, 'man', 'men')} and ${n(x.women, 'woman', 'women')} can form ${n(x.pairs, 'legal pair', 'legal pairs')}. This show uses up to ${x.showBouts}.`];
  if (x.women > 0) out.push(x.womenBoutsOneOut > 0
    ? `With one woman unavailable, you can still book ${word(x.womenBoutsOneOut, 'women\'s bout', 'women\'s bouts')}.`
    : 'With one woman unavailable, the women can\'t book a bout.');
  return out.join(' ');
}
const numberWord = (k: number): string => (k >= 0 && k <= 10 ? ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][k]! : String(k));
/**
 * The draft's warning below four women (D142, D143), from the same cover as `coverLine` (Codex R15): what one absence
 * leaves, and whether there's a spare for a second. Null at four or more.
 */
export function womenWarning(divisions: readonly ('men' | 'women')[], maxBouts: number): string | null {
  const x = draftCover(divisions, maxBouts);
  if (x.women >= 4) return null;
  if (x.women < 2) return `${x.women === 0 ? 'No women' : 'One woman'}: the women's division can't book a bout. Four are recommended, so one can be out and a women's bout still goes on.`;
  return x.womenBoutsOneOut > 0
    ? `Only ${x.women} women: with one out you can still book ${numberWord(x.womenBoutsOneOut)} women's bout, but there's no one to spare for a second absence. Four are recommended.`
    : `Only ${x.women} women: with one out, the women's division can't book a bout. Four are recommended.`;
}
