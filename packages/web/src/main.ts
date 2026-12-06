/**
 * Payoff: the playable owner prototype (D102, D113, D114). One week per turn: the owner's decisions, the booker's proposed
 * cards to approve or edit, refusals and broken finishes, then the week's shows. The engine runs in the page; the player
 * sees what an owner would: his own books, the office's estimates, the inbox, attributed advice, and a ringside critic.
 */
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DRAFT, DRAFT_POOL_VERSION, ageAt, traitValue, divisionOf, type Division, type Pronouns, heightText, isDraftRecipe, type DraftRecipe, pronounsOf, RING_STYLE_WORDS, styleLine, wrestlerProfile, type ProfileRole, type RingStyle, type WrestlerProfile, draftProblem, draftSpend, generateDraftPool, officeDraft, type DraftPool, type DraftTier,
  ENGINE_VERSION, FIRST_CHAMPION, VACANT_BELT, THREE_SATURDAYS, visitorDates, belowLine, firstChampionCommission, promotionProfile, ROAD_TO_DECEMBER, RULESET_VERSION, barsOf, houseWords, bookerRecoveryAdvice, bookerRefusalAdvice, bookerTrustLabel, bufferWeeks,
  calendarWeek as monthlyWeek, calendarOf, checkRecoveryPlan, isEventBudgetWeek, townFinishCost, weekNights, isValidPrice, letterBand, occasionLift, positionLabel,
  cardMinutes, boutDrawEstimate, defaultAllocation, fHype, scriptedHeatPath, isMaskedRingName, showMinutes, stepWeek, weeksToTentpole, MATCH_MINUTES_MAX, MATCH_MINUTES_MIN, SQUEEZE_MINUTES, applyFix as applyCardFix, boutForecast, bookerViewOf, canTurn, likelyHeadliners, heatPath, starPowerTransfer, eventAdjustRates, eventWeeks, bookingWarnings, boutsToMatches, priceForecast, drawFactor, buildProblem, cardSizes, completeCard, feudGrade, feudOptions, freshness, heatForecast, keptSegments, promoCount, ringMinutes, suggestBout, boutIdeas,
  type BookingWarning, type BoutForecast, type FeudOption, type HeatPathWeek, type HeatForecast,
  type AssistCard, type BookerView, type SegmentBooking, type BoutPlan, type Card, type CardFix, type Cents, type Decision, type FinishType, type MatchBooking, type PositionLabel, type OwnerDecisions, type OwnerRosterEntry, type OwnerView, type RecoveryPlan,
  type RefusalResponse, type StepResult, type TickResult, type WeekAnswers, type WeekCards, type World, type WrestlerState,
  presenceRead, type PresenceRead, styleChoiceOf, type StyleChoice, PREMISE_TITLE, PREMISE_KINDS as PREMISE_KINDS_PAGE, premiseOf, type PremiseChoice, type PremiseKind, type ProgramPremise,
  ATTRACTION_APPEAL, attractionDatesLeft, attractionOpen, lossAgreedFor, legalPairCount, ROAD_OPENINGS, type Attraction,
  CHANNEL_SIX, AFTERGLOW, AUDIENCE, BUILD, JUDGED_EPISODES, OFFER, RENEW_BAR, SEASON_WEEKS, SPEND, SPEND_DIRTY, freezeTv, homeTown as stationHome, onAir, renewalCount, seasonEpisodes, stationScore, tvActive, type BroadcastPick, type Episode, type RenewalCount, type Television,
  DEFAULT_HOOKS, ECONOMY_VERSIONS, PAYOFF_RESOLVES, PAYROLL, RAISE_CLEAR_WEEKS, counterEstimate, counterPoints, counterProblem, offerablePoints, recoveryKey, refusalKey, renewalKey, type Economy, type Mood, type RenewalAnswer, type SimHooks,
} from '@payoff/engine';
import { paperLead, paperName, RENDERED_CLAIMS, renderItem } from '@payoff/media';
import { FIT_WORD, deskCards, premiseOpened, fitWhy, markWords, openingWords, optionMark, premiseFor, premiseGuide, premiseReads, premiseTagline } from './premise';
import { boutRepeat, planRepeats, repeatAdvice, type TownRepeat } from './towns';
import { fitLine, fitOf, fitWords } from './fit';
import { coverLine, draftOpeningPay, womenWarning } from './scenarios';
import { KEEP_WORDS, amountWords, checkFor, latestCheck, recordPay, type PayCheck, type PayNight } from './paper';
import { compareDraws, drawsBestIn, exposureWords, knownWord, readMid, readsFor, townDraws, townSeries, type TownDraw, type TownSeries } from './presence';
import { slipStory } from './belt';
import { callWords, bookerCall, fallLine, finishIn, masterLine, masterPitch, moveGrade, moveKindWords, moveName, moveOf, moveRecord, moveTownsLine, otherChoice, programMoveLine, townRead, type MoveChoice } from './moves';
import { answerFor, counterOpen, courierAfterLine, courierVisitorLine, facedHim, feeFor, settlementRows, lossOpen, managerTerms, movableSaturdays, refusalWords, starsText, termsText, visitorAskOf, visitorDraftOf, type VisitorDraft } from './saturdays';
import { ideaReason, jobTitle, pitchTitle, reasonAdds, type IdeaLevel } from './ideas';
import { directory, FINISH_TEXT, nameIn, ownsMail, townIn, weekLabel, weekReport, type WeekForecast, type WeekReport, type WeekTv } from './report';
import type { Weekday } from '@payoff/engine';
import { FEUD_ROUTES, pickRoute, routeBeats, routeLead, type FeudRoute, type RoutePick, type RouteWeek } from '@payoff/engine';
import { civilYear, dateFull, dateLong, dateShort, dayName, fromIsoDay, isoDay, morningAfter, nightDate, nightLabel, saturdayOf, weekSpan, yearName } from './civil';
import { FEATURE_ORDER, FEATURE_WORDS, ROSTER_ORDER, ROSTER_WORDS, crowdField, crowdHeard, crowdLine, crowdSay, posterSlogan, styleDrawText, styleLabel, styleSentence, tasteOf, type StyleWords } from './styles';
import { cardFrontSvg, championCard, guestCard, masterCard, nextCard, openingSeries, seriesInk, sponsorLine, CARD_CREAM, type CardNight, type CardSubject, type PictureCard } from './cards';
import { admission, billChanges, billFromReport, billOf, type BillBout, type BillChange, type BillSource, type ShowBill, venueOf } from './bill';
import { checkBuild, checkSave, validTurn, COMPATIBLE_ENGINES, draftValueOk, draftedOf, droppedNotice, saveInfo, saveText, type Draft, type Difficulty, type GuideStep, type Dropped, type Save, type SaveInfo, type WeekLog } from './save';
import { closeYear, closesYear, compactReports, recordWeek, reviewDue, type YearFacts, type YearImproved, type YearReview } from './year';
import { estimatedHeadline, potentialOf, potentialSortKey, potentialText, type Level, type Potential } from './potential';
import { bookingBelt, canBeTitleBout, carriesTitle, keepTitleLegal, legacyDqLine, setTitleBout, titleOf, withTitleMatch } from './title';
import { buildingOf, companyOf } from './places';
import { bestMatches, biggestCrowds, newRecords, peakStars, premiseFeuds, recordSeasons, runWeek, sampleStars, seasonOfWeek, startRun, validRunRecord, type RunRecord } from './records';
import { ROAD, SCENARIOS, nextTentpole, runIdentity, scenarioDef, scenarioIds, yearEnd, type Drafted, type ScenarioDef } from './scenarios';
import { activePlans, applyEdits, unavailableConflict, pairKey, planConflicts, planText, scriptActive, scriptBeats, scriptConflicts, settlePlans, settleScripts, validPlans, withScriptConflicts, validScripts, type FeudScript, type Plan, type PlanConflict, type PlanContext, type PlanKind, type ScriptBeat } from './plans';
import { autosaveKey, backUp, BACKUPS, clearAuto, clearTest, deleteSlot, exportSave, listSlots, newSlotId, readAuto, readSlot, readTest, safeFileName, useAutosave, writeAuto, writeSlot, type SlotMeta } from './slots';
import { POSITIONS, positionFor, type Position } from './positions';
import { pinnedPath, type Assignment } from './assignments';
import { arenaInsideSvg, buildingSvg, championPhotoSvg, wallPlaceSvg, marqueeSwapSvg, type MarqueeSide, roadSceneSvg, classicPosterSvg, classicSkylineSvg, clippingPhotoSvg, courierPhotoSvg, harborVenueSvg, inkPortraitSvg, marqueeName, type PosterInfo, iconSvg, mapSvg, portraitSvg, smallHallSvg, titleArtSvg, venueState, venueSvg, type PortraitOptions } from './art';

const C = loadPinnedConstants();
/**
 * The mixed setup (D143, draft recipe 3) is for development and review in build 2's first cycle: a sandbox draft uses
 * it only when the page is opened with `?mixed` or the browser holds `payoff-dev = mixed`. It opens to ordinary play
 * once cycle 2 enforces legal pairings and substitutions.
 */
const MIXED_DEV = (() => {
  try { return new URLSearchParams(location.search).has('mixed') || localStorage.getItem('payoff-dev') === 'mixed'; } catch { return false; }
})();
/**
 * Personal deals (D156, D157) are the game's pay rules (D175): every new game starts under economy 1. The legacy flat
 * retainer stays for development and testing only: a new game starts under it when the page is opened with `?legacy`
 * or the browser holds `payoff-dev = legacy`. (`?pay`, the old way in, is now the default and changes nothing.)
 */
const LEGACY_DEV = (() => {
  try { return new URLSearchParams(location.search).has('legacy') || localStorage.getItem('payoff-dev') === 'legacy'; } catch { return false; }
})();
/**
 * The style rules (D158, docs/STYLE-PLAN.md) are the game's rules since the style plan's acceptance test (step 5): every
 * new game starts under them: Harbor City's scenarios Feud-first, the sandbox's New Game offering the two choices, the
 * circuit's crowds. `?legacy` (or `payoff-dev = legacy`) starts a new game under the old rules, pay and style alike, for
 * development and testing. (`?style`, the old way in, is now the default and changes nothing.) A run keeps its own
 * rules either way (a Replay, a redraft or a rebuild inherits them).
 */
const STYLE_ON = !LEGACY_DEV;
/**
 * Road's opening for a new run, for development and review (D164): `?opening=N` or `payoff-opening = N` starts a new
 * Road run on an earlier opening (the browser checks built on opening 2's territories use it). Otherwise a new run opens
 * on ROAD_OPENING. A run keeps its own opening either way.
 */
const OPENING_DEV = (() => {
  try {
    const v = Number(new URLSearchParams(location.search).get('opening') ?? localStorage.getItem('payoff-opening'));
    return ROAD_OPENINGS.includes(v) ? v : null;
  } catch { return null; }
})();
const CONSTANTS_HASH = constantsHash(C);
/** The copyright holder, as in LICENSE (I146). */
const COPYRIGHT = 'Joshua Smith';
/** Where playtest feedback goes (I148): the game's own address, never a personal one. */
const FEEDBACK_EMAIL = 'payoffwrestling@gmail.com';
/** A mail link to the feedback address, with a subject that says where it came from. */
const feedbackLink = (id: string, subject: string, text = FEEDBACK_EMAIL) => h('a', { id, href: `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}` }, text);
/** The named starting challenge (Codex review): a territory the office alone can't quite win. */
const CHALLENGE_TERRITORY = 2;
const LAST_KEY = 'payoff-last-territory';
/** The territory last set up, for the start screen's quick button (a convenience; nothing depends on it). */
const lastTerritory = (): number | null => { try { const n = Number(localStorage.getItem(LAST_KEY)); return Number.isInteger(n) && n > 0 ? n : null; } catch { return null; } };
const scenarioTitle = (id: string | undefined) => scenarioDef(id)?.title;
/** This run's scenario (D135 S1). */
const runDef = (): ScenarioDef => scenarioDef(game?.scenario.id) ?? ROAD;
/** The run's booking philosophy under the style rules (D158), or null on the legacy booker. */
const runStyle = (): StyleChoice | null => styleChoiceOf(game?.world);
/**
 * The Classic this run is building to (D135 S1): the next tentpole from the week to play, or, once the run is over, the
 * one it ended at. From the calendar, never from the scenario's end, so a run of more than one year reads the same.
 */
function classicWeek(): number {
  const g = game!;
  return nextTentpole(g.verdict ? Math.max(1, g.world.week) : g.world.week + 1);
}
/** The last week this run can be played to from now (Play ahead, pins): the scenario's end, or the year's end. */
const horizon = (): number => runDef().horizon(game!.scenario, game!.world.week + 1);
/**
 * A week on this run's calendar (D192): the monthly calendar with the Saturdays its scenario added (Three Saturdays'
 * dates, and the towns the owner moved them to). Every other run has none, so it reads as the monthly calendar.
 */
const calendarWeek = (week: number) => calendarOf(game?.world ?? {}, week);
/** A run judged by a yearly scorecard, not a verdict: the sandbox (D135). */
const scorecard = (): boolean => runDef().goals === 'scorecard';
/** The First Champion (D168): a run that announces, crowns and defends its promotion's first belt. */
const champRun = (): boolean => game?.scenario.id === FIRST_CHAMPION.id;
/** The office's proposed commission this week (D168): the First Champion's announcement, at the April Saturday, while there's no belt. */
const commissionDue = (world: World): boolean => champRun() && !world.promotion?.title && world.week + 1 === FIRST_CHAMPION.announceWeek;
/** Wrestling on Channel 6 (D166, D172): a run with a television pilot. */
const tvRun = (): boolean => game?.scenario.id === CHANNEL_SIX.id;
/** The sandbox's station (D174): a run started with one hears from it when the home town draws. */
const tvMarketRun = (): boolean => !!game?.world.tvMarket;
/** The sandbox station's offer, waiting on next week's Office for an answer (D174). */
const tvOfferDue = (world: World): boolean => !!world.tvMarket && world.tv?.status === 'offered' && world.tv.offered === world.week + 1;
/** The Vacant Belt (D177): a run that starts with the belt vacant, its champion gone to another office. */
const beltRun = (): boolean => game?.scenario.id === VACANT_BELT.id;
/** The Vacant Belt's next Saturday: April's, then May's. */
const beltNext = (week: number): { label: string; week: number } => (week <= VACANT_BELT.aprilWeek ? { label: 'To April\'s Saturday', week: VACANT_BELT.aprilWeek } : { label: 'To May\'s Saturday', week: VACANT_BELT.endWeek });
/** Three Saturdays (D192): a national star's three dates and the Saturday after he leaves. */
const satRun = (): boolean => game?.scenario.id === THREE_SATURDAYS.id;
/** Three Saturdays' next date: his first, second and last, then the Saturday after he leaves. */
const satNext = (week: number): { label: string; week: number } => {
  const [a, b, c] = THREE_SATURDAYS.dates as [number, number, number];
  return week <= a ? { label: 'To his first Saturday', week: a } : week <= b ? { label: 'To his second Saturday', week: b } : week <= c ? { label: 'To his last Saturday', week: c } : { label: 'To the Saturday after', week: THREE_SATURDAYS.endWeek };
};
/** Three Saturdays' visiting star (D192): his id and record while he's on the roster with his terms. */
/** The top of Three Saturdays' price menu: the harness's highest cash-in price (I270). */
const SAT_TOP_PRICE = 400;
const satVisitor = (): { id: string; a: Attraction } | null => {
  const g = game, id = g?.scenario.visitor, a = id ? g!.world.wrestlers[id]?.attraction : undefined;
  return satRun() && id && a?.deal && g!.world.promotion?.roster.includes(id) ? { id, a } : null;
};
/** The engine's word on him from the Office's draft, or null. */
const visitorAsk = (d?: VisitorDraft) => { const x = satVisitor(); return x ? visitorAskOf(x.id, d, x.a, game!.world.saturdays, game!.world.week + 1) : null; };
/** The Saturdays as they'll run (D192): the world's, with this week's Office moves already answered laid over them. */
const satSaturdays = () => (game?.world.saturdays ?? []).map((s) => { const t = game?.answers.owner?.visitor?.towns?.find((x) => x.week === s.week); return t ? { week: s.week, townIndex: t.townIndex } : s; });
/** A town by its index in the loop. */
const townAt = (i: number) => game?.world.towns[i]?.name ?? `town ${i + 1}`;
/** A short run that ends before the Classic and its December budget: the First Champion, Channel 6, the Vacant Belt and Three Saturdays. */
const noClassic = (): boolean => champRun() || tvRun() || beltRun() || satRun();
/** Channel 6's next date (D166): the offer, the first episode, the station's decision, then the September big show. */
const tvNext = (week: number): { label: string; week: number } => week < CHANNEL_SIX.offerWeek ? { label: 'To the station\'s offer', week: CHANNEL_SIX.offerWeek }
  : week < CHANNEL_SIX.pilotWeek ? { label: 'To the first episode', week: CHANNEL_SIX.pilotWeek }
  : week < CHANNEL_SIX.decideWeek ? { label: 'To the station\'s decision', week: CHANNEL_SIX.decideWeek }
  : { label: 'To the big show', week: CHANNEL_SIX.endWeek };
/** The year's review still to read, if one closed and the player hasn't continued past it (D135 S3). */
const dueReview = (): YearReview | null => (game ? reviewDue(game.reviews, game.lastReviewedYear) : null);
/**
 * Difficulty (D123, D128 H3): how much of the office's arithmetic the page shows. The simulation is the same at every
 * level; the choice is made at the start and kept for the run.
 */
interface DifficultyEntry { id: Difficulty; title: string; description: string }
const DIFFICULTIES: readonly DifficultyEntry[] = [
  { id: 'easy', title: 'Easy · open books', description: 'Every projection, with its likeliest value and the money behind it. Good for learning.' },
  { id: 'standard', title: 'Normal', description: 'Projections as ranges, only as sharp as your staff.' },
  { id: 'hard', title: 'Hard · gut feel', description: 'No projections: letter grades, the booker\'s word and the results. You judge the rest.' },
];
/** The New Game choices, kept for the session: Back and a failed takeover keep them (D120). */
const GUIDE_KEY = 'payoff-guide-done', BLOWOFF_KEY = 'payoff-seen-blowoff', RANGE_KEY = 'payoff-seen-range';
const flag = (k: string) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const setFlag = (k: string) => { try { localStorage.setItem(k, '1'); } catch { /* a convenience only */ } };
const setup: { scenarioId: string; seedText: string; difficulty: Difficulty; guide: boolean; /** Disclosures the player opened, kept through redraws (D154). */ open: Set<string>; /** The sandbox's booking philosophy under the style rules (D158). */ style: StyleChoice; /** The territory Random territory last picked, so the line can say so (D189). */ rolled?: string } = { scenarioId: ROAD.id, seedText: '', difficulty: 'standard', guide: !flag(GUIDE_KEY), open: new Set(), style: { featureStyle: 'balanced', rosterStyle: 'mixed' } };
/** This run's difficulty (D128 H3). */
const level = (): Difficulty => game?.difficulty ?? 'standard';
/** Hard: no projected numbers anywhere. */
const blind = () => level() === 'hard';
/** Easy shows the middle half of a forecast instead of its middle 80% (a normal approximation: z 0.674 against 1.282). */
const EASY_NARROW = 0.674 / 1.2816;
/** Why the last takeover failed, shown beside the territory field. */
let setupError = '';
/** Asking before a new run replaces a game in progress. */
let confirmReplace = false;
/** An element to focus after the next render (navigation between screens). */
let focusAfter: string | null = null;
/** Set when a matchup is picked: the render that follows scrolls the whole bout into view where it fits (the desk review). */
let boutIntoView = false;

// ---- state -------------------------------------------------------------------


let game: Save | null = null;
let step: StepResult | null = null;
let screen: 'title' | 'setup' | 'busy' | 'play' | 'end' | 'load' | 'draft' | 'owner' = 'title';
/** The week the autosave was last written at: a new week backs the old autosave up first (D132 K1). */
let savedWeek: number | null = null;
/** A message on the Load Game screen (an import, a rebuild that failed). */
let loadNotice = '';
/** The views across the top (D134 M1): this week's desk and result, the feuds, the roster, the inbox and the books. */
type View = 'week' | 'feuds' | 'roster' | 'inbox' | 'books';
const VIEWS: ReadonlyArray<readonly [View, string, string]> = [['week', 'This week', 'desk'], ['feuds', 'Feuds', 'feuds'], ['roster', 'Roster', 'roster'], ['inbox', 'Inbox', 'inbox'], ['books', 'Books', 'books']];
let view: View = 'week';
/** The card editor's open card and open bout (D119 item 6). */
let cardTab: 'loop' | 'big' = 'loop';
let openBout: string | null = null;
/**
 * A card being built bout by bout (D122): slots top-down (0 is the main event), the slot being booked, how the owner is
 * picking, and what the booker said when he couldn't complete it. Kept for the session, per card, for one week.
 */
/** A pairing in the Matchups table (D128 H6). */
interface MatchupRow { a: string; b: string; f: BoutForecast; minutes: number; prog: FeudOption | null; hf: HeatForecast | null; same: boolean }
/** How many pairings the Matchups table shows by projected stars (running feuds are always added). */
const MATCHUPS_SHOWN = 25;
interface Build { slots: Array<BoutPlan | null>; active: number; pick: 'feuds' | 'wrestlers'; problems: string[]; fixes: CardFix[]; /** Phone flow (D126 F6): the feud list folds away once a feud is tapped. */ listOpen?: boolean; /** After a lock, the next empty slot first asks: book it, or let the booker complete the card (D126 F1). */ choose?: boolean; /** What the owner typed for the active bout's length, kept on screen when it isn't a valid length. */ typed?: { slot: number; text: string }; /** The owner chose a size other than the booker's (Codex, I138): an edit even with nothing booked. */ resized?: boolean; /** A chosen step the owner reopened to change (D131 J2); otherwise chosen steps fold to a line. */ stepOpen?: 'winner' | 'finish'; /** Slots holding the booker's suggestion as he made it (D166 polish 2). */ suggested?: number[] }
let builds: { week: number; loop?: Build; big?: Build; /** The big Saturday's builder has been opened for this week (D126 F1). */ started?: boolean; /** Feuds (pair keys) the owner told the booker to keep going when he finishes a card (D131 J1). */ keep?: string[] } = { week: -1 };
type CardsDecision = Extract<Decision, { kind: 'cards' }>;
const SLOT_TITLES: Record<string, string> = { main: 'Main event', semi: 'Semi-main', third: 'Third bout', fourth: 'Fourth bout', fifth: 'Fifth bout', opener: 'Opener' };
const slotTitle = (index: number, size: number) => SLOT_TITLES[positionLabel(size - 1 - index, size)] ?? `Bout ${index + 1}`;
const baseCardOf = (d: CardsDecision, which: 'loop' | 'big') => (which === 'loop' ? d.proposal.loop : d.proposal.big!);
/** The premises opening on this week's cards (D178), by pair key, so the booker books those feuds to their route. */
function openingPremises(d: CardsDecision): Map<string, ProgramPremise> | null {
  const out = new Map<string, ProgramPremise>();
  for (const c of d.proposal.premises ?? []) { const f = premiseFor(d.view, d.proposal, c.a, c.b); if (f?.opening) out.set(pairKeyOf(c.a, c.b), f.premise); }
  return out.size ? out : null;
}
const assistOf = (d: CardsDecision, which: 'loop' | 'big'): AssistCard => {
  const prem = openingPremises(d);
  return { view: d.view, kind: baseCardOf(d, which).kind, ...(baseCardOf(d, which).segments ? { segments: baseCardOf(d, which).segments! } : {}), ...(prem ? { premises: prem } : {}) };
};
/** The built card, in the engine's shape: the proposal's ID and kind, the promos still on it, the tentpole's split. */
function builtCardOf(d: CardsDecision, which: 'loop' | 'big', slots: readonly BoutPlan[]): Card {
  const base = baseCardOf(d, which);
  const n = slots.length;
  const allocation = base.allocation ? Array.from({ length: n }, (_, k) => { const x = n >= 2 ? (k >= n - 2 ? 0.5 : 0) : 1; return { focus: x, production: x, hype: x }; }) : undefined;
  // The title match, the booker's way (D138): the champion's bout, or the main event while it's vacant.
  return withTitleMatch({ id: base.id, kind: base.kind, matches: boutsToMatches(base.id, slots), ...(base.segments ? { segments: keptSegments(base.segments, slots) } : {}), ...(allocation ? { allocation } : {}) }, bookingBelt(titleOf(game?.world), d.view));
}
/**
 * The booker's proposal with the owner's feud scripts booked in (D134 M2): each scripted bout locked with its beat's winner
 * and finish (the blowoff on the big card in a script's last week), in the slot the booker gave the pair or the highest one
 * open, the headliner first; the booker completes the card around them. Null when no script has a beat this week, or the
 * booker can't complete a card around them (then his own stands and the plan check says what strays).
 */
function scriptedProposal(d: CardsDecision): WeekCards | null {
  const scripts = game?.scripts ?? [];
  if (!scripts.length) return null;
  const here = new Set(d.view.roster.map((r) => r.id));
  const beats = scriptBeats(scripts, d.view.calendar.week).filter(({ script }) => script.who.every((id) => here.has(id)));
  if (!beats.length) return null;
  // A blowoff needs a running feud built BLOWOFF_MIN_WEEKS before this week, as the engine checks it; a script that slipped
  // books the pair as an ordinary bout instead, keeping the feud alive, and the plan check offers to reschedule (D135 H).
  const built = (a: string, b: string) => d.view.pairs.get(pairKey(a, b))?.program?.weeks ?? 0;
  let out: WeekCards = d.proposal, changed = false;
  for (const which of ['big', 'loop'] as const) {
    const base = which === 'loop' ? d.proposal.loop : d.proposal.big;
    if (!base) continue;
    const mine = beats.filter((b) => (which === 'big' ? b.blowoff : !b.blowoff)).sort((x, y) => Number(!!y.script.headliner) - Number(!!x.script.headliner));
    if (!mine.length) continue;
    const n = base.matches.length;
    const slots: Array<BoutPlan | null> = new Array<BoutPlan | null>(n).fill(null);
    for (const { script, beat, blowoff } of mine) {
      const i = base.matches.findIndex((m) => pairKeyOf(m.wrestlers[0], m.wrestlers[1]) === pairKeyOf(script.who[0], script.who[1]));
      // The headliner takes the main event (D135 H); any other keeps the booker's slot for the pair, or the highest open.
      let k = script.headliner ? 0 : i >= 0 ? n - 1 - i : -1;
      if (k < 0 || slots[k]) k = slots.findIndex((x) => x === null);
      if (k < 0) continue;
      const f = forecastBout(d, base.kind, script.who, k, n, 20);
      const ends = blowoff && built(script.who[0], script.who[1]) >= C.BLOWOFF_MIN_WEEKS;
      slots[k] = { wrestlers: script.who, plannedWinner: beat.winner, finish: beat.finish, minutes: f?.recommended ?? 12, minutesBy: 'booker', blowoff: ends, blowoffBy: 'owner', locked: true };
    }
    const res = completeCard(assistOf(d, which), slots, C);
    if (res.problems.length) continue;
    out = which === 'loop' ? { ...out, loop: builtCardOf(d, 'loop', res.slots) } : { ...out, big: builtCardOf(d, 'big', res.slots) };
    changed = true;
  }
  return changed ? out : null;
}
/** The engine's next step, with a cards decision's proposal following the owner's scripts (D134 M2). */
function stepScripted(world: World, answers: WeekAnswers): StepResult {
  const s = stepWeek(world, C, answers);
  // The First Champion's office proposes the belt at the April Saturday (D168), so Delegate and Play ahead announce it too.
  if (s.kind === 'decision' && s.decision.kind === 'owner' && commissionDue(world)) return { ...s, decision: { ...s.decision, proposal: { ...s.decision.proposal, commission: firstChampionCommission() } } };
  if (s.kind !== 'decision' || s.decision.kind !== 'cards') return s;
  bookerPicks = { week: s.decision.view.calendar.week, list: s.decision.proposal.premises ?? [] };
  const p = scriptedProposal(s.decision);
  // Never hand on a card the engine would turn away: Delegate and Play ahead submit the proposal as it is (D135 H).
  if (!p || stepWeek(world, C, { ...answers, cards: p }).kind === 'invalid') return withDesk(world, answers, s);
  // The booker's line for a card the scripts changed no longer describes it (D158): only an unchanged card keeps its line.
  const dec = s.decision, { notes, usual, ...rest } = dec;
  const same = (x: 'loop' | 'big') => JSON.stringify(p[x]) === JSON.stringify(dec.proposal[x]);
  const kept = notes ? { ...(notes.loop && same('loop') ? { loop: notes.loop } : {}), ...(notes.big && same('big') ? { big: notes.big } : {}) } : {};
  return withDesk(world, answers, { ...s, decision: { ...rest, proposal: p, ...(kept.loop || kept.big ? { notes: kept, ...(usual ? { usual } : {}) } : {}) } });
}
/** The booker's own premise picks this week (D178), before the owner's desk: what clearing a choice goes back to. */
let bookerPicks: { week: number; list: readonly PremiseChoice[] } = { week: -1, list: [] };
/**
 * The cards decision's proposal with the owner's premise choices for the week (D178): every path that books from the
 * proposal (delegating, a build's hand-off, approving it) carries them, and the logged answers replay as they ran.
 */
function withDesk(world: World, answers: WeekAnswers, s: Extract<StepResult, { kind: 'decision' }>): StepResult {
  const d = s.decision;
  if (d.kind !== 'cards' || !world.premises || !game?.premiseDesk) return s;
  const proposal = deskCards(d.proposal, game.premiseDesk, world.week + 1);
  if (proposal === d.proposal || stepWeek(world, C, { ...answers, cards: proposal }).kind === 'invalid') return s;
  return { ...s, decision: { ...d, proposal } };
}
/**
 * The owner's premise for a pair this week (D178): a kind, 'none' to sell it on nothing, or null to leave it to the
 * booker. An open edit of the cards takes it too, so the cards he's editing say what he chose.
 */
function setPremise(a: string, b: string, v: PremiseKind | 'none' | null): void {
  const g = game!, wk = g.world.week + 1, k = pairKeyOf(a, b);
  const set = g.premiseDesk?.week === wk ? { ...g.premiseDesk.set } : {};
  if (v === null) delete set[k]; else set[k] = v;
  g.premiseDesk = { week: wk, set };
  if (g.draft?.key === 'cards') {
    const v0 = g.draft.value as WeekCards, { premises: _p, ...bare } = v0;
    const base = bookerPicks.week === wk && bookerPicks.list.length ? { ...bare, premises: bookerPicks.list } : bare;
    g.draft = { ...g.draft, value: deskCards(base, g.premiseDesk, wk) };
  }
  // The step again, so the cards decision's proposal carries the choice; the rest of the page stays where it is (the
  // full afterChange would take the owner back to This week from Book a Feud).
  step = stepScripted(g.world, g.answers);
  save();
  render();
}
/** The premise chosen for a pair this week, by the owner or the booker, or null. */
function premiseChosen(a: string, b: string): PremiseKind | null {
  const g = game!, wk = g.world.week + 1, k = pairKeyOf(a, b);
  const mine = g.premiseDesk?.week === wk ? g.premiseDesk.set[k] : undefined;
  if (mine) return mine === 'none' ? null : mine;
  return bookerPicks.week === wk ? bookerPicks.list.find((p) => pairKeyOf(p.a, p.b) === k)?.kind ?? null : null;
}
/**
 * Premises this week (D178), on the cards decision: each pairing sold on a premise this week, the booker's pick or the
 * owner's, with its fit, and the owner's controls to change it, clear it or hand it back to the booker. A premise on a
 * pairing the cards don't book stays chosen, and opens only if they're booked against each other.
 */
function premiseDeskBox(d: CardsDecision): HTMLElement | null {
  const g = game!, wk = g.world.week + 1;
  if (!g.world.premises) return null;
  const desk = g.premiseDesk?.week === wk ? g.premiseDesk.set : {};
  const picks = bookerPicks.week === wk ? bookerPicks.list : [];
  const keys = [...new Set([...picks.map((p) => pairKeyOf(p.a, p.b)), ...Object.keys(desk)])];
  if (!keys.length) return null;
  const cards = game!.draft?.key === 'cards' ? game!.draft.value as WeekCards : d.proposal;
  // Booked on the cards, or in a bout the owner is building (D122): the builder's slots stand for its card until it's done.
  const building = builds.week === wk ? [builds.loop, builds.big].flatMap((b) => b?.slots ?? []).flatMap((x) => (x?.wrestlers ? [pairKeyOf(x.wrestlers[0], x.wrestlers[1])] : [])) : [];
  const booked = new Set([...[...cards.loop.matches, ...(cards.big?.matches ?? [])].map((m) => pairKeyOf(m.wrestlers[0], m.wrestlers[1])), ...building]);
  const stage = fbStage();
  return h('section', { class: 'premise-desk style-call', id: 'premise-desk', 'aria-label': 'Premises this week' },
    h('p', { class: 'label' }, 'Premises this week'),
    keys.map((k) => {
      const [a, b] = k.split('|') as [string, string];
      const mine = desk[k], booker = picks.find((p) => pairKeyOf(p.a, p.b) === k)?.kind ?? null;
      const kind = mine === 'none' ? null : mine ?? booker;
      const read = kind ? premiseReads(d.view, a, b)?.find((r) => r.kind === kind) ?? null : null;
      const who = mine === undefined ? 'the booker\'s pick' : mine === 'none' ? (booker ? `you cleared the booker's ${PREMISE_TITLE[booker]}` : 'no premise') : 'your pick';
      return h('div', { class: 'stack', id: `pd-${a}-${b}`, style: 'gap: 2px' },
        h('div', { class: 'row' }, pairFaces(a, b, 22), h('b', {}, `${nameOf(a)} vs ${nameOf(b)}`),
          kind ? h('span', {}, `sold as ${PREMISE_TITLE[kind]}`) : h('span', { class: 'note' }, 'no premise'),
          read ? h('span', { class: `badge fit-${read.fit}` }, FIT_WORD[read.fit]) : null, h('span', { class: 'note' }, `· ${who}`)),
        !booked.has(k) ? h('p', { class: 'note', id: `pd-${a}-${b}-unbooked` }, 'Not booked against each other this week: it opens only if they are.') : null,
        read && openingWords(read.fit, level() === 'easy') ? h('p', { class: 'note premise-open' }, openingWords(read.fit, level() === 'easy')) : null,
        stage === 'past' ? null : h('div', { class: 'row' },
          PREMISE_KINDS_PAGE.filter((x) => x !== kind).map((x) => h('button', { class: 'chip', id: `pd-${a}-${b}-${x}`, onclick: () => { focusAfter = `pd-${a}-${b}`; setPremise(a, b, x); } }, PREMISE_TITLE[x])),
          kind ? h('button', { class: 'chip', id: `pd-${a}-${b}-none`, onclick: () => { focusAfter = `pd-${a}-${b}`; setPremise(a, b, 'none'); } }, 'No premise') : null,
          mine !== undefined && booker !== null ? h('button', { class: 'link', id: `pd-${a}-${b}-booker`, onclick: () => { focusAfter = `pd-${a}-${b}`; setPremise(a, b, null); } }, 'Back to the booker\'s') : null,
          mine !== undefined && booker === null ? h('button', { class: 'link', id: `pd-${a}-${b}-clear`, onclick: () => { focusAfter = `pd-${a}-${b}`; setPremise(a, b, null); } }, 'Take it off') : null));
    }),
    h('p', { class: 'note' }, 'A premise is set when a feud opens. To sell another new pairing on one, preview it in Book a Feud.'));
}
/** A build the owner asked to discard, waiting for his confirmation (Codex, I138). */
let confirmDiscard: 'loop' | 'big' | null = null;
/** The builder's one shortcut (D149): Ctrl+Enter, or ⌘+Enter on a Mac, presses Lock & next when it's enabled. */
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const LOCK_KEY = IS_MAC ? '⌘↵' : 'Ctrl+↵';
const LOCK_KEY_LONG = IS_MAC ? '⌘+Return' : 'Ctrl+Enter';
/** On a phone the builder's running order folds to one summary line until opened (Codex, after D146). Not saved. */
let orderOpen = false;
/** An element inside the open dialog to focus after it's redrawn (Codex, I138). */
let dialogFocus: string | null = null;
/** A forecast star value as results show stars: the nearest quarter. */
const q4 = (x: number) => Math.round(x * 4) / 4;
/** The booker's star forecast as a range, e.g. "2.5–3.25★" (D125 E2). */
function starRange(f: BoutForecast): string {
  if (level() === 'easy') {
    const m = f.stars.mid, lo = q4(m - (m - f.stars.low) * EASY_NARROW), hi = q4(m + (f.stars.high - m) * EASY_NARROW);
    return `${lo === hi ? `about ${starText(lo)}` : `${starText(lo).replace('★', '')}–${starText(hi)}`} (centre ${m.toFixed(2)})`;
  }
  const lo = q4(f.stars.low), hi = q4(f.stars.high);
  return lo === hi ? `about ${starText(lo)}` : `${starText(lo).replace('★', '')}–${starText(hi)}`;
}
/**
 * The range alone, for a table cell (D166 polish): the full range always fits its column; Easy's centre goes in the
 * cell's title and the picked bout's forecast instead.
 */
function starRangeShort(f: BoutForecast): string {
  return level() === 'easy' ? starRange(f).replace(/ \(centre [\d.]+\)$/, '') : starRange(f);
}
/** Hard (D128 H3): the booker's view of a pairing in words, not stars. */
function bookerWords(f: BoutForecast): string {
  return f.stars.mid >= 3.25 ? 'he likes this one a lot' : f.stars.mid >= 2.5 ? 'he thinks it can work' : f.stars.mid >= 1.75 ? 'he calls it an ordinary bout' : 'he isn\'t sold on it';
}
/**
 * The booker's forecast for the bout in top-down slot `t` of a card of `size` (D125 E2, D126 F4): this week's production
 * dial, the card's production and hype shares, and the tentpole's occasion lift, as the match will have them.
 */
function forecastBout(d: { view: BookerView }, kind: Card['kind'], pair: readonly [string, string], t: number, size: number, minutes: number, shares?: { production: number; hype: number }): BoutForecast | null {
  const eb = game?.world.promotion?.eventBudget;
  const occasion = kind === 'tentpole' && eb && eb.year === d.view.calendar.year ? occasionLift(eb.production / 100, C) : 1;
  return boutForecast(d.view, { kind, wrestlers: pair, label: positionLabel(size - 1 - t, size), minutes, matchCount: size, ...(shares ? { shares } : {}), productionDial: game?.world.promotion?.dials.production ?? 'normal', occasion }, C);
}
/** A built tentpole splits its production and hype between the main event and the semi-main (as `builtCardOf`). */
const builtShares = (base: Card, t: number, size: number) => (base.allocation ? { production: size >= 2 ? (t <= 1 ? 0.5 : 0) : 1, hype: size >= 2 ? (t <= 1 ? 0.5 : 0) : 1 } : undefined);
/** One of a pair's bookings this week: on the loop card (every loop night) or on Saturday's. */
interface WeekBooking { card: 'loop' | 'big'; stars: number; finish: FinishType; blowoff: boolean }
/**
 * The pair's heat after the week by the booker's forecast (D125 E2), from every booking it has on the week's cards and
 * its promo, if one of them cuts one on the other: `speaker` is who's on the microphone, whose Talk scales it (D164).
 */
function heatAfter(d: CardsDecision, pair: readonly [string, string], bookings: readonly WeekBooking[], speaker: string | null): HeatForecast | null {
  const nights = weekNights(d.view.calendar);
  const each = bookings.flatMap((x) => nights.filter((n) => n.card === x.card).map((n) => ({ stars: x.stars, finish: x.finish, blowoff: x.blowoff, townId: `town-${n.townIndex}` })));
  return heatForecast(d.view, pair[0], pair[1], each, speaker !== null, C, speaker ?? undefined);
}
/** The speaker of a promo one of the pair cuts on the other, among these promos (D164), or null. */
const promoSpeaker = (segs: readonly SegmentBooking[], a: string, b: string): string | null =>
  segs.find((x) => x.targetId !== undefined && pairKeyOf(x.wrestlerId, x.targetId) === pairKeyOf(a, b))?.wrestlerId ?? null;
/** "heat 1.90 → 2.05 ▲" for a heat forecast; "ends the feud" for a blowoff. */
function heatLine(hf: HeatForecast | null): string | null {
  if (!hf) return null;
  if (blind()) return hf.ends ? 'ends the feud' : hf.after > hf.now + 0.005 ? 'the feud should build' : hf.after < hf.now - 0.005 ? 'the feud may cool' : null;
  if (hf.ends) return `heat ${hf.now.toFixed(2)} → ${hf.after.toFixed(2)} · ends the feud`;
  const arrow = hf.after > hf.now + 0.005 ? '▲' : hf.after < hf.now - 0.005 ? '▼' : '–';
  return `heat ${hf.now.toFixed(2)} → ${hf.after.toFixed(2)} ${arrow}${hf.stale ? ' (stale)' : ''}`;
}
/** Plain-language advice on a bout's length against the booker's recommendation (D126 F4), or null when it's fine. */
function lengthAdvice(f: BoutForecast, minutes: number): string | null {
  if (blind()) return f.length === 'long' ? `Long for this pair: they'll tire after about ${Math.floor(f.stamina)} minutes. The booker would book ${f.recommended}.` : f.length === 'short' ? `Rushed: a ${minutes}-minute bout in this slot feels cut short. The booker would book ${f.recommended}.` : null;
  if (f.length === 'long') return `Long for this pair: they'll tire after about ${Math.floor(f.stamina)} minutes. At ${minutes} expect about ${starText(q4(f.stars.mid))}, against about ${starText(q4(f.atRecommended))} at the booker's ${f.recommended}.`;
  if (f.length === 'short') return `Rushed: a ${minutes}-minute bout in this slot feels cut short. Expect about ${starText(q4(f.stars.mid))}, against about ${starText(q4(f.atRecommended))} at the booker's ${f.recommended}.`;
  return null;
}
const FRESHNESS_WORDS = { building: 'Building', ready: 'Fresh now', peaking: 'Peaking', stale: 'Going stale' } as const;

/** Forget a card's flagged length fields: its lineup is being rebuilt or replaced. */
function clearBadMinutes(which: 'loop' | 'big'): void { for (const k of [...badMinutes.keys()]) if (k.startsWith(`${which}-`)) badMinutes.delete(k); }
const cardWord = (d: CardsDecision, which: 'loop' | 'big') => (which === 'loop' ? 'loop' : d.proposal.big?.kind === 'tentpole' ? 'tentpole' : 'Saturday');
/** The outcome of planning a hand-off: the week's two cards, or why it can't go (and where to fix it). */
type HandoffPlan =
  | { ok: true; cards: WeekCards }
  | { ok: false; which: 'loop' | 'big'; alert: string; focus: string; problems?: readonly string[]; fixes?: readonly CardFix[] };
/** The cards a hand-off starts from: the draft being edited, else the booker's proposal. */
const handoffBase = (d: CardsDecision): WeekCards => (game!.draft?.key === 'cards' ? game!.draft.value as WeekCards : d.proposal);
/**
 * Plan a hand-off without changing anything (I120, I121, I126): a card being edited must have no flagged length and fit
 * its time; each card being built is completed by the booker; then the week must pass the engine's own checks. The
 * preview and the hand-off both use this, so what the player is shown is what gets submitted.
 */
function planHandoff(d: CardsDecision, base: WeekCards): HandoffPlan {
  for (const which of ['loop', 'big'] as const) {
    if (touched(builds[which]) || (which === 'big' && !d.proposal.big)) continue;
    const bad = [...badMinutes.keys()].find((k) => k.startsWith(`${which}-`));
    if (bad) return { ok: false, which, alert: `The ${cardWord(d, which)} card has a length to fix first (whole minutes, 1 to 60). Nothing was handed off.`, focus: bad };
    const cd = which === 'loop' ? base.loop : base.big!;
    if (cardMinutes(cd, C) > showMinutes(cd.kind, C)) return { ok: false, which, alert: `The ${cardWord(d, which)} card runs ${cardMinutes(cd, C) - showMinutes(cd.kind, C)} minutes over its show. Cut it first. Nothing was handed off.`, focus: 'cards-alert' };
  }
  let cards = base;
  for (const which of ['loop', 'big'] as const) {
    const b = builds[which];
    if (!touched(b) || (which === 'big' && !d.proposal.big)) continue;
    const res = completeCard(assistOf(d, which), b.slots, C);
    if (res.problems.length) return { ok: false, which, alert: '', focus: 'build-problems', problems: res.problems, fixes: res.fixes };
    const slots = keepGoing(res.slots);
    cards = which === 'loop' ? { ...cards, loop: builtCardOf(d, 'loop', slots) } : { ...cards, big: builtCardOf(d, 'big', slots) };
  }
  // Keep it going holds for the whole week (Codex, I141): an untouched card's booker blowoffs of those feuds become continuations too.
  const keep = new Set(builds.keep ?? []);
  if (keep.size) {
    const off = (cd: Card): Card => ({ ...cd, matches: cd.matches.map((m) => (m.blowoff && keep.has(pairKeyOf(m.wrestlers[0], m.wrestlers[1])) ? { ...m, blowoff: false } : m)) });
    for (const which of ['loop', 'big'] as const) {
      if (touched(builds[which])) continue;
      if (which === 'loop') cards = { ...cards, loop: off(cards.loop) };
      else if (cards.big) cards = { ...cards, big: off(cards.big) };
    }
  }
  const st = stepWeek(game!.world, C, { ...game!.answers, cards });
  if (st.kind === 'invalid') return { ok: false, which: cardTab, alert: `${st.message} Nothing was handed off; your cards are as you left them.`, focus: 'cards-alert' };
  return { ok: true, cards };
}
/** Finish every card being built, for a hand-off: the planned cards, or null with the card that failed open and every build kept. */
/** The booker's blowoffs the owner told him to skip become continuations (D131 J1); the owner's own calls stand. */
function keepGoing(slots: readonly BoutPlan[]): BoutPlan[] {
  const keep = new Set(builds.keep ?? []);
  return slots.map((x) => (x.wrestlers && x.blowoff && x.blowoffBy !== 'owner' && keep.has(pairKeyOf(x.wrestlers[0], x.wrestlers[1])) ? { ...x, blowoff: false } : x));
}
function completeBuilds(d: CardsDecision, base: WeekCards): WeekCards | null {
  cardsAlert = '';
  const plan = planHandoff(d, base);
  if (plan.ok) {
    for (const which of ['loop', 'big'] as const) { const b = builds[which], cd = which === 'loop' ? plan.cards.loop : plan.cards.big; if (touched(b) && cd) noteFilled(b, cd); }
    return plan.cards;
  }
  if (plan.problems) { const b = builds[plan.which]!; b.problems = [...plan.problems]; b.fixes = [...(plan.fixes ?? [])]; }
  cardTab = plan.which; cardsAlert = plan.alert; focusAfter = plan.focus; view = 'week';
  return null;
}
/** A build with anything booked in it; an untouched builder (opened for a big Saturday) still means the booker's card. */
const touched = (b?: Build): b is Build => !!b && (b.slots.some((x) => x !== null) || b.resized === true);
/** The week's builds cleared, remembering that its Saturday builder was already opened (D126 F1). */
const settled = (): typeof builds => ({ week: builds.week, ...(builds.started ? { started: true } : {}), ...(builds.keep?.length ? { keep: builds.keep } : {}) });
const hasBuilds = () => (touched(builds.loop) || touched(builds.big)) && step?.kind === 'decision' && step.decision.kind === 'cards';
/**
 * The Cards step opens straight into the builder at the main event, once a week (D126 F1, D128 H6): the loop card every
 * week, and on a big-show week Saturday's too, which comes first. "Use the booker's proposal instead" leaves either.
 */
function autoOpenBuilder(d: CardsDecision): void {
  // D131 J1: nothing opens by itself; the week opens on the booker's running order, Saturday's first on a big week.
  if (builds.started || builds.loop || builds.big || game?.draft?.key === d.key) return;
  builds.started = true;
  cardTab = d.proposal.big ? 'big' : 'loop';
}
/** A file opened over the page: one wrestler, or one past week's report (D119 item 11). */
let dialogFor: { kind: 'wrestler'; id: string; back?: string; at?: number } | { kind: 'week'; week: number; night?: string; back?: string } | { kind: 'save' } | { kind: 'plan'; who: string[] } | { kind: 'show'; week: number; back?: string } | { kind: 'pay'; id: string; week: number; back?: string } | { kind: 'bout'; week: number; id: string; back?: string } | WorldCard | null = null;
/** The world cards (D161 second slice): the promotion's letterhead, the circuit's itinerary, a building's booking sheet. */
type WorldCard = { kind: 'promotion'; back?: string } | { kind: 'circuit'; back?: string } | { kind: 'venue'; townId: string; back?: string };
/** The Show File's printed piece on view (I202): the wall poster or the handbill. */
let showSheet: 'poster' | 'handbill' | 'ticket' | 'program' | 'ad' | 'cards' = 'poster';
/**
 * The Show File after a big show (I225): a big-show week the player runs opens on its Show File, over the results it
 * leads to; Play ahead doesn't stop for it. While it's up nothing behind it reveals itself, so the arena and the
 * marquee still play once it's closed. "Don't open" is a per-browser convenience, turned back on from any Show File.
 */
let showFileFirst = false;
const SHOW_AUTO_KEY = 'payoff-show-file-auto';
const showAutoOff = (): boolean => { try { return localStorage.getItem(SHOW_AUTO_KEY) === 'off'; } catch { return false; } };
const setShowAutoOff = (off: boolean): void => { try { localStorage.setItem(SHOW_AUTO_KEY, off ? 'off' : 'on'); } catch { /* this session only */ } };
let lastOwnerView: OwnerView | null = null;
/** The booker's latest view, and the week it was taken (the Feuds file only borrows its heat estimates). */
let lastBookerView: { week: number; view: BookerView } | null = null;
/** Names known from the decision views (a prospect who arrived this week isn't in the committed world yet). */
const viewNames = new Map<string, string>();
let startNotice = '';
let storageWarning = '';
let rejectedSave: string | null = null;
let cardsNotice = '';
/** Why a hand-off was refused (I121): shown over the cards until the next change. */
let cardsAlert = '';
/** Minutes fields holding text that isn't a whole number from 1 to 60, by field ID: shown as typed, and approval waits (D117). */
const badMinutes = new Map<string, string>();
/** Move keyboard focus to the desk's heading after the next render (a new decision is on the desk). */
let focusDesk = false;
/** What "Play to week…" did, shown above the desk until dismissed or the next week is run (D119 item 5). */
interface Recap { rows: Array<{ label: string; gate: number; net: number; notes: string[] }>; stop: string; /** Stopped for the station's offer (D174, Codex): where Play ahead was going, to carry on after an answer. */ offer?: { target: number; pause: boolean } }
let recap: Recap | null = null;
/** The player reopened last week's results screen from the desk (D140); not saved. */
let resultsOpen = false;
/**
 * What the last click committed (D146), said once on the screen it leads to: the bar's first line, so the player can
 * tell what just happened before deciding the next thing. Not saved.
 */
type BarWhere = 'owner' | 'cards' | 'results' | 'run';
let committed: { text: string; where: BarWhere; fresh: boolean } | null = null;
function commitNote(text: string, where: BarWhere): void { committed = { text, where, fresh: true }; }
/** Details boxes the player has opened (D183: mechanics on demand), kept open across renders. Not saved. */
const openDetails = new Set<string>();
/** A closed-by-default box of the numbers behind a line, named by its summary; it stays as the player left it. */
function detailsBox(id: string, summary: string, children: Child[]): HTMLElement {
  return h('details', { class: 'more-details', id, ...(openDetails.has(id) ? { open: true } : {}), ontoggle: (e: Event) => { if ((e.target as HTMLDetailsElement).open) openDetails.add(id); else openDetails.delete(id); } },
    h('summary', {}, summary), children);
}
/** The bar's contents (D146): a status line, then the screen's secondaries and its one primary, always in the same place. */
interface BarSpec { where: BarWhere; status: Child; actions: Child[] }
/** The desk's bar for the decision on screen: set by the decision's panel, placed at the foot of the desk. */
let deskBar: BarSpec | null = null;
/** The slot just locked, lit once in the running order (D146). */
let justLocked: { which: 'loop' | 'big'; k: number } | null = null;
/** The shared bottom action bar (D146): what was just committed and what comes next on the left, the actions on the right. */
function actionBar(spec: BarSpec, id = 'action-bar'): HTMLElement {
  const c = committed && committed.where === spec.where ? committed : null;
  const note = c ? h('p', { class: `ab-commit${c.fresh ? ' fresh-commit' : ''}`, id: 'ab-commit' }, ic('check', 14), h('span', {}, c.text)) : null;
  if (c?.fresh) announce(c.text);
  if (c) c.fresh = false;
  return h('div', { class: 'action-bar', id, role: 'region', 'aria-label': 'Actions' },
    h('div', { class: 'ab-status' }, note, spec.status),
    h('div', { class: 'ab-actions' }, spec.actions));
}
/**
 * Says a commit once, from a live region that lives outside #app and so survives every render (Codex review of D146):
 * a region rebuilt with the screen may not be announced at all. Cleared first, so the same words twice are said twice.
 */
function announce(text: string): void {
  let el = document.getElementById('announcer');
  if (!el) { el = h('div', { id: 'announcer', class: 'visually-hidden', role: 'status', 'aria-live': 'polite' }); document.body.append(el); }
  const region = el;
  region.textContent = '';
  window.setTimeout(() => { region.textContent = text; }, 60);
}
/**
 * The sticky bar's real height, kept in --bar-h, so the scroll padding that keeps a focused field clear of it matches
 * the bar as it stands (Codex review of D146: on a phone the bar can be taller than any fixed allowance).
 */
const barObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((es) => {
  for (const e of es) document.documentElement.style.setProperty('--bar-h', `${Math.ceil((e.target as HTMLElement).getBoundingClientRect().height)}px`);
});
function watchBar(): void {
  const bar = document.querySelector<HTMLElement>('.action-bar');
  barObserver?.disconnect();
  if (!bar) { document.documentElement.style.removeProperty('--bar-h'); return; }
  document.documentElement.style.setProperty('--bar-h', `${Math.ceil(bar.getBoundingClientRect().height)}px`);
  barObserver?.observe(bar);
}
/** The Ready screen's receipt, cached for the answers it was built from. */
let receiptCache: { key: string; rows: ReceiptRow[] } | null = null;

// ---- helpers -----------------------------------------------------------------

type Child = Node | string | number | null | undefined | false | Child[];
function h(tag: string, attrs: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'value') (el as HTMLInputElement).value = String(v);
    else if (k === 'checked') (el as HTMLInputElement).checked = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c: Child): void => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(add); return; }
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`;
const price = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const countRange = (lo: number, hi: number) => (lo === hi ? lo.toLocaleString('en-US') : `${lo.toLocaleString('en-US')}–${hi.toLocaleString('en-US')}`);

/**
 * The office's ticket-price forecast for the chosen price (D125 E1): each loop town's expected crowd and gate as a range,
 * the week's totals and take, against the current price and last week's books.
 */
/** This week's loop towns, from the calendar: a big-show week's loop skips Saturday's town (I126). */
function loopTowns(cal: OwnerView['calendar']): string[] {
  return game ? weekNights(cal).filter((n) => n.card === 'loop').map((n) => game!.world.towns[n.townIndex]!.id) : [];
}
/**
 * The week's expected attendance on the loop at a price (D127 G2): a range, with last week's crowd and price. The money
 * is the player's to work out, so no gate or take is shown.
 */
/** A forecast crowd as the level shows it: Easy the central planning range, Normal the office's range. */
function crowdRange(x: { low: number; mid: number; high: number }): string {
  if (level() !== 'easy') return countRange(x.low, x.high);
  return countRange(Math.round(x.mid - (x.mid - x.low) * EASY_NARROW), Math.round(x.mid + (x.high - x.mid) * EASY_NARROW));
}
/**
 * The loop crowd a card should draw (D125 E2 card level, closing D125 E1): the office's price forecast at the chosen
 * price, scaled by how much this card should draw against the booker's by his estimates (`drawFactor`). Crowd only,
 * no money (D127 G2). On Hard, words: a bigger draw, a smaller one, or about the same.
 */
function cardCrowdLine(d: CardsDecision, mine: Card): string { return cardCrowd(d, mine).line; }
/**
 * The same, twice (D183): `line` the whole statement for the card's Forecast details, `short` the figure for the card's
 * one summary line (" · 8,500–9,226 expected"), empty when there's nothing to say.
 */
function cardCrowd(d: CardsDecision, mine: Card): { line: string; short: string } {
  const none = { line: '', short: '' };
  const ov = lastOwnerView && lastOwnerView.calendar.week === d.view.calendar.week ? lastOwnerView : null;
  const pr = (game!.answers.owner?.ticketPrice ?? game!.world.promotion?.ticketPrice) as Cents | undefined;
  if (!ov || pr === undefined) return none;
  const k = drawFactor(d.view, mine, d.proposal.loop, C);
  const same = JSON.stringify(mine.matches) === JSON.stringify(d.proposal.loop.matches);
  if (blind()) {
    if (same) return none;
    const w = Math.abs(k - 1) < 0.03 ? 'about the same' : k > 1 ? 'bigger' : 'smaller';
    return { line: w === 'about the same' ? 'The office reads this loop card as about the same draw as the booker\'s.' : `The office reads this loop card as a ${w} draw than the booker's.`,
      short: w === 'about the same' ? ' · about the same draw as his card' : ` · a ${w} draw than his card` };
  }
  const towns = loopTowns(ov.calendar);
  const fMine = priceForecast(ov, pr, C, towns, k), fBase = priceForecast(ov, pr, C, towns);
  if (!fMine || !fBase) return none;
  const pct = Math.round((fMine.crowd.mid / Math.max(1, fBase.crowd.mid) - 1) * 100);
  // Only who's on the card and where draws a crowd; a length or a finish doesn't (§5.2).
  // The office's range comes from recent loop crowds, so it takes the booker's card to draw like recent weeks' cards:
  // the comparison between two cards holds either way, the range itself only as far as that does (Codex R8).
  const basis = ' Ranges are based on recent weeks\' cards.';
  if (same || (pct === 0 && crowdRange(fMine.crowd) === crowdRange(fBase.crowd))) {
    return { line: `Expected crowd with this card: about ${crowdRange(fBase.crowd)} on the loop${same ? '' : ', the same draw as the booker\'s card'}.${basis}`, short: ` · ${crowdRange(fBase.crowd)} expected` };
  }
  const diff = pct === 0 ? 'about the same' : `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`;
  return { line: `Expected crowd with this card: about ${crowdRange(fMine.crowd)} on the loop, against ${crowdRange(fBase.crowd)} with the booker's (${diff}).${basis}`,
    short: ` · ${crowdRange(fMine.crowd)} expected (${pct === 0 ? 'about the same as his card' : `${diff} on his card`})` };
}
/**
 * The scenario's gate goal beside the ticket price, in its big show's own week (the Channel 6 playtest, D184): what a full
 * hall grosses at this price against the target, and the paid house it takes. The office's forecast covers the loop,
 * not Saturday, so this is the arithmetic the price decides. Null in any other week.
 */
function gateGoalLine(pr: number): { text: string; short: boolean; ladder: string | null } | null {
  const now = game!.world.week + 1;
  const goal = tvRun() && now === CHANNEL_SIX.endWeek ? CHANNEL_SIX.houseGate : beltRun() && now === VACANT_BELT.endWeek ? VACANT_BELT.houseGate : null;
  const night = goal === null ? undefined : weekNights(calendarWeek(now)).find((x) => x.card === 'big');
  const town = night ? game!.world.towns[night.townIndex] : undefined;
  if (goal === null || !town || pr <= 0) return null;
  const cap = town.capacity, ceiling = cap * pr, paid = Math.ceil(goal / pr);
  const head = `Saturday's ceiling at ${price(pr)}: ${dollars(ceiling)} from ${cap.toLocaleString('en-US')} seats · target ${dollars(goal)}`;
  // The prices that make the target, beside the choice (the Vacant Belt playtest): "$1.75 needs a sellout · $2.00 needs 3,500 paid".
  const stepC = Math.round(C.PRICE_STEP * 100), from = Math.ceil(Math.ceil(goal / cap) / stepC) * stepC;
  const ladder = [0, 1, 2].map((k) => from + k * stepC).filter((x) => isValidPrice(x as Cents, C)).map((x) => {
    const need = Math.ceil(goal / x);
    return `${price(x)} needs ${need >= cap ? 'a sellout' : `${need.toLocaleString('en-US')} paid`}`;
  });
  return { ...(ceiling < goal ? { text: `${head}. A sellout falls short at this price.`, short: true }
    : { text: `${head} · ${paid.toLocaleString('en-US')} paid needed.`, short: false }), ladder: ladder.length ? `To make ${dollars(goal)}: ${ladder.join(' · ')}.` : null };
}
/**
 * This week's loop towns at their last visit, beside the price (the Vacant Belt playtest: Lone Pine drew 189 of 600 at
 * $2, and the results pointed to its last visit only afterwards): "Lone Pine 189 of 600 at $2.00 (week 13)".
 */
function roadLastVisits(cal: OwnerView['calendar']): string | null {
  const now = game!.world.week + 1;
  const seen = loopTowns(cal).map((id) => game!.world.towns.find((t) => t.id === id)?.name).filter((n): n is string => !!n)
    .map((name) => ({ name, v: lastVisit(name, now) })).filter((x) => x.v);
  return seen.length ? `Last visits: ${seen.map(({ name, v }) => `${name} ${v!.n.attendance.toLocaleString('en-US')} of ${v!.n.capacity.toLocaleString('en-US')} at ${price(visitPrice(v!.r, v!.n))} (week ${wkNo(v!.r.week)})`).join(' · ')}.` : null;
}
function attendanceLine(v: OwnerView, chosen: number): string {
  const f = priceForecast(v, chosen as Cents, C, loopTowns(v.calendar));
  const shows = v.history.at(-1)?.shows ?? [];
  const last = shows.filter((x) => x.kind === 'loop'), sat = shows.find((x) => x.kind !== 'loop');
  // Last week's loop nights, counted, with a big Saturday listed apart (Codex D133: a total that left Saturday out read as the whole week).
  const lastText = last.length ? `last week, ${last.reduce((a2, x) => a2 + x.attendance, 0).toLocaleString('en-US')} over ${last.length} loop night${last.length === 1 ? '' : 's'} at ${price(last[0]!.price)}${sat ? `; Saturday ${sat.attendance.toLocaleString('en-US')}` : ''}` : '';
  const lastLine = lastText ? ` (${lastText})` : '';
  if (blind()) return `The office doesn't guess the crowd.${lastText ? ` ${Cap(lastText)}.` : ''}`;
  if (!f) return 'The office has no books yet to estimate the crowd from.';
  if (level() === 'easy') {
    const n = (x: { low: number; mid: number; high: number }) => [Math.round(x.mid - (x.mid - x.low) * EASY_NARROW), Math.round(x.mid + (x.high - x.mid) * EASY_NARROW)] as const;
    const [cl, ch] = n(f.crowd), [gl, gh] = n(f.gate);
    return `Expected attendance: a central planning range of ${countRange(cl, ch)} on the loop (centre ${Math.round(f.crowd.mid).toLocaleString('en-US')})${v.calendar.isBigShowWeek ? ', Saturday aside' : ''}, about ${dollars(gl)}–${dollars(gh)} at the gate${lastLine}.`;
  }
  return `Expected attendance: about ${countRange(f.crowd.low, f.crowd.high)} on the loop${v.calendar.isBigShowWeek ? ', Saturday aside' : ''}${lastLine}.`;
}
const nameOf = (id: string | null | undefined) => (id ? viewNames.get(id) ?? nameIn(game!.world, id) : 'nobody');
/** A wrestler's booking division in the game in play (D143): absent is the men's. */
const divOfId = (id: string): Division => divisionOf(game?.world.characters[id]);
/** A wrestler's words in prose (backlog 34): their own field in the profile (D164 step 4), from the division today. */
const pro = (id: string): Pronouns => pronounsOf(game?.world.characters[id]);

/**
 * The roles the run opened with (D164): Road's great talker (opening 2), or the sandbox pool's specialists (recipe 4 on),
 * read again from the pool's seed, so nothing is added to the save. Cached per run.
 */
let rolesCache: { key: string; roles: ReadonlyMap<string, ProfileRole> } | null = null;
function openingRoles(): ReadonlyMap<string, ProfileRole> {
  const g = game;
  if (!g) return new Map();
  const d = g.drafted, key = `${g.scenario.id}|${g.scenario.seed}|${g.scenario.specialist ?? ''}|${d?.poolVersion ?? ''}`;
  if (rolesCache?.key === key) return rolesCache.roles;
  const roles = new Map<string, ProfileRole>();
  if (g.scenario.specialist) roles.set(g.scenario.specialist, { kind: 'roadTalker' });
  if (d && d.poolVersion >= 4 && isDraftRecipe(d.poolVersion)) {
    for (const s of generateDraftPool(runIdentity(g.scenario.seed, C), C, { recipe: d.poolVersion }).specialists ?? []) roles.set(s.id, { kind: 'specialist', skill: s.skill });
  }
  rolesCache = { key, roles };
  return roles;
}
/**
 * A wrestler's profile (D161, D164 step 4): style, billing and the program's lines, from the catalog's own seeded source,
 * never a game stream. The manner line follows his side while he's signed; anyone else reads as unsigned.
 */
const profileCache = new Map<string, WrestlerProfile>();
function profileOf(id: string): WrestlerProfile | null {
  const g = game, ch = g?.world.characters[id];
  if (!g || !ch) return null;
  const w = g.world.wrestlers[id];
  const alignment = w && g.world.promotion?.roster.includes(id) ? w.alignment : null;
  // A Special Attraction billed as a giant: his record says so (D164 step 5), whatever his body.
  const role = openingRoles().get(id) ?? (w?.attraction?.kind === 'giant' ? { kind: 'giant' as const } : undefined);
  const billedName = nameOf(id), seed = g.world.identity.seed;
  const key = `${seed}|${id}|${billedName}|${alignment}|${role ? JSON.stringify(role) : ''}`;
  let p = profileCache.get(key);
  if (!p) {
    p = wrestlerProfile({ seed, character: ch, billedName, alignment, ...(role ? { role } : {}) });
    if (profileCache.size > 2000) profileCache.clear();
    profileCache.set(key, p);
  }
  return p;
}
/** The Roster's and the planner's compact style: the style, with the size only for a giant. */
function styleShort(id: string): string {
  const p = profileOf(id);
  return p ? `${RING_STYLE_WORDS[p.style].label}${p.size === 'Giant' ? ' · Giant' : ''}` : '—';
}
/** Whether two wrestlers may meet (D144): the engine's one rule, within a division. */
const canMeet = (a: string, b: string): boolean => divOfId(a) === divOfId(b);
/** The game in play has more than one division (D143). */
const mixedGame = (): boolean => game?.world.divisions !== undefined;
const DIVISION_WORDS: Record<Division, string> = { men: 'men\'s division', women: 'women\'s division' };
/** Why `id` is left out as an opponent for `other`, or null when they may meet (D144). */
const notOpponent = (id: string, other: string | undefined): string | null => (other && !canMeet(id, other) ? DIVISION_WORDS[divOfId(id)] : null);
const grade = (v: number) => letterBand(v);

// ---- potential and progress (D137) ----
/**
 * Each wrestler's bouts on this run's cards, by ID (Codex R11): kept in the save and counted as weeks commit, so two
 * saves never share a count. A save from before it is counted once from its reports, by billed name.
 */
function seenOf(g: Save): Record<string, number> {
  if (!g.seen) {
    const byName = new Map<string, string>();
    for (const id of Object.keys(g.world.wrestlers)) byName.set(nameIn(g.world, id), id);
    const seen: Record<string, number> = {};
    for (const r of g.reports) for (const n of r.nights) for (const m of n.matches) for (const x of [m.a, m.b]) { const id = byName.get(x); if (id) seen[id] = (seen[id] ?? 0) + 1; }
    g.seen = seen;
  }
  return g.seen;
}
/** Count a committed week's bouts into the save (every night a bout ran is one more seen). */
function countSeen(g: Save, result: TickResult): void {
  const seen = { ...seenOf(g) };
  for (const e of result.events) if (e.type === 'match_result') for (const id of e.participants) seen[id] = (seen[id] ?? 0) + 1;
  g.seen = seen;
}
const potLevel = (d: Difficulty = level()): Level => d;
const NO_POT: Potential = { peak: 0, low: 0, high: 0, progress: 0, progressLow: 0, progressHigh: 0, past: false, near: false, word: 'raw', pace: 'little development ahead' };
/** The booker's view of `world` (memoized: it's rebuilt from the world's estimate records, drawing nothing). */
const bookerMemo = new WeakMap<World, BookerView | null>();
function bookerOf(world: World): BookerView | null {
  if (!bookerMemo.has(world)) bookerMemo.set(world, bookerViewOf(world, C));
  return bookerMemo.get(world) ?? null;
}
/** The booker's estimate of his current headline in `world`, with his better side (null: no read of him yet). */
function bookerHeadline(id: string, world: World): number | null {
  const r = bookerOf(world)?.roster.find((x) => x.id === id);
  return r ? estimatedHeadline(r.est, r.est) : null;
}
/**
 * The office's read of a wrestler's potential and progress (D137). Progress is set against the same estimates the
 * screen shows beside it (Codex R11): the Roster's Ring, Talk and Look and the booker's side read, or the booker's own
 * estimates where there's no roster entry; never his true current score. Null: not in the world, or no read of him yet.
 */
function potentialFor(id: string, world: World | undefined = game?.world, entry?: OwnerRosterEntry | null): Potential | null {
  const w = world?.wrestlers[id], ch = world?.characters[id];
  if (!world || !w || !ch) return null;
  const r = entry ?? (world === game?.world ? deskRoster()?.entries.find((x) => x.id === id) ?? lastOwnerView?.roster.find((x) => x.id === id) ?? lastOwnerView?.pool.find((x) => x.id === id) : undefined);
  const current = r ? estimatedHeadline(r.est, r.sides) : bookerHeadline(id, world);
  if (current === null) return null;
  return potentialOf({ seed: world.identity.seed, id, truth: w, current, own: game ? seenOf(game)[id] ?? 0 : 0, workEthic: traitValue(ch, 'workEthic'), age: ageAt(ch, world.week), skill: world.promotion?.staff.booker.grades.talentEvaluation ?? 50 });
}
/** Bouts a wrestler must work between his baseline and the year's end to be the year's most improved. */
const IMPROVED_MIN_BOUTS = 10;
/** His headline as it truly stands (O30, better side): what growth is measured on, the same at both ends (Codex R12). */
const trueHeadline = (w: WrestlerState): number =>
  estimatedHeadline({ physicality: w.grades.physicality.value, storytelling: w.grades.storytelling.value, persona: w.grades.persona.value }, { face: w.grades.face.value, heel: w.grades.heel.value });
/** Record each roster wrestler's baseline for the year's most improved, in his first week on the roster that year. */
function recordGrowth(g: Save, world: World): void {
  if (!g.year) return;
  const growth = { ...(g.year.growthTrue ?? {}) };
  for (const id of world.promotion?.roster ?? []) {
    const w = world.wrestlers[id];
    if (growth[id] || !w) continue;
    growth[id] = [Math.round(trueHeadline(w) * 10) / 10, seenOf(g)[id] ?? 0];
  }
  g.year.growthTrue = growth;
}
/**
 * The year's most improved (Codex R11, R12): the roster wrestler whose headline (better side, so a turn alone earns
 * nothing) rose most since his baseline, among those who worked at least IMPROVED_MIN_BOUTS bouts since. Two estimates
 * taken at different points don't compare (their error narrows as he's seen, so a sharper read would look like growth),
 * so the change is measured on his headline as it truly stands at both ends. It's shown as the booker's grade now (the
 * Roster's figure) and the bouts, with no start: no figure the booker ever held measures the rise (Codex R13). None if
 * nobody rose a point.
 */
function improvedOf(g: Save, world: World): YearImproved | undefined {
  const growth = g.year?.growthTrue;
  if (!growth) return undefined;
  const seen = seenOf(g);
  const best = (world.promotion?.roster ?? []).flatMap((id) => {
    const base = growth[id], w = world.wrestlers[id], est = bookerHeadline(id, world);
    if (!base || !w || est === null) return [];
    const bouts = (seen[id] ?? 0) - base[1], gain = Math.round((trueHeadline(w) - base[0]) * 10) / 10;
    return bouts >= IMPROVED_MIN_BOUTS ? [{ id, gain, to: Math.round(est * 10) / 10, bouts }] : [];
  }).sort((a, b) => b.gain - a.gain || (a.id < b.id ? -1 : 1))[0];
  return best && best.gain >= 1 ? { name: nameIn(world, best.id), to: best.to, bouts: best.bouts } : undefined;
}
/** Potential as a table shows it: the grade, and progress after it ("B− · 72", "C+ to B · 60–80", "B− · developing"). */
const potCell = (p: Potential | null, d: Difficulty = level(), division?: Division) => {
  if (!p) return '—';
  const t = potentialText(p, potLevel(d), division);
  return h('span', { class: 'pot', title: `Potential ${t.grade}; progress ${t.progress}${/^\d/.test(t.progress) ? ' of 100' : ''}. ${Cap(p.pace)}.` }, h('b', {}, t.grade), h('span', { class: 'note' }, ` · ${t.progress}`));
};
/** Star power as the level shows it: tenths on Easy, whole points otherwise. */
const spAmount = (x: number) => (level() === 'easy' ? x.toFixed(1) : String(Math.round(x)));
const starText = (s: number | null) => (s === null ? 'unrated' : `${s.toFixed(2).replace(/\.?0+$/, '')}★`);
const FINISH_WORDS: Record<string, string> = { clean: 'clean', dirty: 'dirty', dq: 'DQ', no_contest: 'no contest' };
const pairKeyOf = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
/** The promotion's identity (D128 H1); older saves get the standard loop's profile. */
const profile = () => promotionProfile(game?.world.promotion);
/** "Harbor City Lamplight Classic" and "the Lamplight Classic", for the December tentpole. */
const classic = () => profile().tentpoleName;
const classicShort = () => { const n = profile().tentpoleName, home = homeTown(); return `the ${home && n.startsWith(`${home} `) ? n.slice(home.length + 1) : n}`; };
const homeTown = () => game?.world.towns.find((t) => t.id === profile().homeTownId)?.name ?? 'the home town';
const Cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
let introDismissed = false;
const bookerName = () => game!.world.characters[game!.world.promotion?.staff.booker.id ?? '']?.name ?? 'your booker';

// ---- art (D124) -----------------------------------------------------------------

/** Inline SVG markup in a span (icons, portraits, banners, maps: all drawn in code, see art.ts). */
function raw(markup: string, cls: string): HTMLElement { const s = document.createElement('span'); s.className = cls; s.innerHTML = markup; return s; }
/** An icon beside its words; decorative. */
const ic = (name: string, size = 15) => raw(iconSvg(name, size), 'icw');
/** What a wrestler's portrait is drawn from: his side, whether his billed name is a masked identity, his age on file. */
function portraitOpts(id: string): PortraitOptions {
  const w = game?.world.wrestlers[id];
  const e = lastOwnerView?.roster.find((x) => x.id === id) ?? lastOwnerView?.pool.find((x) => x.id === id);
  return { alignment: w?.alignment ?? e?.alignment ?? 'face', masked: isMaskedRingName(nameOf(id)), ...(e?.age !== undefined ? { age: e.age } : {}) };
}
/** A wrestler's portrait, fixed by his ID. */
const face = (id: string, size = 28) => raw(portraitSvg(id, size, portraitOpts(id)), 'pt');
/** Two portraits, overlapped, for a pairing. */
const pairFaces = (a: string, b: string, size = 26) => h('span', { class: 'pair-faces' }, face(a, size), face(b, size));

// ---- saving ------------------------------------------------------------------

/**
 * Another tab saved over this game (I141): this one stops writing, so an older tab can't overwrite newer progress, and
 * says so until it's reloaded.
 */
let otherTab = false;
/**
 * The autosave as this tab expects to find it: what it last wrote, or what it found when it took the game over. Every
 * write checks the stored autosave still holds it, so a tab that missed another's save can't write over it (Codex R8).
 */
let lastWritten: string | null = null;
/** The backup made when this session switched games (New Game, Load, a rebuild): never dropped to make room this session. */
let heldBackups = new Set<string>();
try {
  window.addEventListener('storage', (e) => {
    if (e.key !== autosaveKey()) return;
    // The title and Load Game describe the autosave as it is now, never as it was when they were drawn (Codex R8).
    if (!game && (screen === 'title' || screen === 'load')) { render(); return; }
    if (!game || otherTab || e.newValue === lastWritten) return;
    otherTab = true;
    render();
  });
} catch { /* no storage events */ }

/** Write the game to the autosave. `keep` names backups that mustn't be dropped to make room. False if it wasn't saved. */
function save(keep: ReadonlySet<string> = new Set()): boolean {
  if (!game) return false;
  if (otherTab) return false;
  const live = builds.week === game.world.week + 1 && (builds.loop || builds.big || builds.started || builds.keep?.length);
  const kept = (b: Build) => ({ slots: b.slots, active: b.active, pick: b.pick, ...(b.typed ? { typed: b.typed } : {}), ...(b.choose ? { choose: true } : {}), ...(b.resized ? { resized: true } : {}), ...(b.suggested?.length ? { suggested: b.suggested } : {}) });
  game.build = live ? { week: builds.week, tab: cardTab, ...(builds.started ? { started: true } : {}), ...(builds.keep?.length ? { keep: [...builds.keep] } : {}), ...(builds.loop ? { loop: kept(builds.loop) } : {}), ...(builds.big ? { big: kept(builds.big) } : {}) } : undefined;
  if (!game.build) delete game.build;
  const data = saveText(game!);
  // Another tab saved since this one last did, whether or not it heard about it: stop rather than write over it (Codex R8).
  const prev = readAuto();
  if (prev !== lastWritten) { otherTab = true; return false; }
  // The first save of a new week keeps the last week's autosave as a backup; the marker moves only once the write lands,
  // so a failed write is backed up and tried again next time (Codex, I141).
  const extra = new Set([...keep, ...heldBackups]);
  if (savedWeek !== null && savedWeek !== game.world.week && prev && prev !== data) { const b = backUp(prev, extra); if (b) extra.add(b); }
  if (writeAuto(data, extra)) { savedWeek = game.world.week; lastWritten = data; storageWarning = ''; return true; }
  storageWarning = 'This browser isn\'t keeping a save (its storage is full or blocked), so refreshing or closing the page will lose your progress since the last save. Export the game, or delete old saves from Load Game.';
  return false;
}

/**
 * Keep an autosave that can't be continued as a backup (so it can still be exported), then clear it. If the backup can't
 * be stored, nothing is cleared: the title offers Export and a separate, explicit permanent delete (Codex R8).
 */
function discardAuto(): void {
  const raw = readAuto();
  if (!raw) { rejectedSave = null; return; }
  if (!backUp(raw, heldBackups)) { discardStuck = raw; focusAfter = 'discard-stuck'; return; }
  clearAuto(raw);
  rejectedSave = null;
}
/** The autosave Discard couldn't back up: kept, and offered for export or a permanent delete. */
let discardStuck: string | null = null;
/** The permanent delete asked to be confirmed. */
let confirmPurge = false;
/** Pay rules a save carries that this version can run: none (the legacy economy) or a version it knows (D157). */
const economyKnown = (economy: unknown): boolean => economy === undefined || (typeof economy === 'object' && economy !== null && (ECONOMY_VERSIONS as readonly unknown[]).includes((economy as { version?: unknown }).version));
const ECONOMY_UNKNOWN = 'it was made with pay rules this version doesn\'t know';
/** Style rules a save carries that this version can run: none (the legacy booker) or version 1 (D158). */
const styleKnown = (style: unknown): boolean => style === undefined || (typeof style === 'object' && style !== null && (style as { version?: unknown }).version === 1);
const STYLE_UNKNOWN = 'it was made with booking rules this version doesn\'t know';
/** Premise rules a save carries that this version can run: none, or version 1 (D178). */
const premisesKnown = (p: unknown): boolean => p === undefined || (typeof p === 'object' && p !== null && (p as { version?: unknown }).version === 1);
/** Presence rules a save carries that this version can run: none, or version 1 (D178 slice 2). */
const presenceKnown = (p: unknown): boolean => p === undefined || (typeof p === 'object' && p !== null && (p as { version?: unknown }).version === 1);
/** Town rules a save carries that this version can run: none, or version 1 (D182 release 2). */
const townsKnown = (p: unknown): boolean => p === undefined || (typeof p === 'object' && p !== null && (p as { version?: unknown }).version === 1);
/** Ring-style rules a save carries that this version can run: none, or version 1 (D182 release 3). */
const fitKnown = (p: unknown): boolean => p === undefined || (typeof p === 'object' && p !== null && (p as { version?: unknown }).version === 1);
/** Settled rules a save carries that this version can run: none, or version 1 (D187). */
const settledKnown = (p: unknown): boolean => p === undefined || (typeof p === 'object' && p !== null && (p as { version?: unknown }).version === 1);
/** Move rules a save carries that this version can run: none, or version 1 (D196). */
const movesKnown = (p: unknown): boolean => p === undefined || (typeof p === 'object' && p !== null && (p as { version?: unknown }).version === 1);
/**
 * What stops a rebuild before it starts (the review after I218): pay rules this version doesn't know, or the scenario's
 * own check (a sandbox draft from a pool this version no longer generates). The save's row and Continue say so.
 */
function rebuildProblem(raw: Record<string, unknown>): string | null {
  const world = raw.world as { identity?: { seed?: unknown }; economy?: unknown } | undefined;
  if (!economyKnown(world?.economy)) return ECONOMY_UNKNOWN;
  if (!styleKnown((world as { style?: unknown } | undefined)?.style)) return STYLE_UNKNOWN;
  if (!premisesKnown((world as { premises?: unknown } | undefined)?.premises)) return STYLE_UNKNOWN;
  if (!presenceKnown((world as { presence?: unknown } | undefined)?.presence)) return STYLE_UNKNOWN;
  if (!townsKnown((world as { townMemory?: unknown } | undefined)?.townMemory)) return STYLE_UNKNOWN;
  if (!fitKnown((world as { styleFit?: unknown } | undefined)?.styleFit)) return STYLE_UNKNOWN;
  if (!settledKnown((world as { settledMemory?: unknown } | undefined)?.settledMemory)) return STYLE_UNKNOWN;
  if (!movesKnown((world as { moves?: unknown } | undefined)?.moves)) return STYLE_UNKNOWN;
  const def = scenarioDef((raw.scenario as { id?: string } | undefined)?.id);
  const seed = world?.identity?.seed;
  if (!def?.rebuildProblem || typeof seed !== 'number') return null;
  return def.rebuildProblem(seed, C, { drafted: (draftedOf(raw) ?? undefined) });
}
const SAVE_ID = { engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, constantsHash: CONSTANTS_HASH, rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds(), mixed: MIXED_DEV, rebuildProblem };
const infoOf = (raw: unknown): SaveInfo => saveInfo(raw, SAVE_ID, (w) => monthlyWeek(w));
/** A save's week in words (D135 S1, I202): "Week 40, 1952". */
const whenText = (i: { year: number | null; week: number | null }): string | null => (i.week === null ? null : `Week ${i.week}, ${yearName(i.year ?? 1)}`);
/** The same for a file name: "week-40", "year-2-week-3". */
const whenFile = (i: { year: number | null; week: number | null }): string => `${i.year !== null && i.year > 1 ? `year-${i.year}-` : ''}week-${i.week ?? 0}`;
/** A run's record as it starts (D162): the world it opened on, its scenario, opening or draft, and difficulty. */
function runRecordOf(g: Pick<Save, 'world' | 'scenario' | 'drafted' | 'difficulty'>, origin: RunRecord['origin'], engine: string = ENGINE_VERSION): RunRecord {
  const road = g.scenario.id === ROAD.id;
  return startRun({ world: g.world, scenarioId: g.scenario.id, ...(road ? { opening: g.scenario.opening ?? 1 } : {}), drafted: g.drafted, difficulty: g.difficulty ?? 'standard', engine, pinnedConstants: CONSTANTS_HASH, origin });
}
/**
 * The record book's facts on a save made before they were kept (D162): the run record begins now, its weeks from the
 * reports the save has, and Star Power tracking starts at this checkpoint (the boards say since when).
 */
function withRecords<T extends Save>(g: T): T {
  if (g.run && g.stars) return g;
  const run = g.run ?? (() => { const r = runRecordOf(g, 'older_save', g.engine); return g.reports.length ? { ...r, first: g.reports[0]!.week, last: g.reports.at(-1)!.week } : r; })();
  return { ...g, run, stars: g.stars ?? sampleStars(undefined, g.world, g.world.week) };
}
/** A parsed save, ready to resume: as it is, or rebuilt by replaying its log if an older version made it (D132 K1). */
function loadParsed(parsed: unknown): (Save & { dropped?: Dropped }) | string {
  // A mixed save outside the development setup isn't loaded by any path (D144).
  const status = infoOf(parsed);
  if (status.status === 'dev' || status.status === 'redraft') return status.reason!;
  const s = checkSave(parsed, SAVE_ID);
  if (typeof s !== 'string') return withRecords(s);
  if (status.status !== 'rebuild') return s;
  const r = rebuildSave(parsed as Record<string, unknown>);
  return typeof r === 'string' ? r : withRecords(r);
}
/**
 * The plans and scripts in force for the week about to commit, for its log entry, each only when it differs from the
 * last one logged (Codex R9): a replay then rebuilds the record of what the player pinned and laid out, week by week,
 * not only what was pinned at the end. Unsettled plans; scripts still running.
 */
function pinsChanged(g: Save): Pick<WeekLog, 'plans' | 'scripts'> {
  const plans = (g.plans ?? []).filter((p) => !p.result), scripts = (g.scripts ?? []).filter((x) => scriptActive(x));
  const last = <K extends 'plans' | 'scripts'>(k: K) => { for (let i = (g.log?.length ?? 0) - 1; i >= 0; i--) { const v = g.log![i]![k]; if (v !== undefined) return v; } return []; };
  return {
    ...(JSON.stringify(plans) !== JSON.stringify(last('plans')) ? { plans: structuredClone(plans) } : {}),
    ...(JSON.stringify(scripts) !== JSON.stringify(last('scripts')) ? { scripts: structuredClone(scripts) } : {}),
  };
}
/** Drop one answer the engine refused, so the office's or booker's choice stands in for it (D132 K1). */
/** The decisions this week's answers cover, by key: the Office, the cards, and each refusal and broken-finish answer. */
const answerKeys = (a: WeekAnswers): string[] => [...Object.keys(a.renewals ?? {}), ...(a.owner ? ['owner'] : []), ...(a.cards ? ['cards'] : []), ...(a.broadcast ? ['broadcast'] : []), ...Object.keys(a.refusals ?? {}), ...Object.keys(a.recoveries ?? {})];
function dropAnswer(a: WeekAnswers, key: string): WeekAnswers {
  if (key === 'owner') { const { owner: _o, ...rest } = a; return rest; }
  if (key === 'cards') { const { cards: _c, ...rest } = a; return rest; }
  if (key === 'broadcast') { const { broadcast: _b, ...rest } = a; return rest; }
  const refusals = { ...(a.refusals ?? {}) }, recoveries = { ...(a.recoveries ?? {}) }, renewals = { ...(a.renewals ?? {}) };
  delete refusals[key]; delete recoveries[key]; delete renewals[key];
  return { ...a, refusals, recoveries, ...(a.renewals ? { renewals } : {}) };
}
/**
 * Rebuild a run made on an older version (D132 K1): the same territory and difficulty, set up afresh on this version,
 * then each logged week replayed with the decisions the player made. A decision this version refuses (a wrestler gone, a
 * card that no longer validates) falls back to the office's or the booker's choice; the count goes into `rebuilt`.
 */
function rebuildSave(raw: Record<string, unknown>): (Save & { dropped?: Dropped }) | string {
  const w = raw.world as { identity: { seed: number } };
  const log = raw.log as WeekLog[];
  const was = game;
  try {
    const def = scenarioDef((raw.scenario as { id?: string } | undefined)?.id);
    if (!def) throw new Error('its scenario isn\'t one this version knows');
    // The run's own pay rules (D157): a save without them is the legacy economy, never the current default.
    const economy = (raw.world as { economy?: unknown }).economy;
    if (!economyKnown(economy)) throw new Error(ECONOMY_UNKNOWN);
    // The run's own style (D158): a save without the style rules rebuilds on the legacy booker.
    if (!styleKnown((raw.world as { style?: unknown }).style)) throw new Error(STYLE_UNKNOWN);
    if (!premisesKnown((raw.world as { premises?: unknown }).premises)) throw new Error(STYLE_UNKNOWN);
    if (!presenceKnown((raw.world as { presence?: unknown }).presence)) throw new Error(STYLE_UNKNOWN);
    if (!townsKnown((raw.world as { townMemory?: unknown }).townMemory)) throw new Error(STYLE_UNKNOWN);
    if (!fitKnown((raw.world as { styleFit?: unknown }).styleFit)) throw new Error(STYLE_UNKNOWN);
    if (!settledKnown((raw.world as { settledMemory?: unknown }).settledMemory)) throw new Error(STYLE_UNKNOWN);
    if (!movesKnown((raw.world as { moves?: unknown }).moves)) throw new Error(STYLE_UNKNOWN);
    // The run's premise rules (D178): a save without them rebuilds without premises.
    const premises = !!(raw.world as { premises?: unknown }).premises;
    // Its Presence rules (D178 slice 2): a save without them rebuilds without Presence.
    const presence = !!(raw.world as { presence?: unknown }).presence;
    // Its town rules (D182 release 2): a save without them rebuilds without them.
    const townMemory = !!(raw.world as { townMemory?: unknown }).townMemory;
    // Its ring-style rules (D182 release 3), likewise.
    const styleFit = !!(raw.world as { styleFit?: unknown }).styleFit;
    // Its settled rules (D187), likewise.
    const settledMemory = !!(raw.world as { settledMemory?: unknown }).settledMemory;
    // Its move rules (D196), likewise.
    const moves = !!(raw.world as { moves?: unknown }).moves;
    const style = styleChoiceOf(raw.world as World);
    // Road's opening (D164): the run's own, so the rebuilt roster is the one its decisions were made on; none is opening 1.
    const opening = (raw.scenario as { opening?: unknown } | undefined)?.opening;
    const { world, scenario, drafted } = def.start(w.identity.seed, C, { drafted: raw.drafted as Drafted | undefined }, { ...(economy ? { economy: economy as Economy } : {}), opening: typeof opening === 'number' ? opening : 1, tvOffers: !!(raw.world as { tvMarket?: unknown }).tvMarket, ...(style ? { style } : {}), ...(premises ? { premises } : {}), ...(presence ? { presence } : {}), ...(townMemory ? { townMemory } : {}), ...(styleFit ? { styleFit } : {}), ...(settledMemory ? { settledMemory } : {}), ...(moves ? { moves } : {}) });
    const difficulty: Difficulty = raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'standard';
    const plans = validPlans(raw.plans) ? raw.plans.map(({ result: _r, ...p }) => p) : [];
    const scripts = validScripts(raw.scripts) ? raw.scripts : [];
    game = { v: 2, engine: ENGINE_VERSION, difficulty, log: [], ...(drafted ? { drafted } : {}), ...(plans.length ? { plans } : {}), ...(scripts.length ? { scripts } : {}), world, scenario, answers: {}, answersWeek: world.week + 1, reports: [], verdict: null, draft: null };
    // The record book's facts come from the rebuilt history (D162): the run keeps its ID and is marked rebuilt, and
    // its weeks and Star Power peaks are recorded again as the replay commits each week.
    const oldRun = validRunRecord(raw.run) ? raw.run : null;
    game.run = { ...(oldRun ?? runRecordOf(game, 'older_save', String(raw.engine ?? 'an older version'))), first: null, last: null, rebuilt: String(raw.engine ?? 'an older version') };
    game.stars = sampleStars(undefined, world, world.week);
    let fallbacks = 0;
    for (const entry of [...log].sort((x, y) => x.week - y.week)) {
      if (game.verdict || entry.week !== game.world.week + 1) break;
      // The pins in force that week, as logged (Codex R9); settled ones stay, as the replay settled them.
      if (entry.plans) game.plans = [...(game.plans ?? []).filter((p) => p.result), ...structuredClone(entry.plans)];
      if (entry.scripts) game.scripts = [...(game.scripts ?? []).filter((x) => !scriptActive(x)), ...structuredClone(entry.scripts)];
      let a = entry.answers, done: TickResult | null = null;
      for (let k = 0; k < 40 && !done; k++) {
        const st = stepWeek(game.world, C, a);
        if (st.kind === 'done') done = st.result;
        else if (st.kind === 'decision') a = withProposal(a, st.decision);
        else if (st.kind === 'invalid') { fallbacks++; a = dropAnswer(a, st.key); }
        else throw new Error(st.message);
      }
      if (!done) throw new Error(`week ${calendarWeek(entry.week).weekOfYear} would not replay`);
      applyWeek(done, a);
    }
    // Pins made since the last commit aren't in the log: the save's own unsettled ones stand (Codex R9).
    const pinnedNow = validPlans(raw.plans) ? raw.plans.filter((p) => !p.result) : [];
    if (log.some((e) => e.plans !== undefined)) game.plans = [...(game.plans ?? []).filter((p) => p.result), ...pinnedNow];
    if (log.some((e) => e.scripts !== undefined)) game.scripts = [...(game.scripts ?? []).filter((x) => !scriptActive(x)), ...scripts.filter((x) => scriptActive(x))];
    // The replay must reach the week the save was at, or the run is incomplete and the original stands (Codex, I141).
    const target = (raw.world as { week: number }).week;
    if (game.world.week !== target) throw new Error(`the replay stopped at week ${calendarWeek(game.world.week + 1).weekOfYear}, short of week ${calendarWeek(target + 1).weekOfYear}`);
    // The replay records each year's facts and closes its reviews as it goes (D135 S1); which ones the player has seen is kept.
    const seen = Number.isInteger(raw.lastReviewedYear) ? { lastReviewedYear: raw.lastReviewedYear as number } : {};
    // An unread paper stays unread, if it's the last week the replay reached (Codex R12).
    const due = Number.isInteger(raw.resultsDue) && game.reports.at(-1)?.week === raw.resultsDue ? { resultsDue: raw.resultsDue as number } : {};
    // This week's decisions, made before the upgrade, come with it where this version still takes them (Codex R13): each
    // one it turns away is named for the player to make again. A draft and a card being built for this week come too.
    const thisWeek = game.world.week + 1, reentry: string[] = [];
    let answers: WeekAnswers = {};
    if (!game.verdict && raw.answersWeek === thisWeek && raw.answers && typeof raw.answers === 'object') {
      answers = structuredClone(raw.answers) as WeekAnswers;
      // Which decisions the week reaches with these answers (Codex R14): an answer to a refusal or a broken finish that
      // never comes up is stale, and one made after an answer that's turned away depends on it, so neither is kept.
      const reached = new Set<string>();
      const tracking: SimHooks = {
        ...DEFAULT_HOOKS,
        ownerDecisions: (i) => { reached.add('owner'); return DEFAULT_HOOKS.ownerDecisions(i); },
        bookCards: (i) => { reached.add('cards'); return DEFAULT_HOOKS.bookCards(i); },
        refusalResponse: (i) => { reached.add(refusalKey(i.situation)); return DEFAULT_HOOKS.refusalResponse(i); },
        recoveryDecision: (i) => { reached.add(recoveryKey(i.incident)); return DEFAULT_HOOKS.recoveryDecision(i); },
        renewalDecision: (i) => { reached.add(renewalKey(i.situation)); return DEFAULT_HOOKS.renewalDecision!(i); },
        // The week's broadcast pick (Codex, channel-6 review): reached once the cards lock in an airing week. The pick
        // itself is checked against the locked card by the engine (a bout or interview no longer on it is turned away).
        chooseBroadcast: (i) => { reached.add('broadcast'); return DEFAULT_HOOKS.chooseBroadcast ? DEFAULT_HOOKS.chooseBroadcast(i) : null; },
      };
      for (let k = 0; k < 12; k++) {
        reached.clear();
        const st = stepWeek(game.world, C, answers, tracking);
        if (st.kind === 'invalid') { reentry.push(st.key); answers = dropAnswer(answers, st.key); continue; }
        if (st.kind === 'error') { reentry.push(...answerKeys(answers)); answers = {}; reached.clear(); }
        break;
      }
      for (const key of answerKeys(answers)) {
        if (reached.has(key)) continue;
        answers = dropAnswer(answers, key);
        // Owed again because an earlier answer changed, not because it never came up.
        if (reentry.length) reentry.push(key);
      }
    }
    const kept = answerKeys(answers).length;
    // The unsaved edit and the card being built, checked as a load checks them (Codex R14); both wait if anything before them must be made again.
    const rawDraft = raw.draft as { key?: unknown; week?: unknown; value?: unknown } | null | undefined;
    const draftHere = !reentry.length && !!rawDraft && typeof rawDraft === 'object' && rawDraft.week === thisWeek;
    // An edit whose contents don't fit its decision is dropped on its own, with a notice (Codex R15).
    const editOk = draftHere && typeof rawDraft.key === 'string' && draftValueOk(rawDraft.key, rawDraft.value);
    const draft = editOk ? { draft: rawDraft as Draft } : {};
    const editDamaged = draftHere && !editOk;
    const built = reentry.length ? { damaged: false } : checkBuild(raw.build, thisWeek);
    const build = built.build ? { build: built.build } : {};
    // The owner's own bouts on an approved card that came through (Codex R14), so the week's result still credits them.
    const rawMine = raw.mine as { week?: unknown; ids?: unknown; approved?: unknown } | undefined;
    const onCard = new Set([...(answers.cards?.loop.matches ?? []), ...(answers.cards?.big?.matches ?? [])].map((m) => m.id));
    const mineIds = rawMine?.week === thisWeek && Array.isArray(rawMine.ids) ? rawMine.ids.filter((x): x is string => typeof x === 'string' && onCard.has(x)) : [];
    const approved = rawMine?.week === thisWeek && rawMine.approved === true && !!answers.cards;
    const mine = mineIds.length || approved ? { mine: { week: thisWeek, ids: mineIds, ...(approved ? { approved: true } : {}) } } : {};
    // The bouts the booker filled in a build this week (D166 polish 2): only well-formed entries are kept.
    const rawFilled = raw.filled as { week?: unknown; bouts?: unknown } | undefined;
    const sigs = (x: unknown): Record<string, string> => (rawFilled?.week === thisWeek && x && typeof x === 'object' ? Object.fromEntries(Object.entries(x as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string')) : {});
    const filledBouts = sigs(rawFilled?.bouts), ownedBouts = sigs((rawFilled as { owned?: unknown } | undefined)?.owned);
    const filled = Object.keys(filledBouts).length || Object.keys(ownedBouts).length ? { filled: { week: thisWeek, bouts: filledBouts, ...(Object.keys(ownedBouts).length ? { owned: ownedBouts } : {}) } } : {};
    const turnsLog = Array.isArray(raw.turns) ? { turns: (raw.turns as unknown[]).filter(validTurn).slice(-12) as NonNullable<Save['turns']> } : {};
    const reveals = Array.isArray(raw.revealed) ? { revealed: (raw.revealed as unknown[]).filter((x): x is string => typeof x === 'string').slice(-REVEALS_KEPT) } : {};
    const out: Save & { dropped?: Dropped } = { ...game, ...seen, ...due, ...reveals, ...turnsLog, answers, answersWeek: thisWeek, ...draft, ...build, ...mine, ...filled, ...(built.damaged || editDamaged ? { dropped: { answers: false, draft: false, keptAnswers: kept > 0, ...(built.damaged ? { build: true } : {}), ...(editDamaged ? { edit: true } : {}) } } : {}), rebuilt: { from: String(raw.engine ?? 'an older version'), fallbacks, ...(kept ? { kept } : {}), ...(reentry.length ? { reentry: [...new Set(reentry)] } : {}) } };
    return out;
  } catch (e) {
    return `it was made on an older version and couldn't be rebuilt (${e instanceof Error ? e.message : String(e)})`;
  } finally {
    game = was;
    if (screen === 'end' && !was) screen = 'title';
  }
}

/** A decision the player must make again after an upgrade, in words. */
const reentryWord = (key: string) => (key === 'owner' ? 'the office decisions' : key === 'cards' ? 'the cards' : key === 'broadcast' ? 'this week\'s broadcast pick' : key.startsWith('renewal') ? 'a contract renewal' : key.startsWith('refusal') ? 'a refusal answer' : 'a broken-finish answer');
/** Resume a save; if anything in it breaks the first screen, turn it away and go back to the picker (I111). */
function resume(saved: Save & { dropped?: Dropped }): void {
  try {
    resetViews();
    if (saved.dropped) startNotice = droppedNotice(saved.dropped);
    if (saved.rebuilt && !saved.rebuilt.seen) { startNotice = [startNotice, `This game was made on version ${saved.rebuilt.from} and rebuilt on this version by replaying your decisions, so results may differ.${saved.rebuilt.fallbacks ? ` ${saved.rebuilt.fallbacks} decision${saved.rebuilt.fallbacks === 1 ? '' : 's'} no longer fit and went to the office.` : ''}`].filter(Boolean).join(' '); if (saved.rebuilt.kept) startNotice += ' This week\'s decisions came with it.'; if (saved.rebuilt.reentry?.length) startNotice += ` Make again for this week: ${listNames([...new Set(saved.rebuilt.reentry.map(reentryWord))])}.`; saved.rebuilt.seen = true; }
    game = saved;
    savedWeek = saved.world.week;
    planAsk = null;
    planAck = null;
    // A build in progress comes back with the save, for its own week only (I120).
    const sb = saved.build;
    if (sb && sb.week === saved.world.week + 1) builds = { week: sb.week, ...(sb.started ? { started: true } : {}), ...(sb.keep?.length ? { keep: [...sb.keep] } : {}), ...(sb.loop ? { loop: { ...sb.loop, problems: [], fixes: [] } } : {}), ...(sb.big ? { big: { ...sb.big, problems: [], fixes: [] } } : {}) };
    screen = saved.verdict ? 'end' : 'play';
    afterChange();
    // A restored build must fit this week's card and roster (I121); one that doesn't is dropped, and the game goes on.
    if (step?.kind === 'decision' && step.decision.kind === 'cards') {
      const d = step.decision;
      for (const which of ['loop', 'big'] as const) {
        const b = builds[which];
        if (!b) continue;
        const problem = which === 'big' && !d.proposal.big ? 'there is no Saturday card this week' : buildProblem(assistOf(d, which), b.slots, C);
        if (problem) { delete builds[which]; startNotice = [startNotice, `The ${which === 'loop' ? 'loop' : 'Saturday'} card you were building couldn't be restored (${problem.replace(/\.$/, '')}), so it starts again from the booker's proposal.`].filter(Boolean).join(' '); }
      }
      // Continue opens the card and the bout being built (D126 F2).
      const open = sb?.tab && builds[sb.tab] ? sb.tab : builds.big ? 'big' : builds.loop ? 'loop' : null;
      if (open) cardTab = open;
      save();
    }
    focusDesk = false;
    // Continue lands on an unread paper's banner (Codex R12), else the decision's heading (D120), or the bout being built.
    focusAfter = lastPaperDue() ? 'results-title' : builds[cardTab] && step?.kind === 'decision' && step.decision.kind === 'cards' ? 'bout-title' : 'desk-title';
    render();
  } catch (e) {
    game = null;
    screen = 'title';
    rejectedSave = `it couldn't be shown (${e instanceof Error ? e.message : String(e)})`;
    render();
  }
}

// ---- the game loop -------------------------------------------------------------

/** A new campaign starts with no views, names or estimates from the last one (I114). */
function resetViews(): void {
  viewNames.clear();
  // A paper reopened in one run doesn't open in the next (Codex R12).
  resultsOpen = false;
  decemberAsked = null;
  lastOwnerView = null;
  lastBookerView = null;
  badMinutes.clear();
  cardsNotice = '';
  cardsAlert = '';
  recap = null;
  receiptCache = null;
  view = 'week';
  cardTab = 'loop';
  openBout = null;
  dialogFor = null;
  builds = { week: -1 };
  planAsk = null;
  planAck = null;
  headlinerMemo = null;
  plannerPick = null;
  plannerWeek = null;
  plannerForm = null;
}

/** Switch to a view (D134 M1), its tab focused; the calendar and the talent board now live in the Feuds and Roster views. */
function openFile(tab: View | 'calendar' | 'talent', towns: readonly string[] = []): void {
  view = tab === 'calendar' ? 'feuds' : tab === 'talent' ? 'roster' : tab;
  booksTowns = view === 'books' && towns.length ? [...new Set(towns)] : null;
  openTowns.clear();
  dialogFor = null;
  render();
  window.scrollTo({ top: 0 });
  // Opened for some towns (I207), the Books land on their recent visits; otherwise on the tab.
  const at = booksTowns ? document.getElementById('books-visits') : null;
  if (at) { at.scrollIntoView({ block: 'start' }); document.getElementById('books-visits-title')?.focus({ preventScroll: true }); }
  else document.getElementById(`tab-${view}`)?.focus({ preventScroll: true });
}
/** The towns the Books were opened for (I207): their recent visits lead the file until another file is opened. */
let booksTowns: string[] | null = null;
/** The Records section's view (D162 part 2): this season's boards, or the run's whole history. */
let recordScope: 'season' | 'all' = 'season';
/** The loop towns under a third full in a week: the weak crowds a result points at. */
const thinTowns = (r: WeekReport): string[] => [...new Set(r.nights.filter((n) => n.kind === 'loop' && n.capacity > 0 && n.attendance * 3 < n.capacity).map((n) => n.town))];

/**
 * The pay rules a fresh New Game starts with (D175): personal deals, or the legacy retainer under `?legacy`. A run started from
 * another (Replay, Draft this territory again, Restart from the same draft) inherits that run's rules instead, legacy
 * included, whatever the page was opened with (Codex, D160): `null` is an explicit legacy run, `undefined` a fresh start.
 */
const NEW_GAME_ECONOMY: Economy | null = LEGACY_DEV ? null : { version: 1 };
/**
 * A run's own rules, as a choice to inherit (D160, D158): its pay rules (null: the legacy economy) and its style (null:
 * the legacy booker).
 */
interface RunRules { economy: Economy | null; style: StyleChoice | null; /** The premise rules (D178). */ premises: boolean; /** The Presence rules (D178 slice 2). */ presence: boolean; /** The town rules (D182 release 2). */ townMemory: boolean; /** The style rules for the ring (D182 release 3). */ styleFit: boolean; /** The settled rules (D187). */ settledMemory: boolean; /** The move rules (D196). */ moves: boolean }
const rulesOf = (w: Partial<Pick<World, 'economy' | 'style' | 'promotion' | 'premises' | 'presence' | 'townMemory' | 'styleFit' | 'settledMemory' | 'moves'>> | null | undefined): RunRules => ({ economy: w?.economy ?? null, style: styleChoiceOf(w as World | undefined), premises: !!w?.premises, presence: !!w?.presence, townMemory: !!w?.townMemory, styleFit: !!w?.styleFit, settledMemory: !!w?.settledMemory, moves: !!w?.moves });
/** The style a fresh New Game starts with: the scenario's own, or the player's; none under `?legacy`. */
const newGameStyle = (def: ScenarioDef): StyleChoice | null => (STYLE_ON ? def.style ?? setup.style : null);

function newGame(seed: number, drafted?: Drafted, inherit?: RunRules, started?: () => void): void {
  const economy = inherit === undefined ? NEW_GAME_ECONOMY : inherit.economy;
  screen = 'busy';
  startNotice = '';
  setupError = '';
  confirmReplace = false;
  render();
  const drafted0 = drafted;
  setTimeout(() => {
    try {
      const def = scenarioDef(setup.scenarioId) ?? ROAD;
      const style = inherit === undefined ? newGameStyle(def) : inherit.style;
      // The premise rules (D178) come with the style rules on a new game; a run started from another keeps its own.
      const premises = inherit === undefined ? STYLE_ON : inherit.premises;
      // So do the Presence rules (D178 slice 2), which only a run with television takes.
      const presence = inherit === undefined ? STYLE_ON : inherit.presence;
      // And the town rules (D182 release 2).
      const townMemory = inherit === undefined ? STYLE_ON : inherit.townMemory;
      // And the style rules for the ring (D182 release 3).
      const styleFit = inherit === undefined ? STYLE_ON : inherit.styleFit;
      const settledMemory = inherit === undefined ? STYLE_ON : inherit.settledMemory;
      // And the move rules (D196): every scenario, its goals set for them (I276).
      const moves = inherit === undefined ? STYLE_ON : inherit.moves;
      const { world, scenario, drafted } = def.start(seed, C, drafted0 ? { drafted: drafted0 } : undefined, { ...(economy ? { economy } : {}), ...(def === ROAD && OPENING_DEV !== null ? { opening: OPENING_DEV } : {}), tvOffers: true, ...(style ? { style } : {}), ...(premises ? { premises } : {}), ...(presence ? { presence } : {}), ...(townMemory ? { townMemory } : {}), ...(styleFit ? { styleFit } : {}), ...(settledMemory ? { settledMemory } : {}), ...(moves ? { moves } : {}) });
      // The game being replaced is kept as a backup first; if it can't be, nothing is replaced (Codex, I141).
      const old = readAuto();
      const kept = old ? backUp(old, heldBackups) : null;
      if (old && !kept) {
        // Back where the player was: the draft keeps its picks (Codex R9).
        screen = drafting ? 'draft' : 'setup';
        setupError = 'There\'s no room in this browser to keep your current game as a backup, so it hasn\'t been replaced. Export it or delete old saves from Load Game, then try again.';
        focusAfter = drafting ? 'draft-error' : 'start-scenario';
        render();
        return;
      }
      if (drafting) dropDraft();
      drafting = null;
      game = { v: 2, engine: ENGINE_VERSION, difficulty: setup.difficulty, log: [], ...(setup.guide && def.guide ? { guide: { step: 'price' as const } } : {}), ...(drafted ? { drafted } : {}), world, scenario, answers: {}, answersWeek: world.week + 1, reports: [], verdict: null, draft: null };
      // The record book's facts (D162): a new run, and the opening roster's Star Power at the takeover or the draft's end.
      game.run = runRecordOf(game, 'new');
      game.stars = sampleStars(undefined, world, world.week);
      savedWeek = null;
      otherTab = false;
      lastWritten = old;
      if (testId === null) try { localStorage.setItem(LAST_KEY, String(seed)); } catch { /* a convenience only */ }
      rejectedSave = null;
      resetViews();
      afterChange();
      screen = 'play';
      heldBackups = kept ? new Set([kept]) : new Set();
      save();
      // The takeover introduction is the first thing seen, not scrolled past (Codex D133).
      introDismissed = false;
      focusDesk = false;
      focusAfter = 'intro';
    } catch (e) {
      game = null;
      screen = 'setup';
      const folded = e instanceof Error && /folded/.test(e.message);
      // Keep the number and say why beside the field (D120).
      setup.seedText = String(seed);
      setupError = folded ? `The promotion in territory ${seed} went out of business before you could take it over. Try another number.` : `Territory ${seed} couldn't be set up (${e instanceof Error ? e.message : String(e)}). Try another number.`;
      focusAfter = 'seed';
    }
    render();
    // A prepared position plays on from here (D176); it checks for itself whether the run started.
    started?.();
  }, 30);
}

function afterChange(): void {
  if (!game) return;
  step = stepScripted(game.world, game.answers);
  if (step.kind === 'decision') {
    const d = step.decision;
    if (d.kind === 'cards') { lastBookerView = { week: d.view.calendar.week, view: d.view }; for (const r of d.view.roster) viewNames.set(r.id, r.name); }
    else if (d.kind !== 'broadcast') { lastOwnerView = d.view; for (const r of [...d.view.roster, ...d.view.pool]) if (r.name) viewNames.set(r.id, r.name); }
  }
  // After a resume past the office decision, recover this week's office view (it stops before any show), so the Roster
  // and Feuds files read the decision-stage roster (I116).
  if (game.answers.owner && !(lastOwnerView && lastOwnerView.calendar.week === game.world.week + 1)) {
    const { owner: _o, ...rest } = game.answers;
    const s = stepWeek(game.world, C, rest);
    if (s.kind === 'decision' && s.decision.kind === 'owner') { lastOwnerView = s.decision.view; for (const r of [...s.decision.view.roster, ...s.decision.view.pool]) if (r.name) viewNames.set(r.id, r.name); }
  }
  if (game.draft && (step.kind !== 'decision' || step.decision.key !== game.draft.key)) game.draft = null;
  cardsNotice = '';
  cardsAlert = '';
  if (step.kind !== 'decision' || step.decision.kind !== 'cards') { badMinutes.clear(); cardTab = 'loop'; openBout = null; }
  delegateOpen = false;
  if (builds.week !== game.world.week + 1) builds = { week: game.world.week + 1 };
  if (heldCards && (heldCards.week !== game.world.week + 1 || step.kind === 'invalid' || (step.kind === 'decision' && step.decision.kind !== 'cards' && step.decision.kind !== 'owner'))) heldCards = null;
  if (heldCards && step.kind === 'decision' && step.decision.kind === 'cards') cardsNotice = restoreHeld(step.decision);
  if (step.kind === 'decision' && step.decision.kind === 'cards') autoOpenBuilder(step.decision);
  snapshotForecast(game.answers);
  // A refused week keeps the builds, so going back to the cards finds them (D126 F2).
  if (step.kind !== 'invalid' && (step.kind !== 'decision' || step.decision.kind !== 'cards')) { if (builds.loop || builds.big) builds = settled(); }
  reconcileGuide();
  focusDesk = true;
  view = 'week';
  // A first match held at the Office (Book a Feud) goes on the loop card when this week's Cards open; a later week drops it.
  if (heldPair && heldPair.week !== game.world.week + 1) heldPair = null;
  if (heldPair && step.kind === 'decision' && step.decision.kind === 'cards') {
    const { a, b } = heldPair;
    heldPair = null;
    feudBook = null;
    const desk = deskRoster();
    if (desk && (!desk.available.has(a) || !desk.available.has(b))) cardsNotice = `${nameOf(a)} vs ${nameOf(b)} was held for the Cards, but ${listNames([a, b].filter((x) => !desk.available.has(x)).map((x) => nameOf(x)))} can't work this week.`;
    else if (placePair(a, b)) cardsNotice = `${nameOf(a)} vs ${nameOf(b)} is on the loop card, as you held it: choose the winner, finish and time.`;
  }
}

/**
 * The bouts on these cards that are the owner's (D133 L3): any that differ from the booker's proposal, or that he
 * didn't propose. Noted when the cards are answered, so the week's result can say how they came out.
 */
function noteMine(at: StepResult | null, cards: WeekCards | undefined = game?.answers.cards): void {
  if (!game || at?.kind !== 'decision' || at.decision.kind !== 'cards' || !cards) return;
  const prop = at.decision.proposal, wk = game.world.week + 1;
  const pm = new Map([...prop.loop.matches, ...(prop.big?.matches ?? [])].map((m) => [m.id, m]));
  // A bout the booker filled in a build, still as he booked it, is his though it differs from his proposal (D166 polish 2).
  // A bout he locked in a build is his though it matches the proposal: he booked it.
  const filled = game.filled?.week === wk ? game.filled : { bouts: {} as Record<string, string>, owned: undefined };
  const his = (m: MatchBooking) => filled.bouts[m.id] === bookingSig(m);
  const owned = (m: MatchBooking) => filled.owned?.[m.id] === bookingSig(m);
  const same = (x: MatchBooking, y?: MatchBooking) => !!y && bookingSig(x) === bookingSig(y);
  game.mine = { week: wk, ids: [...cards.loop.matches, ...(cards.big?.matches ?? [])].filter((m) => owned(m) || (!same(m, pm.get(m.id)) && !his(m))).map((m) => m.id), ...(approvingCards ? { approved: true } : {}) };
}
/** A booking as the owner sees it: the pair, the winner, the finish, the length and the blowoff call. */
const bookingSig = (m: MatchBooking): string => [pairKeyOf(m.wrestlers[0], m.wrestlers[1]), m.plannedWinner, m.finish, m.minutes, m.blowoff ? 'b' : ''].join('|');
/** The owner approved the cards himself (Run the booker's card, Run now, Review before running): his calls say so (D166 polish 2). */
let approvingCards = false;
/**
 * A built slot is the owner's when he locked it, or chose its pairing himself (D166 polish 2); the rest the booker filled,
 * his own suggestion included.
 */
const ownerSlot = (b: Build, k: number): boolean => { const x = b.slots[k]; return !!x && (x.locked === true || (!!(x.wrestlers || x.one) && !(b.suggested ?? []).includes(k))); };
/** Note the bouts the booker filled in a finished build, as he booked them (D166 polish 2). */
function noteFilled(b: Build, card: Card): void {
  if (!game) return;
  const wk = game.world.week + 1, n = card.matches.length;
  const bouts = game.filled?.week === wk ? { ...game.filled.bouts } : {}, owned = game.filled?.week === wk ? { ...game.filled.owned } : {};
  card.matches.forEach((m, i) => {
    const k = n - 1 - i;
    if (ownerSlot(b, k)) { delete bouts[m.id]; if (b.slots[k]?.locked) owned[m.id] = bookingSig(m); else delete owned[m.id]; } else { bouts[m.id] = bookingSig(m); delete owned[m.id]; }
  });
  game.filled = { week: wk, bouts, ...(Object.keys(owned).length ? { owned } : {}) };
}
/** Credit bouts to the owner for this week (D133 L3), added to any already credited: an edit after approval (a plan's fix at Ready) keeps what came before (Codex R8). */
function addMine(ids: readonly string[]): void {
  if (!game) return;
  const wk = game.world.week + 1;
  const had = game.mine?.week === wk ? game.mine.ids : [];
  game.mine = { week: wk, ids: [...new Set([...had, ...ids])], ...(game.mine?.week === wk && game.mine.approved ? { approved: true } : {}) };
}
function answer(update: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  planAsk = null;
  const was = step;
  game.answers = update(game.answers);
  noteMine(was);
  game.draft = null;
  afterChange();
  save();
  render();
}

/** The answers with the office's proposal for every decision left this week, and where that leaves the week. */
function officeRest(start: WeekAnswers): { answers: WeekAnswers; step: StepResult } {
  let a = start;
  for (let guard = 0; guard < 40; guard++) {
    const s = stepScripted(game!.world, a);
    if (s.kind !== 'decision') return { answers: a, step: s };
    a = withProposal(a, s.decision);
  }
  return { answers: a, step: stepScripted(game!.world, a) };
}

/**
 * Hand the rest of the week to the office (D119 items 3, 4): `prep` keeps or drops the player's unsaved edit first. With
 * `run`, a finished week runs at once; otherwise the Ready screen shows the receipt.
 */
function delegate(prep: (a: WeekAnswers) => WeekAnswers, run: boolean): void {
  if (!game) return;
  const r = officeRest(prep(game.answers));
  if (run && r.step.kind === 'done') { const was = step; game.answers = r.answers; noteMine(was); game.draft = null; commitWeek(r.step.result); return; }
  answer(() => r.answers);
}

/** Approve an answer and, if nothing else is owed this week, run it (D119 item 4); a refusal or broken finish still owed opens first. */
function answerAndRun(update: (a: WeekAnswers) => WeekAnswers): void {
  if (!game) return;
  planAsk = null;
  const was = step;
  game.answers = update(game.answers);
  noteMine(was);
  game.draft = null;
  afterChange();
  if (step?.kind === 'done') { commitWeek(step.result); return; }
  save();
  render();
}

/**
 * Play ahead to the first decision of week `target` (absolute), the office deciding everything between with the normal
 * simulation (D119 item 5). Stops early at a fold, the end, a rejected answer, or (with `pause`) a refusal or broken finish.
 */
function playAhead(target: number, pause: boolean, prep: (a: WeekAnswers) => WeekAnswers, tvAnswer?: 'accept' | 'decline'): void {
  if (!game) return;
  const rows: Recap['rows'] = [];
  let a = prep(game.answers), stop = '', offer: Recap['offer'];
  // Edits kept for this week's cards are the owner's, as if approved (Codex R8).
  noteMine(step, a.cards);
  snapshotForecast(a);
  game.draft = null;
  badMinutes.clear();
  // In a long run, playing ahead also stops when the roster or the cash runway newly runs short (D135 S3): a warning
  // already true when the player pressed Play isn't repeated.
  const shortOf = () => {
    const p = game!.world.promotion;
    if (!p) return null;
    const active = p.roster.filter((id) => game!.world.wrestlers[id]?.status === 'active').length;
    if (active < C.ROSTER_FLOOR) return { kind: 'roster', text: `your roster is down to ${active} active wrestlers` };
    const recent = game!.world.history.slice(-4), outflow = recent.length ? recent.reduce((x, w) => x + w.outflow, 0) / recent.length : 0;
    if (outflow > 0 && p.cash < C.FLOOR_RUNWAY_WEEKS * outflow) return { kind: 'cash', text: `cash is down to ${dollars(p.cash)}, under ${C.FLOOR_RUNWAY_WEEKS} weeks of costs` };
    return null;
  };
  const shortAtStart = scorecard() ? shortOf() : null;
  for (let guard = 0; guard < 600; guard++) {
    if (screen === 'end') { stop = 'The scenario ended.'; break; }
    if (scorecard() && rows.length) { const short = shortOf(); if (short && short.kind !== shortAtStart?.kind) { stop = `Paused before ${weekLabel(game.world.week + 1)}: ${short.text}.`; break; } }
    if (game.world.week + 1 >= target) { stop = `Stopped at ${weekLabel(game.world.week + 1)}.`; break; }
    // December's budget is committed in its own week: Play ahead stops for it rather than let the office decide it (Codex R10).
    if (rows.length && isEventBudgetWeek(calendarWeek(game.world.week + 1), C)) { stop = `Stopped at ${weekLabel(game.world.week + 1)}: December's budget is committed this week.`; break; }
    // The First Champion's three Saturdays are the player's (D168): Play ahead stops for the announcement and the crowning.
    // Channel 6's dates are the player's (D172): Play ahead stops after each letter and before the first episode.
    if (rows.length && tvRun() && game.world.tv && ((t, wk) => wk === t.offered + 1 || wk === t.from || wk === t.review + 1 || wk === t.decide + 1)(game.world.tv, game.world.week + 1)) { stop = `Stopped at ${weekLabel(game.world.week + 1)}: ${game.world.week + 1 === game.world.tv.from ? `${game.world.tv.station.name} tapes its first episode this week.` : `${game.world.tv.station.name}'s letter is in the Inbox.`}`; break; }
    // The sandbox's station (D174): its offer is answered at the Office (a week whose Office is already confirmed plays
    // on with that answer), so Play ahead never answers it for the owner; it stops for the
    // offer, the first episode and each of the station's letters.
    if (tvOfferDue(game.world) && !a.owner) {
      // Answered in Play ahead's stop (Codex, channel-6 review): the office's other decisions as proposed, with the
      // owner's answer to the station, then on toward the week he was playing to.
      if (tvAnswer) {
        let b = a, owner: OwnerDecisions | null = null;
        for (let k = 0; k < 12 && !owner; k++) {
          const s0 = stepScripted(game.world, b);
          if (s0.kind !== 'decision') break;
          if (s0.decision.kind === 'owner') owner = s0.decision.proposal;
          else b = withProposal(b, s0.decision);
        }
        if (owner) { a = { ...b, owner: { ...owner, television: tvAnswer } }; tvAnswer = undefined; continue; }
      }
      stop = rows.length ? `Stopped at ${weekLabel(game.world.week + 1)}: ${game.world.tv!.station.name}'s offer is in the Inbox.` : `${game.world.tv!.station.name}'s offer needs your answer first.`;
      offer = { target, pause };
      break;
    }
    if (rows.length && tvMarketRun() && game.world.tv && ((t, wk) => (wk === t.from && onAir(t, wk)) || t.reviews.at(-1)?.week === wk - 1)(game.world.tv, game.world.week + 1)) { stop = `Stopped at ${weekLabel(game.world.week + 1)}: ${game.world.week + 1 === game.world.tv.from ? `${game.world.tv.station.name} tapes its first episode this week.` : `${game.world.tv.station.name}'s letter is in the Inbox.`}`; break; }
    if (rows.length && satRun() && ((wk) => THREE_SATURDAYS.dates.includes(wk) || wk === THREE_SATURDAYS.endWeek)(game.world.week + 1)) { const wk = game.world.week + 1; stop = `Stopped at ${weekLabel(wk)}: ${wk === THREE_SATURDAYS.endWeek ? 'the Saturday after he leaves decides the run.' : `${nameOf(game.scenario.visitor)} works Saturday${wk === THREE_SATURDAYS.dates.at(-1) ? ', his last date' : ''}.`}`; break; }
    if (rows.length && commissionDue(game.world)) { stop = `Stopped at ${weekLabel(game.world.week + 1)}: the championship is announced this week.`; break; }
    if (rows.length && champRun() && ((t) => t?.holder === null && t.crowning !== undefined && game!.world.week + 1 >= t.crowning && calendarWeek(game!.world.week + 1).isBigShowWeek)(titleOf(game.world))) { stop = `Stopped at ${weekLabel(game.world.week + 1)}: the first champion is crowned this Saturday.`; break; }
    const s = stepScripted(game.world, a);
    if (s.kind === 'decision') {
      if (pause && (s.decision.kind === 'refusal' || s.decision.kind === 'recovery')) { stop = `Paused in ${weekLabel(game.world.week + 1)}: ${s.decision.kind === 'refusal' ? 'a wrestler refuses' : 'a broken finish'} for you to decide.`; break; }
      a = withProposal(a, s.decision);
      continue;
    }
    if (s.kind !== 'done') { stop = 'Stopped: something needs your attention.'; break; }
    if (planStops(s.result)) { stop = `Paused in ${weekLabel(game.world.week + 1)}: this week's cards break your plan. Its decisions are kept for you to fix or run.`; break; }
    planAck = null;
    const rep = applyWeek(s.result, a);
    a = {};
    const notes = [
      ...rep.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => `${n.day}: ${m.a} vs ${m.b}, broken finish`)),
      ...rep.feudsEnded.map((f) => `${f.a} vs ${f.b} ${f.how === 'blowoff' ? 'blown off' : 'ended'}`),
      ...rep.cancelled.map((c) => `cancelled: ${c}`),
      ...(rep.title ?? []),
      ...(rep.plans ?? []).map((p) => `your plan ${p.met ? 'kept' : 'missed'}: ${p.why}`),
    ];
    rows.push({ label: weekLabel(rep.week, false), gate: rep.nights.reduce((x, n) => x + n.gate, 0), net: rep.cashAfter - rep.cashBefore, notes });
    // A new champion or a vacancy is worth seeing as it happens, not found months later (Codex R11, D136).
    if (s.result.events.some((e) => e.type === 'title_change' || e.type === 'title_vacated')) { stop = `Paused after ${weekLabel(s.result.summary.calendar.week)}: ${titleOf(s.result.world)?.holder ? `${nameIn(s.result.world, titleOf(s.result.world)!.holder)} is the new champion` : `the ${titleOf(s.result.world)?.name ?? 'championship'} is vacant`}.`; break; }
    // The year's end is a checkpoint (D135 S3): playing stops at its review.
    if (dueReview()) { stop = `${yearName(dueReview()!.year)} is over: its review is ready.`; break; }
  }
  game.answers = a;
  recap = { rows, stop, ...(offer ? { offer } : {}) };
  if (rows.length && screen !== 'end' && !dueReview()) { turnFor = { week: game.world.week + 1, kind: 'road' }; game.turns = [...(game.turns ?? []).filter((t) => t.week !== turnFor!.week), { week: turnFor.week, kind: 'road' as const }].slice(-12); }
  afterChange();
  save();
  render();
  window.scrollTo({ top: 0 });
}

function withProposal(a: WeekAnswers, d: Decision): WeekAnswers {
  switch (d.kind) {
    case 'owner': return { ...a, owner: d.proposal };
    case 'cards': return { ...a, cards: d.proposal };
    case 'refusal': return { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
    case 'recovery': return { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
    case 'renewal': return { ...a, renewals: { ...a.renewals, [d.key]: d.proposal } };
    case 'broadcast': return { ...a, broadcast: d.proposal };
  }
}

/** How a bout came out across its nights, from the report: "Calder beat The Weasel by DQ on all four nights (3★ critic)". */
function boutOutcome(rep: WeekReport, id: string, nm: (id: string) => string = nameOf): string | null {
  const ms = rep.nights.flatMap((n) => n.matches.filter((m) => m.id === id));
  if (!ms.length) return null;
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six'];
  const by = new Map<string, number>();
  for (const m of ms) by.set(m.winner ?? '', (by.get(m.winner ?? '') ?? 0) + 1);
  const crit = ms.map((m) => m.critic).filter((x): x is number => x !== null);
  // The critic's stars and the booker's forecast, each named, so the two sources don't read as one (D159), and set
  // against each other on one basis (I207): the critic's average over the nights the bout ran, beside the booker's
  // pre-show range widened for how far a critic's stars swing over that many nights, with where the result landed.
  const fc = rep.forecast?.bouts?.[id], m1 = ms[0]!;
  const sameBout = !!fc && (!fc.pair || [nm(fc.pair[0]), nm(fc.pair[1])].sort().join('|') === [m1.a, m1.b].sort().join('|'));
  const avg = crit.length ? q4(crit.reduce((x, y) => x + y, 0) / crit.length) : 0;
  const cr = fc && sameBout && !blind() && crit.length ? criticRange(fc, crit.length) : null;
  // The recap gives the critic's stars, and the booker's estimate only when the result fell outside it (the owner's
  // review of the paper): a range already says a rating is uncertain, and an in-range result needs no comment. A bout
  // over several nights is set against the estimate for their average, and says so.
  const off = !cr ? null : avg < cr.low ? 'below' : avg > cr.high ? 'above' : null;
  const est = cr ? (cr.low === cr.high ? `about ${starText(cr.low)}` : `${starText(cr.low).replace('★', '')}–${starText(cr.high)}`) : '';
  const stars = crit.length ? `. Critic ${starText(avg)}${crit.length > 1 ? ' average' : ''}${off ? ` · ${off === 'below' ? 'Below' : 'Above'} the booker's ${est} estimate${crit.length > 1 ? ` for the ${words[crit.length] ?? crit.length}-night average` : ''}` : ''}` : '';
  const m0 = ms[0]!;
  const all = ms.length > 1 ? ` on all ${words[ms.length] ?? ms.length} nights` : '';
  if (by.size === 1) {
    const w = m0.winner;
    if (!w) return `${m0.a} and ${m0.b} went to a no contest${all}${stars}`;
    const fin = m0.finish === 'clean' ? 'clean' : m0.finish === 'dq' ? 'by DQ' : m0.finish === 'dirty' ? 'with a dirty finish' : m0.finish;
    return `${w} beat ${w === m0.a ? m0.b : m0.a} ${fin}${all}${stars}`;
  }
  return `${[...by].map(([w, k]) => `${w || 'no contest'} ${k} of ${ms.length}`).join(', ')}${stars}`;
}
/**
 * One line for each owner decision that changed something this week (D133 L3), in the order they matter: a refusal's
 * answer and what came of it, the bouts the owner booked and how they came out, and pointers to the Books or the
 * Inbox when a cash swing or a broken finish makes them worth opening. Plans kept or missed have their own line.
 */
function decisionLines(g: Save, result: TickResult, rep: WeekReport, used: WeekAnswers): NonNullable<WeekReport['decisions']> {
  const out: NonNullable<WeekReport['decisions']> = [];
  const name = (id: string) => nameIn(result.world, id);
  const mine = g.mine?.week === g.world.week + 1 ? g.mine.ids : [];
  // The main events: the bouts the owner books himself (the booker fills the rest when he finishes a card).
  const mains = [used.cards?.big?.matches.at(-1), used.cards?.loop.matches.at(-1)].filter((m): m is MatchBooking => !!m);
  const told = new Set<string>();
  // The refuser's words come from the division (backlog 34), from the world as the week left it.
  const RESPONSE = (x: Pronouns): Record<string, string> => ({ pay: `you paid ${x.him}`, change_finish: 'you changed the finish', threaten: `you leaned on ${x.him}`, call_bluff: `you called ${x.his} bluff` });
  const OUTCOME = (x: Pronouns): Record<string, string> => ({ finish_changed: '', paid_off: `, and ${x.he} agreed to do the job`, complied: `, and ${x.he} gave in` });
  // A refusal still standing is settled on one night (Codex R10): say that, then how it ended, so the two never read as one.
  const STANDING = (x: Pronouns): Record<string, string> => ({ pay: ', but the money didn\'t settle it: it came down to one night', threaten: `, but ${x.he} didn't back down: it came down to one night`, call_bluff: ': it came down to one night' });
  for (const e of result.events.filter((x) => x.type === 'refusal')) {
    const p = e.payload as { matchId: string; wrestlerId: string; response: string; outcome: string; cost?: number };
    const res = boutOutcome(rep, p.matchId, name);
    const cost = p.response === 'pay' && p.cost ? ` ${dollars(p.cost)}` : '';
    const broke = rep.nights.some((n) => n.matches.some((m) => m.id === p.matchId && m.broken));
    const x = pronounsOf(result.world.characters[p.wrestlerId]);
    const ended = p.outcome !== 'bluff_called' ? '' : broke ? ` ${x.He} went into business for ${x.himself} and broke the finish.` : ` In the end ${x.he} did the job.`;
    out.push({ bout: p.matchId, text: `${name(p.wrestlerId)} refused ${x.his} loss: ${RESPONSE(x)[p.response] ?? p.response}${cost}${p.outcome === 'bluff_called' ? STANDING(x)[p.response] ?? '' : OUTCOME(x)[p.outcome] ?? ''}.${ended} ${res ? `${res}.` : ''}`.trim() });
    // the same wrestler elsewhere on the week's cards, as booked
    const elsewhere = rep.nights.flatMap((n) => n.matches.filter((m) => m.id !== p.matchId && (m.a === name(p.wrestlerId) || m.b === name(p.wrestlerId))).map((m) => ({ n, m })));
    told.add(p.matchId);
    const sat = elsewhere.find((x) => x.n.kind !== 'loop');
    if (sat && sat.m.id) {
      // "As booked" only when it went the way the approved card had it: no refusal of its own, no broken finish (Codex R8).
      const bk = used.cards?.big?.matches.find((m) => m.id === sat.m.id);
      const asBooked = !!bk && !sat.m.broken && sat.m.winner === name(bk.plannedWinner) && sat.m.finish === bk.finish
        && !result.events.some((x) => x.type === 'refusal' && (x.payload as { matchId?: string }).matchId === sat.m.id);
      out[out.length - 1]!.text += ` ${sat.n.kind === 'tentpole' ? 'At the Classic' : 'On Saturday'}${asBooked ? ', as booked' : ''}: ${boutOutcome(rep, sat.m.id, name) ?? ''}.`;
      told.add(sat.m.id);
    }
  }
  // the main events the owner booked (changed from the booker's), each said once
  for (const m of mains.filter((x) => mine.includes(x.id) && !told.has(x.id))) {
    const res = boutOutcome(rep, m.id, name);
    const where = used.cards?.big && m === used.cards.big.matches.at(-1) ? (used.cards.big.kind === 'tentpole' ? 'Your Classic main event' : 'Your Saturday main event') : 'Your loop main event';
    if (res) { out.push({ bout: m.id, text: `${where}${m.blowoff ? ', a blowoff' : ''}: ${res}.` }); told.add(m.id); }
  }
  // the booker's main events the owner approved as they stood (D166 polish 2): approved, not booked
  if (g.mine?.week === g.world.week + 1 && g.mine.approved) {
    for (const m of mains.filter((x) => !mine.includes(x.id) && !told.has(x.id))) {
      const res = boutOutcome(rep, m.id, name);
      const where = used.cards?.big && m === used.cards.big.matches.at(-1) ? (used.cards.big.kind === 'tentpole' ? 'Classic main event' : 'Saturday main event') : 'loop main event';
      if (res) { out.push({ bout: m.id, text: `You approved the booker's ${where}${m.blowoff ? ', a blowoff' : ''}: ${res}.` }); told.add(m.id); }
    }
  }
  // a cash swing worth a look in the Books
  const net = rep.cashAfter - rep.cashBefore;
  const prior = g.reports.slice(-4, -1).map((r) => Math.abs(r.cashAfter - r.cashBefore));
  const typical = prior.length ? prior.reduce((x, y) => x + y, 0) / prior.length : 0;
  if (net < 0 || (typical > 0 && Math.abs(net) > 2 * typical)) out.push({ text: `Cash ${net >= 0 ? '+' : '−'}${dollars(Math.abs(net))} this week${rep.budget && !rep.budget.adjusted ? ', with the December budget paid' : ''}.`, go: 'books' });
  // a broken finish: the Inbox has what was said about it
  const broken = rep.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => `${m.a} vs ${m.b} (${n.day})`));
  if (broken.length) out.push({ text: `A broken finish: ${[...new Set(broken)].join(', ')}.`, go: 'inbox' });
  return out;
}

/** Record a played week: its report, the new world, a fresh set of answers, and the verdict at the end. */
/**
 * The forecasts the player saw for the week about to run (D125 E5, I126): the office's crowds at the price in `answers`,
 * and the booker's stars for every bout on the approved cards. Only from views taken this week.
 */
function forecastFor(g: Save, answers: WeekAnswers): WeekForecast {
  const wk = g.world.week + 1, out: WeekForecast = {};
  const chosen = answers.owner?.ticketPrice ?? g.world.promotion?.ticketPrice;
  if (lastOwnerView && lastOwnerView.calendar.week === wk && chosen !== undefined) {
    const f = priceForecast(lastOwnerView, chosen, C, loopTowns(lastOwnerView.calendar));
    if (f) { out.price = chosen; out.towns = Object.fromEntries(f.towns.map((t) => [townIn(g.world, t.townId), { low: t.low, mid: t.mid, high: t.high, floorOnly: t.floorOnly }])); }
  }
  const cards = answers.cards;
  if (lastBookerView && lastBookerView.week === wk && cards) {
    const bouts: NonNullable<WeekForecast['bouts']> = {};
    for (const cd of [cards.loop, cards.big]) {
      if (!cd) continue;
      cd.matches.forEach((m, i) => {
        const f = forecastBout({ view: lastBookerView!.view }, cd.kind, m.wrestlers, cd.matches.length - 1 - i, cd.matches.length, m.minutes, cd.allocation?.[i]);
        if (f) bouts[m.id] = { low: f.stars.low, mid: f.stars.mid, high: f.stars.high, recommended: f.recommended, pair: [nameIn(g.world, m.wrestlers[0]), nameIn(g.world, m.wrestlers[1])] };
      });
    }
    out.bouts = bouts;
    out.heat = Object.fromEntries([...lastBookerView.view.pairs.values()].filter((x) => x.program).map((x) => [pairKeyOf(x.a, x.b), x.estHeat]));
  }
  return out;
}
/**
 * Keep the forecasts as the decisions are made (I126): each answer updates its part, and a part stays when its view
 * isn't available any more (after a reload), so what runs is set against what the player approved.
 */
function snapshotForecast(answers: WeekAnswers): void {
  if (!game) return;
  const wk = game.world.week + 1, now = forecastFor(game, answers);
  const prev = game.forecast?.week === wk ? game.forecast.value : {};
  const value: WeekForecast = { ...prev, ...(now.towns ? { towns: now.towns, price: now.price } : {}), ...(now.bouts ? { bouts: now.bouts, heat: now.heat } : {}) };
  if (value.towns || value.bouts) game.forecast = { week: wk, value };
}

function applyWeek(result: TickResult, used: WeekAnswers = game!.answers): WeekReport {
  const g = game!;
  // The decisions that played this week, so the run can be rebuilt on a later version (D132 K1).
  g.log = [...(g.log ?? []), { week: g.world.week + 1, answers: structuredClone(used) as WeekAnswers, ...pinsChanged(g) }];
  // Whatever way the first week was played (even delegated from the price step), the guide moves on to its result (Codex, I141).
  if (g.guide && g.guide.step !== 'result') g.guide = { step: 'result' };
  const forecast = g.forecast?.week === g.world.week + 1 ? g.forecast.value : undefined;
  delete g.forecast;
  const rep: WeekReport = { ...weekReport(g.world, result), ...(forecast ? { forecast } : {}) };
  const lines = decisionLines(g, result, rep, used);
  if (lines.length) rep.decisions = lines;
  delete g.mine;
  delete g.filled;
  if (g.plans?.length || g.scripts?.length) {
    const played = result.events.filter((e) => e.type === 'match_result').map((e) => ({ a: e.participants[0]!, b: e.participants[1]!, winner: (e.payload.winnerId as string | null) ?? null, finish: String(e.payload.finish) }));
    // A blowoff booked as a big show's main event, its last bout: what a headliner plan promises (Codex R8).
    const mainBlowoffs = new Set(result.events.filter((e) => e.type === 'match_result' && e.payload.cardKind !== 'loop' && e.payload.index === Number(e.payload.matchCount) - 1 && (e.payload.booked as { blowoff?: boolean } | undefined)?.blowoff === true).map((e) => pairKeyOf(e.participants[0]!, e.participants[1]!)));
    const ended = result.events.filter((e) => e.type === 'blowoff' || (e.type === 'program_end' && e.payload.reason === 'apart')).map((e) => ({ a: e.participants[0]!, b: e.participants[1]!, how: e.type === 'blowoff' ? 'blowoff' as const : 'apart' as const, ...(e.type === 'blowoff' && mainBlowoffs.has(pairKeyOf(e.participants[0]!, e.participants[1]!)) ? { main: true } : {}) }));
    const roster = new Set(result.world.promotion?.roster ?? []);
    const out = settlePlans(g.plans ?? [], g.world.week + 1, played, ended, (id) => roster.has(id), { name: (id) => nameIn(result.world, id), pronouns: (id) => pronounsOf(result.world.characters[id]) });
    g.plans = out.plans;
    if (g.scripts?.length) g.scripts = settleScripts(g.scripts, g.world.week + 1, played, ended, (id) => roster.has(id), { name: (id) => nameIn(result.world, id) });
    if (out.settled.length) rep.plans = out.settled.map((p) => ({ text: planText(p, { name: (id) => nameIn(result.world, id) }, showName), met: p.result!.met, why: p.result!.why }));
  }
  // The Saturday's bill as it was advertised (I202): the approved card, the names as billed that week, the week's price.
  if (used.cards?.big) {
    const big = used.cards.big, price = used.owner?.ticketPrice ?? g.world.promotion?.ticketPrice ?? result.world.promotion?.ticketPrice ?? 0;
    g.bills = [...(g.bills ?? []).filter((b) => b.week !== rep.week), billOf(big.matches, billSource(rep.week, big.kind === 'tentpole' ? 'tentpole' : 'big', price,
      // The premise the pair was sold on: its program's going into the week, or the one it opened on this week.
      g.world.premises ? (a, b) => premiseOf(g.world.relationships.find((r) => r.key === pairKeyOf(a, b))) ?? premiseOpened(result.events, a, b) : undefined))];
    issueCards(g, result, rep);
  }
  // The week's checks from its ledger (D179 slice 1), numbered on from the last.
  g.pay = recordPay(g.pay, rep.week, result.ledger, result.events);
  countSeen(g, result); // before this week's report joins, so an older save's count from its reports isn't doubled
  g.reports.push(rep);
  // A run of many years keeps the last 8 weeks in full and older ones without their inbox and forecasts (D135 S3).
  if (scorecard()) g.reports = compactReports(g.reports);
  // The year's facts, recorded as the week commits; after week 52 the year closes into its review (D135 S1).
  g.year = recordWeek(g.year, rep);
  // Each wrestler's baseline for the year's most improved, in his first week on the roster that year (Codex R11).
  if (scorecard()) recordGrowth(g, result.world);
  if (closesYear(rep.week)) {
    const improved = scorecard() ? improvedOf(g, result.world) : undefined;
    g.reviews = [...(g.reviews ?? []), { ...closeYear(g.year, result.world), ...(improved ? { improved } : {}) }];
    delete g.year;
  }
  g.world = result.world;
  // The record book's facts at the same post-week checkpoint (D162): the roster's Star Power, and the run's weeks.
  g.stars = sampleStars(g.stars, result.world, result.world.week);
  if (g.run) g.run = runWeek(g.run, rep.week);
  g.answers = {};
  g.answersWeek = result.world.week + 1;
  g.draft = null;
  badMinutes.clear();
  if (runDef().over(g.scenario, result.world)) {
    g.verdict = runDef().judge(g.scenario, result.world, result.events);
    screen = 'end';
  }
  return rep;
}

function commitWeek(result: TickResult): void {
  if (!game) return;
  // The one plan check (I141): the week's decisions stay as they are, and the desk shows the question.
  if (planStops(result)) { afterChange(); focusAfter = 'plan-ask'; save(); render(); return; }
  planAck = null;
  applyWeek(result);
  // The week's results come first, the morning after (D140); the first-week guide shows its own result instead, unless
  // the run ended that week: then the guide is over and the last paper leads to the finale (Codex R14).
  if (game.verdict && game.guide) { delete game.guide; setFlag(GUIDE_KEY); }
  if (!game.guide) game.resultsDue = game.reports.at(-1)!.week;
  resultsOpen = false;
  const ran = game.reports.at(-1)!;
  if (game.resultsDue === ran.week && ran.nights.some((n) => n.kind !== 'loop') && !showAutoOff() && billOfWeek(ran.week)) {
    dialogFor = { kind: 'show', week: ran.week, back: 'results-bill' };
    showSheet = 'poster';
    showFileFirst = true;
  } else if (game.resultsDue !== undefined) focusAfter = 'results-title';
  recap = null;
  afterChange();
  save();
  render();
  window.scrollTo({ top: 0 });
}

function setDraft(key: string, value: unknown, rerender = true): void {
  if (!game) return;
  game.draft = { key, week: game.world.week + 1, value };
  save();
  if (rerender) render();
}
function draftFor<T>(key: string, init: () => T): T {
  if (!game!.draft || game!.draft.key !== key || game!.draft.week !== game!.world.week + 1) game!.draft = { key, week: game!.world.week + 1, value: init() };
  return game!.draft.value as T;
}

// ---- rendering -------------------------------------------------------------------

function render(): void {
  const app = document.getElementById('app')!;
  const focusedId = document.activeElement instanceof HTMLElement && document.activeElement.id ? document.activeElement.id : null;
  const newDecision = focusDesk;
  focusDesk = false;
  // A tab whose game was moved on in another tab stops here: nothing it does would be kept (I141).
  if (otherTab && game && (screen === 'play' || screen === 'end')) {
    app.replaceChildren(h('section', { class: 'panel desk stale-tab', 'aria-labelledby': 'stale-title' },
      h('h2', { id: 'stale-title', tabindex: -1 }, 'This game is open in another tab'),
      h('p', {}, 'It was saved from another tab after this one, so this tab has stopped: anything done here wouldn\'t be kept. Reload to pick up where the other tab left off.'),
      h('div', { class: 'row' }, h('button', { class: 'primary', id: 'reload-tab', onclick: () => window.location.reload() }, 'Reload'))));
    document.getElementById('stale-title')?.focus();
    return;
  }
  applyMotion();
  if (ARENA_PREVIEW && !game) { app.replaceChildren(arenaPreview()); return; }
  app.replaceChildren(...(screen === 'title' ? titleScreen() : screen === 'owner' ? ownerScreen() : screen === 'load' ? loadScreen() : screen === 'setup' ? setupScreen() : screen === 'busy' ? [h('p', { class: 'loading-screen', role: 'status', id: 'busy' }, busyText ?? 'Setting up the territory…')] : screen === 'draft' ? draftScreen() : screen === 'end' ? (lastPaperDue() ? playScreen() : endScreen()) : playScreen()));
  watchBar();
  if (feedback) {
    const dlg = feedbackDialog();
    app.append(dlg);
    (dlg as HTMLDialogElement).showModal();
    // Focus follows the form: the text box when it opens, the title while it sends, then the outcome.
    const f = feedback;
    const t = f.status === 'sent' ? 'feedback-cancel' : f.status === 'failed' ? 'feedback-error' : f.status === 'sending' ? 'feedback-title-h' : 'feedback-text';
    document.getElementById(t)?.focus();
    return;
  }
  if (screen === 'setup' && confirmReplace) { app.append(replaceDialog()); (document.getElementById('replace-dialog') as HTMLDialogElement).showModal(); return; }
  // The guide's control is outlined on every render, before any early return (D132 K2).
  { const t = screen === 'play' ? guideTarget() : null; if (t) document.getElementById(t)?.classList.add('coach-target'); }
  // A matchup just picked brings its whole bout into view, from its title down to the forecast, where the bout fits
  // above the bar (the desk review: the forecast was left under it); the focus still goes to the next decision.
  const wholeBout = boutIntoView; boutIntoView = false;
  const editor = wholeBout ? document.querySelector<HTMLElement>('.bout-editor') : null;
  const barH = document.getElementById('action-bar')?.getBoundingClientRect().height ?? 0;
  if (focusAfter && editor && editor.getBoundingClientRect().height <= window.innerHeight - barH - 64) {
    const at = document.getElementById(focusAfter);
    const el = at && at.matches('fieldset, .bout-step') ? at.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled])') ?? at : at;
    focusAfter = null;
    el?.focus({ preventScroll: true });
    editor.scrollIntoView({ block: 'start' });
    return;
  }
  if (focusAfter) {
    const at = document.getElementById(focusAfter);
    // A step or the feud call is a fieldset: focus lands on its first option, so the next choice is one key away (D133 L2).
    const el = at && at.matches('fieldset, .bout-step') ? at.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled])') ?? at : at;
    focusAfter = null;
    // A whole step comes into view above the bar where it fits (the page's scroll padding is the bar's height), so its
    // options aren't cut off under the bar on a phone; anything else is centred on its focus.
    if (el && at && at !== el && at.getBoundingClientRect().height <= window.innerHeight * 0.6) { el.focus({ preventScroll: true }); at.scrollIntoView({ block: 'nearest' }); return; }
    el?.focus();
    if (el) { el.scrollIntoView({ block: at && at !== el ? 'center' : 'nearest' }); return; }
  }
  if (dialogFor && game && (screen === 'play' || screen === 'end')) {
    const back = dialogFor.kind === 'week' || dialogFor.kind === 'wrestler' || dialogFor.kind === 'show' || dialogFor.kind === 'pay' || dialogFor.kind === 'bout' || isWorldCard(dialogFor) ? dialogFor.back : undefined;
    const file = dialogFor.kind === 'wrestler' ? dialogFor : null, show = dialogFor.kind === 'show' ? dialogFor : null, world = isWorldCard(dialogFor) ? dialogFor : null, pay = dialogFor.kind === 'pay' ? dialogFor : null;
    const dlg = h('dialog', { class: file ? 'file-dialog talent-file' : show ? 'file-dialog show-file' : pay ? 'file-dialog show-file pay-file' : world ? `file-dialog talent-file world-card wc-${world.kind}` : 'file-dialog', id: 'file-dialog', 'aria-labelledby': 'dialog-title', onclose: () => {
      dialogFor = null;
      // The Show File that opened after a big show closes onto the results, drawn now so their pictures reveal (I225).
      if (showFileFirst) { showFileFirst = false; render(); }
      // Back to the same week in the Books (D159): its row, else the occupancy chart it was opened from.
      // A wrestler card opened from the feud planner goes back to its View profile link (D161); one opened from his
      // name goes back to that name (I201).
      const named = file && !back && file.at !== undefined ? document.querySelectorAll<HTMLElement>(`button.name[data-wrestler="${file.id}"]`)[file.at] ?? null : null;
      const to = back ? document.getElementById(back) ?? document.getElementById('trend-occupancy') : named;
      // After the dialog hands focus back to whatever opened it (a chart cell can't hold it).
      if (to) setTimeout(() => { to.scrollIntoView({ block: 'center' }); to.focus({ preventScroll: true }); }, 0);
    } },
      file || show || world || pay ? h('div', { class: 'tf-tabs' }, h('span', { class: 'tf-tab label', id: 'card-tab' }, `${profile().shortName} · ${show ? 'Show File' : world ? WORLD_TABS[world.kind] : pay ? 'Pay Envelope' : 'Talent File'}`),
        h('button', { class: 'tf-close', id: 'dialog-close', onclick: () => (document.getElementById('file-dialog') as HTMLDialogElement).close() }, ic('close', 13), 'Close')) :
      h('div', { class: 'row', style: 'justify-content: space-between' }, h('span', { class: 'label' }, dialogFor.kind === 'save' ? 'Your saves' : dialogFor.kind === 'plan' ? 'Your plans' : dialogFor.kind === 'bout' ? 'Bout record' : 'Your books'),
        h('button', { class: 'ghost', id: 'dialog-close', onclick: () => (document.getElementById('file-dialog') as HTMLDialogElement).close() }, dialogFor.kind === 'week' && dialogFor.back ? [ic('back', 14), 'Back to the Books'] : dialogFor.kind === 'bout' && dialogFor.back?.startsWith('open-bout') ? 'Back to the results' : 'Close')),
      dialogFor.kind === 'save' ? saveAsDialog() : dialogFor.kind === 'plan' ? planDialog(dialogFor.who) : dialogFor.kind === 'wrestler' ? wrestlerFile(dialogFor.id) : dialogFor.kind === 'show' ? showFile(dialogFor.week) : dialogFor.kind === 'pay' ? payFile(dialogFor.id, dialogFor.week) : world ? worldCard(world) : dialogFor.kind === 'week' ? weekFile(dialogFor.week) : dialogFor.kind === 'bout' ? boutFile(dialogFor.week, dialogFor.id) : null) as HTMLDialogElement;
    app.append(dlg);
    dlg.showModal();
    if (dialogFocus) { document.getElementById(dialogFocus)?.focus(); dialogFocus = null; }
    // A talent file opens on its heading, so nothing on the sheet is outlined before it's read (I201).
    else if (file || show || world || pay) document.getElementById('dialog-title')?.focus();
    if (dialogFor.kind === 'week' && dialogFor.night) {
      const n = document.getElementById(`past-${dialogFor.week}-${dialogFor.night}`) as HTMLDetailsElement | null;
      if (n) { n.open = true; n.scrollIntoView({ block: 'start' }); n.querySelector('summary')?.focus({ preventScroll: true }); n.classList.add('flash'); }
    }
    return;
  }
  if (newDecision) {
    // A new decision: bring its heading into view and give it focus (I111).
    const head = document.getElementById('desk-title');
    head?.scrollIntoView({ block: 'start' });
    head?.focus({ preventScroll: true });
  } else if (focusedId) {
    // The same decision, re-rendered: keep the control and the scroll position.
    document.getElementById(focusedId)?.focus({ preventScroll: true });
  }
}

// ---- the title screen and New Game (D120) -------------------------------------------------

/**
 * The autosave Continue would resume, as text and description: loadable as it is or by a rebuild, and not finished,
 * unless its final paper is still unread (Codex R13). `inPlay`: only a run still in play (replacing one asks first).
 * Nothing is rebuilt to show the title; Continue does that (Codex, I141).
 */
function resumableSave(inPlay = false): { text: string; info: SaveInfo } | null {
  const text = readAuto();
  if (!text) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return null; }
  const info = infoOf(parsed);
  return (info.status === 'ok' || info.status === 'rebuild') && (!info.finished || (!inPlay && info.paperDue)) ? { text, info } : null;
}
/** Why the autosave can't be continued, if it can't: shown on the title with Discard (which backs it up first). */
function autosaveProblem(): string | null {
  const text = readAuto();
  if (!text) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return 'it could not be read'; }
  const i = infoOf(parsed);
  return i.status === 'damaged' || i.status === 'dev' || i.status === 'redraft' ? i.reason ?? 'it is damaged' : null;
}
function goTitle(focus: string): void { leaveTest(); screen = 'title'; dialogFor = null; confirmReplace = false; focusAfter = focus; render(); window.scrollTo({ top: 0 }); }
function goSetup(): void { screen = 'setup'; focusAfter = 'setup-title'; render(); window.scrollTo({ top: 0 }); }

/** The title (D120): the wordmark, one line, and the menu framed by a thin rule. Continue leads when there is a game to resume. */
function titleScreen(): HTMLElement[] {
  const saved = rejectedSave === null ? resumableSave() : null;
  return [h('section', { class: 'title-screen', 'aria-labelledby': 'title-word' },
    raw(titleArtSvg(), 'title-art-wrap'),
    h('div', { class: 'cover' },
      h('p', { class: 'kicker' }, SITE_MODE === 'demo' ? 'Official program · Demo' : 'Official program · Beta'),
      h('h1', { class: 'title-word', id: 'title-word' }, 'Payoff'),
      h('p', { class: 'tagline' }, 'Every feud. Every card. Every crowd.')),
    h('nav', { class: 'menu', 'aria-label': 'Main menu' },
      // The public demo (D176 B4): one action into a game, until there's one to continue.
      SITE_MODE === 'demo' && !saved ? h('div', { class: 'menu-item' },
        h('button', { class: 'primary', id: 'play-demo', 'aria-describedby': 'play-demo-detail', onclick: playDemo }, ic('play', 16), 'Play Demo'),
        h('p', { class: 'note', id: 'play-demo-detail' }, `${ROAD.title} on Easy: take over a 1950s territory in October and build to its December show.`)) : null,
      saved ? h('div', { class: 'menu-item' },
        h('button', { class: 'primary', id: 'continue', 'aria-describedby': 'continue-detail', onclick: continueAuto }, ic('play', 16), saved.info.finished ? 'Read the final paper' : 'Continue'),
        h('p', { class: 'note', id: 'continue-detail' }, `${infoLine(saved.info)}${saved.info.status === 'rebuild' ? ' · rebuilt on this version when you continue' : ''}`))
        : ((old) => old ? h('div', { class: 'menu-item stack', id: 'autosave-old', style: 'gap: 6px' },
          h('p', { class: 'note' }, h('b', {}, 'Your last game: '), infoLine(old.info)),
          h('p', { class: 'note', id: 'autosave-old-why' }, oldSaveText(old.info)),
          h('div', { class: 'row', style: 'justify-content: center' },
            h('button', { id: 'autosave-export', onclick: (e: Event) => runExport(e.currentTarget as HTMLButtonElement, withName(old.text, null), fileName(old.info), (m) => { titleNotice = m; render(); }) }, 'Export original'),
            old.info.territory !== null ? h('button', { id: 'autosave-restart', onclick: () => startOver(old.info, old.parsed) }, startOverLabel(old.info)) : null),
          titleNotice ? h('p', { class: 'msg', role: 'status', id: 'title-notice' }, titleNotice) : null) : null)(rejectedSave === null ? oldAutosave() : null),
      // A roster draft left open (save test, 0.46.0): its own way back, apart from the campaign above.
      ((dr) => dr ? h('div', { class: 'menu-item' },
        h('button', { class: saved ? '' : 'primary', id: 'resume-draft', 'aria-describedby': 'resume-draft-detail', onclick: resumeDraft }, ic('play', 16), 'Resume roster draft'),
        h('p', { class: 'note', id: 'resume-draft-detail' }, `${scenarioDef(dr.setup.scenarioId)?.title ?? 'A Year From Scratch'} · territory ${dr.seed} · ${dr.picks.length} pick${dr.picks.length === 1 ? '' : 's'} · ${dr.left >= 0 ? `${dollars(dr.left)} left` : `${dollars(-dr.left)} over`} · ${Cap(dr.setup.difficulty)}`))
        : draftNotice ? h('p', { class: 'msg', role: 'status', id: 'draft-notice' }, draftNotice) : null)(storedDraft()),
      // Always offered: it's the way in to Import, even in an empty browser (Codex, I141).
      h('div', { class: 'menu-item' }, h('button', { id: 'load-game', onclick: () => { screen = 'load'; loadNotice = ''; focusAfter = 'load-title'; render(); } }, 'Load Game')),
      h('div', { class: 'menu-item' }, h('button', { class: saved || SITE_MODE === 'demo' || storedDraft() ? '' : 'primary', id: 'new-game', onclick: goSetup }, 'New Game')),
      SITE_MODE === 'demo' ? null : playtestsMenu(),
      repliesPanel()),
    discardStuck !== null ? discardStuckPanel(discardStuck)
      : ((why) => (why ? h('div', { class: 'stack', role: 'alert', style: 'justify-items: center' }, h('p', { class: 'error' }, `Your saved game couldn't be loaded: ${why}.`),
        h('button', { id: 'discard-save', onclick: () => { discardAuto(); render(); } }, 'Discard it (a backup is kept in Load Game)')) : null))(rejectedSave ?? autosaveProblem()),
    // Ownership, privacy and the typefaces' licence (I146).
    h('footer', { class: 'title-foot', id: 'title-foot' },
      h('p', {}, `© 2026 ${COPYRIGHT}. All rights reserved.`),
      h('p', { id: 'feedback-note' }, betaMe ? h('button', { class: 'link', id: 'feedback-title', onclick: () => openFeedback('feedback-title') }, 'Give feedback') : ['Feedback and bugs: ', feedbackLink('feedback-title', SITE_MODE === 'demo' ? 'Payoff demo feedback' : 'Payoff playtest feedback')]),
      betaMe ? h('p', { id: 'tester-line' }, `Signed in${betaMe.tester.name ? ` as ${betaMe.tester.name}` : ''}${betaMe.tester.cohort ? ` · cohort ${betaMe.tester.cohort}` : ''}`,
        betaMe.tester.owner ? [' · ', h('button', { class: 'link', id: 'owner-open', onclick: openOwner }, 'Reports and testers')] : null) : null,
      h('p', { class: 'note num', id: 'build-stamp' }, `Build ${BUILD_STAMP}`),
      h('p', { id: 'privacy-note' }, betaMe
        ? 'Your games are saved only in this browser. A report you send goes to the developer with the game\'s details, and a copy of the game if you attach one.'
        : 'Payoff collects nothing: your games are saved only in this browser.'),
      h('p', {}, h('button', { class: 'link', id: 'motion-toggle', 'aria-pressed': String(motionOn()), onclick: () => { setMotion(!motionOn()); focusAfter = 'motion-toggle'; render(); } },
        `Motion: ${motionOn() ? 'on' : 'off'}`), h('span', { class: 'note' }, motionOn() ? ' · scenes play once, then hold still' : ' · scenes are drawn still')),
      h('details', { id: 'credits' }, h('summary', {}, 'Credits'),
        h('p', {}, 'Typefaces: Big Shoulders Display, Public Sans and IBM Plex Mono, each under the SIL Open Font License 1.1. Every name, promotion and event in the game is invented.'))))];
}
/** Continue: the autosave as it is now, read when the button is pressed, never as the title found it (Codex R8). */
function continueAuto(): void {
  const now = resumableSave();
  if (!now) { focusAfter = 'new-game'; render(); return; }
  loadRaw(now.text, true);
}
/**
 * Discard couldn't keep a backup (Codex R8): the autosave stays where it is. Export it, or delete it for good, asked
 * twice; nothing is lost without that.
 */
function discardStuckPanel(text: string): HTMLElement {
  const close = () => { discardStuck = null; confirmPurge = false; };
  return h('div', { class: 'stack discard-stuck', id: 'discard-stuck', role: 'alert', tabindex: -1, style: 'justify-items: center' },
    h('p', { class: 'error' }, 'There\'s no room in this browser to keep a backup of that save, so it hasn\'t been discarded. Export it to keep a copy, or delete it permanently.'),
    h('div', { class: 'row', style: 'justify-content: center' },
      h('button', { id: 'discard-export', onclick: (e: Event) => runExport(e.currentTarget as HTMLButtonElement, text, safeFileName('payoff-unloadable-save'), (m) => { const el = document.getElementById('discard-status'); if (el) el.textContent = m; }) }, 'Export it'),
      confirmPurge
        ? h('button', { class: 'primary danger', id: 'purge-confirm', onclick: () => { clearAuto(text); close(); rejectedSave = null; focusAfter = 'new-game'; render(); } }, 'Yes, delete it permanently')
        : h('button', { class: 'ghost', id: 'purge-save', onclick: () => { confirmPurge = true; focusAfter = 'purge-confirm'; render(); } }, 'Delete it permanently…'),
      h('button', { class: 'ghost', id: 'discard-cancel', onclick: () => { close(); focusAfter = 'new-game'; render(); } }, 'Keep it')),
    confirmPurge ? h('p', { class: 'note' }, 'It can\'t be brought back after this.') : null,
    h('p', { class: 'note', id: 'discard-status', role: 'status' }));
}

/** A save's one-line description (D132 K1): promotion, scenario, difficulty and week. */
/**
 * An older save that can't be continued here, in words (the review after I218): which version made it, why it can't be
 * rebuilt (a sandbox draft from a pool this version no longer generates, a log that's incomplete, pay rules it doesn't
 * know), and what can still be done with it.
 */
function oldSaveText(i: SaveInfo): string {
  const next = i.territory === null ? 'Export the original to keep it.' : scenarioDef(i.scenarioId ?? undefined)?.drafts ? 'Export the original to keep it, or start a fresh draft of the same territory.' : 'Export the original to keep it, or start again with the same settings.';
  return `Made by an older version (${i.engine ?? 'unknown'}), and ${i.reason ?? 'it can\'t be rebuilt'}, so it can't be continued here. ${next}`;
}
const startOverLabel = (i: SaveInfo): string => (scenarioDef(i.scenarioId ?? undefined)?.drafts ? 'Start a fresh draft' : 'Start again with these settings');
/** Start over from an older save's settings: its territory, scenario, difficulty and pay rules (a draft opens fresh). */
function startOver(i: SaveInfo, parsed: unknown): void {
  setup.difficulty = i.difficulty; setup.seedText = String(i.territory);
  if (i.scenarioId && scenarioDef(i.scenarioId)) setup.scenarioId = i.scenarioId;
  begin(i.territory!, rulesOf((parsed as { world?: World } | null)?.world));
}
/**
 * The autosave when it was made by an older version and can't be continued here (the review after I218): the title says
 * so where Continue would be, with what still applies (Export the original; Start a fresh draft, or start again).
 */
function oldAutosave(): { text: string; parsed: unknown; info: SaveInfo } | null {
  const text = readAuto();
  if (!text) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return null; }
  const info = infoOf(parsed);
  return info.status === 'old' ? { text, parsed, info } : null;
}
let titleNotice = '';
/** A save's export file name: the promotion, difficulty and week. */
/** An export's file name, with the save's own name first so two branches of one week download apart (save test, 0.46.0). */
const fileName = (i: SaveInfo, name?: string | null) => { const n = (name ?? i.name)?.trim(); return safeFileName(`payoff-${n ? `${n}-` : ''}${i.promotion ?? 'save'}-${i.difficulty}-${whenFile(i)}${i.finished ? '-final' : ''}`); };
function infoLine(i: SaveInfo): string {
  return [i.promotion ?? 'A promotion', scenarioTitle(i.scenarioId ?? undefined) ?? 'Road to December', DIFFICULTIES.find((x) => x.id === i.difficulty)?.title.split(' · ')[0] ?? 'Normal', whenText(i), i.stage, i.territory !== null ? `Territory ${i.territory}` : null].filter(Boolean).join(' · ');
}
const savedWhen = (t: number) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/**
 * Load or rebuild a save's text and resume it (D132 K1, I141). Before the autosave is replaced, it's kept as a backup:
 * the current game when another save is loaded, or the original when the autosave itself is rebuilt on this version.
 * If that backup can't be stored, nothing is loaded. `fromAuto`: the text is the autosave (Continue, or its row).
 */
function loadRaw(text: string, fromAuto = false): void {
  const fail = (why: string) => { if (fromAuto && screen === 'title') rejectedSave = why; else loadNotice = why; render(); };
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { fail('That save could not be read.'); return; }
  const s = loadParsed(parsed);
  if (typeof s === 'string') { fail(fromAuto && screen === 'title' ? s : `That save can't be loaded: ${s}.`); return; }
  const cur = readAuto();
  const keep = new Set<string>();
  // Rebuilt by this load (not a save that was rebuilt once and kept: `rebuilt` is where it came from, Codex R8).
  const migrating = infoOf(parsed).status === 'rebuild';
  if (cur && cur === text && migrating) {
    // The autosave itself rebuilt on this version: its original is kept under a name, so no rolling backup drops it.
    const id = newSlotId('slot');
    const ci = infoOf(parsed);
    if (!writeSlot({ id, kind: 'slot', name: `Before the rebuild (version ${ci.engine ?? 'older'})`, savedAt: Date.now() }, cur, heldBackups)) { fail('There\'s no room in this browser to keep the original of this game, so it hasn\'t been rebuilt. Export it or delete old saves, then try again.'); return; }
    keep.add(id);
  } else if (cur && cur !== text) {
    const b = backUp(cur, heldBackups);
    if (!b) { fail('There\'s no room in this browser to keep your current game as a backup, so nothing was loaded. Export it or delete old saves, then try again.'); return; }
    keep.add(b);
  }
  rejectedSave = null;
  otherTab = false;
  lastWritten = cur;
  heldBackups = keep;
  resume(s);
  save();
}
/** Load Game's autosave row: the autosave as it is when pressed (another tab may have saved since the list was drawn). */
function loadAutoRow(): void {
  const now = readAuto();
  if (!now) { loadNotice = 'The autosave changed in another tab and is gone.'; focusAfter = 'load-notice'; render(); return; }
  loadRaw(now, true);
}
/** A save's text with the name it's exported under, so an import comes back under the same name (D133). */
function withName(text: string, name: string | null): string {
  if (!name) return text;
  try { return JSON.stringify({ ...(JSON.parse(text) as object), name }); } catch { return text; }
}
/** Load Game (D132 K1): the autosave, named slots and backups, each with what it is; load, export, delete, import. */
function loadScreen(): HTMLElement[] {
  const auto = readAuto();
  const rows: Array<{ id: string; label: string; when: string | null; text: string; kind: 'auto' | SlotMeta['kind'] }> = [];
  if (auto) rows.push({ id: 'auto', label: 'Current game (autosave)', when: null, text: auto, kind: 'auto' });
  for (const m of listSlots()) { const text = readSlot(m.id); if (text) rows.push({ id: m.id, label: m.kind === 'backup' ? 'Backup' : m.name, when: savedWhen(m.savedAt), text, kind: m.kind }); }
  // File names carry the promotion and week, never the slot's own name (Codex, I141).
  /**
   * Import (Codex, I141): a file is checked before anything is stored. A save from this version is stored as checked
   * (re-serialized, not verbatim); one from an older version with a complete record is rebuilt now and stored rebuilt;
   * anything else is turned away with the reason, and nothing is stored.
   */
  const importFile = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    const fileBase = f.name.replace(/\.json$/i, '').slice(0, 60);
    void f.text().then((text) => {
      let parsed: unknown;
      try { parsed = JSON.parse(text); } catch { loadNotice = `“${fileBase}” isn't a Payoff save.`; render(); return; }
      const i = infoOf(parsed);
      // The name it was saved and exported under, if it has one; else the file's name (D133).
      const name = i.name ?? fileBase;
      if (i.status !== 'ok' && i.status !== 'rebuild') { loadNotice = `“${name}” can't be imported: ${i.reason ?? 'it isn\'t a Payoff save'}.`; render(); return; }
      const s2 = loadParsed(parsed);
      if (typeof s2 === 'string') { loadNotice = `“${name}” can't be imported: ${s2}.`; render(); return; }
      const { dropped: _d, ...clean } = s2;
      if (clean.rebuilt) clean.rebuilt = { ...clean.rebuilt, seen: true };
      loadNotice = writeSlot({ id: newSlotId('slot'), kind: 'slot', name, savedAt: Date.now() }, saveText(clean), heldBackups)
        ? `Imported “${name}”${clean.rebuilt ? `, rebuilt on this version from ${clean.rebuilt.from}` : ''}.` : 'There\'s no room left in this browser to keep that save. Delete an old save, then try again.';
      focusAfter = 'load-notice';
      render();
    });
  };
  return [h('section', { class: 'panel desk load-screen', 'aria-labelledby': 'load-title' },
    h('div', { class: 'row', style: 'justify-content: space-between' }, h('h2', { id: 'load-title', tabindex: -1 }, 'Load Game'),
      h('button', { class: 'ghost', id: 'load-back', onclick: () => goTitle('load-game') }, ic('back', 14), 'Back')),
    loadNotice ? h('p', { class: 'msg', role: 'status', id: 'load-notice' }, loadNotice) : null,
    rows.length ? h('ul', { class: 'slot-list', id: 'slot-list' }, rows.map((r) => {
      let parsed: unknown = null;
      try { parsed = JSON.parse(r.text); } catch { /* listed as damaged */ }
      const i = infoOf(parsed);
      const status = i.status === 'ok' ? null : i.status === 'rebuild' ? `Made on version ${i.engine}: loading rebuilds it on this version by replaying your decisions, so results may differ.` : i.status === 'old' ? oldSaveText(i) : i.status === 'newer' ? `Made by a newer version (${i.engine ?? 'unknown'}). Open it there.` : i.status === 'dev' ? `A development save of the mixed divisions: it plays only in the development setup (open the page with ?mixed). You can still export it.` : i.status === 'redraft' ? `Played under the first mixed rules, when bouts could cross divisions, so it can't be continued. ${draftedOf(parsed) ? 'Restart it from the same draft, or export it.' : 'You can still export it.'}` : `It's damaged: ${i.reason ?? 'unreadable'}.`;
      const what = `${r.label}, ${infoLine(i)}`;
      return h('li', { class: `slot-row ${i.status}`, id: `slot-${r.id}` },
        h('div', { class: 'stack slot-text', style: 'gap: 2px' }, h('b', {}, r.label), h('span', {}, infoLine(i)), r.when ? h('span', { class: 'note' }, `Saved ${r.when}`) : null, status ? h('span', { class: 'note' }, status) : null),
        h('div', { class: 'row slot-actions' },
          i.status === 'ok' || i.status === 'rebuild' ? h('button', { class: r.kind === 'auto' ? 'primary' : '', id: `load-${r.id}`, 'aria-label': `${i.status === 'rebuild' ? 'Rebuild and load' : 'Load'}: ${what}`, onclick: () => (r.kind === 'auto' ? loadAutoRow() : loadRaw(r.text)) }, i.status === 'rebuild' ? 'Rebuild and load' : 'Load') : null,
          i.status === 'old' && i.territory !== null ? h('button', { id: `restart-${r.id}`, 'aria-label': `${startOverLabel(i)}: ${what}`, onclick: () => startOver(i, parsed) }, startOverLabel(i)) : null,
          i.status === 'redraft' && i.territory !== null && draftedOf(parsed) ? h('button', { id: `redraft-${r.id}`, 'aria-label': `Restart from the same draft: ${what}`, onclick: () => { setup.difficulty = i.difficulty; setup.seedText = String(i.territory); if (i.scenarioId && scenarioDef(i.scenarioId)) setup.scenarioId = i.scenarioId; newGame(i.territory!, draftedOf(parsed)!, rulesOf((parsed as { world?: World }).world)); } }, 'Restart from the same draft') : null,
          h('button', { class: 'link', id: `export-${r.id}`, 'aria-label': `Export: ${what}`, onclick: (e: Event) => runExport(e.currentTarget as HTMLButtonElement, withName(r.text, r.kind === 'slot' ? r.label : null), fileName(i, r.kind === 'slot' ? r.label : null), (m) => { loadNotice = m; render(); }) }, i.status === 'old' ? 'Export original' : 'Export'),
          r.kind !== 'auto' ? h('button', { class: 'link', id: `delete-${r.id}`, 'aria-label': `Delete: ${what}`, onclick: () => { deleteSlot(r.id); focusAfter = 'load-title'; render(); } }, 'Delete') : null));
    })) : h('p', { class: 'note' }, 'No saved games yet. Import one from a file, or start a New Game.'),
    // The file input sits inside its label, so the label shows keyboard focus (Codex, I141).
    h('div', { class: 'row' }, h('label', { class: 'button-like import-label' }, 'Import a save file…', h('input', { type: 'file', id: 'import-file', accept: '.json,application/json', class: 'sr', onchange: importFile }))),
    h('p', { class: 'note' }, `Saves live in this browser. Export one to keep it safe or move it to another browser. The first time each new week is saved, the game as it stood is kept as a backup; the last ${BACKUPS} are kept, so after Play ahead the backup is from before the jump.`),
    // A save is the whole game, so it holds what the office can't see (I142).
    h('p', { class: 'note', id: 'save-contents' }, 'A save file is the whole game, so it also holds what your office can\'t see, such as wrestlers\' true ratings. Anyone who opens the file can read them.'))];
}

/**
 * Export with the button showing it's working while the viewer's file-save service answers (Codex, I141), then say what
 * happened: nothing on success, "cancelled", or why it couldn't be offered.
 */
function runExport(btn: HTMLButtonElement | null, data: string, filename: string, say: (m: string) => void): void {
  const label = btn?.textContent ?? '';
  if (btn) { btn.disabled = true; btn.textContent = 'Preparing…'; }
  void exportSave(data, filename).then((r) => {
    if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = label; }
    if (!r.ok) say(r.message);
  });
}
/** Save As (D132 K1): keep the current game under a name, alongside the autosave. */
function saveAsDialog(): HTMLElement {
  const i = infoOf(JSON.parse(saveText(game!)));
  const def = `${profile().shortName} · ${DIFFICULTIES.find((x) => x.id === level())?.title.split(' · ')[0] ?? 'Normal'} · ${whenText(i) ?? ''}`;
  let name = def;
  return h('div', { class: 'stack save-as' }, h('h2', { id: 'dialog-title' }, 'Save As'),
    h('p', { class: 'note' }, infoLine(i)),
    h('label', { class: 'field' }, h('span', { class: 'label' }, 'Name'), h('input', { type: 'text', id: 'save-name', value: def, maxlength: 60, oninput: (e: Event) => { name = (e.target as HTMLInputElement).value; } })),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'save-confirm', onclick: () => {
        save();
        const ok = writeSlot({ id: newSlotId('slot'), kind: 'slot', name: name.trim() || def, savedAt: Date.now() }, saveText(game!), heldBackups);
        startNotice = ok ? `Saved as “${name.trim() || def}”. Load it any time from Load Game on the title screen.` : 'There is no room left to keep another save in this browser. Export this one, or delete an old save from Load Game.';
        (document.getElementById('file-dialog') as HTMLDialogElement | null)?.close(); dialogFor = null; render();
      } }, 'Save'),
      h('button', { id: 'export-current', onclick: (e: Event) => { save(); runExport(e.currentTarget as HTMLButtonElement, withName(saveText(game!), name.trim() || def), safeFileName(`payoff-${name.trim() ? `${name.trim()}-` : ''}${profile().shortName}-${level()}-${whenFile(i)}${game!.verdict ? '-final' : ''}`), (m) => { const el = document.getElementById('export-status'); if (el) el.textContent = m; }); } }, 'Export to a file')),
    h('p', { class: 'note', id: 'export-status', role: 'status' }),
    h('p', { class: 'note' }, 'The file is the whole game, including wrestlers\' true ratings your office can\'t see.'));
}

/** The territory New Game will set up: the challenge, or the number under Advanced setup; null if that number isn't valid. */
function chosenTerritory(): number | null {
  const t = setup.seedText.trim();
  if (!t) return CHALLENGE_TERRITORY;
  const n = Number(t);
  return Number.isInteger(n) && n >= 1 && n <= 99999 ? n : null;
}
const territoryLine = () => {
  const n = chosenTerritory();
  return !setup.seedText.trim() ? `Territory ${CHALLENGE_TERRITORY} · ${scenarioDef(setup.scenarioId)?.goals === 'scorecard' ? 'the standard territory' : 'the guided challenge'}` : n ? `Territory ${n} · ${setup.rolled === setup.seedText.trim() ? 'picked at random' : 'your choice'}` : 'Enter a whole number from 1 to 99,999 under Advanced setup';
};

/** Start scenario: check the territory, ask before replacing a game in progress, then take it over. */
function startScenario(): void {
  const n = chosenTerritory();
  if (n === null) { setupError = 'Enter a whole number from 1 to 99,999.'; focusAfter = 'seed'; render(); return; }
  if (resumableSave(true)) { confirmReplace = true; render(); return; }
  begin(n);
}
/** Start the chosen scenario: the draft first if it drafts (D135 S4), else straight into the run. */
/** Play Demo (D176 B4): Road to December on Easy in the standard territory, with the first-week guide for a newcomer. */
function playDemo(): void {
  setup.scenarioId = ROAD.id;
  setup.difficulty = 'easy';
  setup.seedText = '';
  begin(CHALLENGE_TERRITORY);
}
/** Start a territory: the draft for a scenario that drafts, else the game. `inherit` is a run's own rules (D160, D158). */
function begin(seed: number, inherit?: RunRules): void {
  if (scenarioDef(setup.scenarioId)?.drafts) openDraft(seed, inherit);
  else newGame(seed, undefined, inherit);
}

function replaceDialog(): HTMLElement {
  const saved = resumableSave(true);
  const keep = () => { confirmReplace = false; focusAfter = 'start-scenario'; render(); };
  return h('dialog', { class: 'file-dialog replace', id: 'replace-dialog', 'aria-labelledby': 'replace-title', 'aria-describedby': 'replace-detail', oncancel: (e: Event) => { e.preventDefault(); keep(); } },
    h('h3', { id: 'replace-title' }, 'Replace your game in progress?'),
    h('p', { id: 'replace-detail' }, `Starting ${scenarioTitle(setup.scenarioId) ?? 'this scenario'} in territory ${chosenTerritory()} replaces your saved game${saved ? ` (${infoLine(saved.info)})` : ''}. It's kept as a backup in Load Game, where you can load or export it.`),
    h('div', { class: 'row' },
      h('button', { class: 'ghost', id: 'cancel-replace', onclick: keep }, 'Keep my game'),
      h('button', { class: 'primary danger', id: 'confirm-replace', onclick: () => { const n = chosenTerritory(); confirmReplace = false; if (n !== null) begin(n); } }, scenarioDef(setup.scenarioId)?.drafts ? 'Replace it and draft' : 'Replace it and start')));
}

// ---- the draft (D135 S4) ------------------------------------------------------------------------------------------------

type DraftSort = 'tier' | 'name' | 'side' | 'sp' | 'ring' | 'talk' | 'look' | 'pot' | 'age';
/** The draft in progress: the territory, its frozen pool, the picks, and how the table is sorted. */
let drafting: { seed: number; /** The pool's recipe, kept so a resumed draft opens the same pool. */ recipe: DraftRecipe; pool: DraftPool; picks: Set<string>; sort: DraftSort; desc: boolean; /** A redraft's inherited rules (D160, D158); absent on a fresh draft. */ rules?: RunRules } | null = null;

/**
 * The draft in progress, kept apart from any campaign until the run starts (save test, 0.46.0): every pick, sort and
 * the setup it was opened with, so a refresh or a closed tab offers Resume roster draft on the title screen.
 */
const DRAFT_KEY = 'payoff-roster-draft';
/** Why a kept draft couldn't be reopened, said once on the title screen. */
let draftNotice = '';
interface StoredDraft { v: 1; seed: number; recipe: DraftRecipe; picks: string[]; /** The allowance left, in cents, for the title screen's line. */ left: number; sort: DraftSort; desc: boolean; rules?: RunRules; setup: { scenarioId: string; difficulty: Difficulty; guide: boolean; style: StyleChoice } }
const draftRecipe = (): DraftRecipe => (MIXED_DEV ? 3 : DRAFT_POOL_VERSION);
function keepDraft(): void {
  if (testId !== null || !drafting) return;
  const d = drafting;
  const out: StoredDraft = { v: 1, seed: d.seed, recipe: d.recipe, picks: [...d.picks].sort(), left: draftSpend(d.pool, [...d.picks].sort()).left, sort: d.sort, desc: d.desc, ...(d.rules ? { rules: d.rules } : {}),
    setup: { scenarioId: setup.scenarioId, difficulty: setup.difficulty, guide: setup.guide, style: setup.style } };
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(out)); } catch { /* storage full or blocked: the draft lives only on this page */ }
}
function dropDraft(): void { try { localStorage.removeItem(DRAFT_KEY); } catch { /* nothing kept */ } }
/** The kept draft, if it is one this version can open. */
function storedDraft(): StoredDraft | null {
  if (testId !== null) return null;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as StoredDraft;
    return d && d.v === 1 && Number.isSafeInteger(d.seed) && Array.isArray(d.picks) && isDraftRecipe(d.recipe) && d.setup && typeof d.setup.scenarioId === 'string' && scenarioDef(d.setup.scenarioId)?.drafts ? d : null;
  } catch { return null; }
}
/** Resume roster draft: the same territory, pool and picks, with the setup it was opened with. */
function resumeDraft(): void {
  const d = storedDraft();
  if (!d) { focusAfter = 'new-game'; render(); return; }
  setup.scenarioId = d.setup.scenarioId; setup.difficulty = d.setup.difficulty; setup.guide = d.setup.guide; setup.style = d.setup.style;
  setup.seedText = String(d.seed);
  screen = 'busy';
  setupError = '';
  render();
  setTimeout(() => {
    try {
      const pool = generateDraftPool(runIdentity(d.seed, C), C, { recipe: d.recipe });
      const picks = d.picks.filter((id) => pool.wrestlers[id] !== undefined);
      drafting = { seed: d.seed, recipe: d.recipe, pool, picks: new Set(picks), sort: d.sort, desc: d.desc, ...(d.rules ? { rules: d.rules } : {}) };
      screen = 'draft';
      focusAfter = 'draft-title';
    } catch (e) {
      dropDraft();
      screen = 'title';
      draftNotice = `The roster draft for territory ${d.seed} couldn't be reopened (${e instanceof Error ? e.message : String(e)}), so it was cleared.`;
      focusAfter = 'new-game';
    }
    render();
  }, 30);
}

function openDraft(seed: number, inherit?: RunRules): void {
  screen = 'busy';
  setupError = '';
  render();
  setTimeout(() => {
    try {
      const recipe = draftRecipe();
      const pool = generateDraftPool(runIdentity(seed, C), C, { recipe });
      drafting = { seed, recipe, pool, picks: new Set(officeDraft(pool, 'booker')), sort: 'tier', desc: false, ...(inherit !== undefined ? { rules: inherit } : {}) };
      keepDraft();
      screen = 'draft';
      focusAfter = 'draft-title';
    } catch (e) {
      screen = 'setup';
      setupError = `Territory ${seed}'s draft couldn't be set up (${e instanceof Error ? e.message : String(e)}). Try another number.`;
      focusAfter = 'seed';
    }
    render();
  }, 30);
}

const TIER_WORDS: Record<DraftTier, string> = { star: 'Star', regular: 'Regular', prospect: 'Prospect' };
/** A grade as the draft shows it: the number on Easy, its letter otherwise. */
const draftGrade = (v: number) => (setup.difficulty === 'easy' ? String(Math.round(v)) : grade(v));
/** A grade's letter band as a rank, so Hard sorts by what it shows and a tie inside a band leaks nothing (Codex R9). */
const bandRank = (v: number) => { const l = grade(v); return 'FEDCBA'.indexOf(l[0]!) * 3 + (l[1] === '+' ? 1 : l[1] === '-' ? -1 : 0); };

/** The draft's warnings (D135): thin cover, a one-sided roster. */
function draftWarnings(pool: DraftPool, picks: readonly string[]): string[] {
  const out: string[] = [];
  const n = picks.length, card = 2 * C.MIN_CARD_MATCHES;
  if (n >= DRAFT.MIN && n < 12) out.push(`Thin cover: with ${n}, only ${n - card} can be hurt, suspended or refuse before a ${C.MIN_CARD_MATCHES}-bout card (${card} wrestlers) can't be filled.`);
  const faces = picks.filter((id) => pool.wrestlers[id]!.alignment === 'face').length, heels = n - faces;
  if (n >= 4 && Math.min(faces, heels) < n / 3) out.push(`One-sided: ${faces} face${faces === 1 ? '' : 's'} and ${heels} heel${heels === 1 ? '' : 's'}. Few face-against-heel bouts, the ones crowds come for; a turn can even it later.`);
  // A mixed pool recommends four women and warns below that (D142, D143): shown, not enforced.
  if (isMixed(pool)) {
    const w = womenWarning(picks.map((id) => draftDivision(pool, id)), C.MAX_CARD_MATCHES);
    if (w) out.push(w);
  }
  return out;
}
/** A mixed pool (recipe 3) names each candidate's division (D143). */
const isMixed = (pool: DraftPool): boolean => pool.candidates.some((x) => x.division === 'women');
const draftDivision = (pool: DraftPool, id: string) => divisionOf(pool.characters.find((ch) => ch.id === id));

function draftScreen(): HTMLElement[] {
  const d = drafting!, pool = d.pool, picks = [...d.picks].sort();
  const mixed = isMixed(pool);
  const { spent, left } = draftSpend(pool, picks);
  const problem = draftProblem(pool, picks);
  const warnings = draftWarnings(pool, picks);
  const total = pool.allowance.left;
  const tierRank: Record<DraftTier, number> = { star: 0, regular: 1, prospect: 2 };
  const key = (id: string): number | string => {
    const w = pool.wrestlers[id]!, c = pool.candidates.find((x) => x.id === id)!;
    switch (d.sort) {
      case 'tier': return tierRank[c.tier] * 1000 - c.score;
      case 'name': return (w.ringName ?? w.name).toLowerCase();
      case 'side': return w.alignment;
      case 'sp': return -w.starPower;
      // Ring, Talk and Look as the Talent screen has them: Physicality, Storytelling, Persona (Codex R9).
      case 'ring': return setup.difficulty === 'hard' ? -bandRank(w.grades.physicality.value) : -w.grades.physicality.value;
      case 'talk': return setup.difficulty === 'hard' ? -bandRank(w.grades.storytelling.value) : -w.grades.storytelling.value;
      case 'look': return setup.difficulty === 'hard' ? -bandRank(w.grades.persona.value) : -w.grades.persona.value;
      case 'pot': return -potentialSortKey(draftPotential(id) ?? NO_POT, setup.difficulty, 'grade');
      case 'age': return ageOf(id);
    }
  };
  const rows = pool.candidates.map((c) => c.id).sort((a, b) => { const x = key(a), y = key(b); const o = x < y ? -1 : x > y ? 1 : (a < b ? -1 : 1); return d.desc ? -o : o; });
  const head = (k: DraftSort, label: string, cls = '', short?: string) => h('th', { class: cls, 'aria-sort': d.sort === k ? (d.desc ? 'descending' : 'ascending') : 'none' },
    h('button', { class: 'link sort', id: `draft-sort-${k}`, 'aria-label': `Sort by ${label.toLowerCase()}`, onclick: () => { if (d.sort === k) d.desc = !d.desc; else { d.sort = k; d.desc = false; } keepDraft(); focusAfter = `draft-sort-${k}`; render(); } },
      short ? [h('span', { class: 'wide-only' }, label), h('span', { class: 'narrow-only' }, short)] : label, d.sort === k ? (d.desc ? ' ↑' : ' ↓') : ''));
  const toggle = (id: string) => { if (d.picks.has(id)) d.picks.delete(id); else d.picks.add(id); keepDraft(); focusAfter = `draft-pick-${id}`; render(); };
  const n = picks.length;
  // Under personal deals the running cost is the picks' own opening guarantees, not the flat retainer (salary review P2).
  const eco = d.rules === undefined ? NEW_GAME_ECONOMY : d.rules.economy;
  const opening = eco ? draftOpeningPay(pool, C, eco) : null;
  const weekly = opening ? picks.reduce((sum, id) => sum + (opening[id] ?? 0), 0) : n * C.RETAINER_WEEKLY * 100;
  const pct = (x: number) => `${Math.max(0, Math.min(100, Math.round((100 * x) / Math.max(1, total))))}%`;
  return [h('section', { class: 'draft', 'aria-labelledby': 'draft-title' },
    h('div', { class: 'setup-head' }, h('p', { class: 'kicker' }, `A year from scratch · territory ${d.seed}`), h('h2', { id: 'draft-title', tabindex: -1 }, 'Draft your roster')),
    mixed ? h('p', { class: 'msg warn', id: 'draft-mixed' }, 'Mixed divisions (development build): bouts stay within a division from cycle 2; until then the booker may still book a mixed bout.') : null,
    h('p', { class: 'lead' }, `${pool.candidates.length} veterans${mixed ? `, ${pool.candidates.filter((x) => x.division !== 'women').length} men and ${pool.candidates.filter((x) => x.division === 'women').length} women,` : ''} are free to sign. Each costs a fixed charge by tier against your $${(total / 100).toLocaleString('en-US')} opening allowance; whatever you don't spend pays for signings through week ${DRAFT.EARLY_WEEKS}. After that the allowance is gone and signings cost only their pay, with no roster limit but your books. Those you pass on sign elsewhere over the first months, the best first.`),
    h('div', { class: 'draft-meters', id: 'draft-meters' },
      h('div', { class: 'meter-box' }, h('span', { class: 'label' }, 'Allowance'),
        h('div', { class: `meter${spent > total ? ' over' : ''}`, role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': String(total / 100), 'aria-valuenow': String(spent / 100), 'aria-label': 'Allowance spent' }, h('span', { style: `width: ${pct(spent)}` })),
        h('b', { class: `num ${left < 0 ? 'bad' : ''}`, id: 'draft-left' }, left >= 0 ? `${dollars(left)} left` : `${dollars(-left)} over`), h('span', { class: 'note num' }, ` of ${dollars(total)}`)),
      h('div', { class: 'meter-box' }, h('span', { class: 'label' }, 'Roster'),
        h('b', { class: `num ${n < DRAFT.MIN || n > DRAFT.MAX ? 'bad' : ''}`, id: 'draft-count' }, `${n}`), h('span', { class: 'note' }, ` of ${DRAFT.MIN}–${DRAFT.MAX} · ${DRAFT.RECOMMENDED} recommended`)),
      h('div', { class: 'meter-box' }, h('span', { class: 'label' }, 'Running cost'),
        h('b', { class: 'num', id: 'draft-cost' }, `${opening ? '' : 'about '}${dollars(weekly)} a week`),
        opening
          ? h('span', { class: 'note' }, ` in guarantees, each pick's own opening deal, plus the payoff: ${Math.round(C.PAYOFF_PCT_NORMAL * 100)}% of each night's gate, split by each deal's points among whoever works it, so it doesn't grow with the roster.`)
          : h('span', { class: 'note' }, ` in retainers ($${C.RETAINER_WEEKLY} each), plus the payoff: ${Math.round(C.PAYOFF_PCT_NORMAL * 100)}% of each night's gate, shared by whoever works it, so it doesn't grow with the roster.`))),
    setupError ? h('p', { class: 'msg bad', id: 'draft-error', role: 'alert', tabindex: -1 }, setupError) : null,
    mixed ? h('p', { class: 'note', id: 'draft-cover' }, coverLine(picks.map((id) => draftDivision(pool, id)), C.MAX_CARD_MATCHES)) : null,
    problem || warnings.length ? h('div', { class: 'stack', id: 'draft-warnings', role: 'status' },
      problem ? h('p', { class: 'msg bad', id: 'draft-problem' }, `${Cap(problem)}.`) : null,
      warnings.map((w) => h('p', { class: 'msg warn' }, w))) : null,
    h('div', { class: 'row draft-actions' },
      h('button', { id: 'draft-booker', onclick: () => { d.picks = new Set(officeDraft(pool, 'booker')); keepDraft(); focusAfter = 'draft-booker'; render(); } }, ic('desk', 14), 'Booker\'s picks'),
      h('button', { class: 'ghost', id: 'draft-clear', onclick: () => { d.picks = new Set(); keepDraft(); focusAfter = 'draft-clear'; render(); } }, 'Clear')),
    h('div', { class: 'scroll draft-scroll' }, h('table', { class: 'draft-table', id: 'draft-table' },
      h('tr', {}, h('th', {}, h('span', { class: 'sr-only' }, 'Pick')), head('name', 'Wrestler'), head('tier', 'Tier'), head('side', 'Side', 'wide-only'), head('sp', 'Star power', 'r', 'SP'), head('ring', 'Ring', 'r'), head('talk', 'Talk', 'r'), head('look', 'Look', 'r wide-only'), head('pot', 'Potential', 'r', 'Pot'), head('age', 'Age', 'r wide-only')),
      rows.map((id) => {
        const w = pool.wrestlers[id]!, c = pool.candidates.find((x) => x.id === id)!, on = d.picks.has(id);
        return h('tr', { class: on ? 'picked' : '' },
          h('td', {}, h('input', { type: 'checkbox', id: `draft-pick-${id}`, checked: on, 'aria-label': `Draft ${w.ringName ?? w.name}`, onchange: () => toggle(id) })),
          h('td', {}, h('label', { for: `draft-pick-${id}` }, h('b', {}, w.ringName ?? w.name)), mixed && c.division === 'women' ? h('span', { class: 'badge div-women', id: `draft-div-${id}` }, 'Women') : null, h('span', { class: 'note narrow-only' }, ` · ${w.alignment}`)),
          h('td', {}, h('span', { class: `badge tier-${c.tier}` }, TIER_WORDS[c.tier]), h('span', { class: 'note num' }, ` ${dollars(c.charge)}`)),
          h('td', { class: 'wide-only' }, w.alignment === 'face' ? 'Face' : 'Heel'),
          h('td', { class: 'r num' }, String(Math.round(w.starPower))),
          h('td', { class: 'r num' }, draftGrade(w.grades.physicality.value)), h('td', { class: 'r num' }, draftGrade(w.grades.storytelling.value)),
          h('td', { class: 'r num wide-only' }, draftGrade(w.grades.persona.value)), h('td', { class: 'r num', id: `draft-pot-${id}` }, potCell(draftPotential(id), setup.difficulty, draftDivision(pool, id))), h('td', { class: 'r num wide-only' }, String(ageOf(id))));
      }))),
    h('p', { class: 'note' }, `Ring, Talk and Look are what the territory knows of each ${mixed ? 'wrestler' : 'man'}'s work; your booker's own read starts once they're signed. Star power is drawing power: the crowds a name brings. Potential is your booker's guess at how good each can become, and progress how close each is now (100: at the peak); the guess sharpens with each bout worked for you.`),
    h('div', { class: 'row draft-foot' },
      h('p', { class: `note draft-status ${problem ? 'bad' : ''}`, id: 'draft-status', role: 'status' }, problem ? `${Cap(problem)}.` : `${n} picked · ${dollars(left)} of the allowance left`),
      h('button', { class: 'ghost', id: 'draft-back', onclick: () => { drafting = null; dropDraft(); screen = 'setup'; focusAfter = 'start-scenario'; render(); } }, ic('back', 14), 'Back'),
      h('button', { class: 'primary', id: 'draft-start', disabled: problem !== null, 'aria-describedby': problem ? 'draft-problem' : undefined,
        onclick: () => { const dd = drafting!, picked = [...dd.picks].sort(); const booker = officeDraft(dd.pool, 'booker'); newGame(dd.seed, { picks: picked, poolVersion: dd.pool.version, fingerprint: dd.pool.fingerprint, title: true, ...(JSON.stringify(picked) !== JSON.stringify(booker) ? { mine: true as const } : {}) }, dd.rules); } }, 'Start the year', ic('forward'))))];
}
/** A candidate's age in whole years at week 0. */
/** The booker's read of a draft candidate's potential: nothing seen on your cards yet. */
function draftPotential(id: string): Potential | null {
  const d = drafting, w = d?.pool.wrestlers[id], ch = d?.pool.characters.find((c) => c.id === id);
  if (!d || !w || !ch) return null;
  // The draft shows what the territory knows of each man's work, so his current headline is that, better side and all.
  const g2 = w.grades;
  const current = estimatedHeadline({ physicality: g2.physicality.value, storytelling: g2.storytelling.value, persona: g2.persona.value }, { face: g2.face.value, heel: g2.heel.value });
  return potentialOf({ seed: d.seed, id, truth: w, current, own: 0, workEthic: traitValue(ch, 'workEthic'), age: ageAt(ch, 0), skill: d.pool.staff.booker.grades.talentEvaluation });
}
function ageOf(id: string): number {
  const ch = drafting?.pool.characters.find((c) => c.id === id);
  return ch ? Math.floor(ageAt(ch, 0)) : 0;
}

/**
 * The booking philosophy at New Game (D158, the style plan's step 3), under the style rules (every new game but `?legacy`): a written
 * territory's own, said; the sandbox's two choices, each with what it does.
 */
function styleSetting(sc: ScenarioDef): HTMLElement {
  if (sc.style) return h('div', { class: 'setting style-setting', id: 'style-setting' }, h('p', { class: 'label' }, 'Booking philosophy'),
    h('p', { class: 'note', id: 'style-fixed' }, `The promotion books ${styleSentence(sc.style)} ${FEATURE_WORDS[sc.style.featureStyle].what}`));
  const choice = <T extends string>(id: string, legend: string, order: readonly T[], words: Readonly<Record<T, StyleWords>>, chosen: T, pick: (v: T) => void) =>
    h('fieldset', { class: 'setting style-choice' }, h('legend', { class: 'label' }, legend),
      h('div', { class: 'segmented seg-wrap', id }, order.map((x) => h('label', { class: `seg${chosen === x ? ' selected' : ''}`, for: `${id}-${x}` },
        h('input', { type: 'radio', name: id, id: `${id}-${x}`, value: x, checked: chosen === x, 'aria-describedby': `${id}-what`, onchange: () => { pick(x); focusAfter = `${id}-${x}`; render(); } }),
        h('span', {}, words[x].name)))),
      h('p', { class: 'note', id: `${id}-what` }, words[chosen].what));
  return h('div', { class: 'stack style-setting', id: 'style-setting' },
    choice('feature-style', 'What you feature', FEATURE_ORDER, FEATURE_WORDS, setup.style.featureStyle, (v) => { setup.style = { ...setup.style, featureStyle: v }; }),
    choice('roster-style', 'How you build the roster', ROSTER_ORDER, ROSTER_WORDS, setup.style.rosterStyle, (v) => { setup.style = { ...setup.style, rosterStyle: v }; }));
}
/** New Game (D120, D121): a list of scenarios, then one pane with the chosen scenario's detail and its setup. */
function setupScreen(): HTMLElement[] {
  const custom = setup.seedText.trim() !== '';
  const last = lastTerritory();
  const sc = SCENARIOS.find((x) => x.id === setup.scenarioId) ?? SCENARIOS[0]!;
  const onSeed = (e: Event) => {
    setup.seedText = (e.target as HTMLInputElement).value;
    setupError = '';
    const err = document.getElementById('seed-error'), line = document.getElementById('territory-choice');
    if (err) { err.hidden = true; err.textContent = ''; }
    (e.target as HTMLInputElement).setAttribute('aria-invalid', 'false');
    if (line) { line.textContent = territoryLine(); line.hidden = setup.seedText.trim() === ''; }
  };
  const useSeed = (v: string) => () => { setup.seedText = v; setupError = ''; focusAfter = 'seed'; render(); };
  // Any of the 99,999 territories but the one already chosen (D189); the same number always sets up the same one.
  const roll = () => {
    let n = CHALLENGE_TERRITORY;
    while (String(n) === setup.seedText.trim() || n === CHALLENGE_TERRITORY) n = 1 + Math.floor(Math.random() * 99999);
    setup.seedText = setup.rolled = String(n); setupError = ''; focusAfter = 'random-territory'; render();
  };
  const keepOpen = (k: string) => (e: Event) => { if ((e.target as HTMLDetailsElement).open) setup.open.add(k); else setup.open.delete(k); };
  return [h('section', { class: 'setup', 'aria-labelledby': 'setup-title' },
    h('div', { class: 'setup-head' },
      h('span', { class: 'wordmark' }, 'Payoff'), h('h2', { id: 'setup-title', tabindex: -1 }, 'New game'),
      h('button', { class: 'link quiet', id: 'back-to-title', onclick: () => goTitle('new-game') }, ic('back'), 'Back')),
    h('div', { class: 'setup-grid' },
      // The scenarios as text (D154): the name, what you're taking on, and when; the picture is the feature's alone.
      h('fieldset', { class: 'scenarios' }, h('legend', { class: 'label' }, 'Scenarios'),
        h('div', { class: 'scenario-list' }, SCENARIOS.map((x) => h('label', { class: `scenario-item${x.id === setup.scenarioId ? ' selected' : ''}`, for: `scenario-${x.id}` },
          h('input', { type: 'radio', name: 'scenario', id: `scenario-${x.id}`, value: x.id, checked: x.id === setup.scenarioId, onchange: () => { setup.scenarioId = x.id; if (!x.style) setup.style = x.defaultStyle ?? { featureStyle: 'balanced', rosterStyle: 'mixed' }; focusAfter = `scenario-${x.id}`; render(); } }),
          h('span', { class: 't' }, x.title),
          h('span', { class: 'pitch' }, x.pitch),
          h('span', { class: 'note' }, `${x.era} · ${x.badge}`))))),
      h('div', { class: `detail feature ${sc.drafts ? 'ft-hall' : 'ft-arena'}`, 'aria-labelledby': 'scenario-title' },
        // One scene with the title over its open sky (D154): the arena on the Classic's night, or an empty hall.
        h('div', { class: 'feature-stage' },
          // The bulbs come up and a short snowfall settles, the first time each scene is drawn this session (D154).
          raw(scenarioScene(sc), `feature-art${firstReveal(`newgame:${sc.id}`) ? ' pv-anim' : ''}`),
          h('div', { class: 'feature-copy' },
            h('p', { class: 'label', id: 'scenario-badge' }, `${sc.badge} · ${sc.era}`),
            h('h3', { class: 'event-title', id: 'scenario-title' }, sc.title),
            h('p', { class: 'challenge' }, sc.challenge))),
        h('div', { class: 'feature-body' },
          h('p', { class: 'lead' }, sc.description),
          h('p', { class: 'note span' }, Cap(sc.span)),
          h('details', { class: 'victory', open: setup.open.has('victory'), ontoggle: keepOpen('victory') }, h('summary', {}, sc.goals === 'scorecard' ? 'How it\'s scored' : 'Victory conditions'), h('ul', {}, sc.victory.map((v) => h('li', {}, v))))),
        // The setup beside Start (D154, D189): the level in one row (its meaning for screen readers only), the territory, and Customize.
        h('div', { class: 'setup-strip' },
          h('fieldset', { class: 'setting level' }, h('legend', { class: 'label' }, 'Difficulty'),
            h('div', { class: 'segmented', id: 'difficulty' }, DIFFICULTIES.map((x) => h('label', { class: `seg${setup.difficulty === x.id ? ' selected' : ''}`, for: `difficulty-${x.id}`, title: x.title },
              h('input', { type: 'radio', name: 'difficulty', id: `difficulty-${x.id}`, 'aria-describedby': `difficulty-desc-${x.id}`, value: x.id, checked: setup.difficulty === x.id, onchange: () => { setup.difficulty = x.id; focusAfter = `difficulty-${x.id}`; render(); } }),
              h('span', {}, x.title.split(' · ')[0]!)))),
            DIFFICULTIES.map((x) => h('span', { class: 'sr-only', id: `difficulty-desc-${x.id}` }, `${x.title}. ${x.description}`))),
          // The territory (D189): the challenge's, or one picked at random, said when it isn't the challenge's.
          h('div', { class: 'territory' },
            h('button', { class: 'link', id: 'random-territory', 'aria-describedby': 'territory-choice', onclick: roll }, ic('shuffle', 13), 'Random territory'),
            h('p', { id: 'territory-choice', class: 'note', 'aria-live': 'polite', hidden: !custom }, territoryLine())),
          // Everything but the level, behind one disclosure (D189): the philosophy, the guide, a territory by number.
          h('details', { class: 'customize', id: 'customize', open: setupError !== '' || setup.open.has('customize'), ontoggle: keepOpen('customize') },
            h('summary', {}, 'Customize'),
            h('div', { class: 'stack customize-body' },
              STYLE_ON ? styleSetting(sc) : null,
              h('label', { class: 'check-row', for: 'guide-on' }, h('input', { type: 'checkbox', id: 'guide-on', checked: setup.guide, onchange: (e: Event) => { setup.guide = (e.target as HTMLInputElement).checked; } }),
                h('span', {}, 'Show me around my first week', h('span', { class: 'note' }, ' · four short steps; skip any time'))),
              h('div', { class: 'field' }, h('label', { class: 'label', for: 'seed' }, 'Territory number'),
                h('input', { type: 'number', id: 'seed', inputmode: 'numeric', min: 1, max: 99999, step: 1, value: setup.seedText, placeholder: String(CHALLENGE_TERRITORY), 'aria-invalid': String(setupError !== ''), 'aria-describedby': 'seed-error seed-help', oninput: onSeed }),
                h('p', { class: 'error', id: 'seed-error', role: 'alert', hidden: !setupError }, setupError),
                h('p', { class: 'note', id: 'seed-help' }, `The same number always sets up the same territory, so a run can be reproduced. Leave it empty for territory ${CHALLENGE_TERRITORY}.`),
                custom || (last && last !== CHALLENGE_TERRITORY) ? h('div', { class: 'row' },
                  custom ? h('button', { class: 'link', id: 'seed-clear', onclick: useSeed('') }, `Use territory ${CHALLENGE_TERRITORY}`) : null,
                  last && last !== CHALLENGE_TERRITORY && setup.seedText.trim() !== String(last) ? h('button', { class: 'link', id: 'seed-last', onclick: useSeed(String(last)) }, `Last played: territory ${last}`) : null) : null))),
          h('div', { class: 'setup-actions' },
            h('button', { class: 'primary', id: 'start-scenario', onclick: startScenario }, sc.startLabel, ic('forward')))))))];
}

/**
 * The pixel scenes are drawn wider than their frames and cropped from the left (D154): the page sizes them at a whole
 * number of screen pixels per scene pixel (page.html), so every letter on the marquee comes out the same.
 */
const VENUE_W = 200;

/** A scenario's scene on New Game (D154): the Harbor City arena with the Classic on its marquee, or an empty small hall. Snow on both. */
function scenarioScene(sc: ScenarioDef): string {
  if (sc.id === CHANNEL_SIX.id) return harborVenueSvg({ key: sc.id, state: 'before', fill: 0, top: 'ON THE AIR', bill: 'CHANNEL 6', sign: true, width: 400, label: 'The Harbor City arena on a spring evening, its marquee announcing wrestling on Channel 6' });
  if (sc.id === VACANT_BELT.id) return harborVenueSvg({ key: sc.id, state: 'before', fill: 0, top: 'TITLE VACANT', bill: 'WHO WILL WEAR IT', sign: true, width: 400, label: 'The Harbor City arena on a spring evening, its marquee asking who will wear the vacant title' });
  if (sc.id === THREE_SATURDAYS.id) return harborVenueSvg({ key: sc.id, state: 'before', fill: 0, top: 'IN PERSON', bill: 'THREE SATURDAYS', sign: true, width: 400, label: 'The Harbor City arena on a summer evening, its marquee billing a national star in person for three Saturdays' });
  if (sc.id === FIRST_CHAMPION.id) return harborVenueSvg({ key: sc.id, state: 'before', fill: 0, top: 'TITLE NIGHT', bill: 'CHAMPION CROWNED', sign: true, width: 400, label: 'The Harbor City arena on a spring evening, its marquee promising a champion crowned' });
  return sc.drafts
    ? smallHallSvg({ key: sc.id, width: 400, snow: true, label: 'A small cinder-block hall at dusk, one window lit, a board out front saying Opening Night' })
    : harborVenueSvg({ key: sc.id, state: 'before', fill: 0, top: 'LAMPLIGHT', bill: 'CLASSIC', sign: true, width: 400, snow: true, label: 'The Harbor City arena on a snowy night, the Lamplight Classic on its marquee' });
}

/** The header (D121): territory, week, next big show and cash on one line; the week's number is the first figure. */
function masthead(): HTMLElement {
  const g = game!, w = g.world, p = w.promotion;
  // A finished run, or a year whose review is still up, shows the week it ended (Codex R10), not the one after.
  const shown = screen === 'end' || dueReview() ? Math.max(1, w.week) : w.week + 1;
  const c = calendarWeek(shown);
  return h('header', { class: 'masthead' },
    h('div', { class: 'brand' }, h('span', { class: 'wordmark' }, 'Payoff'),
      p ? h('button', { class: 'crest', id: 'mast-crest', title: `${p.name} · ${profile().brand.label}`, 'aria-label': `${p.name}: the promotion's card`, style: `--brand-a: ${profile().brand.primary}; --brand-b: ${profile().brand.secondary}`, onclick: () => openWorldCard({ kind: 'promotion', back: 'mast-crest' }) }, profile().shortName) : null,
      h('span', { class: 'promo' }, p?.name ?? 'Out of business'), h('span', { class: 'note', id: 'mast-level' }, `Territory ${w.identity.seed}${level() === 'standard' ? '' : ` · ${level() === 'easy' ? 'Easy' : 'Hard'}`}`),
      runStyle() ? h('span', { class: 'note mast-style', id: 'mast-style', title: styleSentence(runStyle()!) }, styleLabel(runStyle()!)) : null),
    h('div', { class: 'ticker' },
      h('div', { class: 'stat' }, h('span', { class: 'label' }, ic('calendar'), 'Week'), h('b', {}, `${c.weekOfYear}`), h('span', { class: 'sub', id: 'mast-dates' }, `${weekSpan(c.week).replace(/, \d{4}$/, '')}, ${yearName(c.year)}${c.isTentpole ? ` · ${classicShort()}` : c.isBigShowWeek ? ' · big show week' : ''}`)),
      screen === 'play' ? nextShowLink(shown) : null,
      // The First Champion counts to its next Saturday for the belt (D168), not to a Classic past the run's end.
      tvRun() ? ((next) => h('div', { class: 'stat', id: 'mast-tv' }, h('span', { class: 'label' }, ic('tv'), next.label), h('b', {}, `${Math.max(0, next.week - w.week)} wk`)))(tvNext(w.week + 1))
      : satRun() ? ((next) => h('div', { class: 'stat', id: 'mast-sat' }, h('span', { class: 'label' }, ic('flag'), next.label), h('b', {}, `${Math.max(0, next.week - w.week)} wk`)))(satNext(w.week + 1))
      : beltRun() ? ((next) => h('div', { class: 'stat', id: 'mast-belt' }, h('span', { class: 'label' }, ic('flag'), next.label), h('b', {}, `${Math.max(0, next.week - w.week)} wk`)))(beltNext(w.week + 1))
      : champRun() ? ((next) => h('div', { class: 'stat' }, h('span', { class: 'label' }, ic('flag'), next.label), h('b', {}, `${Math.max(0, next.week - w.week)} wk`)))(
        !titleOf(w) ? { label: 'To the announcement', week: Math.max(w.week, FIRST_CHAMPION.announceWeek) } : !titleOf(w)!.lineage.length && w.week < (titleOf(w)!.crowning ?? FIRST_CHAMPION.crownWeek) ? { label: 'To the crowning', week: titleOf(w)!.crowning ?? FIRST_CHAMPION.crownWeek } : { label: 'To the first defense', week: FIRST_CHAMPION.defenseWeek })
        : h('div', { class: 'stat' }, h('span', { class: 'label' }, ic('flag'), `To ${classicShort()}`), h('b', {}, `${Math.max(0, classicWeek() - w.week)} wk`)),
      h('div', { class: 'stat cash' }, h('span', { class: 'label' }, ic('cash'), 'Cash'), h('b', {}, dollars(p?.cash ?? 0)))),
    screen === 'play' || screen === 'end' ? h('div', { class: 'row mast-actions' },
      h('button', { class: 'link', id: 'save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save as…'),
      h('button', { class: 'link', id: 'feedback-open', onclick: () => openFeedback('feedback-open') }, 'Feedback'),
      h('button', { class: 'link to-menu', id: 'to-menu', title: storageWarning ? 'Your game isn\'t saved: you\'ll be asked first' : 'Your game is saved', onclick: () => leaveFinale(() => goTitle('continue')) }, ic('home'), 'Main menu')) : null);
}

/** The next big show, linking to the Calendar (D119 item 12). */
function nextShowLink(now: number): HTMLElement | null {
  let wk = now;
  while (wk <= horizon() && !calendarWeek(wk).isBigShowWeek) wk++;
  if (wk > horizon()) return null;
  const c = calendarWeek(wk), town = game!.world.towns[0]?.name;
  return h('div', { class: 'stat' }, h('span', { class: 'label' }, ic('ticket'), c.isTentpole ? Cap(classicShort().replace(/^the /, '')) : 'Next big show'),
    h('button', { class: 'link next-show', id: 'next-show', onclick: () => openFile('calendar') }, `${wk === now ? 'This Saturday' : nightLabel(wk, 'Sat')}${town ? ` · ${town}` : ''}`),
    wk === now ? h('button', { class: 'link sub next-bill', id: 'next-bill', onclick: () => openShow(wk, 'next-bill') }, ic('ticket', 12), 'Show bill') : null);
}

/** This week's steps: Office › Cards › Run, with any refusal or broken finish (D119 item 13), at the head of the desk. */
function weekSteps(): HTMLElement {
  const a = game!.answers, s = step;
  const at = s?.kind === 'decision' ? s.decision.kind : s?.kind === 'done' ? 'run' : null;
  const items: Array<[string, boolean, boolean]> = [];
  if (Object.keys(a.renewals ?? {}).length || at === 'renewal') items.push(['Deals', at !== 'renewal' && Object.keys(a.renewals ?? {}).length > 0, at === 'renewal']);
  if (Object.keys(a.recoveries ?? {}).length || at === 'recovery') items.push(['Broken finish', at !== 'recovery' && Object.keys(a.recoveries ?? {}).length > 0, at === 'recovery']);
  items.push(['Office', !!a.owner, at === 'owner'], ['Cards', !!a.cards, at === 'cards']);
  if (a.broadcast || at === 'broadcast') items.push(['Channel 6', !!a.broadcast && at !== 'broadcast', at === 'broadcast']);
  if (Object.keys(a.refusals ?? {}).length || at === 'refusal') items.push(['Refusals', at !== 'refusal', at === 'refusal']);
  items.push(['Run', false, at === 'run']);
  return h('ol', { class: 'steps', 'aria-label': 'This week' }, items.map(([label, done, current]) =>
    h('li', { class: done ? 'done' : current ? 'current' : '', 'aria-current': current ? 'step' : undefined }, h('span', {}, done ? `${label} ✓` : label))));
}

function playScreen(): HTMLElement[] {
  const last = game!.reports.at(-1);
  return [masthead(),
    storageWarning ? h('p', { class: 'msg bad', role: 'alert' }, storageWarning) : null,
    unsavedPanel(),
    testBanner(),
    startNotice && game ? h('p', { class: 'msg', role: 'status' }, startNotice) : null,
    h('nav', { class: 'views', 'aria-label': 'Views' }, VIEWS.map(([v, label]) =>
      // Text tabs with an underline (D180): icons name states and objects, not places.
      h('button', { id: `tab-${v}`, class: 'tab', 'aria-pressed': String(view === v), onclick: () => openFile(v) }, label))),
    view !== 'week' ? viewPanel(view)
      // The week's results screen (D140) comes before the next week's desk, and before the year's review.
      : last && (resultsOpen || game!.resultsDue === last.week) ? h('div', { class: 'layout', 'data-view': 'week' }, h('main', {}, resultsScreen(last)))
      : dueReview() ? h('div', { class: 'layout', 'data-view': 'week' }, h('main', {}, reviewPanel(dueReview()!))) : h('div', { class: 'layout', 'data-view': 'week' },
      h('main', {}, weekTurn(), !introDismissed && !game!.reports.length ? introPanel() : null, recap ? recapPanel(recap) : null,
        // While the first-week guide shows how it went, the full review stays on the desk; otherwise one line (D140).
        last ? (game!.guide?.step === 'result' && step?.kind === 'decision' && step.decision.kind === 'owner' ? [weekReview(last, recap), guideCoach('results')] : lastWeekLine(last)) : null, desk(), goalsPanel()),
    )].filter((x): x is HTMLElement => x !== null);
}

// ---- the beta: who's signed in, and feedback (D176) -------------------------------------------------------------------

/**
 * Where the page is served (the site's own document says): the invited beta, whose Worker answers `/api`, the public
 * demo, or elsewhere (the claude.ai page, a copy opened locally), which never calls out.
 */
const SITE_MODE: 'beta' | 'demo' | null = ((m) => (m === 'beta' || m === 'demo' ? m : null))(
  typeof document === 'undefined' ? undefined : document.querySelector<HTMLMetaElement>('meta[name="payoff-site"]')?.content);
interface BetaReply { id: number; created: number; assignment: string | null; week: number | null; text: string; reply: string; replied: number; reply_seen: number | null }
/** The signed-in tester, as the beta's Worker knows them; null off the beta or when its service doesn't answer. */
interface BetaMe { tester: { name: string | null; cohort: string | null; owner: boolean }; sent: number; assignments: Assignment[]; replies: BetaReply[]; progress: Array<{ assignment: string; started: number; finished: number | null }> }
let betaMe: BetaMe | null = null;
async function betaCall(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Response | null> {
  if (SITE_MODE !== 'beta') return null;
  try {
    return await fetch(path, { method, credentials: 'same-origin', ...(body !== undefined ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  } catch { return null; }
}
/** Ask the beta who's signed in; the title redraws with their assignments and replies. */
async function loadMe(): Promise<void> {
  const r = await betaCall('GET', '/api/me');
  if (!r?.ok) return;
  try {
    const me = (await r.json()) as BetaMe;
    betaMe = { ...me, assignments: Array.isArray(me.assignments) ? me.assignments : [], replies: Array.isArray(me.replies) ? me.replies : [], progress: Array.isArray(me.progress) ? me.progress : [] };
  } catch { return; }
  if (screen === 'title') render();
}

/** What a report is sent with, so it can be reproduced: the build, the run, and where in it the tester was. */
interface FeedbackContext { build: string; scenario: string | null; difficulty: string | null; seed: number | null; week: number | null; screen: string; assignment: string | null }
function feedbackContext(): FeedbackContext {
  const g = game;
  const where = screen !== 'play' ? screen
    : dialogFor ? `${view}/${dialogFor.kind}`
    : view === 'week' && step?.kind === 'decision' ? `week/${step.decision.kind}` : view;
  return { build: BUILD_STAMP, scenario: g?.scenario.id ?? null, difficulty: g ? level() : null, seed: g?.world.identity.seed ?? null, week: g ? g.world.week + 1 : null, screen: where, assignment: testId };
}
const contextLine = (c: FeedbackContext): string => [`build ${c.build}`, c.scenario ? scenarioTitle(c.scenario) ?? c.scenario : null, c.difficulty ? DIFFICULTIES.find((x) => x.id === c.difficulty)?.title.split(' · ')[0] ?? c.difficulty : null,
  c.seed !== null ? `territory ${c.seed}` : null, c.week !== null ? `week ${c.week}` : null, c.screen, c.assignment ? `playtest ${c.assignment}` : null].filter(Boolean).join(' · ');
/** The feedback form, while it's open: what's typed survives redraws. */
let feedback: { text: string; attach: boolean; status: 'idle' | 'sending' | 'sent' | 'failed'; error?: string; ctx: FeedbackContext; question?: string; back: string } | null = null;
function openFeedback(back: string): void {
  const p = testId ? activePosition(testId) : undefined;
  feedback = { text: '', attach: !!p && !!game, status: 'idle', ctx: feedbackContext(), ...(p ? { question: p.question } : {}), back };
  render();
}
function closeFeedback(): void {
  const back = feedback?.back;
  feedback = null;
  if (back) focusAfter = back;
  render();
}
/** The email a report becomes off the beta (or when its service can't take it): the text and its context. */
function feedbackMailto(): string {
  const f = feedback!;
  const subject = f.ctx.assignment ? `Payoff playtest ${f.ctx.assignment}` : SITE_MODE === 'demo' ? 'Payoff demo feedback' : 'Payoff playtest feedback';
  const body = `${f.question ? `${f.question}\n\n` : ''}${f.text}\n\n--\n${contextLine(f.ctx)}`;
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.slice(0, 1800))}`;
}
async function sendFeedback(): Promise<void> {
  const f = feedback;
  if (!f || f.status === 'sending' || !f.text.trim()) return;
  f.status = 'sending';
  render();
  const r = await betaCall('POST', '/api/feedback', { ...f.ctx, text: f.question ? `${f.question}\n\n${f.text}` : f.text, ...(f.attach && game ? { save: saveText(game) } : {}) });
  if (feedback !== f) return;
  if (r?.ok) { f.status = 'sent'; if (betaMe) { betaMe.sent++; if (f.ctx.assignment) markProgress(f.ctx.assignment, true); } }
  else {
    f.status = 'failed';
    let why = '';
    try { why = r ? ((await r.json()) as { error?: string }).error ?? '' : ''; } catch { /* no reason given */ }
    f.error = why || 'The beta\'s service didn\'t answer.';
  }
  render();
}
function feedbackDialog(): HTMLElement {
  const f = feedback!, online = betaMe !== null;
  return h('dialog', { class: 'file-dialog feedback', id: 'feedback-dialog', 'aria-labelledby': 'feedback-title-h', oncancel: (e: Event) => { e.preventDefault(); closeFeedback(); } },
    h('h3', { id: 'feedback-title-h', tabindex: -1 }, f.question ? 'Your answer' : 'Give feedback'),
    f.question ? h('p', { class: 'test-question', id: 'feedback-question' }, f.question) : null,
    f.status === 'sent' ? h('p', { class: 'msg ok', role: 'status', id: 'feedback-sent' }, 'Sent. Thank you: when the developer answers, the reply shows on the title screen.') : [
      h('label', { for: 'feedback-text', class: 'label' }, f.question ? 'What would you do, and why?' : 'What happened, or what did you think?'),
      h('textarea', { id: 'feedback-text', rows: 6, maxlength: 4000, oninput: (e: Event) => { f.text = (e.target as HTMLTextAreaElement).value; const b = document.getElementById('feedback-send') as HTMLButtonElement | null; if (b) b.disabled = !f.text.trim(); } }, f.text),
      game && online ? h('label', { class: 'row', style: 'gap: 6px; align-items: center' },
        h('input', { type: 'checkbox', id: 'feedback-attach', ...(f.attach ? { checked: true } : {}), onchange: (e: Event) => { f.attach = (e.target as HTMLInputElement).checked; } }),
        'Attach a copy of this game, so the developer can open it where you are') : null,
      h('p', { class: 'note num', id: 'feedback-context' }, `Sent with: ${contextLine(f.ctx)}`),
      !online ? h('p', { class: 'note' }, game ? 'This opens an email. To send your game too, export it from Load Game and attach the file.' : 'This opens an email.') : null,
      f.status === 'failed' ? h('p', { class: 'msg bad', role: 'alert', id: 'feedback-error', tabindex: -1 }, `It wasn't sent: ${f.error} You can send it by email instead: `,
        h('a', { id: 'feedback-mail-fallback', href: '#', onclick: (e: Event) => { (e.currentTarget as HTMLAnchorElement).href = feedbackMailto(); } }, 'write the email')) : null],
    h('div', { class: 'row', style: 'justify-content: flex-end' },
      h('button', { class: 'ghost', id: 'feedback-cancel', onclick: closeFeedback }, f.status === 'sent' ? 'Close' : 'Cancel'),
      f.status === 'sent' ? null : online
        ? h('button', { class: 'primary', id: 'feedback-send', ...(!f.text.trim() || f.status === 'sending' ? { disabled: true } : {}), onclick: () => { void sendFeedback(); } }, f.status === 'sending' ? 'Sending…' : 'Send')
        : h('a', { class: 'button primary', id: 'feedback-send', href: '#', onclick: (e: Event) => { (e.currentTarget as HTMLAnchorElement).href = feedbackMailto(); } }, 'Write the email')));
}

// ---- prepared test positions (D176) ------------------------------------------------------------------------------------

/** This build (D176): the engine version and the commit it was built from, shown on the title and sent with every report. */
declare const __BUILD_SHA__: string;
const BUILD_SHA = typeof __BUILD_SHA__ === 'string' ? __BUILD_SHA__ : 'local';
const BUILD_STAMP = `${ENGINE_VERSION} · ${BUILD_SHA}`;
/** The test position open now (its own autosave), or null in the player's own game. */
let testId: string | null = null;
/** What the busy screen says while a position is prepared. */
let busyText: string | null = null;
/** Why the last position couldn't be prepared, shown on the title. */
let testError = '';
/** The New Game choices as the player left them, put back once a position has started. */
let setupBefore: Pick<typeof setup, 'scenarioId' | 'difficulty' | 'guide'> | null = null;
function restoreSetup(): void { if (setupBefore) Object.assign(setup, setupBefore); setupBefore = null; }

/** Back to the player's own autosave. The test's autosave stays, to resume later. */
function leaveTest(): void {
  if (testId === null) return;
  testId = null;
  useAutosave(null);
  game = null;
}
/** Open a position: resume its autosave, or prepare it from the start when there is none (or `fresh`). */
function openPosition(p: Position, fresh: boolean): void {
  if (fresh) clearTest(p.id);
  const kept = readTest(p.id);
  testId = p.id;
  useAutosave(p.id);
  testError = '';
  void betaCall('POST', '/api/progress', { assignment: p.id, state: 'started' });
  markProgress(p.id, false);
  if (kept) { loadRaw(kept, true); if (screen === 'title') failPosition(p, rejectedSave ?? 'its save could not be read'); return; }
  setupBefore = { scenarioId: setup.scenarioId, difficulty: setup.difficulty, guide: setup.guide };
  setup.scenarioId = p.scenarioId;
  setup.difficulty = p.difficulty;
  setup.guide = false;
  busyText = `Preparing the test: ${p.title}…`;
  newGame(p.seed, undefined, undefined, () => advancePosition(p, 0));
}
function failPosition(p: Position, why: string): void {
  rejectedSave = null;
  leaveTest();
  restoreSetup();
  busyText = null;
  testError = `${p.title} couldn't be prepared: ${why}.`;
  goTitle('playtests');
}
/**
 * Play the office's own decisions toward the position a few weeks at a time, saying how far it has got, then answer
 * the position's week up to its stopping decision (D176).
 */
function advancePosition(p: Position, stuck: number): void {
  if (testId !== p.id) return;
  if (!game || screen === 'setup' || screen === 'title') { failPosition(p, setupError || 'the scenario did not start'); return; }
  // A fresh campaign opens where New Game leaves it: the scenario's start, its introduction and all.
  if (p.fresh) {
    restoreSetup();
    busyText = null;
    save();
    focusAfter = 'test-banner';
    render();
    return;
  }
  if (game.world.week + 1 < p.week) {
    const before = game.world.week;
    playAhead(Math.min(p.week, game.world.week + 5), false, (a) => a, 'accept');
    if (!game || testId !== p.id) return;
    if (screen === 'end') { failPosition(p, 'the scenario ended before it'); return; }
    if (game.world.week === before && stuck > 2) { failPosition(p, recap?.stop || 'the office could not play on'); return; }
    screen = 'busy';
    busyText = `Preparing the test: week ${game.world.week + 1} of ${p.week}…`;
    render();
    setTimeout(() => advancePosition(p, game!.world.week === before ? stuck + 1 : 0), 0);
    return;
  }
  // One decision at a time, as in play: each is shown to the page (its views kept) before the office's answer, and the
  // booker's forecast is kept as at an approval, which the desk's outlooks read.
  for (let k = 0; k < 24; k++) {
    afterChange();
    if (step?.kind !== 'decision' || step.decision.kind === p.stop) break;
    game.answers = withProposal(game.answers, step.decision);
    snapshotForecast(game.answers);
  }
  restoreSetup();
  delete game.resultsDue;
  recap = null;
  turnFor = null;
  introDismissed = true;
  busyText = null;
  screen = 'play';
  afterChange();
  save();
  focusAfter = 'test-banner';
  render();
  window.scrollTo({ top: 0 });
}
/** The banner over a test position: what it is, the question, and the way back to the player's own game. */
function testBanner(): HTMLElement | null {
  const p = testId ? activePosition(testId) : undefined;
  if (!p) return null;
  return h('section', { class: 'test-banner', id: 'test-banner', tabindex: -1, 'aria-label': 'Playtest' },
    h('p', {}, h('b', {}, 'Playtest · '), p.title, h('span', { class: 'note' }, ' · a separate save: your own game is untouched')),
    h('p', { class: 'test-question' }, p.question),
    h('div', { class: 'row' },
      h('button', { class: 'link', id: 'test-feedback', onclick: () => openFeedback('test-feedback') }, 'Send your answer'),
      h('button', { class: 'link', id: 'test-leave', onclick: () => goTitle('playtests') }, 'Back to my game')));
}
/** The title's playtests: each position, resumed where the tester left it or prepared fresh. */
/** The playtests offered: on the beta, the tester's assignments (D176 B3); elsewhere, every prepared position. */
function activePositions(): Position[] {
  if (!betaMe) return [...POSITIONS];
  return betaMe.assignments.flatMap((a) => positionFor(a, (id) => !!scenarioDef(id) && !scenarioDef(id)!.drafts) ?? []);
}
const activePosition = (id: string): Position | undefined => activePositions().find((p) => p.id === id);
/** An assignment started or finished, kept on the page as the service records it. */
function markProgress(id: string, finished: boolean): void {
  if (!betaMe) return;
  const now = Date.now();
  let row = betaMe.progress.find((x) => x.assignment === id);
  if (!row) { row = { assignment: id, started: now, finished: null }; betaMe.progress.push(row); }
  if (finished && row.finished === null) row.finished = now;
}
function playtestsMenu(): HTMLElement {
  const list = activePositions(), beta = betaMe !== null;
  const stateOf = (id: string) => betaMe?.progress.find((x) => x.assignment === id);
  const open = testError !== '' || (beta && list.some((p) => !stateOf(p.id)?.finished));
  return h('details', { class: 'menu-item playtests', id: 'playtests', ...(open ? { open: true } : {}) },
    h('summary', {}, beta ? 'Playtest assignments' : 'Playtests'),
    !list.length ? h('p', { class: 'note', id: 'playtests-none' }, 'No playtests are assigned to you yet. They appear here when the developer sets one.') : null,
    h('ul', { class: 'stack', style: 'gap: 8px; list-style: none; padding: 0' }, list.map((p) => {
      const kept = readTest(p.id), state = stateOf(p.id);
      const a = betaMe?.assignments.find((x) => x.id === p.id);
      const mark = state?.finished ? 'Answered' : state ? 'Started' : null;
      return h('li', { id: `playtest-${p.id}` },
        h('p', {}, h('b', {}, p.title), mark ? h('span', { class: `tag ${state?.finished ? 'ok' : ''}`, id: `playtest-state-${p.id}` }, ` ${mark}`) : null),
        betaMe?.tester.owner && a ? h('p', { class: 'note', id: `playtest-for-${p.id}` }, `For ${a.cohorts.includes('*') ? 'every tester' : `cohort ${a.cohorts.join(', ')}`}${a.open ? '' : ' · closed: testers don\'t see it'}`) : null,
        // A test held on an earlier build (BETA-PLAN, pinning) opens on that build's own page, where it starts as usual.
        a?.build && a.build !== BUILD_SHA
          ? [h('p', { class: 'note', id: `playtest-pinned-${p.id}` }, `This test is held on build ${a.build}, so everyone plays the same game while it runs.`),
            h('div', { class: 'row', style: 'justify-content: center' }, h('a', { class: 'button', id: `playtest-open-${p.id}`, href: pinnedPath(a.build) }, 'Open on its build'))]
          : h('div', { class: 'row', style: 'justify-content: center' },
            h('button', { id: `playtest-open-${p.id}`, onclick: () => openPosition(p, false) }, kept ? 'Resume' : 'Start'),
            kept ? h('button', { class: 'link', id: `playtest-fresh-${p.id}`, onclick: () => openPosition(p, true) }, 'Start over') : null));
    })),
    testError ? h('p', { class: 'error', role: 'alert', id: 'playtest-error' }, testError) : null);
}
/** Replies to the tester's reports (D176 B3), newest first; new ones marked until the tester says they've read them. */
function repliesPanel(): HTMLElement | null {
  const me = betaMe;
  if (!me || !me.replies.length) return null;
  const unread = me.replies.filter((x) => x.reply_seen === null).length;
  return h('section', { class: 'menu-item replies', id: 'replies', 'aria-labelledby': 'replies-title' },
    h('h2', { id: 'replies-title', class: 'label', tabindex: -1 }, unread ? `Replies to your reports · ${unread} new` : 'Replies to your reports'),
    h('ul', { class: 'stack', style: 'gap: 10px; list-style: none; padding: 0' }, me.replies.map((x) =>
      h('li', { id: `reply-${x.id}`, class: x.reply_seen === null ? 'unread' : '' },
        h('p', { class: 'note' }, x.reply_seen === null ? h('b', { class: 'tag' }, 'New · ') : null,
          `Your report of ${new Date(x.created).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}${x.week !== null ? `, week ${x.week}` : ''}${x.assignment ? `, ${activePosition(x.assignment)?.title ?? x.assignment}` : ''}: `,
          h('q', {}, x.text.length > 160 ? `${x.text.slice(0, 157)}…` : x.text)),
        h('p', { class: 'reply-text' }, x.reply)))),
    unread ? h('button', { class: 'link', id: 'replies-seen', onclick: () => {
      void betaCall('POST', '/api/seen', {});
      for (const x of me.replies) x.reply_seen ??= Date.now();
      focusAfter = 'replies-title';
      render();
    } }, 'Mark as read') : null);
}

// ---- the owner page (D176 B3) ---------------------------------------------------------------------------------------

interface AdminReport { id: number; created: number; build: string | null; scenario: string | null; difficulty: string | null; seed: number | null; week: number | null; screen: string | null; assignment: string | null; text: string; reply: string | null; replied: number | null; reply_seen: number | null; has_save: number; tester: string; name: string | null; email: string; cohort: string | null }
interface AdminTester { id: string; email: string; name: string | null; cohort: string | null; first_seen: number; last_seen: number; reports: number; progress: Array<{ assignment: string; started: number; finished: number | null }> }
/** The owner page's state: what the service sent, the filters, and replies being written. */
let admin: { status: 'loading' | 'ready' | 'failed'; reports: AdminReport[]; testers: AdminTester[]; assignment: string; build: string; drafts: Record<number, string>; notice: string } | null = null;
async function adminJson<T>(path: string): Promise<T | null> {
  const r = await betaCall('GET', path);
  if (!r?.ok) return null;
  try { return (await r.json()) as T; } catch { return null; }
}
async function loadAdmin(): Promise<void> {
  const [reports, testers] = await Promise.all([adminJson<{ reports: AdminReport[] }>('/api/admin/reports'), adminJson<{ testers: AdminTester[] }>('/api/admin/testers')]);
  if (!admin) return;
  if (!reports || !testers) admin.status = 'failed';
  else { admin.status = 'ready'; admin.reports = reports.reports; admin.testers = testers.testers; }
  if (screen === 'owner') render();
}
function openOwner(): void {
  admin = { status: 'loading', reports: [], testers: [], assignment: '', build: '', drafts: {}, notice: '' };
  screen = 'owner';
  focusAfter = 'owner-title';
  render();
  void loadAdmin();
}
const when = (t: number) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function ownerScreen(): HTMLElement[] {
  const a = admin!;
  const say = (m: string) => { a.notice = m; const el = document.getElementById('owner-notice'); if (el) el.textContent = m; };
  const shown = a.reports.filter((r) => (!a.assignment || (r.assignment ?? '') === (a.assignment === '-' ? '' : a.assignment)) && (!a.build || r.build === a.build));
  const values = (k: 'assignment' | 'build') => [...new Set(a.reports.map((r) => r[k] ?? ''))].sort();
  const filter = (id: string, label: string, k: 'assignment' | 'build', none: string) => h('label', { class: 'row', style: 'gap: 6px; align-items: center' }, label,
    h('select', { id, onchange: (e: Event) => { a[k] = (e.target as HTMLSelectElement).value; focusAfter = id; render(); } },
      h('option', { value: '' }, 'All'), values(k).map((v) => h('option', { value: v || '-', ...((a[k] || '') === (v || '-') ? { selected: true } : {}) }, v || none))));
  return [h('section', { class: 'panel desk owner-page', 'aria-labelledby': 'owner-title' },
    h('div', { class: 'row', style: 'justify-content: space-between; align-items: baseline' },
      h('h2', { id: 'owner-title', tabindex: -1 }, 'Reports and testers'),
      h('button', { class: 'ghost', id: 'owner-back', onclick: () => { admin = null; screen = 'title'; focusAfter = 'owner-open'; render(); } }, 'Back to the title')),
    h('p', { class: 'msg', role: 'status', id: 'owner-notice' }, a.notice),
    a.status === 'loading' ? h('p', { class: 'note', id: 'owner-loading' }, 'Loading reports…')
    : a.status === 'failed' ? h('p', { class: 'error', role: 'alert', id: 'owner-error' }, 'The beta\'s service didn\'t answer. Reload to try again.')
    : [
      h('h3', {}, `Reports · ${shown.length} of ${a.reports.length}`),
      h('div', { class: 'row', style: 'gap: 16px; flex-wrap: wrap' }, filter('owner-filter-assignment', 'Playtest', 'assignment', 'none'), filter('owner-filter-build', 'Build', 'build', 'unknown')),
      shown.length ? null : h('p', { class: 'note', id: 'owner-none' }, a.reports.length ? 'No report matches these filters.' : 'No reports yet.'),
      shown.map((r) => h('article', { class: 'report', id: `report-${r.id}` },
        h('p', { class: 'report-head' }, h('b', {}, r.name ?? r.email), r.name ? ` · ${r.email}` : '', r.cohort ? ` · cohort ${r.cohort}` : ' · no cohort', ` · ${when(r.created)}`),
        h('p', { class: 'note num', id: `report-context-${r.id}` }, contextLine({ build: r.build ?? 'unknown', scenario: r.scenario, difficulty: r.difficulty, seed: r.seed, week: r.week, screen: r.screen ?? '', assignment: r.assignment })),
        h('p', { class: 'report-text', id: `report-text-${r.id}` }, r.text),
        r.has_save ? h('button', { id: `report-save-${r.id}`, onclick: (e: Event) => {
          const btn = e.currentTarget as HTMLButtonElement;
          void betaCall('GET', `/api/admin/reports/${r.id}/save`).then(async (res) => {
            if (!res?.ok) { say(`The game attached to report ${r.id} couldn't be fetched.`); return; }
            runExport(btn, await res.text(), safeFileName(`payoff-report-${r.id}`), say);
          });
        } }, 'Download the attached game') : null,
        r.reply ? h('p', { class: 'reply-text', id: `report-reply-${r.id}` }, h('b', {}, `Your reply${r.reply_seen ? ', read' : ', not read yet'}: `), r.reply) : null,
        h('label', { for: `reply-${r.id}-text`, class: 'label' }, r.reply ? 'Change your reply' : 'Reply to the tester'),
        h('textarea', { id: `reply-${r.id}-text`, rows: 2, maxlength: 4000, oninput: (e: Event) => { a.drafts[r.id] = (e.target as HTMLTextAreaElement).value; } }, a.drafts[r.id] ?? ''),
        h('button', { id: `reply-${r.id}-send`, onclick: () => {
          const text = (a.drafts[r.id] ?? '').trim();
          if (!text) { say('Write the reply first.'); return; }
          void betaCall('POST', '/api/admin/reply', { id: r.id, reply: text }).then((res) => {
            if (!res?.ok) { say(`The reply to report ${r.id} wasn't sent.`); return; }
            r.reply = text; r.replied = Date.now(); r.reply_seen = null; delete a.drafts[r.id];
            a.notice = `Reply sent: the tester sees it on their title screen.`;
            focusAfter = `report-reply-${r.id}`;
            render();
          });
        } }, 'Send reply'))),
      h('h3', {}, `Testers · ${a.testers.length}`),
      h('p', { class: 'note' }, 'A cohort is a letter, A to Z; assignments in beta/assignments.json name the cohorts they are for. Leave it empty for none.'),
      h('div', { class: 'table-wrap' }, h('table', { class: 'num', id: 'owner-testers' },
        h('thead', {}, h('tr', {}, ['Tester', 'Name', 'Cohort', 'Reports', 'Playtests', 'Last seen', ''].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, a.testers.map((t, i) => h('tr', { id: `tester-${i}` },
          h('td', {}, t.email),
          h('td', {}, h('input', { id: `tester-${i}-name`, 'aria-label': `Name for ${t.email}`, value: t.name ?? '', maxlength: 60, size: 12 })),
          h('td', {}, h('input', { id: `tester-${i}-cohort`, 'aria-label': `Cohort for ${t.email}`, value: t.cohort ?? '', maxlength: 1, size: 2 })),
          h('td', {}, String(t.reports)),
          h('td', {}, t.progress.length ? t.progress.map((x) => `${x.assignment} ${x.finished ? '✓' : '…'}`).join(', ') : '—'),
          h('td', {}, when(t.last_seen)),
          h('td', {}, h('button', { id: `tester-${i}-save`, onclick: () => {
            const name = (document.getElementById(`tester-${i}-name`) as HTMLInputElement).value.trim();
            const cohort = (document.getElementById(`tester-${i}-cohort`) as HTMLInputElement).value.trim().toUpperCase();
            if (cohort && !/^[A-Z]$/.test(cohort)) { say('A cohort is one letter, A to Z.'); return; }
            void betaCall('POST', '/api/admin/tester', { id: t.id, cohort: cohort || null, name: name || null }).then((res) => {
              if (!res?.ok) { say(`${t.email} wasn't saved.`); return; }
              t.name = name || null; t.cohort = cohort || null;
              a.notice = `Saved ${t.email}${t.cohort ? `: cohort ${t.cohort}` : ''}.`;
              focusAfter = `tester-${i}-save`;
              render();
            });
          } }, 'Save'))))))),
    ])];
}

// ---- the week turn (D167 slice 2) -------------------------------------------------------------------------------------

/** What the week turn showed: the road to the week's first stop, or a page from the program about one wrestler. */
interface TurnEntry { week: number; kind: 'road' | 'program'; who?: string }
/** The turn on screen: set by Continue and Play ahead, shown at the top of the Office until its decisions are made. */
let turnFor: (TurnEntry & { line?: string }) | null = null;
/** How many weeks back a program page keeps its wrestler from coming round again, and how often a page may appear. */
const PROGRAM_REPEAT = 6, PROGRAM_GAP = 2;

/** A wrestler's bouts and wins on this run's cards, from the reports (bouts with IDs only); before a week, if given. */
function cardRecord(id: string, before = Infinity): { bouts: number; wins: number } {
  let bouts = 0, wins = 0;
  for (const r of game!.reports) if (r.week < before) for (const n of r.nights) for (const m of n.matches) {
    if (!m.ids || !m.ids.includes(id)) continue;
    bouts++;
    if (m.winner !== null && m.winner === (m.ids[0] === id ? m.a : m.b)) wins++;
  }
  return { bouts, wins };
}
/**
 * The program's subject after week `r` (D167 slice 2): a wrestler worth thinking about next week, from facts in the save
 * only, in this order: a new champion, the winner of a blowoff, a first appearance on the cards, the week's best match
 * (3½★ or better from the critic). Anyone the program covered in the last few weeks, or no longer active, is passed over.
 */
function programSubject(r: WeekReport, skip: ReadonlySet<string>): { id: string; line: string } | null {
  const g = game!;
  const ok = (id: string | null): id is string => !!id && !skip.has(id) && g.world.wrestlers[id]?.status === 'active';
  const at = (n: WeekReport['nights'][number]) => `${n.town}, ${nightLabel(r.week, n.day as Weekday)}`;
  const winnerOf = (m: WeekReport['nights'][number]['matches'][number]) => (!m.ids || m.winner === null ? null : m.winner === m.a ? m.ids[0] : m.winner === m.b ? m.ids[1] : null);
  // a new champion
  if (r.champ?.kind === 'new' && r.champ.name) {
    const id = idByName(r.champ.name);
    if (ok(id)) return { id, line: `Won the ${r.champ.title} last week.` };
  }
  // a blowoff's winner
  for (const n of [...r.nights].reverse()) for (const m of n.matches) {
    if (!m.blowoff) continue;
    const id = winnerOf(m);
    if (ok(id)) return { id, line: `Won the blowoff against ${m.winner === m.a ? m.b : m.a} in ${at(n)}, ending their feud.` };
  }
  // a first appearance on this run's cards (after the first week)
  if (g.reports.length > 1) {
    const before = new Set(g.reports.filter((x) => x.week < r.week).flatMap((x) => x.nights.flatMap((n) => n.matches.flatMap((m) => m.ids ?? []))));
    if (before.size) for (const n of r.nights) for (const m of n.matches) for (const id of m.ids ?? []) {
      if (before.has(id) || !ok(id)) continue;
      return { id, line: n.kind !== 'loop' && n.town === homeTown() ? `First ${homeTown()} appearance last week: ${at(n)}.` : `First appearance on our cards last week: ${at(n)}.` };
    }
  }
  // the week's best match
  const best = r.nights.flatMap((n) => n.matches.map((m) => ({ n, m }))).filter((x) => x.m.critic !== null && x.m.critic >= 3.5).sort((a, b) => b.m.critic! - a.m.critic!)[0];
  if (best) {
    const id = winnerOf(best.m) ?? best.m.ids?.[0] ?? null;
    if (ok(id)) return { id, line: `Had the week's best match: ${starText(q4(best.m.critic!))} by our critic against ${nameOf(id) === best.m.a ? best.m.b : best.m.a}, ${at(best.n)}.` };
  }
  return null;
}
/**
 * Pick the turn into the coming week and log it in the save: a page from the program when there's a subject and no page
 * in the last two weeks, otherwise the road. The log keeps the latest twelve.
 */
function pickTurn(): void {
  const g = game!, week = g.world.week + 1, r = g.reports.at(-1);
  const log = g.turns ?? [];
  const recent = new Set(log.filter((t) => t.week > week - PROGRAM_REPEAT && t.who).map((t) => t.who!));
  const lastPage = log.filter((t) => t.kind === 'program').at(-1);
  const sub = r && (!lastPage || lastPage.week <= week - PROGRAM_GAP - 1) ? programSubject(r, recent) : null;
  const entry: TurnEntry = sub ? { week, kind: 'program', who: sub.id } : { week, kind: 'road' };
  g.turns = [...log.filter((t) => t.week !== week), entry].slice(-12);
  turnFor = { ...entry, ...(sub ? { line: sub.line } : {}) };
}
/** The week's first stop, for the road sign and its caption. */
function firstStop(week: number): { day: Weekday; town: string; venue: string; rest: string[]; big: { day: Weekday; town: string } | null } | null {
  const g = game!, nights = weekNights(calendarWeek(week));
  const town = (i: number) => g.world.towns[i];
  const first = nights[0], t0 = first ? town(first.townIndex) : undefined;
  if (!first || !t0) return null;
  const bigN = nights.find((n) => n.card === 'big'), bt = bigN ? town(bigN.townIndex) : undefined;
  return { day: first.day as Weekday, town: t0.name, venue: venueOf(t0.id, t0.name).name, rest: nights.slice(1).filter((n) => n.card === 'loop').map((n) => town(n.townIndex)?.name ?? ''),
    big: bigN && bt ? { day: bigN.day as Weekday, town: bt.name } : null };
}
/** The turn at the top of the Office: the road, or the program's page. Skipped by a click or Escape; it never blocks. */
function weekTurn(): HTMLElement | null {
  const g = game!, t = turnFor;
  if (!t || t.week !== g.world.week + 1 || step?.kind !== 'decision' || step.decision.kind !== 'owner') return null;
  const anim = firstReveal(`turn:${t.week}`) ? ' pv-anim' : '';
  const wk = `Week ${calendarWeek(t.week).weekOfYear}`;
  if (t.kind === 'program' && t.who && g.world.wrestlers[t.who]) {
    const id = t.who, rec = cardRecord(id);
    return h('aside', { class: `week-turn turn-program${anim}`, id: 'week-turn', 'data-kind': 'program', 'aria-labelledby': 'turn-title', onclick: (e: Event) => skipReveal(e.currentTarget as HTMLElement) },
      raw(portraitSvg(id, 72, portraitOpts(id), `Portrait of ${nameOf(id)}`), 'tp-face'),
      h('div', { class: 'tp-copy' },
        h('p', { class: 'tp-kicker' }, `From the program · ${wk}`),
        h('h3', { class: 'tp-name', id: 'turn-title' }, nameOf(id)),
        h('p', { class: 'tp-line' }, t.line ?? ''),
        h('p', { class: 'note tp-record' }, `On our cards: ${rec.bouts} bout${rec.bouts === 1 ? '' : 's'}, ${rec.wins} win${rec.wins === 1 ? '' : 's'}. `,
          h('button', { class: 'link', id: 'turn-profile', onclick: () => { dialogFor = { kind: 'wrestler', id, back: 'turn-profile' }; render(); } }, 'Open the file'))));
  }
  const stop = firstStop(t.week);
  if (!stop) return null;
  const label = `On the road: ${dayName(nightDate(t.week, stop.day))} in ${stop.town}`;
  const svg = roadSceneSvg({ key: `w${t.week}`, day: dayName(nightDate(t.week, stop.day)), town: stop.town, label, snow: nightDate(t.week, stop.day).getUTCMonth() === 11 });
  return h('figure', { class: `week-turn turn-road`, id: 'week-turn', 'data-kind': 'road', onclick: (e: Event) => skipReveal(e.currentTarget as HTMLElement) },
    raw(svg, `venue-pic${anim}`),
    h('figcaption', {},
      h('span', { class: 'label' }, `On the road · ${wk} · ${weekSpan(t.week)}`),
      h('b', {}, `${nightLabel(t.week, stop.day)}: ${stop.venue}`),
      h('span', { class: 'note' }, [stop.rest.length ? `Then ${listNames(stop.rest)}` : '', stop.big ? `${stop.rest.length ? '; ' : ''}${dayName(nightDate(t.week, stop.big.day))} in ${stop.big.town}` : ''].join('') + '.')));
}

// ---- the feud planner (D134 M2, M3) ----------------------------------------------------------------------------------

/** The script the planner shows, and the week of it opened night by night. */
let plannerPick: string | null = null;
let plannerWeek: number | null = null;
/** A new script being set up: the pairing and the show it ends at. */
/** The planner's form: the pair, the show it ends at, and (from the headliner shortlist, D181) a later start than this week. */
let plannerForm: { a: string; b: string; end: number | null; start?: number } | null = null;

/** The big shows from `from` to the Classic. */
const bigShowsFrom = (from: number): number[] => { const out: number[] = []; for (let wk = from, end = classicWeek(); wk <= end; wk++) if (calendarWeek(wk).isBigShowWeek) out.push(wk); return out; };
const showWords = (wk: number) => (calendarWeek(wk).isTentpole ? classic() : `the week ${wkNo(wk)} big show`);
/** A week's number for text: "41", or "41 next year" for a week in a later year than the one being played (Codex R9). */
function wkNo(wk: number): string {
  const c = calendarWeek(Math.max(1, wk));
  return game && c.year > calendarWeek(game.world.week + 1).year ? `${c.weekOfYear} next year` : String(c.weekOfYear);
}
const weekWords = (wk: number) => { const c = calendarWeek(wk); return `${dateShort(nightDate(wk, c.isBigShowWeek ? 'Sat' : 'Mon'))} · wk ${c.weekOfYear}`; };

/** The shows a pairing's feud can end at if it's booked every week from now: big shows it will have run long enough for. */
function endOptions(a: string, b: string): number[] {
  const g = game!, now = g.world.week + 1;
  const built = g.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b))?.program?.weeks ?? 0;
  return bigShowsFrom(now).filter((wk) => built + (wk - now) >= C.BLOWOFF_MIN_WEEKS);
}
/** The weeks a script covers, as the booker lays them out (D182): the loop's main event each week, then the blowoff. */
function routeWeeks(start: number, end: number): RouteWeek[] {
  const out: RouteWeek[] = [];
  for (let wk = start; wk <= end; wk++) out.push({ week: wk, kind: wk === end ? (calendarWeek(wk).isTentpole ? 'tentpole' : 'big') : 'loop', blowoff: wk === end });
  return out;
}
/** The premise a feud runs on, if it's running one: the planner books its route (D182). */
const runningPremise = (pv: BookerView, a: string, b: string): ProgramPremise | null => pv.pairs.get(pairKeyOf(a, b))?.program?.premise ?? null;
/** The booker's route for a pair (D182): the same for either order, on every asking. */
const routePick = (pv: BookerView, a: string, b: string): RoutePick => pickRoute(pv, a, b, game!.world.identity.seed, runningPremise(pv, a, b));
/**
 * A script's beats, the booker's way (D182): walked forward along a route (his pick unless one is given), each week one
 * he'd book. Without his view (no week to read), the bigger draw goes over dirty and the blowoff is clean, as before.
 */
function defaultBeats(a: string, b: string, start: number, end: number, route?: FeudRoute): Record<string, ScriptBeat> {
  const pv = plannerView();
  const beats: Record<string, ScriptBeat> = {};
  if (!pv) {
    for (let wk = start; wk <= end; wk++) beats[String(wk)] = wk === end ? { winner: a, finish: 'clean' } : { winner: b, finish: 'dirty' };
    return beats;
  }
  const pick = routePick(pv, a, b), r = route ?? pick.route;
  for (const x of routeBeats(pv, a, b, r, routeLead(pv, a, b, r, pick), routeWeeks(start, end), C, runningPremise(pv, a, b))) beats[String(x.week)] = { winner: x.winner, finish: x.finish };
  return beats;
}
/** A route's name on its button, by who it's built around. */
function routeLabel(route: FeudRoute, lead: string): string {
  return route === 'escape' ? `${nameOf(lead)} keeps escaping` : route === 'hold' ? `${nameOf(lead)} holds on` : 'They trade results';
}
/** Why the booker picked his route (D182), ending at the blowoff's date: "Radford's the heel and the bigger draw: …". */
function routeReason(p: RoutePick, end: number): string {
  const L = nameOf(p.lead), O = nameOf(p.other), x = pro(p.lead), when = `on ${dateShort(nightDate(end, 'Sat'))}`;
  const story = p.route === 'escape' ? `${x.he} keeps escaping until ${O} wins clean ${when}` : p.route === 'hold' ? `${x.he} holds ${O} off until ${O} wins clean ${when}` : `they trade results until a clean decider ${when}`;
  switch (p.code) {
    case 'premise_size': return `Cut Him Down to Size: ${L} keeps getting away with it until ${O} cuts ${x.him} down, clean, ${when}.`;
    case 'premise_oldGuard': return `The Old Guard: ${L} makes ${O} earn it until ${O} wins clean ${when}.`;
    case 'premise_lastWord': return `Last Word: they trade results, and words, until a clean decider ${when}.`;
    case 'heel_draw': return `${L}'s the heel and the bigger draw: ${story}.`;
    case 'heel': return `${L}'s the heel: ${story}.`;
    case 'even': return `${L} and ${O} draw about the same, so it's a close call: ${p.route === 'escape' ? `${L}, the heel, keeps escaping until ${O} wins clean ${when}` : story}.`;
    case 'gap': return `${L} is the much bigger draw: ${x.he} holds ${O} off until ${O} wins clean ${when}.`;
    case 'heel_gap': return `${L}'s the heel and much the bigger draw: ${x.he} holds ${O} off until ${O} wins clean ${when}.`;
    default: return `${L} and ${O} are close on the card${p.close ? ', a close call' : ''}: ${story}.`;
  }
}
/** Another script that books one of these wrestlers in the same weeks: a wrestler works one bout a card. */
function scriptClash(who: readonly string[], start: number, end: number, except?: string): FeudScript | undefined {
  return (game!.scripts ?? []).find((s) => s.id !== except && s.start <= end && start <= s.end && s.who.some((x) => who.includes(x)));
}
/** Lay a feud out (D134 M2): the script, and its End plan for the plan check and the season's record. */
function addScript(a: string, b: string, start: number, end: number, headliner = false, route?: FeudRoute): void {
  const g = game!, id = `${a}-${b}-${end}`, pv = plannerView();
  const r = route ?? (pv ? routePick(pv, a, b).route : undefined);
  const s: FeudScript = { id, who: [a, b], start, end, beats: defaultBeats(a, b, start, end, r), ...(headliner ? { headliner: true as const } : {}), ...(r ? { route: r } : {}) };
  g.scripts = [...(g.scripts ?? []).filter((x) => pairKey(x.who[0], x.who[1]) !== pairKey(a, b) && !(headliner && x.headliner)), s];
  const plan: Plan = { id: `script-${id}`, kind: 'end', who: [a, b], until: end, made: g.world.week + 1, ...(headliner ? { headliner: true } : {}) };
  g.plans = [...(g.plans ?? []).filter((x) => x.result || !((x.who.length === 2 && pairKey(x.who[0]!, x.who[1]!) === pairKey(a, b)) || (headliner && x.headliner))), plan];
  plannerPick = id;
  plannerWeek = null;
  plannerForm = null;
  afterScriptChange();
}
function removeScript(id: string): void {
  const g = game!;
  g.scripts = (g.scripts ?? []).filter((x) => x.id !== id);
  g.plans = (g.plans ?? []).filter((x) => x.result || x.id !== `script-${id}`);
  if (plannerPick === id) plannerPick = null;
  afterScriptChange();
}
/** A script goes with its End plan (D135 H): unpinning the plan drops the script, so nothing keeps booking it. */
function dropScriptOf(planId: string): void {
  const g = game!;
  g.scripts = (g.scripts ?? []).filter((x) => `script-${x.id}` !== planId);
}
/**
 * Reschedule a script that slipped or can't be blown off yet (D135 H): it runs again from this week to the first show
 * the feud can reach if it's booked every week from now, keeping the beats already set for the weeks it still covers.
 */
/**
 * Where a script would be rescheduled to, or why it can't be (Codex R9): the first big show the feud can reach if it's
 * booked every week from now, unless another laid-out feud books one of the two in those weeks.
 */
function reschedulePlan(id: string): { end: number } | { why: string } {
  const g = game!, s = g.scripts?.find((x) => x.id === id);
  if (!s) return { why: 'That layout is gone.' };
  const now = g.world.week + 1, names = `${nameOf(s.who[0])} vs ${nameOf(s.who[1])}`;
  const end = endOptions(s.who[0], s.who[1])[0];
  if (end === undefined) return { why: `There's no big show left that ${names} would be ready for.` };
  const clash = (g.scripts ?? []).find((x) => x.id !== s.id && scriptActive(x) && pairKey(x.who[0], x.who[1]) !== pairKey(s.who[0], s.who[1]) && x.start <= end && now <= x.end && x.who.some((w) => s.who.includes(w)));
  if (clash) return { why: `${nameOf(clash.who[0])} vs ${nameOf(clash.who[1])} is laid out in those weeks; remove or move it first.` };
  return { end };
}
function rescheduleScript(id: string): void {
  const g = game!, s = g.scripts?.find((x) => x.id === id);
  if (!s) return;
  const now = g.world.week + 1;
  const r = reschedulePlan(id);
  if ('why' in r) { cardsNotice = r.why; focusAfter = 'plans-strip'; render(); return; }
  const end = r.end;
  const kept = Object.fromEntries(Object.entries(s.beats).filter(([k]) => Number(k) >= now && Number(k) < end));
  addScript(s.who[0], s.who[1], now, end, s.headliner === true, s.route);
  const fresh = g.scripts!.find((x) => pairKey(x.who[0], x.who[1]) === pairKey(s.who[0], s.who[1]) && scriptActive(x));
  if (fresh) { fresh.beats = { ...fresh.beats, ...kept }; afterScriptChange(); }
}
/** Swap a script's route (D182): every week from now is laid out again along it; weeks already run stay as they were. */
function setRoute(id: string, route: FeudRoute): void {
  const s = game!.scripts?.find((x) => x.id === id);
  if (!s) return;
  const from = Math.max(s.start, game!.world.week + 1);
  s.route = route;
  s.beats = { ...Object.fromEntries(Object.entries(s.beats).filter(([k]) => Number(k) < from)), ...defaultBeats(s.who[0], s.who[1], from, s.end, route) };
  focusAfter = `route-${route}`;
  afterScriptChange();
}
function setBeat(id: string, wk: number, beat: ScriptBeat): void {
  const s = game!.scripts?.find((x) => x.id === id);
  if (!s) return;
  s.beats = { ...s.beats, [String(wk)]: beat };
  plannerWeek = wk;
  afterScriptChange();
}
/** A script changed: this week's proposal follows it, unless the owner is already editing the cards; the view stays put. */
function afterScriptChange(): void {
  if (!game) return;
  if (step?.kind === 'decision' && step.decision.kind === 'cards' && game.draft?.key !== step.decision.key && !touched(builds.loop) && !touched(builds.big)) {
    const v = view;
    afterChange();
    view = v;
    focusDesk = false;
  }
  save();
  render();
}

/** One planned week, worked out for the planner: the beat, the bout's kind and forecast, its nights. */
interface PlannedWeek { wk: number; beat: ScriptBeat; blowoff: boolean; kind: Card['kind']; f: BoutForecast | null; nights: number; /** Under the town rules (D182 release 2): the towns that would see this beat again, if every week runs as planned. */ towns?: TownRepeat; /** The towns the bout runs in. */ townCount?: number }
function plannedWeeks(s: FeudScript, pv: BookerView | null): PlannedWeek[] {
  const now = game!.world.week + 1, out: PlannedWeek[] = [];
  let fill: Record<string, ScriptBeat> | null = null;
  const blank = (wk: number) => (fill ??= defaultBeats(s.who[0], s.who[1], Math.max(s.start, now), s.end, s.route))[String(wk)] ?? { winner: s.who[0], finish: 'clean' as const };
  for (let wk = Math.max(s.start, now); wk <= s.end; wk++) {
    const cal = calendarWeek(wk), blowoff = wk === s.end;
    const kind: Card['kind'] = blowoff ? (cal.isTentpole ? 'tentpole' : 'big') : 'loop';
    const f0 = pv ? forecastBout({ view: pv }, kind, s.who, 0, 6, 20) : null;
    const f = f0 && pv ? forecastBout({ view: pv }, kind, s.who, 0, 6, f0.recommended) : null;
    out.push({ wk, beat: s.beats[String(wk)] ?? blank(wk), blowoff, kind, f, nights: blowoff ? 1 : weekNights(cal).filter((n) => n.card === 'loop').length });
  }
  // The blowoff is forecast at the heat the plan takes into it (D182), as the headliner shortlist forecasts it, so a
  // changed beat or route moves it. On Hard the office has only today's heat to go on.
  const end = out.at(-1);
  if (pv && end?.blowoff && !blind()) {
    const [a, b] = s.who;
    const path = scriptedHeatPath(pv, a, b, out.map((x) => ({ week: x.wk, nights: x.nights, finish: x.beat.finish, blowoff: x.blowoff, stars: x.f?.stars.mid ?? 2.25 })), C);
    const at = path.find((x) => x.week === end.wk);
    if (at) {
      const view = withHeat(pv.pairs.get(pairKeyOf(a, b))?.program ? pv : startedView(pv, a, b, Math.max(s.start, now)), a, b, at.heatIn);
      const f0 = forecastBout({ view }, end.kind, s.who, 0, 6, 20);
      end.f = f0 ? forecastBout({ view }, end.kind, s.who, 0, 6, f0.recommended) : end.f;
    }
  }
  // The towns' memory (D182 release 2), walked forward from what they remember now.
  if (game!.world.townMemory) {
    const g = game!, rel = g.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(s.who[0], s.who[1]));
    const townsOf = (x: PlannedWeek) => weekNights(calendarWeek(x.wk)).filter((n) => n.card === (x.blowoff ? 'big' : 'loop')).map((n) => g.world.towns[n.townIndex]!.id);
    const reps = planRepeats(rel?.townBeats, out.map((x) => ({ wk: x.wk, winner: x.beat.winner, finish: x.beat.finish, blowoff: x.blowoff, townIds: townsOf(x) })));
    for (const x of out) { const r = reps.get(x.wk); if (r) { x.towns = r; x.townCount = townsOf(x).length; } }
  }
  return out;
}
/** Under the style rules for the ring (D182 release 3): the phase a pair's styles fit in, from the booker's view (public styles). */
const pairFit = (v: BookerView, pair: readonly [string, string]) => {
  if (!v.styleFit) return null;
  const st = (x: string) => v.roster.find((r) => r.id === x)?.ringStyle;
  return fitOf({ id: pair[0], style: st(pair[0]) }, { id: pair[1], style: st(pair[1]) });
};
/** A town's name by ID. */
const townNameOf = (id: string): string => game!.world.towns.find((t) => t.id === id)?.name ?? id;
/** A planned week's mark in the strip (D182 release 2): where the towns have seen its beat before. */
const pwTowns = (x: PlannedWeek, id: string): HTMLElement | null => (x.towns ? h('span', { class: 'pw-towns', id }, ic('alert', 11),
  ` Seen before in ${x.towns.seen.length === 1 ? townNameOf(x.towns.seen[0]!.townId) : x.towns.seen.length === x.townCount ? 'every town' : `${x.towns.seen.length} towns`}`) : null);

/**
 * The Feuds view's planner (D134 M2, M3): each feud laid out week by week to the show where it ends, with what each week
 * does (heat in and out, the booker's stars), and a week opened night by night (the town, the crowd and gate at today's
 * price, the star power the winner takes). The booker books each week's beat; the plan check says when a card strays.
 */
function feudPlanner(): HTMLElement {
  const g = game!, now = g.world.week + 1, pv = plannerView();
  const scripts = (g.scripts ?? []).filter((s) => s.state === 'missed' || (scriptActive(s) && s.end >= now));
  const cur = scripts.find((s) => s.id === plannerPick) ?? scripts[0] ?? null;
  const here = (pv?.roster ?? []).slice().sort((x, y) => (nameOf(x.id) < nameOf(y.id) ? -1 : 1));
  const running = g.world.relationships.filter((r) => r.program && here.some((x) => x.id === r.a) && here.some((x) => x.id === r.b) && !scripts.some((s) => pairKey(s.who[0], s.who[1]) === pairKey(r.a, r.b)));
  const startForm = (a = '', b = '') => { plannerForm = { a, b, end: a && b ? endOptions(a, b)[0] ?? null : null }; focusAfter = a && b ? 'planner-end' : 'planner-a'; render(); };
  let form: HTMLElement | null = null;
  if (plannerForm) {
    const f = plannerForm, ends = f.a && f.b && f.a !== f.b ? endOptions(f.a, f.b) : [];
    const end = f.end !== null && ends.includes(f.end) ? f.end : ends[0] ?? null;
    const clash = f.a && f.b && end !== null ? scriptClash([f.a, f.b], now, end) : undefined;
    const why = !f.a || !f.b ? 'Pick two wrestlers.' : f.a === f.b ? 'Pick two different wrestlers.' : !canMeet(f.a, f.b) ? `Feuds stay within a division: ${nameOf(f.a)} and ${nameOf(f.b)} are in different divisions.` : !ends.length ? 'There\'s no big show left that this feud would be ready for.' : clash ? `${nameOf(clash.who.find((x) => x === f.a || x === f.b)!)} is already in your ${nameOf(clash.who[0])} vs ${nameOf(clash.who[1])} plan those weeks.` : null;
    const pick = (id: string, val: string, other: string, set: (v: string) => void) => h('select', { id, onchange: (e: Event) => { set((e.target as HTMLSelectElement).value); render(); } },
      h('option', { value: '' }, 'Choose…'), here.map((r) => { const apart = r.id === val ? null : notOpponent(r.id, other); return h('option', { value: r.id, selected: r.id === val, disabled: apart !== null }, apart ? `${nameOf(r.id)} (${apart})` : nameOf(r.id)); }));
    form = h('div', { class: 'planner-form', id: 'planner-form' },
      shortlistBack ? h('div', { class: 'planner-back' }, shortlistBackLink()) : null,
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Wrestler'), pick('planner-a', f.a, f.b, (v) => { f.a = v; f.end = null; delete f.start; })),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Against'), pick('planner-b', f.b, f.a, (v) => { f.b = v; f.end = null; delete f.start; })),
      f.a || f.b ? h('div', { class: 'planner-profiles', id: 'planner-profiles' }, ([['a', f.a], ['b', f.b]] as const).filter(([, x]) => x).map(([k, x]) =>
        h('span', { class: 'planner-profile' }, face(x, 24), h('span', { class: 'stack', style: 'gap: 0' }, h('b', {}, nameOf(x)), h('span', { class: 'note', id: `planner-${k}-style` }, profileOf(x) ? styleLine(profileOf(x)!) : '—')),
          h('button', { class: 'link', id: `planner-${k}-profile`, onclick: () => { dialogFor = { kind: 'wrestler', id: x, back: `planner-${k}-profile` }; render(); } }, 'View profile')))) : null,
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Ends at'), h('select', { id: 'planner-end', disabled: !ends.length, onchange: (e: Event) => { f.end = Number((e.target as HTMLSelectElement).value); delete f.start; render(); } },
        ends.map((wk) => h('option', { value: wk, selected: wk === end }, `${Cap(showWords(wk))} (week ${wkNo(wk)})`)))),
      f.start !== undefined ? h('p', { class: 'note', id: 'planner-start' }, `Starts week ${wkNo(f.start)}, the shortlist's best start: started sooner, it runs stale by ${classicShort()}.`) : null,
      h('div', { class: 'row' },
        h('button', { class: 'primary', id: 'planner-create', disabled: why !== null || end === null, onclick: () => { if (end !== null) addScript(f.a, f.b, f.start ?? now, end); } }, 'Lay it out'),
        h('button', { class: 'ghost', id: 'planner-cancel', onclick: () => { plannerForm = null; shortlistBack = null; render(); } }, 'Cancel')),
      why ? h('p', { class: 'note', id: 'planner-why' }, why) : null);
  }
  return h('section', { class: 'panel planner', id: 'feud-planner', 'aria-labelledby': 'planner-title' },
    h('div', { class: 'row section-head', style: 'justify-content: space-between' }, h('h2', { id: 'planner-title', tabindex: -1 }, 'Book a feud'),
      plannerForm || feudBook ? null : h('span', { class: 'row', style: 'gap: 10px' },
        h('button', { class: 'link', id: 'planner-new', onclick: () => startForm() }, 'Lay one out week by week'),
        h('button', { class: 'primary', id: 'feud-book', onclick: () => { feudBook = { pick: null, opp: null }; focusAfter = 'feud-booker'; render(); } }, ic('edit', 13), 'Book a feud'))),
    h('p', { class: 'note' }, 'A feud starts with its first match: pick a wrestler, compare opponents, and book one. Or lay one out week by week: who wins each week and where it ends, and the booker books it every week.'),
    feudBook && !plannerForm ? feudBooker() : null,
    scripts.length > 1 ? h('div', { class: 'tabs planner-tabs' }, scripts.map((s) => h('button', { class: 'tab', id: `script-tab-${s.id}`, 'aria-pressed': String(s === cur), onclick: () => { plannerPick = s.id; plannerWeek = null; render(); } }, `${nameOf(s.who[0])} vs ${nameOf(s.who[1])}`))) : null,
    form,
    cur ? scriptView(cur, pv) : plannerForm ? null : h('p', { class: 'note', id: 'planner-empty' }, 'No feud laid out yet.'),
    !plannerForm && running.length ? h('div', { class: 'row planner-quick', id: 'planner-quick' }, h('span', { class: 'note' }, 'Your feuds:'),
      running.map((r) => h('button', { class: 'chip', id: `plan-out-${r.a}-${r.b}`, onclick: () => startForm(r.a, r.b) }, `${nameOf(r.a)} vs ${nameOf(r.b)}`))) : null);
}

// ---- Book a Feud (D160, FEUD-PLAN build step 1) ----------------------------------------------------------------------

/** Heat grades low to high, for orders on Hard by what the office can see. */
const GRADE_ORDER = ['F-', 'F', 'F+', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];

/**
 * Book a Feud's place in the Feuds tab (page only, never saved): the wrestler picked, the opponent chosen for the
 * pairing preview, and whether the booker's short list is open. Choosing a pair leaves the world and the cards untouched.
 */
let feudBook: { pick: string | null; opp: string | null; /** The first screen's tab: every pairing (the default), or Pick wrestlers (I203). */ tab?: 'pairs' | 'pick' | 'premise'; /** The preview was opened from the pairings table (or Pairs for a premise): its way back goes there. */ from?: 'pairs' | 'premise'; /** Pairs for a premise (D178): the premise whose pairs are listed. */ kind?: PremiseKind; /** The booker's laid-out plan, open in the preview, and the show it ends at (null: his pick). */ plan?: { end: number | null } } | null = null;
/** A first match held at the Office for this week's Cards (the designer's choice): it goes on the loop card when they open. Page only. */
let heldPair: { a: string; b: string; week: number } | null = null;

/** One side of a pairing as the comparison reads it: the first match's forecast and the heat after its opening week. */
interface FbPair {
  a: string; b: string; f: BoutForecast | null; minutes: number | null; hf: HeatForecast | null; heat: number | null; weeks: number | null;
  /**
   * A pair not in a feud now that has met before (the review after I218): the week their feud was blown off (`ended`),
   * or the week of their last meeting outside one (`met`), and the heat the booker reckons is left (`left`). The table
   * calls them a restart or a rematch, never a new pair.
   */
  ended: number | null; met: number | null; left: number | null;
}
/** The forecast context every row shares (FEUD-PLAN step 2; I203): the main event of this week's loop, at the booker's length. */
const FB_SLOT = 0, FB_SIZE = 6;
let fbMemo: { key: string; pairs: Map<string, FbPair> } | null = null;
/** The pair's first match on this week's loop and the heat after the week (the booker's forecast), memoized per view. */
function fbPair(pv: BookerView, a: string, b: string): FbPair {
  const g = game!, key = `${g.world.identity.seed}|${g.world.week}|${step?.kind === 'decision' ? step.decision.key : step?.kind}|${pv.calendar.week}`;
  if (fbMemo?.key !== key) fbMemo = { key, pairs: new Map() };
  const k = pairKeyOf(a, b), had = fbMemo.pairs.get(k);
  if (had) return had.a === a ? had : { ...had, a, b };
  const pair = pv.pairs.get(k);
  const f0 = forecastBout({ view: pv }, 'loop', [a, b], FB_SLOT, FB_SIZE, 20);
  const f = f0 ? forecastBout({ view: pv }, 'loop', [a, b], FB_SLOT, FB_SIZE, f0.recommended) : null;
  const hf = f ? heatAfter({ view: pv } as CardsDecision, [a, b], [{ card: 'loop', stars: f.stars.mid, finish: 'clean', blowoff: false }], null) : null;
  const last = !pair?.program ? pair?.recent?.at(-1) ?? null : null;
  const out: FbPair = { a, b, f, minutes: f0?.recommended ?? null, hf, heat: pair?.program ? pair.estHeat : null, weeks: pair?.program?.weeks ?? null,
    ended: last?.blowoff ? last.week : null, met: last && !last.blowoff ? last.week : null, left: last && pair ? pair.estHeat : null };
  fbMemo.pairs.set(k, out);
  return out;
}

/** How long ago a week was, from the week being played: "last week", "3 weeks ago". */
const agoWords = (wk: number): string => { const n = game!.world.week + 1 - wk; return n <= 0 ? 'this week' : n === 1 ? 'last week' : `${n} weeks ago`; };
/**
 * What a recent payoff settled (D187), in words: who won it clean and when, what the crowd holds back for the rematch
 * (a share on Normal and Easy, words on Hard) and what would reopen it. Null without the settled rules or nothing settled.
 */
const settledWords = (view: BookerView, a: string, b: string, name: (id: string) => string): string | null => {
  const cost = view.pairs.get(pairKey(a, b))?.settledCost;
  const st = cost ? game!.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b))?.settled : undefined;
  if (!cost || !st) return null;
  const loser = st.winner === a ? b : a;
  const less = blind() ? 'a good deal less' : `about ${Math.round(cost * 100)}% less`;
  return `Settled ${agoWords(st.week)}: ${name(st.winner)} beat ${name(loser)} clean in the blowoff. The crowd pays ${less} to see it again; that fades over the months, and a turn or a new champion between them reopens it.`;
};
/** A pair that has history without a running feud (the review after I218): "Restart feud · ended last week", "Rematch · met 3 weeks ago". */
const pastWords = (p: FbPair): string | null => (p.ended !== null ? `Restart feud · ended ${agoWords(p.ended)}` : p.met !== null ? `Rematch · met ${agoWords(p.met)}` : null);
const pastPair = (p: FbPair): boolean => p.weeks === null && (p.ended !== null || p.met !== null);
/** How two styles meet, in the booker's words (D164 step 4: style shapes the wording, never the forecast). */
function styleMeeting(a: string, b: string): string | null {
  const pa = profileOf(a), pb = profileOf(b);
  if (!pa || !pb) return null;
  const sa = pa.style, sb = pb.style, L = (s: RingStyle) => RING_STYLE_WORDS[s].label.toLowerCase();
  if (sa === sb) return ({ technical: 'two technical wrestlers: a close, patient contest', brawler: 'two brawlers: a fight from the bell', power: 'two power wrestlers: a collision', aerial: 'two aerial wrestlers: a fast, risky sprint', allRounder: 'two all-rounders: they\'ll meet in the middle' } as const)[sa];
  const has = (x: RingStyle, y: RingStyle) => (sa === x && sb === y) || (sa === y && sb === x);
  if (has('power', 'aerial')) return 'power against speed: an easy contrast to follow';
  if (has('technical', 'brawler')) return 'a technical wrestler against a brawler: holds against a fight';
  if (has('power', 'technical')) return 'strength against skill';
  if (has('brawler', 'aerial')) return 'a brawler chasing an aerial wrestler';
  return `${L(sa)} against ${L(sb)}: a contrast in styles`;
}

/**
 * The booker's read on a pairing in words (FEUD-PLAN step 2): what makes it, what limits it, and any program the
 * opponent is already in. Read from public facts and the level's own view, so Hard learns nothing hidden from it.
 */
function pairRead(pv: BookerView, p: FbPair): { makes: string[]; limits: string[] } {
  const g = game!, now = g.world.week + 1;
  const ra = pv.roster.find((x) => x.id === p.a), rb = pv.roster.find((x) => x.id === p.b);
  const makes: string[] = [], limits: string[] = [];
  const meet = styleMeeting(p.a, p.b);
  if (ra && rb) {
    if (ra.alignment !== rb.alignment) makes.push('face against heel');
    else limits.push(`both ${ra.alignment}s: the crowd needs a reason to pick a side`);
  }
  if (meet) makes.push(meet);
  // Under the style rules for the ring (D182 release 3), a fit is a reason for the pairing.
  const fit = pairFit(pv, [p.a, p.b]);
  if (fit) makes.push(fitWords(fit, nameOf).replace(/^Their styles fit: /, 'their styles fit: '));
  if (p.weeks !== null && p.heat !== null) {
    const fr = freshness(p.weeks, C);
    makes.push(`a running feud, ${p.weeks} week${p.weeks === 1 ? '' : 's'} built${blind() ? `, heat ${feudGrade(p.heat)}` : `, heat ${p.heat.toFixed(2)}`}`);
    if (fr === 'stale' || fr === 'peaking') limits.push(fr === 'stale' ? 'the feud is going stale' : 'the feud is peaking');
  } else if (p.ended !== null) makes.push(`a feud blown off ${agoWords(p.ended)}: a restart, not a new story`);
  // What the payoff settled (D187): the crowd holds some of the rematch back.
  const cost = pv.pairs.get(pairKey(p.a, p.b))?.settledCost;
  if (cost && p.weeks === null) limits.push(blind() ? 'they settled it in the blowoff: the crowd pays a good deal less for the rematch' : `they settled it in the blowoff: the crowd pays about ${Math.round(cost * 100)}% less for the rematch`);
  else if (p.met !== null) makes.push(`a rematch: they met ${agoWords(p.met)}`);
  else makes.push('a new pairing');
  if (ra && rb && Math.max(ra.starPower, rb.starPower) > 1.4 * Math.max(1, Math.min(ra.starPower, rb.starPower))) {
    const [big, small] = ra.starPower >= rb.starPower ? [p.a, p.b] : [p.b, p.a];
    makes.push(`${nameOf(big)} is the bigger name: a win would mean something for ${nameOf(small)}`);
  }
  // the opponent's other programs: a running feud with someone else, a laid-out week script
  for (const r of g.world.relationships) {
    if (!r.program || pairKey(r.a, r.b) === pairKey(p.a, p.b) || (r.a !== p.b && r.b !== p.b)) continue;
    limits.push(`${nameOf(p.b)} is in a feud with ${nameOf(r.a === p.b ? r.b : r.a)} (${r.program.weeks} wk)`);
  }
  const s = scriptClash([p.b], now, now);
  if (s && pairKey(s.who[0], s.who[1]) !== pairKey(p.a, p.b)) limits.push(`${nameOf(p.b)} is laid out against ${nameOf(s.who[0] === p.b ? s.who[1] : s.who[0])} this week`);
  if (!blind() && p.f && p.f.length !== 'ok') limits.push(p.f.length === 'long' ? `they tire after about ${Math.floor(p.f.stamina)} minutes` : 'it needs more time than the slot gives');
  return { makes, limits };
}
const readText = (r: { makes: string[]; limits: string[] }) => [Cap(r.makes.join('; ')), r.limits.length ? `Against it: ${r.limits.join('; ')}` : ''].filter(Boolean).join('. ') + '.';
/** The comparison table's one-line read: the first two things for it and the first against it, each before its colon. */
const readShort = (r: { makes: string[]; limits: string[] }, opp: string) => {
  const cut = (x: string) => x.split(':')[0]!.replace(`${nameOf(opp)} is `, '');
  return [Cap(r.makes.slice(0, 2).map(cut).join(' · ')), r.limits.length ? `Against: ${cut(r.limits[0]!)}${r.limits.length > 1 ? ` (+${r.limits.length - 1})` : ''}` : ''].filter(Boolean).join('. ') + '.';
};

/** Why a pairing can't be booked at all, or null (block only what can't be booked: FEUD-PLAN step 4). */
const fbBlock = (a: string, b: string): string | null => (a === b ? 'the same wrestler' : !canMeet(a, b) ? `different divisions: feuds stay within one` : null);

/** The next big show a pairing could end at if booked every week from now, and whether it'd be fresh there. */
function fbShow(a: string, b: string): number | null {
  const ends = endOptions(a, b);
  return ends[0] ?? null;
}

/**
 * The booker's short list (FEUD-PLAN step 3): Best match on paper (not on Hard), Most crowd interest (a running feud's
 * heat, or the best opening week, said apart), and Fits an upcoming big show (naming it and the build it assumes). A
 * pair picked twice shows once with both reasons. For one wrestler, or across the available roster.
 */
interface FbRec { p: FbPair; tags: string[]; why: string[] }
function fbRecommend(pv: BookerView, pairs: readonly FbPair[]): FbRec[] {
  const out: FbRec[] = [];
  const add = (p: FbPair | undefined, tag: string, why: string) => {
    if (!p) return;
    const had = out.find((x) => pairKeyOf(x.p.a, x.p.b) === pairKeyOf(p.a, p.b));
    if (had) { had.tags.push(tag); had.why.push(why); } else out.push({ p, tags: [tag], why: [why] });
  };
  const ok = pairs.filter((p) => !fbBlock(p.a, p.b));
  if (!blind()) {
    const best = ok.filter((p) => p.f).sort((x, y) => y.f!.stars.mid - x.f!.stars.mid)[0];
    if (best) add(best, 'Best match on paper', `the booker's best first match: ${starRange(best.f!)}`);
  }
  const running = ok.filter((p) => p.heat !== null).sort((x, y) => (blind() ? GRADE_ORDER.indexOf(feudGrade(y.heat!)) - GRADE_ORDER.indexOf(feudGrade(x.heat!)) : y.heat! - x.heat!));
  if (running[0]) add(running[0], 'Most crowd interest', `the hottest running feud here: heat ${blind() ? feudGrade(running[0].heat!) : running[0].heat!.toFixed(2)}`);
  else if (!blind()) {
    const open = ok.filter((p) => p.hf).sort((x, y) => y.hf!.after - x.hf!.after)[0];
    if (open) add(open, 'Most crowd interest', pastPair(open) ? `${open.ended !== null ? `their feud ended ${agoWords(open.ended)}` : `they met ${agoWords(open.met!)}`}: the best week here, heat ${open.hf!.now.toFixed(2)} → ${open.hf!.after.toFixed(2)}` : `no feud yet: the best opening week, heat new → ${open.hf!.after.toFixed(2)}`);
  }
  // Fits a big show: the soonest show any of them can end at, then the one with the most heat going in (Hard: today's heat, then the bigger names).
  const shows = ok.map((p) => ({ p, wk: fbShow(p.a, p.b) })).filter((x): x is { p: FbPair; wk: number } => x.wk !== null);
  const soonest = shows.length ? Math.min(...shows.map((x) => x.wk)) : null;
  if (soonest !== null) {
    const at = shows.filter((x) => x.wk === soonest);
    const sp = (id: string) => pv.roster.find((r) => r.id === id)?.starPower ?? 0;
    const heatIn = (x: FbPair) => {
      if (blind()) return (x.heat ?? 0) * 1e6 + sp(x.a) + sp(x.b);
      const v = x.weeks === null ? startedView(pv, x.a, x.b, game!.world.week + 1) : pv;
      return heatPath(v, x.a, x.b, game!.world.week + 1, soonest, x.f?.stars.mid ?? 2.25, C, loopNightsOf).find((q) => q.week === soonest)?.heatIn ?? 0;
    };
    const pick = at.map((x) => ({ p: x.p, v: heatIn(x.p) })).sort((x, y) => y.v - x.v)[0]!.p;
    add(pick, `Fits ${showWords(soonest)}`, pick.weeks !== null ? `${pick.weeks} week${pick.weeks === 1 ? '' : 's'} built: booked every week, it can end at ${showWords(soonest)} (week ${wkNo(soonest)})` : `started this week and booked every week, it's ready to end at ${showWords(soonest)} (week ${wkNo(soonest)})`);
  }
  return out;
}

/** A show a pairing could end at, booked every week from now: the heat going in by the booker's path, and whether it'd be stale by then. */
interface FbPlanShow { wk: number; heatIn: number; stale: boolean }
/** The shows the pair could end at (`endOptions`), each with the booker's heat going in (heatPath, his first-match stars every loop night). */
function fbPlanShows(pv: BookerView, a: string, b: string): FbPlanShow[] {
  const now = game!.world.week + 1, ends = endOptions(a, b);
  if (!ends.length) return [];
  const p = fbPair(pv, a, b), running = !!pv.pairs.get(pairKeyOf(a, b))?.program;
  const path = running ? heatPath(pv, a, b, pv.calendar.week, ends.at(-1)!, p.f?.stars.mid ?? 2.25, C, loopNightsOf)
    : heatPath(startedView(pv, a, b, now), a, b, now, ends.at(-1)!, p.f?.stars.mid ?? 2.25, C, loopNightsOf);
  return ends.map((wk) => ({ wk, heatIn: path.find((q) => q.week === wk)?.heatIn ?? 0, stale: path.find((q) => q.week === wk - 1)?.stale ?? false }));
}
/** The booker's payoff show (the designer's choice): the most heat going in before it goes stale; ties go to the sooner show. */
function fbBookerEnd(shows: readonly FbPlanShow[]): number | null {
  const fresh = shows.filter((x) => !x.stale), pool = fresh.length ? fresh : shows.slice(0, 1);
  return pool.reduce<FbPlanShow | null>((best, x) => (!best || x.heatIn > best.heatIn + 1e-9 ? x : best), null)?.wk ?? null;
}
/** Why the booker's plan can't be written, or null: the same rules as laying one out by hand. */
function fbPlanWhy(a: string, b: string, end: number | null): string | null {
  const block = fbBlock(a, b);
  if (block) return `They can't meet: ${block}.`;
  if (end === null) return 'There\'s no big show left that this feud would be ready for.';
  const now = game!.world.week + 1, clash = scriptClash([a, b], now, end, (game!.scripts ?? []).find((x) => pairKey(x.who[0], x.who[1]) === pairKey(a, b))?.id);
  return clash ? `${nameOf(clash.who.find((x) => x === a || x === b)!)} is already in your ${nameOf(clash.who[0])} vs ${nameOf(clash.who[1])} plan those weeks.` : null;
}
/** A laid-out plan's weeks, read only (the booker's plan before it's accepted): each week's beat, heat and stars. */
function planStripStatic(sc: FeudScript, pv: BookerView, id: string): HTMLElement {
  const [a, b] = sc.who, now = game!.world.week + 1;
  const weeks = plannedWeeks(sc, pv);
  const path = scriptedHeatPath(pv, a, b, weeks.map((x) => ({ week: x.wk, nights: x.nights, finish: x.beat.finish, blowoff: x.blowoff, stars: x.f?.stars.mid ?? 2.25 })), C);
  const heatWord = (v: number) => (blind() ? feudGrade(v) : v.toFixed(2));
  return h('ol', { class: 'plan-strip', id, 'aria-label': `The booker's plan for ${nameOf(a)} vs ${nameOf(b)}, week by week` }, weeks.map((x) => {
    const q = path.find((y) => y.week === x.wk), c = calendarWeek(x.wk);
    return h('li', { class: `plan-wk${x.blowoff ? ' end' : ''}${c.isBigShowWeek ? ' big' : ''}` },
      h('div', { class: 'pw-card' },
        h('span', { class: 'pw-date' }, weekWords(x.wk), x.wk === now ? h('b', {}, ' · now') : null),
        h('span', { class: 'pw-beat' }, x.blowoff ? h('b', {}, c.isTentpole ? 'Blowoff · Classic' : 'Blowoff · Sat') : null, x.blowoff ? ' ' : null, `${nameOf(x.beat.winner)} wins, ${x.beat.finish === 'dq' ? 'DQ' : x.beat.finish}`),
        q ? h('span', { class: 'pw-heat num' }, x.blowoff ? `heat ${heatWord(q.heatIn)} paid off` : `heat ${heatWord(q.heatIn)} → ${heatWord(q.heat)}`) : null,
        !blind() && x.f ? h('span', { class: 'pw-stars num' }, starRange(x.f)) : null, pwTowns(x, `${id}-towns-${x.wk}`)));
  }));
}
/** The booker's laid-out plan in the preview (FEUD-PLAN step 4): his payoff show and why, the weeks, a show picker, and Accept. */
function fbPlanPanel(pv: BookerView, a: string, b: string, plan: { end: number | null }): HTMLElement {
  const g = game!, now = g.world.week + 1, shows = fbPlanShows(pv, a, b), pick = fbBookerEnd(shows);
  const end = plan.end !== null && shows.some((x) => x.wk === plan.end) ? plan.end : pick;
  const at = shows.find((x) => x.wk === end), mine = (g.scripts ?? []).find((x) => pairKey(x.who[0], x.who[1]) === pairKey(a, b) && scriptActive(x) && x.end >= now);
  const why = fbPlanWhy(a, b, end);
  const close = () => { delete feudBook!.plan; focusAfter = 'fb-ask-plan'; render(); };
  const heatWord = (v: number) => (blind() ? '' : ` (heat about ${v.toFixed(2)} going in)`);
  const reason = !at ? 'There\'s no big show left that this feud would be ready for.'
    : end === pick ? (shows.length === 1 ? `It ends at ${showWords(at.wk)} (week ${wkNo(at.wk)}), the only big show it can reach${heatWord(at.heatIn)}.`
      : at.stale ? `It ends at ${showWords(at.wk)} (week ${wkNo(at.wk)}), the soonest show it can reach: it would be stale by any of them.`
      : `It ends at ${showWords(at.wk)} (week ${wkNo(at.wk)}), where he expects it hottest going in before it goes stale${heatWord(at.heatIn)}.`)
    : `You moved the payoff to ${showWords(at.wk)} (week ${wkNo(at.wk)})${heatWord(at.heatIn)}${at.stale ? ': it would be stale by then, its heat draining' : ''}. The booker would end it at ${pick !== null ? `${showWords(pick)} (week ${wkNo(pick)})` : 'no show'}.`;
  const route = routePick(pv, a, b);
  const sc: FeudScript | null = end !== null ? { id: 'booker-plan', who: [a, b], start: now, end, beats: defaultBeats(a, b, now, end, route.route), route: route.route } : null;
  return h('section', { class: 'fb-plan', id: 'fb-plan', 'aria-labelledby': 'fb-plan-title' },
    h('h4', { id: 'fb-plan-title', tabindex: -1 }, 'The booker\'s plan'),
    h('p', { id: 'fb-plan-why' }, reason, end !== null ? ` Booked every week from now. ${routeReason(route, end)}` : ''),
    sc ? planStripStatic(sc, pv, 'fb-plan-strip') : null,
    shows.length > 1 ? h('label', { class: 'field' }, h('span', { class: 'label' }, 'Ends at'), h('select', { id: 'fb-plan-end', onchange: (e: Event) => { plan.end = Number((e.target as HTMLSelectElement).value); focusAfter = 'fb-plan-end'; render(); } },
      shows.map((x) => h('option', { value: x.wk, selected: x.wk === end }, `${Cap(showWords(x.wk))} (week ${wkNo(x.wk)})${x.wk === pick ? ' · the booker\'s pick' : ''}${x.stale ? ' · stale by then' : ''}`)))) : null,
    mine ? h('p', { class: 'note', id: 'fb-plan-replaces' }, `Accepting replaces your plan ending at ${showWords(mine.end)} (week ${wkNo(mine.end)}).`) : null,
    h('div', { class: 'row fb-handoff' },
      h('button', { class: 'primary', id: 'fb-plan-accept', disabled: why !== null, onclick: () => { if (end === null || why) return; feudBook = null; focusAfter = `plan-wk-${now}`; addScript(a, b, now, end, false, route.route); } }, 'Accept the booker\'s plan'),
      h('button', { id: 'fb-plan-edit', disabled: end === null, onclick: () => { plannerForm = { a, b, end }; feudBook = null; focusAfter = 'planner-end'; render(); } }, 'Change it myself'),
      h('button', { class: 'ghost', id: 'fb-plan-close', onclick: close }, 'Never mind')),
    why ? h('p', { class: 'note', id: 'fb-plan-block' }, why) : h('p', { class: 'note' }, 'Nothing is saved until you accept. Then the plan opens below, where any week can still be changed, and the booker books it every week.'));
}

/** Where the week is for a first match: at the Cards (book it now), before them (hold it), or past them. */
function fbStage(): 'cards' | 'before' | 'past' {
  if (step?.kind !== 'decision') return 'past';
  return step.decision.kind === 'cards' ? 'cards' : 'before';
}
/** Why the first match can't go on this week's loop, or null. */
function fbFirstWhy(a: string, b: string): string | null {
  const block = fbBlock(a, b);
  if (block) return `They can't meet: ${block}.`;
  if (fbStage() === 'past') return 'This week\'s cards have run: book it next week.';
  const desk = deskRoster();
  const out = desk ? [a, b].filter((x) => !desk.available.has(x)) : [];
  if (out.length) return `${listNames(out.map((x) => nameOf(x)))} ${out.length === 1 ? 'isn\'t' : 'aren\'t'} available this week: lay it out from a later week instead.`;
  return null;
}
/**
 * The Premise step (D178): before the handoff, the three premises side by side for this pair, each with its fit and why,
 * how to book it, what stalls it and the payoff the crowd wants; or no premise. A running program sold on one shows it.
 */
function fbPremisePanel(pv: BookerView, a: string, b: string): HTMLElement | null {
  if (!game?.world.premises) return null;
  const running = pv.pairs.get(pairKeyOf(a, b))?.program?.premise ?? game.world.relationships.find((r) => r.key === pairKeyOf(a, b))?.program?.premise;
  if (running) {
    return h('div', { class: 'fb-premise', id: 'fb-premise' }, h('h4', {}, 'The premise'),
      h('p', { id: 'fb-premise-running' }, `Sold as ${PREMISE_TITLE[running.kind]}: ${running.routes} week${running.routes === 1 ? '' : 's'} on its route${running.stalls ? `, stalled ${running.stalls}` : ''}. It holds for the feud; a new feud can choose again.`),
      h('p', { class: 'note' }, h('b', {}, 'How to book it: '), premiseGuide(running, a, b, nameOf).route));
  }
  const reads = premiseReads(pv, a, b);
  if (!reads) return null;
  const open = fbStage() !== 'past', chosen = premiseChosen(a, b), easy = level() === 'easy';
  const mine = game.premiseDesk?.week === game.world.week + 1 ? game.premiseDesk.set[pairKeyOf(a, b)] : undefined;
  const pick = (v: PremiseKind | 'none') => () => { setPremise(a, b, v); focusAfter = `fb-premise-${v}`; };
  return h('div', { class: 'fb-premise', id: 'fb-premise' },
    h('h4', {}, 'Sell it as'),
    h('p', { class: 'note' }, 'A premise tells the crowd what the feud is about. Booked to its route, it builds heat faster; booked against it, it stalls. The fit is the booker\'s read; a weak fit can still be chosen.'),
    h('div', { class: 'premise-grid' }, reads.map((r) => {
      const g = premiseGuide(r, a, b, nameOf), on = chosen === r.kind, opening = openingWords(r.fit, easy);
      return h('div', { class: `premise-card fit-${r.fit}${on ? ' on' : ''}`, id: `fb-premise-card-${r.kind}` },
        h('div', { class: 'row', style: 'justify-content: space-between; gap: 6px' }, h('b', {}, PREMISE_TITLE[r.kind]), h('span', { class: `badge fit-${r.fit}` }, FIT_WORD[r.fit])),
        h('p', { class: 'note premise-why' }, fitWhy(r, a, b, nameOf).join(' ')),
        h('p', { class: 'note' }, h('b', {}, 'How to book it: '), g.route),
        h('p', { class: 'note' }, h('b', {}, 'What stalls it: '), g.stall),
        h('p', { class: 'note' }, h('b', {}, 'The payoff: '), g.payoff),
        opening ? h('p', { class: 'note premise-open' }, opening) : null,
        open ? h('button', { class: on ? 'primary' : '', id: `fb-premise-${r.kind}`, 'aria-pressed': String(on), onclick: pick(r.kind) }, on ? 'Chosen' : 'Sell it as this') : null);
    })),
    open ? h('div', { class: 'row' },
      h('button', { class: 'ghost', id: 'fb-premise-none', 'aria-pressed': String(chosen === null), onclick: pick('none') }, 'No premise'),
      mine ? h('button', { class: 'link', id: 'fb-premise-booker', onclick: () => { setPremise(a, b, null); focusAfter = 'fb-premise'; } }, 'Leave it to the booker') : null) : null,
    h('p', { class: 'note', id: 'fb-premise-when' }, chosen
      ? `${PREMISE_TITLE[chosen]}${mine ? '' : ' (the booker\'s pick)'}: it's sold when their match runs this week, and holds for the feud.`
      : open ? 'No premise: the feud plays as feuds always have.' : 'This week\'s cards have run: choose a premise when you book their next match.'));
}
/** How many pairs Pairs for a premise lists. */
const PREMISE_PAIRS_SHOWN = 12;
/**
 * Pairs for a premise (D178): pick a premise and the booker lists the roster's best-fitting pairs for it, strong fits
 * first, leaving out pairs already sold on one. Preview opens the pairing with that premise chosen.
 */
function fbPremisePairs(pv: BookerView, ids: readonly string[], avail: ReadonlySet<string>): HTMLElement {
  const fb = feudBook!, kind = fb.kind ?? 'size';
  const rank = { strong: 0, fair: 1, weak: 2 } as const;
  const rows: Array<{ a: string; b: string; read: NonNullable<ReturnType<typeof premiseReads>>[number]; free: boolean }> = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i]!, b = ids[j]!;
    if (fbBlock(a, b) || pv.pairs.get(pairKeyOf(a, b))?.program?.premise) continue;
    const read = premiseReads(pv, a, b)?.find((r) => r.kind === kind);
    if (read && read.fit !== 'weak') rows.push({ a, b, read, free: avail.has(a) && avail.has(b) && !fbBusy(a, b, avail) && !fbBusy(b, a, avail) });
  }
  rows.sort((x, y) => rank[x.read.fit] - rank[y.read.fit] || Number(y.free) - Number(x.free) || (nameOf(x.a) < nameOf(y.a) ? -1 : 1));
  const shown = rows.slice(0, PREMISE_PAIRS_SHOWN);
  const open = (a: string, b: string) => () => {
    if (fbStage() !== 'past' && premiseChosen(a, b) !== kind) setPremise(a, b, kind);
    feudBook = { pick: a, opp: b, from: 'premise', kind };
    focusAfter = 'fb-premise';
    render();
  };
  return h('div', { class: 'stack fb-premise-pairs', id: 'fb-premise-pairs', style: 'gap: 8px' },
    h('div', { class: 'modes', role: 'group', 'aria-label': 'Premise' }, PREMISE_KINDS_PAGE.map((k) => h('button', { id: `fb-pk-${k}`, 'aria-pressed': String(k === kind), onclick: () => { fb.kind = k; focusAfter = `fb-pk-${k}`; render(); } }, PREMISE_TITLE[k]))),
    h('p', { class: 'note' }, `The booker's best fits on the roster for ${PREMISE_TITLE[kind]}, strong fits first. Preview a pair to see why, how to book it and what stalls it.`),
    shown.length ? h('div', { class: 'list', id: 'fb-pp-list' }, shown.map((x) => h('div', { class: 'fb-rec', id: `fb-pp-row-${x.a}-${x.b}` }, pairFaces(x.a, x.b, 28),
      h('div', { class: 'stack', style: 'gap: 2px' },
        h('span', { class: 'row', style: 'gap: 6px' }, h('b', {}, `${nameOf(x.a)} vs ${nameOf(x.b)}`), h('span', { class: `badge fit-${x.read.fit}` }, FIT_WORD[x.read.fit]), x.free ? null : h('span', { class: 'badge' }, 'busy this week')),
        h('span', { class: 'note' }, fitWhy(x.read, x.a, x.b, nameOf).join(' '))),
      h('button', { class: 'chip', id: `fb-pp-${x.a}-${x.b}`, onclick: open(x.a, x.b) }, 'Preview'))))
      : h('p', { class: 'note', id: 'fb-pp-none' }, `No pair on the roster fits ${PREMISE_TITLE[kind]} well enough: the booker would only call it a weak fit.`));
}
/** Book the first match: at the Cards, into the loop card's builder; before them, held for when they open. */
function fbBookFirst(a: string, b: string): void {
  if (fbFirstWhy(a, b)) return;
  if (fbStage() === 'cards') { feudBook = null; bookPair(a, b); return; }
  heldPair = { a, b, week: game!.world.week + 1 };
  focusAfter = 'fb-held';
  render();
}

/** The Book a Feud flow (FEUD-PLAN build step 1): the roster, then the opponent comparison, then the pairing preview. */
function feudBooker(): HTMLElement {
  const g = game!, fb = feudBook!, pv = plannerView();
  const rows = rosterRows();
  const close = h('button', { class: 'ghost', id: 'fb-close', onclick: () => { feudBook = null; focusAfter = 'feud-book'; render(); } }, 'Close');
  if (!pv || !rows) return h('div', { class: 'fb', id: 'feud-booker' }, h('p', { class: 'note' }, 'The roster appears with your first decision of the week.'), close);
  const here = rows.filter((r) => r.r.status === 'active' || r.r.status === 'suspended');
  const avail = deskRoster()?.available ?? new Set<string>();
  const profileLink = (id: string, where: string) => h('button', { class: 'link', id: `fb-profile-${where}-${id}`, onclick: () => { dialogFor = { kind: 'wrestler', id, back: `fb-profile-${where}-${id}` }; render(); } }, 'View profile');
  const context = h('p', { class: 'note fb-context', id: 'fb-context' }, blind()
    ? 'On Hard the booker doesn\'t project ratings or heat: his read is in words, and the list runs by the heat you can see, then by name.'
    : 'Every forecast here is for one match in the main event of this week\'s loop, at the booker\'s length, so the rows compare. The card builder shows the forecast for the slot you book.');
  const held = heldPair && heldPair.week === g.world.week + 1 ? h('div', { class: 'msg ok fb-held', id: 'fb-held', tabindex: -1, role: 'status' },
    h('p', {}, h('b', {}, 'Held for this week\'s Cards: '), `${nameOf(heldPair.a)} vs ${nameOf(heldPair.b)}. When you settle the Office, the Cards open with it in the loop's main event.`),
    h('button', { class: 'link', id: 'fb-unhold', onclick: () => { heldPair = null; focusAfter = 'feud-book'; render(); } }, 'Let it go')) : null;

  // the pairing preview
  if (fb.pick && fb.opp) {
    const a = fb.pick, b = fb.opp, p = fbPair(pv, a, b), read = pairRead(pv, p), why = fbFirstWhy(a, b);
    const fr = feudRows().rows.find((r) => pairKey(r.a, r.b) === pairKey(a, b));
    const stage = fbStage(), running = p.weeks !== null;
    const label = stage === 'before' ? 'Book at this week\'s Cards' : running ? 'Book the next match' : 'Book the first match';
    const isHeld = heldPair && pairKey(heldPair.a, heldPair.b) === pairKey(a, b) && heldPair.week === g.world.week + 1;
    return h('div', { class: 'fb', id: 'feud-booker' },
      h('div', { class: 'row', style: 'justify-content: space-between' }, fb.from === 'premise'
        ? h('button', { class: 'link', id: 'fb-back', onclick: () => { feudBook = { pick: null, opp: null, tab: 'premise', ...(fb.kind ? { kind: fb.kind } : {}) }; focusAfter = `fb-pp-${a}-${b}`; render(); } }, ic('back', 13), 'Back to the pairs for a premise')
        : fb.from === 'pairs'
        ? h('button', { class: 'link', id: 'fb-back', onclick: () => { feudBook = { pick: null, opp: null, tab: 'pairs' }; focusAfter = `fb-pair-${a}-${b}`; render(); } }, ic('back', 13), 'Back to the pairings')
        : h('button', { class: 'link', id: 'fb-back', onclick: () => { fb.opp = null; delete fb.plan; focusAfter = `fb-opp-${b}`; render(); } }, ic('back', 13), 'Choose another opponent'), close),
      h('div', { class: 'fb-preview', id: 'fb-preview' },
        h('div', { class: 'fp-head' }, pairFaces(a, b, 40), h('h3', { id: 'fb-preview-title', tabindex: -1 }, `${nameOf(a)} vs ${nameOf(b)}`)),
        h('p', { class: 'note' }, ...[a, b].flatMap((x, k) => [k ? h('br') : null, `${nameOf(x)}: ${pv.roster.find((r) => r.id === x)?.alignment ?? '—'}${profileOf(x) ? `, ${styleLine(profileOf(x)!)}` : ''}`])),
        h('p', { id: 'fb-preview-feud' }, running ? `A running feud: ${p.weeks} week${p.weeks === 1 ? '' : 's'} built, heat ${blind() ? feudGrade(p.heat!) : p.heat!.toFixed(2)}.${fr?.last ? ` Last time: ${fr.last.text}` : ''}` : p.ended !== null ? `A finished feud: it was blown off ${agoWords(p.ended)}, with heat ${p.left === null ? 'left' : blind() ? feudGrade(p.left) : p.left.toFixed(2)} still there. Restarting it builds on that; a new pair gives the crowd something fresh.`
          : p.met !== null ? `A rematch: they met ${agoWords(p.met)} outside a feud, so the crowd has seen it (heat ${p.left === null ? 'unknown' : blind() ? feudGrade(p.left) : p.left.toFixed(2)}).` : 'A new pairing: nothing is built yet.'),
        !blind() && p.f ? h('p', { id: 'fb-preview-forecast' }, `The booker's forecast for ${running ? 'the next' : 'a first'} match as the main event of this week's loop: ${starRange(p.f)} at ${p.minutes} minutes${p.hf ? `; ${heatLine(p.hf)} after the week` : ''}.`) : null,
        h('p', { id: 'fb-preview-read' }, h('b', {}, 'Booker: '), readText(read)),
        fbPremisePanel(pv, a, b),
        isHeld ? null : h('div', { class: 'row fb-handoff' },
          h('button', { class: 'primary', id: 'fb-book-first', disabled: why !== null, onclick: () => fbBookFirst(a, b) }, ic('edit', 13), label),
          h('button', { id: 'fb-ask-plan', 'aria-pressed': String(!!fb.plan), onclick: () => { if (fb.plan) delete fb.plan; else fb.plan = { end: null }; focusAfter = fb.plan ? 'fb-plan-title' : 'fb-ask-plan'; render(); } }, ic('spark', 13), running ? 'Ask the booker to plan the payoff' : 'Ask the booker to lay it out'),
          h('button', { class: 'ghost', id: 'fb-lay-out', onclick: () => { const ends = endOptions(a, b); plannerForm = { a, b, end: ends[0] ?? null }; feudBook = null; focusAfter = ends.length ? 'planner-end' : 'planner-a'; render(); } }, running ? 'Plan it myself' : 'Lay it out myself')),
        why && !isHeld ? h('p', { class: 'note', id: 'fb-book-why' }, why) : null,
        held,
        h('p', { class: 'note' }, stage === 'before' ? 'Nothing is booked yet: the pair is held on this page, and you choose the winner, finish and time at the Cards. Future weeks stay open.' : 'The card builder opens with the pair in place: choose the winner, finish and time there, then lock it. Future weeks stay open.'),
        fb.plan && !isHeld ? fbPlanPanel(pv, a, b, fb.plan) : null));
  }

  // a wrestler picked: pinned above the opponent comparison, with the booker's picks first
  if (fb.pick) {
    const me = fb.pick, mine = here.find((r) => r.r.id === me);
    const opps = here.filter((r) => r.r.id !== me).map((r) => ({ r, p: fbPair(pv, me, r.r.id), block: fbBlock(me, r.r.id) }));
    const recs = fbRecommend(pv, opps.filter((x) => !x.block && avail.has(x.r.r.id)).map((x) => x.p));
    type OppRow = (typeof opps)[number];
    // Hard orders by what the office can see (FEUD-PLAN step 2): a running feud's heat grade, then the name.
    const seen = (x: OppRow) => (x.p.heat !== null ? GRADE_ORDER.indexOf(feudGrade(x.p.heat)) : -1);
    const order = (x: OppRow, y: OppRow) => (blind() ? seen(y) - seen(x) || (x.r.name < y.r.name ? -1 : 1) : (y.p.f?.stars.mid ?? -1) - (x.p.f?.stars.mid ?? -1));
    const heatCell = (x: OppRow) => {
      const hf = x.p.hf;
      if (blind()) return x.p.heat !== null ? h('span', {}, feudGrade(x.p.heat)) : h('span', { class: 'note' }, 'new');
      if (!hf) return h('span', { class: 'note' }, '—');
      const before = x.p.heat !== null ? (level() === 'easy' ? hf.now.toFixed(2) : feudGrade(hf.now)) : 'new', after = level() === 'easy' ? hf.after.toFixed(2) : feudGrade(hf.after);
      return h('span', { class: 'num' }, `${before} → ${after}`);
    };
    const choose = (id: string) => { fb.opp = id; delete fb.plan; focusAfter = 'fb-preview-title'; render(); };
    return h('div', { class: 'fb', id: 'feud-booker' },
      h('div', { class: 'fb-pinned', id: 'fb-pinned' }, face(me, 48),
        h('div', { class: 'stack', style: 'gap: 2px' }, h('b', { class: 'fb-pinned-name' }, nameOf(me)),
          h('span', { class: 'note' }, [mine?.r.alignment, profileOf(me) ? styleLine(profileOf(me)!) : null, mine?.feud ? `in a feud ${mine.feud}` : 'no feud', avail.has(me) ? null : 'out this week'].filter(Boolean).join(' · '))),
        h('span', { class: 'row', style: 'gap: 10px; margin-left: auto' }, profileLink(me, 'pinned'), h('button', { class: 'link', id: 'fb-change', onclick: () => { fb.pick = null; fb.tab = 'pick'; focusAfter = `fb-pick-${me}`; render(); } }, 'Change wrestler'), close)),
      recs.length ? h('div', { class: 'fb-recs', id: 'fb-recs' }, h('span', { class: 'label' }, `The booker's picks for ${nameOf(me)}`),
        recs.map((x) => h('div', { class: 'fb-rec', id: `fb-rec-${x.p.b}` }, face(x.p.b, 28),
          h('div', { class: 'stack', style: 'gap: 2px' }, h('span', { class: 'row', style: 'gap: 6px' }, h('b', {}, nameOf(x.p.b)), x.tags.map((t) => h('span', { class: 'badge' }, t))), h('span', { class: 'note' }, Cap(x.why.join('; ')) + '.')),
          h('button', { class: 'chip', id: `fb-rec-pick-${x.p.b}`, onclick: () => choose(x.p.b) }, 'Preview')))) : null,
      context,
      simTable<OppRow>('fb-opponents', [...opps].sort(order), [
        { key: 'act', label: '', cell: (x) => h('button', { class: 'chip', id: `fb-opp-${x.r.r.id}`, disabled: x.block !== null, title: x.block ?? undefined, onclick: () => choose(x.r.r.id) }, 'Choose') },
        { key: 'name', label: 'Opponent', sort: (x, y) => (y.r.name < x.r.name ? 1 : -1), cell: (x) => h('span', { class: 'row fb-opp-name', style: 'gap: 6px; flex-wrap: nowrap' }, face(x.r.r.id, 24), h('span', { class: 'stack', style: 'gap: 0' }, h('b', {}, x.r.name), h('span', { class: 'note' }, [x.r.r.alignment, styleShort(x.r.r.id), x.block ? x.block : avail.has(x.r.r.id) ? null : 'out this week'].filter(Boolean).join(' · ')))) },
        ...(blind() ? [] : [{ key: 'stars', label: 'First match', title: 'The booker\'s forecast for one match on this week\'s loop at his length', cls: 'r num', sort: (x: OppRow, y: OppRow) => (x.p.f?.stars.mid ?? -1) - (y.p.f?.stars.mid ?? -1), cell: (x: OppRow) => (x.p.f ? starRange(x.p.f) : '—') }]),
        { key: 'heat', label: blind() ? 'Heat' : 'Heat after', title: blind() ? 'A running feud\'s heat, by the booker\'s grade' : 'The feud\'s heat now, and after this week\'s loop with the first match', cls: 'r', sort: (x, y) => (blind() ? seen(x) - seen(y) : (x.p.hf?.after ?? -1) - (y.p.hf?.after ?? -1)), cell: heatCell },
        { key: 'read', label: 'Booker\'s read', cls: 'fb-read', cell: (x) => { const r = pairRead(pv, x.p); return h('span', { class: 'note', title: x.block ? undefined : readText(r) }, x.block ? `Can't meet: ${x.block}.` : readShort(r, x.r.r.id)); } },
        { key: 'card', label: '', cell: (x) => profileLink(x.r.r.id, 'opp') },
      ], {
        sort: blind() ? 'heat' : 'stars', caption: `Opponents for ${nameOf(me)}`, empty: 'Nobody matches.',
        search: (x) => `${x.r.name} ${x.r.r.legalName ?? ''}`,
        filters: [
          { key: 'feud', label: 'Their feud', group: 'kind', test: (x) => x.p.weeks !== null },
          { key: 'new', label: 'New pairs', group: 'kind', test: (x) => x.p.weeks === null },
          { key: 'free', label: 'Available', test: (x) => avail.has(x.r.r.id) && !x.block },
        ],
      }),
      held);
  }

  // the first screen (I203): every complete pairing in one table, like the card builder's Matchups; Pick wrestlers beside it
  const modes = h('div', { class: 'modes fb-modes' },
    h('button', { id: 'fb-tab-pairs', 'aria-pressed': String(fb.tab !== 'pick' && fb.tab !== 'premise'), onclick: () => { fb.tab = 'pairs'; focusAfter = 'fb-tab-pairs'; render(); } }, 'Pairings'),
    h('button', { id: 'fb-tab-pick', 'aria-pressed': String(fb.tab === 'pick'), onclick: () => { fb.tab = 'pick'; focusAfter = 'fb-tab-pick'; render(); } }, 'Pick wrestlers'),
    g.world.premises ? h('button', { id: 'fb-tab-premise', 'aria-pressed': String(fb.tab === 'premise'), onclick: () => { fb.tab = 'premise'; focusAfter = 'fb-tab-premise'; render(); } }, 'Pairs for a premise') : null);
  const top = h('div', { class: 'row', style: 'justify-content: space-between; align-items: center' }, modes, close);
  if (fb.tab === 'premise' && g.world.premises) return h('div', { class: 'fb', id: 'feud-booker' }, top, fbPremisePairs(pv, here.map((r) => r.r.id), avail), held);
  if (fb.tab !== 'pick') return h('div', { class: 'fb', id: 'feud-booker' }, top, fbPairings(pv, here.map((r) => r.r.id), avail), context, held);
  return h('div', { class: 'fb', id: 'feud-booker' }, top,
    h('p', { class: 'note', style: 'margin: 0' }, 'Pick a wrestler you have in mind to compare his opponents.'),
    simTable<RosterRow>('fb-roster', here, [
      { key: 'act', label: '', cell: (x) => h('button', { class: 'chip', id: `fb-pick-${x.r.id}`, onclick: () => { feudBook = { pick: x.r.id, opp: null, tab: 'pick' }; focusAfter = 'fb-pinned'; render(); } }, 'Pick') },
      { key: 'name', label: 'Wrestler', sort: (x, y) => (y.name < x.name ? 1 : -1), cell: (x) => h('button', { class: 'fb-who', onclick: () => { feudBook = { pick: x.r.id, opp: null, tab: 'pick' }; focusAfter = 'fb-pinned'; render(); } }, face(x.r.id, 28), h('span', { class: 'stack', style: 'gap: 0' }, h('b', {}, x.name), x.r.legalName && !x.name.includes(x.r.legalName) ? h('span', { class: 'note' }, x.r.legalName) : null)) },
      { key: 'side', label: 'Side', sort: (x, y) => ((x.r.alignment ?? '') < (y.r.alignment ?? '') ? -1 : 1), cell: (x) => x.r.alignment ?? '—' },
      { key: 'style', label: 'Style', sort: (x, y) => (styleShort(x.r.id) < styleShort(y.r.id) ? -1 : 1), cell: (x) => h('span', { class: 'style-cell' }, styleShort(x.r.id)) },
      ...(mixedGame() ? [{ key: 'division', label: 'Division', cell: (x: RosterRow) => h('span', { class: `badge div-${divOfId(x.r.id)}` }, divOfId(x.r.id) === 'women' ? 'Women' : 'Men') }] : []),
      { key: 'feud', label: 'Feud', cell: (x) => (x.feud ? x.feud : h('span', { class: 'note' }, '—')) },
      { key: 'week', label: 'This week', cell: (x) => (x.out ? h('span', { class: 'bad' }, x.r.status === 'active' ? 'out' : x.r.status) : x.slot ? x.slot : h('span', { class: 'note' }, 'free')) },
      { key: 'card', label: '', cell: (x) => profileLink(x.r.id, 'roster') },
    ], {
      sort: 'name', caption: 'Pick a wrestler', empty: 'Nobody matches.',
      search: (x) => `${x.name} ${x.r.legalName ?? ''}`,
      filters: [
        { key: 'face', label: 'Face', group: 'side', test: (x) => x.r.alignment === 'face' },
        { key: 'heel', label: 'Heel', group: 'side', test: (x) => x.r.alignment === 'heel' },
        { key: 'nofeud', label: 'No feud', test: (x) => x.feud === null },
        { key: 'free', label: 'Available', test: (x) => !x.out },
      ],
    }),
    held);
}

/** How many pairings the Book a Feud table shows before Show more, as the card builder's Matchups. */
const FB_PAIRS_SHOWN = 25;
/** One row of the pairings table: the pair, the show it could end at, and what else either of them is doing. */
interface FbPairRow { p: FbPair; show: number | null; busy: string[]; free: boolean; tags: string[] }
/** What else a wrestler is committed to, as a warning on any pairing he's in but this one. */
function fbBusy(id: string, other: string, avail: ReadonlySet<string>): string | null {
  if (!avail.has(id)) return `${nameOf(id)} is out this week`;
  const r = game!.world.relationships.find((x) => x.program && (x.a === id || x.b === id) && pairKey(x.a, x.b) !== pairKey(id, other));
  if (r) return `${nameOf(id)} is in a feud with ${nameOf(r.a === id ? r.b : r.a)}`;
  const now = game!.world.week + 1, s = scriptClash([id], now, now);
  if (s && pairKey(s.who[0], s.who[1]) !== pairKey(id, other)) return `${nameOf(id)} is laid out against ${nameOf(s.who[0] === id ? s.who[1] : s.who[0])}`;
  return null;
}
/**
 * The one reason the booker gives for a pairing (I203): a top opening match, more heat upside than most, a chance to
 * make someone, a running feud's build, how their styles meet, or face against heel. Hard reads only what it can see.
 */
function fbReason(pv: BookerView, p: FbPair, rank: { stars: number; heat: number }): string {
  if (p.weeks !== null && p.heat !== null) return `A running feud, ${p.weeks} week${p.weeks === 1 ? '' : 's'} built`;
  if (p.ended !== null) return `Their feud was blown off ${agoWords(p.ended)}: a restart builds on the heat that's left, where a new pair gives the crowd something fresh`;
  if (p.met !== null) return `They met ${agoWords(p.met)}: the crowd has seen it, so it starts from what that match left`;
  if (!blind() && rank.stars < 3) return 'One of the strongest opening matches on the roster';
  if (!blind() && rank.heat < 3) return 'More heat upside than most: the crowd should take to it';
  const ra = pv.roster.find((x) => x.id === p.a), rb = pv.roster.find((x) => x.id === p.b);
  if (ra && rb && Math.max(ra.starPower, rb.starPower) > 1.4 * Math.max(1, Math.min(ra.starPower, rb.starPower))) {
    const [big, small] = ra.starPower >= rb.starPower ? [p.a, p.b] : [p.b, p.a];
    return `A chance to make ${nameOf(small)}: a win over ${nameOf(big)} would mean something`;
  }
  const meet = styleMeeting(p.a, p.b);
  if (meet) return Cap(meet);
  return ra && rb && ra.alignment !== rb.alignment ? 'Face against heel: an easy story to sell' : 'Both on the same side: the crowd needs a reason to pick one';
}
/**
 * Every pairing the roster can make (I203), compared in one stated slot (the loop's main event at the booker's length):
 * the opening match, the heat after its week, the soonest big show it could end at and the booker's reason. New pairs
 * first, running feuds one chip away; the booker's three picks are shortcuts that sort or filter the same table.
 */
function fbPairings(pv: BookerView, ids: readonly string[], avail: ReadonlySet<string>): HTMLElement {
  const pairs: FbPair[] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (!fbBlock(ids[i]!, ids[j]!)) pairs.push(fbPair(pv, ids[i]!, ids[j]!));
  const recs = fbRecommend(pv, pairs.filter((p) => avail.has(p.a) && avail.has(p.b)));
  const tagsOf = new Map(recs.map((x) => [pairKeyOf(x.p.a, x.p.b), x.tags] as const));
  const rows: FbPairRow[] = pairs.map((p) => ({ p, show: fbShow(p.a, p.b), busy: [fbBusy(p.a, p.b, avail), fbBusy(p.b, p.a, avail)].filter((x): x is string => x !== null), free: avail.has(p.a) && avail.has(p.b), tags: tagsOf.get(pairKeyOf(p.a, p.b)) ?? [] }));
  const soonest = rows.reduce<number | null>((m, r) => (r.show !== null && (m === null || r.show < m) ? r.show : m), null);
  // Most rows end at the same show (the review after I218): the header names it once, and a row says its own only when it differs.
  const tally = new Map<number, number>();
  for (const r of rows) if (r.show !== null) tally.set(r.show, (tally.get(r.show) ?? 0) + 1);
  const top = [...tally].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0];
  const common = top && top[1] * 2 > rows.length ? top[0] : null;
  const showLine = (wk: number) => `${Cap(showWords(wk).replace(/^the week/, 'week'))}, ${dateShort(nightDate(wk, 'Sat'))}`;
  const byStars = [...pairs].filter((p) => p.f).sort((x, y) => y.f!.stars.mid - x.f!.stars.mid), byHeat = [...pairs].filter((p) => p.hf).sort((x, y) => y.hf!.after - x.hf!.after);
  const rankOf = (list: FbPair[], p: FbPair) => { const k = list.indexOf(p); return k < 0 ? Infinity : k; };
  const seen = (x: FbPairRow) => (x.p.heat !== null ? GRADE_ORDER.indexOf(feudGrade(x.p.heat)) : -1);
  const pname = (x: FbPairRow) => `${nameOf(x.p.a)} ${nameOf(x.p.b)}`;
  const heatCell = (x: FbPairRow) => {
    const hf = x.p.hf;
    if (blind()) return x.p.heat !== null ? h('span', {}, feudGrade(x.p.heat)) : pastPair(x.p) && x.p.left !== null ? h('span', {}, feudGrade(x.p.left), h('span', { class: 'note' }, ' left')) : h('span', { class: 'note' }, 'new');
    if (!hf) return h('span', { class: 'note' }, '—');
    const before = x.p.heat !== null || pastPair(x.p) ? (level() === 'easy' ? hf.now.toFixed(2) : feudGrade(hf.now)) : 'new', after = level() === 'easy' ? hf.after.toFixed(2) : feudGrade(hf.after);
    const builds = hf.after > hf.now + 0.005;
    return h('span', { class: 'num', title: builds ? 'Builds: the week should add heat' : undefined }, `${before} → ${after}`, builds ? h('span', { class: 'good', 'aria-label': 'builds' }, ' ▲') : null);
  };
  const ID = 'fb-pairs';
  const shortcut = (key: string, label: string, set: (st: { sort: string; dir: 1 | -1; on: string[] }) => void) => h('button', { class: 'chip fb-shortcut', id: `fb-short-${key}`, onclick: () => {
    const st = listStateOf(ID, blind() ? 'heat' : 'stars', -1);
    set(st); keepListState(ID); focusAfter = `${ID}-count`; render();
  } }, ic('spark', 12), label);
  const shortcuts = h('div', { class: 'row fb-shortcuts', id: 'fb-shortcuts' }, h('span', { class: 'label' }, 'The booker\'s shortcuts'),
    blind() ? null : shortcut('best', 'Best match on paper', (st) => { st.sort = 'stars'; st.dir = -1; st.on = st.on.filter((k) => k !== 'fits'); }),
    shortcut('crowd', 'Most crowd interest', (st) => { st.sort = 'heat'; st.dir = -1; st.on = st.on.filter((k) => k !== 'fits'); }),
    soonest !== null ? shortcut('fits', `Fits ${showWords(soonest)}`, (st) => { st.sort = 'heat'; st.dir = -1; st.on = [...st.on.filter((k) => k !== 'fits' && k !== 'new' && k !== 'past' && k !== 'running'), 'fits']; }) : null);
  const preview = (x: FbPairRow) => { feudBook = { pick: x.p.a, opp: x.p.b, tab: 'pairs', from: 'pairs' }; focusAfter = 'fb-preview-title'; render(); };
  return h('div', { class: 'stack fb-pairs-wrap' },
    shortcuts,
    simTable<FbPairRow>(ID, rows, [
      { key: 'act', label: '', cls: 'fb-act', cell: (x) => h('button', { class: 'chip', id: `fb-pair-${x.p.a}-${x.p.b}`, onclick: () => preview(x) }, 'Preview feud') },
      { key: 'name', label: 'Pairing', name: 'pairing', cls: 'fb-pair', sort: (x, y) => (pname(y) < pname(x) ? 1 : -1), cell: (x) => h('span', { class: 'row fb-pair-cell', style: 'gap: 8px; flex-wrap: nowrap' }, pairFaces(x.p.a, x.p.b, 24),
        h('span', { class: 'stack', style: 'gap: 1px' },
          h('span', { class: 'row', style: 'gap: 6px' }, h('b', {}, `${nameOf(x.p.a)} vs ${nameOf(x.p.b)}`), x.tags.map((t) => h('span', { class: 'badge' }, t))),
          pastWords(x.p) ? h('span', { class: 'fb-past', id: `fb-past-${x.p.a}-${x.p.b}` }, ic('clock', 12), pastWords(x.p)) : null,
          h('span', { class: 'note' }, [[pv.roster.find((r) => r.id === x.p.a)?.alignment, pv.roster.find((r) => r.id === x.p.b)?.alignment].filter(Boolean).join(' vs '), `${styleShort(x.p.a)} vs ${styleShort(x.p.b)}`].join(' · ')),
          x.busy.length ? h('span', { class: 'warn-line fb-busy' }, ic('alert', 12), x.busy.join('; ')) : null)) },
      ...(blind() ? [] : [{ key: 'stars', label: 'Opening match', name: 'opening match', title: 'The booker\'s forecast for one match in the main event of this week\'s loop, at his length', cls: 'r num fb-stars', sort: (x: FbPairRow, y: FbPairRow) => (x.p.f?.stars.mid ?? -1) - (y.p.f?.stars.mid ?? -1),
        cell: (x: FbPairRow) => (x.p.f ? h('span', { class: 'stack', style: 'gap: 0' }, starRange(x.p.f), h('span', { class: 'note' }, `${x.p.minutes} min`)) : '—') }]),
      { key: 'heat', label: blind() ? 'Heat' : 'Opening heat', name: 'opening heat', title: blind() ? 'A running feud\'s heat, by the booker\'s grade' : 'The feud\'s heat now, and after one week of the opening match on the loop', cls: 'r fb-heat', sort: (x, y) => (blind() ? seen(x) - seen(y) : (x.p.hf?.after ?? -1) - (y.p.hf?.after ?? -1)), cell: heatCell },
      { key: 'payoff', label: common === null ? 'Payoff' : h('span', { class: 'stack fb-payoff-head', style: 'gap: 0' }, 'Payoff', h('span', { class: 'note', id: 'fb-payoff-common' }, `Most: ${showLine(common)}`)), name: 'payoff', cls: 'fb-payoff',
        title: common === null ? 'The soonest big show it could be blown off at, if it is booked every week from this one' : `Most pairings could be blown off at ${showWords(common)} if booked every week from this one; a row names its own show only when it differs`, sort: (x, y) => (y.show ?? Infinity) - (x.show ?? Infinity),
        cell: (x) => (x.show === null ? h('span', { class: 'warn-line fb-differs' }, 'No big show in reach')
          : common !== null && x.show === common ? h('span', { class: 'note fb-same' }, 'Same')
          : h('span', { class: `stack${common !== null ? ' fb-differs' : ''}`, style: 'gap: 0' }, h('span', { class: 'fb-show' }, common !== null ? `${x.show < common ? 'Sooner' : 'Later'}: ${Cap(showWords(x.show).replace(/^the week/, 'week'))}` : Cap(showWords(x.show).replace(/^the week/, 'week'))), h('span', { class: 'note' }, `${dateShort(nightDate(x.show, 'Sat'))}, booked weekly`))) },
      { key: 'read', label: 'Booker\'s read', cls: 'fb-read', cell: (x) => h('span', { class: 'note', title: readText(pairRead(pv, x.p)) }, `${fbReason(pv, x.p, { stars: rankOf(byStars, x.p), heat: rankOf(byHeat, x.p) })}.`) },
    ], {
      sort: blind() ? 'heat' : 'stars', caption: 'Every pairing the roster can make', empty: 'No pairing matches.', page: FB_PAIRS_SHOWN, defaultOn: ['new', 'past'],
      search: (x) => `${nameOf(x.p.a)} ${nameOf(x.p.b)}`,
      filters: [
        { key: 'new', label: 'New pairs', group: 'kind', test: (x) => x.p.weeks === null && !pastPair(x.p) },
        { key: 'past', label: 'Restarts and rematches', group: 'kind', test: (x) => pastPair(x.p) },
        { key: 'running', label: 'Running feuds', group: 'kind', test: (x) => x.p.weeks !== null },
        { key: 'free', label: 'Both available', test: (x) => x.free },
        ...(soonest !== null ? [{ key: 'fits', label: `Ready for ${showWords(soonest)}`, test: (x: FbPairRow) => x.show === soonest }] : []),
      ],
    }));
}

/** One script: its weeks in a row, and the open week night by night. */
function scriptView(s: FeudScript, pv: BookerView | null): HTMLElement {
  const g = game!, now = g.world.week + 1;
  const [a, b] = s.who;
  const weeks = plannedWeeks(s, pv);
  const path = pv ? scriptedHeatPath(pv, a, b, weeks.map((x) => ({ week: x.wk, nights: x.nights, finish: x.beat.finish, blowoff: x.blowoff, stars: x.f?.stars.mid ?? 2.25 })), C) : [];
  const pathOf = (wk: number) => path.find((p) => p.week === wk);
  const open = weeks.find((x) => x.wk === plannerWeek) ?? weeks[0];
  const heatWord = (v: number) => (blind() ? feudGrade(v) : v.toFixed(2));
  const finishWord = (f: ScriptBeat['finish']) => (f === 'dq' ? 'DQ' : f);
  const strip = h('ol', { class: 'plan-strip', id: 'plan-strip', 'aria-label': `${nameOf(a)} vs ${nameOf(b)}, week by week` }, weeks.map((x) => {
    const p = pathOf(x.wk), c = calendarWeek(x.wk);
    return h('li', { class: `plan-wk${x.wk === open?.wk ? ' open' : ''}${x.blowoff ? ' end' : ''}${c.isBigShowWeek ? ' big' : ''}` },
      h('button', { id: `plan-wk-${x.wk}`, 'aria-pressed': String(x.wk === open?.wk), onclick: () => { plannerWeek = x.wk; focusAfter = `plan-wk-${x.wk}`; render(); } },
        h('span', { class: 'pw-date' }, weekWords(x.wk), x.wk === now ? h('b', {}, ' · now') : null),
        h('span', { class: 'pw-beat' }, x.blowoff ? h('b', {}, c.isTentpole ? 'Blowoff · Classic' : 'Blowoff · Sat') : null, x.blowoff ? ' ' : null, `${nameOf(x.beat.winner)} wins, ${finishWord(x.beat.finish)}`),
        p ? h('span', { class: 'pw-heat num' }, x.blowoff ? `heat ${heatWord(p.heatIn)} paid off` : `heat ${heatWord(p.heatIn)} → ${heatWord(p.heat)}`) : null,
        !blind() && x.f ? h('span', { class: 'pw-stars num' }, starRange(x.f)) : null, pwTowns(x, `plan-wk-towns-${x.wk}`)));
  }));
  const detail = open ? weekDetail(s, open, pathOf(open.wk), pv) : null;
  const tooFar = s.state === 'missed'
    ? h('div', { class: 'msg warn script-missed', id: `script-missed-${s.id}`, role: 'status' },
      h('p', {}, h('b', {}, `Missed in week ${wkNo(s.settled?.week ?? now)}: `), s.settled?.why ?? 'it slipped.', ' The booker books nothing more for it until you reschedule.'),
      h('div', { class: 'row' }, ((r) => ('why' in r ? h('span', { class: 'note', id: `script-reschedule-why-${s.id}` }, r.why) : h('button', { class: 'primary', id: `script-reschedule-${s.id}`, onclick: () => rescheduleScript(s.id) }, 'Reschedule from this week')))(reschedulePlan(s.id)),
        h('button', { class: 'ghost', id: `script-drop-${s.id}`, onclick: () => removeScript(s.id) }, 'Remove it')))
    : s.start > now ? h('p', { class: 'note' }, `It starts in week ${wkNo(s.start)}: until then the booker books his own cards.`) : null;
  return h('div', { class: 'script', id: `script-${s.id}` },
    h('div', { class: 'row', style: 'justify-content: space-between; align-items: center' },
      h('div', { class: 'fp-head' }, pairFaces(a, b, 24), h('b', {}, `${nameOf(a)} vs ${nameOf(b)}`), h('span', { class: 'note' }, ` · ${s.state === 'missed' ? 'was to end' : 'ends'} at ${showWords(s.end)}${s.headliner ? ' (your headliner)' : ''}`)),
      s.state === 'missed' ? null : h('button', { class: 'link', id: `script-remove-${s.id}`, onclick: () => removeScript(s.id) }, 'Remove this plan')),
    tooFar, s.state === 'missed' || !pv ? null : routeRow(s, pv), s.state === 'missed' ? null : strip, s.state === 'missed' ? null : detail);
}
/**
 * How the feud develops (D182): the three routes as buttons, the one it's on pressed, and the booker's reason for his
 * pick. A button lays every week from now out again along that route; any week can still be changed below.
 */
function routeRow(s: FeudScript, pv: BookerView): HTMLElement {
  const [a, b] = s.who, pick = routePick(pv, a, b);
  const mine = s.route !== undefined && s.route !== pick.route;
  const edited = s.route !== undefined && (() => {
    const fresh = defaultBeats(a, b, Math.max(s.start, game!.world.week + 1), s.end, s.route);
    return Object.entries(fresh).some(([k, x]) => s.beats[k] && (s.beats[k]!.winner !== x.winner || s.beats[k]!.finish !== x.finish));
  })();
  const why = s.route === undefined ? `Laid out before the booker's routes. His pick: ${routeReason(pick, s.end)}`
    : mine ? `You chose this route. The booker's pick: ${routeReason(pick, s.end)}` : `The booker's pick. ${routeReason(pick, s.end)}`;
  return h('div', { class: 'route-row', id: 'route-row' },
    h('div', { class: 'row route-buttons', role: 'group', 'aria-label': 'How the feud develops' }, FEUD_ROUTES.map((r) => {
      const { lead } = routeLead(pv, a, b, r, pick);
      return h('button', { id: `route-${r}`, class: r === s.route ? 'primary' : '', 'aria-pressed': String(r === s.route), onclick: () => { if (r !== s.route) setRoute(s.id, r); } }, routeLabel(r, lead), r === pick.route ? h('span', { class: 'route-pick' }, ' · booker\'s pick') : null);
    })),
    h('p', { class: 'note', id: 'route-why' }, why, edited ? ' You\'ve changed some weeks from it.' : ''));
}

/** The territory map for a week (D124): its towns sized by population, each with its night, Saturday's town ringed. */
function weekMap(wk: number): HTMLElement {
  const w = game!.world, nights = weekNights(calendarWeek(wk));
  return h('figure', { class: 'map-figure' }, raw(mapSvg(`${w.identity.seed}`, w.towns.map((t, k) => {
    const night = nights.find((n) => n.townIndex === k);
    return { name: t.name, population: t.population, ...(night ? { day: night.card === 'big' ? `Sat · ${calendarWeek(wk).isTentpole ? 'Classic' : 'big show'}` : night.day } : {}), big: night?.card === 'big', tonight: night?.card === 'big' };
  })), 'territory-map'), h('figcaption', { class: 'note' }, ic('pin', 13), `Week ${wkNo(wk)}'s towns, sized by population${nights.some((n) => n.card === 'big') ? '; the ringed one hosts Saturday' : ''}.`));
}
/** A planned week opened up: the beat to set, and each night's town, crowd, gate and star power. */
function weekDetail(s: FeudScript, x: PlannedWeek, p: HeatPathWeek | undefined, pv: BookerView | null): HTMLElement {
  const g = game!, now = g.world.week + 1;
  const [a, b] = s.who;
  const loser = x.beat.winner === a ? b : a;
  const cal = calendarWeek(x.wk);
  const nights = weekNights(cal).filter((n) => (x.blowoff ? n.card === 'big' : n.card === 'loop'));
  const ov = lastOwnerView && lastOwnerView.calendar.week === now ? lastOwnerView : null;
  const pr = (g.answers.owner?.ticketPrice ?? g.world.promotion?.ticketPrice) as Cents | undefined;
  const pf = !blind() && ov && pr !== undefined && !x.blowoff ? priceForecast(ov, pr, C, weekNights(cal).filter((n) => n.card === 'loop').map((n) => g.world.towns[n.townIndex]!.id)) : null;
  const sp = (id: string) => pv?.roster.find((r) => r.id === id)?.starPower ?? 0;
  const each = starPowerTransfer(sp(x.beat.winner), sp(loser), x.beat.finish, x.kind, C);
  const winnerSel = h('select', { id: 'beat-winner', onchange: (e: Event) => setBeat(s.id, x.wk, { ...x.beat, winner: (e.target as HTMLSelectElement).value }) },
    s.who.map((id) => h('option', { value: id, selected: id === x.beat.winner }, nameOf(id))));
  const finishSel = h('select', { id: 'beat-finish', onchange: (e: Event) => setBeat(s.id, x.wk, { ...x.beat, finish: (e.target as HTMLSelectElement).value as ScriptBeat['finish'] }) },
    (['clean', 'dirty', 'dq'] as const).map((f) => h('option', { value: f, selected: f === x.beat.finish }, f === 'clean' ? 'Clean' : f === 'dirty' ? 'Dirty' : 'Disqualification')));
  const rows = nights.map((n, k) => {
    const town = g.world.towns[n.townIndex]!;
    const t = pf?.towns.find((y) => y.townId === town.id);
    return h('tr', {},
      h('th', { scope: 'row' }, n.day), h('td', {}, town.name),
      h('td', { class: 'r num' }, blind() ? '—' : t ? crowdRange(t) : h('span', { class: 'note', title: `${town.capacity.toLocaleString('en-US')} seats` }, 'No estimate yet')),
      h('td', { class: 'r num' }, blind() || !t || pr === undefined ? '—' : dollars(t.mid * pr)),
      h('td', { class: 'r num' }, blind() ? '—' : each >= 0.05 ? `+${spAmount(each * (k + 1))}` : '±0'));
  });
  const heatLine = !p ? '' : x.blowoff ? `The blowoff pays off heat ${blind() ? feudGrade(p.heatIn) : p.heatIn.toFixed(2)} and ends the feud`
    : blind() ? `Heat ${feudGrade(p.heatIn)} going in, ${feudGrade(p.heat)} after` : `Heat ${p.heatIn.toFixed(2)} going in, ${p.heat.toFixed(2)} after${p.stale ? ' (stale: it drains from here)' : ''}`;
  const total = each * nights.length;
  return h('div', { class: 'plan-detail', id: 'plan-detail', 'aria-label': `Week ${cal.weekOfYear}` },
    h('div', { class: 'row', style: 'gap: 14px; align-items: end' },
      h('b', {}, `Week ${cal.weekOfYear} · ${x.blowoff ? `the blowoff at ${showWords(x.wk)}` : `the loop, ${nights.length} night${nights.length === 1 ? '' : 's'}`}`),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Winner'), winnerSel),
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Finish'), finishSel)),
    x.towns ? h('p', { class: 'warn-line', id: 'plan-towns' }, ic('alert', 12), ` ${repeatAdvice(x.towns, townNameOf, x.townCount ?? x.towns.seen.length, nameOf(x.beat.winner), x.beat.finish, !blind())}`) : null,
    h('p', { class: 'note', id: 'plan-week-line' }, [heatLine, !blind() && x.f ? `the booker's forecast ${starRange(x.f)}` : '', !blind() && total >= 0.05 ? `${nameOf(x.beat.winner)} takes about ${spAmount(total)} star power from ${nameOf(loser)}` : ''].filter(Boolean).join(' · ') + '.'),
    h('div', { class: 'plan-nights-wrap' },
      h('div', { class: 'scroll' }, h('table', { class: 'plan-nights', id: 'plan-nights' },
        h('tr', {}, h('th', {}, 'Night'), h('th', {}, 'Town'), h('th', { class: 'r' }, 'Crowd'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Star power')),
        rows)),
      weekMap(x.wk)),
    h('p', { class: 'note' }, blind() ? 'On Hard the office doesn\'t project crowds or ratings.' : x.blowoff ? 'Saturday\'s crowd is the big show\'s, set by its whole card.' : 'The same bout runs every loop night. Crowds and gates are at today\'s price, from recent weeks\' cards; star power is the running total.'));
}

/**
 * A view other than this week's (D134 M1): full width under the tabs. The Feuds view holds the December plan, the feuds
 * and the season's weeks; Roster is the Talent screen; Inbox and Books as they were.
 */
function viewPanel(v: Exclude<View, 'week'>): HTMLElement {
  const title = VIEWS.find((x) => x[0] === v)![1];
  // Each part in its own titled box (layout pass), as the Books are.
  const boxed = (id: string, el: HTMLElement) => h('section', { class: 'book-panel', id }, el);
  const body = v === 'feuds' ? [boxed('feuds-planner-panel', feudPlanner()), bookPanel('feuds-running', 'feuds', 'Running feuds', feudsFile()), boxed('feuds-board-panel', feudsBoard())]
    : v === 'roster' ? [boxed('talent-panel', talentScreen())] : v === 'inbox' ? [inboxFile()] : [booksFile()];
  return h('section', { class: `view-panel view-${v}`, id: `view-${v}`, 'aria-label': title }, ...body);
}

/** The engine's "the tentpole" in a goal's label, as the promotion calls it. */
const tentpoleWords = (x: string) => x.replace(/\bThe tentpole\b/g, Cap(classicShort())).replace(/\bthe tentpole\b/g, classicShort());

/**
 * What the Classic's poster says (D131 J5): the promotion, the event, its date and hall, and the main event if booked.
 * With the Classic's bill (Show File slice 3), the date and the hall are the bill's own: its civil date and its venue.
 */
function posterInfo(main?: readonly [string, string], result?: { line: string; stars: string }, bill?: ShowBill | null): PosterInfo {
  const p = profile(), end = calendarWeek(classicWeek());
  const home = game!.world.towns.find((t) => t.id === p.homeTownId);
  const d = bill ? fromIsoDay(bill.date) : null;
  return { promotion: game!.world.promotion?.name ?? 'Harbor City Wrestling', short: p.shortName, town: homeTown(), event: classicShort().replace(/^the /, ''),
    date: d ? `${dayName(d)}, ${dateFull(d).replace(/, \d{4}$/, '')}` : `Saturday, ${end.monthName} · week ${end.weekOfYear}`,
    hall: bill ? bill.venue.name : `${homeTown()} · ${home ? home.capacity.toLocaleString('en-US') : ''} seats`, ...(main ? { main } : {}), ...(result ? { result } : {}) };
}
/**
 * Each picture that reveals itself (D152) does it once: the first time it's drawn, not on every redraw. The arena's
 * interior and the marquee substitution (D167) are recorded in the save by their night, so a reload or a reopened report
 * shows the still.
 */
const revealed = new Set<string>();
function firstReveal(key: string): boolean {
  // Behind the Show File that opens after a big show, a picture waits to reveal itself until it's closed (I225).
  if (showFileFirst) return false;
  if (revealed.has(key)) return false;
  revealed.add(key);
  if (!/^(inside|marquee|champ):/.test(key) || !game) return true;
  if (game.revealed?.includes(key)) return false;
  game.revealed = [...(game.revealed ?? []), key].slice(-REVEALS_KEPT);
  queueMicrotask(() => { if (game) save(); });
  return true;
}
/** How many recorded reveals a save keeps: the latest nights are the only ones that could still be first seen. */
const REVEALS_KEPT = 24;
/**
 * The one motion setting (D167): on or off, defaulting to the system's reduced-motion preference. With it off, every
 * scene is drawn as its still. Kept in this browser, not in a save.
 */
const MOTION_KEY = 'payoff-motion';
function motionOn(): boolean {
  try { const v = localStorage.getItem(MOTION_KEY); if (v === 'on' || v === 'off') return v === 'on'; } catch { /* the default */ }
  try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; }
}
function applyMotion(): void { document.documentElement.dataset.motion = motionOn() ? 'on' : 'off'; }
function setMotion(on: boolean): void { try { localStorage.setItem(MOTION_KEY, on ? 'on' : 'off'); } catch { /* this session only */ } applyMotion(); }
try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applyMotion); } catch { /* no media queries */ }
/** A scene's reveal is skipped by a click on it, or Escape anywhere: it goes straight to its still. */
const skipReveal = (root: ParentNode = document) => root.querySelectorAll('.night-scene .pv-anim, .marquee-change .pv-anim, .title-wall .pv-anim, .arena-preview .pv-anim, .week-turn.pv-anim, .week-turn .pv-anim').forEach((e) => e.classList.remove('pv-anim'));
try { document.addEventListener('keydown', (e) => { if (e.key === 'Escape') skipReveal(); }); } catch { /* no document */ }
/** The arena preview (D167, ?arena): the same shot with a poor house, a strong one and a sellout, the numbers hidden. */
const ARENA_PREVIEW = (() => { try { return new URLSearchParams(location.search).has('arena'); } catch { return false; } })();
function arenaPreview(): HTMLElement {
  const cap = 4000, houses: ReadonlyArray<[string, number]> = [['a', 0.38], ['b', 0.78], ['c', 1]];
  return h('section', { class: 'panel arena-preview', id: 'arena-preview', 'aria-labelledby': 'ap-title' },
    h('h2', { id: 'ap-title' }, 'The house you drew'),
    h('p', { class: 'note' }, 'The same shot of the Harbor City arena with three houses. Which is the sellout? (Each is labelled for a screen reader.)'),
    h('div', { class: 'ap-row' }, houses.map(([k, f]) => h('figure', { id: `ap-${k}`, 'data-fill': String(f) },
      raw(arenaInsideSvg({ key: `preview-${k}`, attendance: Math.round(cap * f), capacity: cap, label: `House ${k.toUpperCase()}: ${Math.round(f * 100)}% full` }), 'venue-pic pv-anim'),
      h('figcaption', { class: 'note' }, `House ${k.toUpperCase()}`)))),
    h('div', { class: 'row' }, h('button', { id: 'ap-replay', onclick: () => render() }, 'Play again'),
      h('button', { class: 'ghost', id: 'ap-motion', 'aria-pressed': String(motionOn()), onclick: () => { setMotion(!motionOn()); render(); } }, `Motion: ${motionOn() ? 'on' : 'off'}`)));
}
/** The Saturday bill's main event as last drawn (D152): when it changes, the bill is stamped afresh, once. */
let billKey: string | null = null, billFresh: string | null = null;
function billChanged(key: string): boolean {
  if (billKey !== null && billKey !== key) { billFresh = key; queueMicrotask(() => { billFresh = null; }); }
  billKey = key;
  return billFresh === key;
}
/** The marquee's two lines: who presents, and the main event. */
const marqueeLines = (a?: string, b?: string) => ({ top: `${profile().shortName} WRESTLING`, bill: a && b ? `${marqueeName(a)} VS ${marqueeName(b)}` : 'MAIN EVENT TBA' });
/** The home arena before the show (D152): the lights on, the bill on the marquee, the window about to open. */
function venueBefore(week: number, town: string, names?: readonly [string, string]): HTMLElement {
  const key = `before:${week}`;
  const svg = harborVenueSvg({ key: `w${week}`, state: 'before', fill: 0, width: VENUE_W, ...marqueeLines(names?.[0], names?.[1]), label: `The ${town} arena before the show, the marquee billing ${names ? `${names[0]} against ${names[1]}` : 'a main event to be announced'}` });
  return raw(svg, `venue-pic${firstReveal(key) ? ' pv-anim' : ''}`);
}
/** The Lamplight Classic's poster at a size (wide on the booking screen, tall on the result), or a Saturday's bill with the home arena beside it. */
function showArt(kind: Card['kind'], main: readonly [string, string] | null, where: 'card' | 'builder' | 'week' = 'card'): HTMLElement | null {
  if (kind === 'loop') return null;
  const names = main ? [nameOf(main[0]), nameOf(main[1])] as const : undefined;
  if (kind === 'tentpole') return h('div', { class: 'stack sb-wrap' }, raw(classicPosterSvg(posterInfo(names, undefined, billOfWeek(game!.world.week + 1)), 'wide'), 'event-poster'), viewBillLink());
  const c = calendarWeek(game!.world.week + 1), town = game!.world.towns[weekNights(c).find((x) => x.card === 'big')?.townIndex ?? 0];
  const atHome = !!town && town.id === profile().homeTownId;
  const face = (id: string) => raw(inkPortraitSvg(id, 64, portraitOpts(id), '#1f3a5f', '#efe6d2'), 'sb-face');
  const fresh = billChanged(`${game!.world.week + 1}:${main ? main.join('|') : ''}`);
  const viewBill = viewBillLink();
  const bill = h('div', { class: `show-bill${fresh ? ' sb-fresh' : ''}`, id: 'show-bill' },
    h('span', { class: 'sb-top' }, `${profile().shortName} presents · Saturday night in ${town?.name ?? homeTown()}`),
    h('div', { class: 'sb-match' }, main ? face(main[0]) : null,
      h('span', { class: 'sb-main' }, names ? [names[0], h('em', {}, ' vs '), names[1]] : 'Main event to be announced'),
      main ? face(main[1]) : null),
    h('span', { class: 'sb-foot' }, `${dayName(nightDate(c.week, 'Sat'))}, ${dateShort(nightDate(c.week, 'Sat'))} · week ${c.weekOfYear}${town ? ` · ${town.capacity.toLocaleString('en-US')} seats` : ''}`));
  if (!atHome) return h('div', { class: 'stack sb-wrap' }, bill, viewBill);
  return h('div', { class: `show-stage in-${where}` }, venueBefore(c.week, town.name, names), bill, viewBill);
}
/**
 * The big night at the home arena, after it (D152): the crowd it drew against its own seats, from a light crowd to a
 * sellout, with the numbers beside the picture. Only the actual sellout hangs the SOLD OUT card. The tall scene is kept
 * for the Classic, a title change and a new attendance record; any other big week gets a short strip, the street and the
 * queue with the house beside it, so the paper's lead fits on the first screen (D159, flow pass 2).
 */
/** Whether a week's big night at home drew more than any earlier one in the books. */
function homeRecord(r: WeekReport, big: Night): boolean {
  const earlier = game!.reports.filter((x) => x.week < r.week).flatMap((x) => x.nights.filter((n) => n.kind !== 'loop' && n.town === big.town));
  return earlier.length > 0 && earlier.every((n) => big.attendance > n.attendance);
}
function nightScene(r: WeekReport): HTMLElement | null {
  const big = r.nights.find((n) => n.kind !== 'loop');
  if (!big || big.town !== homeTown() || big.capacity <= 0) return null;
  const state = venueState(big.attendance, big.capacity), main = big.matches.at(-1);
  const pct = Math.round((100 * big.attendance) / big.capacity);
  const what = state === 'sellout' ? 'Sold out' : state === 'strong' ? 'A strong house' : 'Seats to spare';
  const title = big.kind === 'tentpole' ? classic() : `Saturday in ${big.town}`;
  const record = homeRecord(r, big), tall = big.kind === 'tentpole' || r.champ !== undefined || record;
  // Inside the arena (D167 slice 1): the house it drew, seat for seat against the hall; the outside stays the pre-show picture.
  const t = titleOf(game?.world);
  const crowning = !!t && (t.crowning === r.week || t.lineage.some((x) => x.won === r.week && x.from === null));
  const svg = arenaInsideSvg({ key: `w${r.week}`, attendance: big.attendance, capacity: big.capacity, ...(crowning ? { belt: true } : {}),
    label: `Inside the ${big.town} arena on the night${main ? `, ${main.a} against ${main.b} in the ring` : ''}${crowning ? `, the ${t!.name} on a table at ringside` : ''}: ${what.toLowerCase()}, ${big.attendance.toLocaleString('en-US')} of ${big.capacity.toLocaleString('en-US')}` });
  return h('figure', { class: `night-scene ns-${state}${tall ? '' : ' ns-strip'}`, id: 'night-scene', 'data-state': state, 'data-size': tall ? 'tall' : 'strip', onclick: (e: Event) => skipReveal(e.currentTarget as HTMLElement) },
    raw(svg, `venue-pic${firstReveal(`inside:${r.week}`) ? ' pv-anim' : ''}`),
    h('figcaption', { class: 'ns-stats' },
      h('span', { class: 'label' }, title),
      h('b', { class: 'num ns-house' }, `${big.attendance.toLocaleString('en-US')} / ${big.capacity.toLocaleString('en-US')}`),
      h('span', { class: `ns-what${state === 'sellout' ? ' good' : ''}` }, state === 'sellout' ? [ic('check', 14), ' ', what] : `${what} · ${pct}% full`),
      h('span', { class: 'note' }, `Gate ${dollars(big.gate)}${record ? ' · a new attendance record' : ''}`)));
}
/**
 * The bout the paper photographs (D152): the main event, unless another match on the big card beat it by half a star
 * or more in the critic's eyes. Then the undercard gets the picture.
 */
function featuredBout(big: Night): { m: Night['matches'][number]; stole: boolean } | null {
  const main = big.matches.at(-1);
  if (!main) return null;
  const score = (m: Night['matches'][number]) => m.critic ?? m.official ?? -1;
  const best = big.matches.reduce((x, m) => (score(m) > score(x) ? m : x), main);
  return best !== main && score(best) >= score(main) + 0.5 ? { m: best, stole: true } : { m: main, stole: false };
}
/** The Courier's photograph of the big night's featured bout, with a dated caption. */
function courierPhoto(r: WeekReport): HTMLElement | null {
  const big = r.nights.find((n) => n.kind !== 'loop');
  const f = big ? featuredBout(big) : null;
  if (!big || !f) return null;
  const ids = f.m.ids ?? [idByName(f.m.a), idByName(f.m.b)];
  if (!ids[0] || !ids[1]) return null;
  const day = big.day === 'Sat' ? 'Saturday' : big.day;
  const caption = f.stole
    ? `${f.m.a} and ${f.m.b} stole the show on the undercard${f.m.critic !== null ? `, ${starText(f.m.critic)} by our critic` : ''}. ${day} in ${big.town}, ${dateLong(nightDate(r.week, big.day as Weekday))}.`
    : `${f.m.a} and ${f.m.b}${big.kind === 'tentpole' ? `, ${classicShort()}'s main event` : ', the main event'}. ${day} in ${big.town}, ${dateLong(nightDate(r.week, big.day as Weekday))}.`;
  return h('figure', { class: `fp-photo${f.stole ? ' stole' : ''}${firstReveal(`photo:${r.week}`) ? ' settle' : ''}`, id: 'fp-photo' },
    raw(courierPhotoSvg([{ id: ids[0], ...portraitOpts(ids[0]) }, { id: ids[1], ...portraitOpts(ids[1]) }], `Photograph: ${f.m.a} and ${f.m.b}`), 'fp-photo-pic'),
    h('figcaption', {}, caption));
}

/** The takeover (D128 H1): who the promotion is, before the first week. */
/** Whether the player opened or closed the takeover's philosophy note (null: as the screen's width has it). */
let introStyleOpen: boolean | null = null;
/** The run's booking philosophy at the takeover (D158): what it is, and what the booker does with it. */
function introStyle(): HTMLElement | null {
  const st = runStyle();
  if (!st) return null;
  const what = [st.featureStyle !== 'balanced' || st.rosterStyle === 'mixed' ? FEATURE_WORDS[st.featureStyle].what : null, st.rosterStyle !== 'mixed' ? ROSTER_WORDS[st.rosterStyle].what : null].filter(Boolean).join(' ');
  // The circuit's crowds (step 4): the towns whose taste differs, named on the takeover.
  const tasted = game!.world.towns.filter((t) => tasteOf(t.smart) !== 'ordinary');
  const smart = tasted.filter((t) => tasteOf(t.smart) === 'smart').map((t) => t.name), mark = tasted.filter((t) => tasteOf(t.smart) === 'mark').map((t) => t.name);
  const crowds = tasted.length
    ? ` The crowds differ, too: ${[smart.length ? `${smart.join(' and ')} ${smart.length > 1 ? 'are' : 'is'} tired of finishes that settle nothing` : null, mark.length ? `${mark.join(' and ')} will forgive one on the way to the rematch` : null].filter(Boolean).join(', and ')}. The desk says when this week's finishes will cost more, or less, in a town.`
    : '';
  // Folded to its first line on a phone (I240), so the takeover leaves the Office's bar on the screen.
  let phone = false;
  try { phone = matchMedia('(max-width: 640px)').matches; } catch { /* no media queries */ }
  const open = introStyleOpen ?? !phone;
  return h('details', { id: 'intro-style', class: 'intro-style', ...(open ? { open: true } : {}), ontoggle: (e: Event) => { introStyleOpen = (e.target as HTMLDetailsElement).open; } },
    h('summary', {}, h('b', {}, `Booking philosophy: ${styleSentence(st)}`)), h('p', {}, `${what} Where his style changed a card, ${bookerName()} says so beside it.${crowds}`));
}
function introPanel(): HTMLElement {
  const p = profile(), w = game!.world;
  if (scorecard()) {
    const roster = w.promotion?.roster.length ?? 0;
    return h('section', { class: 'panel intro', id: 'intro', tabindex: -1, 'aria-label': 'Your promotion', style: `--brand-a: ${p.brand.primary}; --brand-b: ${p.brand.secondary}` },
      h('div', { class: 'row section-head', style: 'justify-content: space-between' },
        h('div', { class: 'row', style: 'gap: 12px' }, h('span', { class: 'crest big' }, p.shortName),
          h('div', {}, h('h3', {}, `You've opened ${w.promotion?.name ?? 'the promotion'}`), h('p', { class: 'note' }, 'January, year one: a territory from scratch.'))),
        h('button', { class: 'ghost', id: 'intro-close', onclick: () => { introDismissed = true; render(); } }, 'Dismiss')),
      h('p', {}, `${game!.drafted?.mine ? 'You' : Cap(bookerName())} drafted ${roster} wrestlers with the opening allowance. Nobody is feuding yet: a feud starts when two of them work together, and you can lay any of them out in the Feuds tab.`),
      introStyle(),
      h('p', { class: 'note', id: 'intro-cold' }, `The office has no crowds to go on yet, so its first weeks' forecasts are guesses. The first big show is Saturday of week 4; a feud started this week can be blown off at week 8's. ${Cap(classicShort())} is in week ${wkNo(classicWeek())}, and each December closes the year with a review.`));
  }
  return h('section', { class: 'panel intro', id: 'intro', tabindex: -1, 'aria-label': 'Your promotion', style: `--brand-a: ${p.brand.primary}; --brand-b: ${p.brand.secondary}` },
    h('div', { class: 'row section-head', style: 'justify-content: space-between' },
      h('div', { class: 'row', style: 'gap: 12px' }, h('span', { class: 'crest big' }, p.shortName),
        h('div', {}, h('h3', {}, `You've taken over ${w.promotion?.name ?? 'the promotion'}`), h('p', { class: 'note' }, p.tagline))),
      h('button', { class: 'ghost', id: 'intro-close', onclick: () => { introDismissed = true; render(); } }, 'Dismiss')),
    h('p', {}, p.history),
    champRun() ? h('p', { id: 'intro-champion' }, `In all that time it has never had a champion. Three Saturdays decide whether it gets one people will pay to see: announce the belt at week ${wkNo(FIRST_CHAMPION.announceWeek)}'s show, crown its first champion at week ${wkNo(FIRST_CHAMPION.crownWeek)}'s, and put it on the line at week ${wkNo(FIRST_CHAMPION.defenseWeek)}'s.`) : null,
    beltRun() ? beltIntro() : null,
    satRun() ? satIntro() : null,
    tvRun() ? h('p', { id: 'intro-tv' }, `Nobody has ever put it on television. Channel 6 is watching: expect its offer in week ${wkNo(CHANNEL_SIX.offerWeek)}, a weekly pilot from week ${wkNo(CHANNEL_SIX.pilotWeek)}, and its decision at the end of week ${wkNo(CHANNEL_SIX.decideWeek)}. The year's test is September's big show, week ${wkNo(CHANNEL_SIX.endWeek)}: what airs free mustn't empty the house.`) : null,
    tvRun() ? presenceIntro() : null,
    introStyle(),
    h('p', { class: 'note' }, `Known for: ${p.bookingIdentity.charAt(0).toLowerCase()}${p.bookingIdentity.slice(1)}. Home: ${w.towns.find((t) => t.id === p.homeTownId)?.name ?? '?'}, on ${p.circuitName}.${noClassic() ? '' : ` The ${classic()} is in week ${wkNo(classicWeek())}.`}`));
}

function goalsPanel(): HTMLElement {
  if (scorecard()) return yearPanel();
  if (tvRun()) {
    const tv = game!.world.tv, now = game!.world.week + 1, r = tv ? renewalCount(tv, now) : null;
    const status = !tv || tv.status === 'pilot' ? (r && tv!.episodes.length ? `: ${renewalStatus(r, now)}` : '') : tv.status === 'renewed' ? ': renewed ✓' : ': it passed ✗';
    return h('section', { class: 'panel' }, h('h3', {}, 'Goals'),
      h('div', { class: 'goals', id: 'tv-goals' },
        h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `Earn Channel 6's renewal at week ${wkNo(CHANNEL_SIX.decideWeek)}${status}`)),
        h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `Week ${wkNo(CHANNEL_SIX.endWeek)}: the big show grosses ${dollars(CHANNEL_SIX.houseGate)} or more`)),
        h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `End with more than ${dollars(game!.scenario.startCash)}`))));
  }
  if (beltRun()) return beltGoals();
  if (satRun()) return satGoals();
  if (champRun()) return h('section', { class: 'panel' }, h('h3', {}, 'Goals'),
    h('div', { class: 'goals', id: 'champion-goals' },
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `Crown the first champion (week ${wkNo(FIRST_CHAMPION.crownWeek)}'s show, once the belt is announced)`)),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `Week ${wkNo(FIRST_CHAMPION.defenseWeek)}: a title match rated ${barsOf(FIRST_CHAMPION, game!.world).defenseStars}★ or better (official)`)),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `End with more than ${dollars(game!.scenario.startCash)}`))));
  return h('section', { class: 'panel' }, h('h3', {}, 'Goals'),
    h('div', { class: 'goals' },
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `A blowoff of a feud at ${classicShort()} rated 4★ or better (the official rating, not the critic's)`)),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `${Cap(classicShort())} ${houseWords(barsOf(ROAD_TO_DECEMBER, game!.world).houseShare)}`)),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `End with more than ${dollars(game!.scenario.startCash)}`))));
}

// ---- the year's scorecard (D135 S3) ----------------------------------------------------------------------------------

const factMatch = (m: YearFacts['best']) => (m ? `${m.a} vs ${m.b}, ${starText(m.official)} official${m.blowoff ? ' (a blowoff)' : ''}, week ${wkNo(m.week)}` : '—');
const factCrowd = (c: YearFacts['crowd']) => (c ? `${c.attendance.toLocaleString('en-US')} in ${c.town}, week ${wkNo(c.week)}` : '—');
const factClassic = (k: YearFacts['classic']) => (k ? `${Math.round((100 * k.attendance) / Math.max(1, k.capacity))}% of the house${k.main ? `; ${k.main.a} vs ${k.main.b}, ${starText(k.main.official)} official` : ''}` : 'not run');
const factPlans = (f: YearFacts) => (f.plans.length ? `${f.plans.filter((p) => p.met).length} of ${f.plans.length} kept` : 'none settled');
const factTitle = (t: YearReview['title']) => (!t ? '—' : `${t.holder ? `${t.holder}, champion since ${dated(t.since ?? 0)}` : 'vacant'} · ${t.changes === 0 ? 'no reign began' : `${t.changes} reign${t.changes === 1 ? '' : 's'} began`} · Prestige ${Math.round(t.prestige)}`);
/** A week with its year, for history that spans years (Codex R11, I202): "week 4 of 1953". */
const dated = (week: number) => { const c = calendarWeek(Math.max(1, week)); return `week ${c.weekOfYear} of ${yearName(c.year)}`; };
/** The championship now (D138): who holds it and since when, and its Prestige. */
function championLine(): string | null {
  const t = titleOf(game?.world);
  if (!t) return null;
  const reign = t.holder ? t.lineage.at(-1) : undefined;
  return `${t.holder ? `${nameOf(t.holder)}, since ${dated(reign?.won ?? 0)}${reign && reign.defenses ? ` (${reign.defenses} defense${reign.defenses === 1 ? '' : 's'})` : ''}` : 'Vacant: it\'s won in a title match at a big show'} · Prestige ${Math.round(t.prestige)}`;
}
/** The year's most improved: who, the booker's grade for him now (a number on Easy, a letter otherwise), over how many bouts. */
const factImproved = (c: YearReview['improved']) => {
  if (!c) return '—';
  return `${c.name}: now ${level() === 'easy' ? Math.round(c.to) : letterBand(c.to)}, over ${c.bouts} bouts`;
};
const factCash = (f: YearFacts) => { const d = f.cashEnd - f.cashStart; return `${dollars(f.cashEnd)} (${d >= 0 ? '+' : '−'}${dollars(Math.abs(d))})`; };

/** The year so far, where Road to December lists its goals: the facts the review will read. */
function yearPanel(): HTMLElement {
  const g = game!, f = g.year, last = g.reviews?.at(-1);
  const year = calendarWeek(g.world.week + 1).year;
  const row = (k: string, v: string) => h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, h('b', {}, `${k}: `), v));
  return h('section', { class: 'book-panel', id: 'year-so-far' }, h('h3', { class: 'book-panel-head' }, ic('calendar', 16), `${yearName(year)} so far`),
    !f ? [h('p', { class: 'note' }, 'The year\'s best match, biggest crowd, feuds, plans and cash fill in as the weeks run; December closes it with a review against the year before.'),
      championLine() ? h('div', { class: 'goals' }, row(titleOf(g.world)!.name, championLine()!)) : null]
      : h('div', { class: 'goals' }, row('Best match', factMatch(f.best)), row('Biggest crowd', factCrowd(f.crowd)), row('Feuds blown off', String(f.blowoffs)), championLine() ? row(titleOf(g.world)!.name, championLine()!) : null, row('Your plans', factPlans(f)), f.payroll ? row('Payroll', `${factPayroll(f.payroll)}; renewals ${factRenewals(f.payroll)}`) : null, row('Cash', factCash(f))),
    last ? h('p', { class: 'note' }, `Last year: best match ${factMatch(last.best)}; ${last.blowoffs} blown off; ${dollars(last.cashEnd)} at the end.`) : null);
}

/** A year's payroll in words (D157): the total and its guaranteed share. */
const factPayroll = (p: YearFacts['payroll']) => (p ? `${dollars(p.guarantees + p.payoffs)}, ${dollars(p.guarantees)} of it guaranteed` : '—');
/** A year's renewals: kept (signed or countered and taken) and lost (refused or let go). */
const factRenewals = (p: YearFacts['payroll']) => (p ? `${p.renewed + p.countered} kept${p.countered ? ` (${p.countered} for less)` : ''}, ${p.refused + p.letGo} gone${p.refused ? ` (${p.refused} turned down a counter)` : ''}${p.raised ? `; ${p.raised} raised mid-deal` : ''}` : '—');
const factJumped = (p: YearFacts['payroll']) => (p ? (p.jumped.length ? p.jumped.join(', ') : 'nobody') : '—');

/** The Books' payroll (D157): this year beside last, guarantees and payoffs, renewals and jumps. */
function payrollTable(): HTMLElement | null {
  const g = game!, now = g.year?.payroll, prevYear = g.reviews?.find((x) => x.year === (g.year?.year ?? 0) - 1)?.payroll;
  if (!now && !prevYear) return null;
  // Per paid week and per night worked (D160), from the weeks that recorded them; '—' for a year saved before they were.
  const per = (sum: number | undefined, n: number | undefined) => (sum !== undefined && n ? dollars(Math.round(sum / n)) : '—');
  const col = (p: YearFacts['payroll'] | undefined) => p ? [dollars(p.guarantees), per(p.countedGuarantees, p.paid), dollars(p.payoffs), per(p.countedPayoffs, p.nights), dollars(p.guarantees + p.payoffs), factRenewals(p), factJumped(p)] : ['—', '—', '—', '—', '—', '—', '—'];
  const a = col(now), b = col(prevYear);
  const labels = ['Guarantees', 'A guarantee per paid week', 'Payoffs', 'A payoff per night worked', 'Payroll', 'Renewals', 'Jumped for money'];
  const money = new Set([0, 1, 2, 3, 4]);
  return h('section', { class: 'stack', style: 'gap: 4px', id: 'books-payroll' },
    h('h3', {}, 'Payroll'),
    h('div', { class: 'scroll' }, h('table', { id: 'payroll-table' },
      h('tr', {}, h('th', {}, ''), h('th', { class: 'r' }, `${g.year ? yearName(g.year.year) : '—'}${g.year ? ' so far' : ''}`), h('th', { class: 'r' }, 'Last year')),
      labels.map((k, i) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', { class: money.has(i) ? 'r num' : 'r' }, a[i]!), h('td', { class: `${money.has(i) ? 'r num' : 'r'} note` }, b[i]!))))),
    dealsLine(now ?? prevYear),
    h('p', { class: 'note' }, 'Guarantees are paid every week a wrestler works, booked or not; payoffs are his points\' share of each night\'s gate.'));
}

/** The year's biggest raise to someone already here, beside the newest signing's deal (D160): what keeping costs against what a newcomer costs. */
function dealsLine(p: YearFacts['payroll'] | undefined): HTMLElement | null {
  const deals = p?.deals ?? [];
  const raises = deals.filter((d) => d.from !== undefined).sort((x, y) => (y.to - y.from!) - (x.to - x.from!));
  const raise = raises[0], signing = deals.filter((d) => d.from === undefined).at(-1);
  if (!raise && !signing) return null;
  const pc = (d: typeof deals[number]) => (d.from! > 0 ? ` (${d.to >= d.from! ? '+' : '−'}${Math.abs(Math.round((100 * (d.to - d.from!)) / d.from!))}%)` : '');
  return h('p', { class: 'note', id: 'payroll-deals' },
    raise ? `Biggest raise: ${raise.name}, ${dollars(raise.from!)} to ${dollars(raise.to)} a week${pc(raise)}.` : 'No renewals yet.',
    ' ',
    signing ? `Newest signing: ${signing.name} at ${dollars(signing.to)} a week.` : 'No new signings yet.');
}

/** The year's review (D135 S3): this year against the one before, then Continue into the new year. */
function reviewPanel(r: YearReview): HTMLElement {
  const g = game!, prev = g.reviews?.find((x) => x.year === r.year - 1);
  const pct = (k: YearFacts['classic']) => (k ? Math.round((100 * k.attendance) / Math.max(1, k.capacity)) : null);
  const better = (a: number | null, b: number | null) => (a === null || b === null ? '' : a > b ? 'good' : a < b ? 'bad' : '');
  const rows: Array<[string, string, string, string]> = [
    ['Weeks played', String(r.weeks), prev ? String(prev.weeks) : '—', ''],
    ['Best match', factMatch(r.best), prev ? factMatch(prev.best) : '—', prev ? better(r.best?.official ?? null, prev.best?.official ?? null) : ''],
    ['Biggest crowd', factCrowd(r.crowd), prev ? factCrowd(prev.crowd) : '—', prev ? better(r.crowd?.attendance ?? null, prev.crowd?.attendance ?? null) : ''],
    [Cap(classicShort()), factClassic(r.classic), prev ? factClassic(prev.classic) : '—', prev ? better(pct(r.classic), pct(prev.classic)) : ''],
    ['Feuds blown off', String(r.blowoffs), prev ? String(prev.blowoffs) : '—', prev ? better(r.blowoffs, prev.blowoffs) : ''],
    ...(r.title || prev?.title ? [['Championship', factTitle(r.title), prev ? factTitle(prev.title) : '—', prev?.title && r.title ? better(r.title.prestige, prev.title.prestige) : ''] as [string, string, string, string]] : []),
    ...(r.improved || prev?.improved ? [['Most improved', factImproved(r.improved), prev ? factImproved(prev.improved) : '—', ''] as [string, string, string, string]] : []),
    ['Your plans', factPlans(r), prev ? factPlans(prev) : '—', ''],
    ...(r.payroll || prev?.payroll ? [
      ['Payroll', factPayroll(r.payroll), prev ? factPayroll(prev.payroll) : '—', ''],
      ['Renewals', factRenewals(r.payroll), prev ? factRenewals(prev.payroll) : '—', ''],
      ['Jumped for money', factJumped(r.payroll), prev ? factJumped(prev.payroll) : '—', r.payroll && prev?.payroll ? better(prev.payroll.jumped.length, r.payroll.jumped.length) : ''],
    ] as Array<[string, string, string, string]> : []),
    ['Gate', dollars(r.gate), prev ? dollars(prev.gate) : '—', prev ? better(r.gate, prev.gate) : ''],
    ['Profit', r.profit === null ? '—' : `${r.profit >= 0 ? '' : '−'}${dollars(Math.abs(r.profit))}`, prev && prev.profit !== null ? `${prev.profit >= 0 ? '' : '−'}${dollars(Math.abs(prev.profit))}` : '—', prev ? better(r.profit, prev.profit) : ''],
    ['Prestige', r.prestige === null ? '—' : String(Math.round(r.prestige)), prev && prev.prestige !== null ? String(Math.round(prev.prestige)) : '—', prev ? better(r.prestige, prev.prestige) : ''],
    ['Cash at the end', dollars(r.cashEnd), prev ? dollars(prev.cashEnd) : '—', prev ? better(r.cashEnd, prev.cashEnd) : ''],
  ];
  const next = yearEnd(g.world.week) + 1;
  return h('section', { class: 'panel desk year-review', id: 'year-review', 'aria-labelledby': 'desk-title' },
    h('p', { class: 'label' }, `${g.world.promotion?.name ?? ''} · the year's end`),
    h('h2', { id: 'desk-title', tabindex: -1 }, `${yearName(r.year)} in review`),
    h('p', { class: 'lead' }, prev ? `Against ${yearName(prev.year)}: the better side of each line is marked.` : 'Your first year. Next December, each line is set against this one.'),
    h('div', { class: 'scroll' }, h('table', { class: 'review-table', id: 'review-table' },
      h('tr', {}, h('th', {}, ''), h('th', {}, yearName(r.year)), h('th', {}, prev ? yearName(prev.year) : 'The year before')),
      rows.map(([k, a, b, cls]) => h('tr', {}, h('th', { scope: 'row' }, k), h('td', { class: cls }, a), h('td', { class: 'note' }, b))))),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'review-continue', onclick: () => { g.lastReviewedYear = r.year; introDismissed = true; focusDesk = true; save(); render(); } }, `Continue to ${yearName(calendarWeek(next).year)}`),
      h('button', { id: 'review-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this run')));
}

// ---- side files ---------------------------------------------------------------------




/**
 * A feud's December prospects (D114, I111). Eligibility is the engine's rule: a running feud with at least
 * BLOWOFF_MIN_WEEKS completed weeks. Past MAX_RUN a feud goes stale (its heat stops building), but it can still be
 * blown off while it runs.
 */
function feudOutlook(weeks: number): { now: boolean; december: boolean; stale: boolean; atTentpole: number } {
  const week = game!.world.week + 1;
  const toGo = calendarWeek(week).weekOfYear <= calendarWeek(classicWeek()).weekOfYear ? weeksToTentpole(week) : 0;
  const atTentpole = weeks + toGo;
  return { now: weeks >= C.BLOWOFF_MIN_WEEKS, december: atTentpole >= C.BLOWOFF_MIN_WEEKS, stale: atTentpole > C.MAX_RUN, atTentpole };
}

/** The next week (from `week` on) with a big show, for "when can it be blown off". */
function nextBigShow(week: number): number {
  for (let k = 0; k < 6; k++) if (calendarWeek(week + k).isBigShowWeek) return week + k;
  return week;
}

/**
 * The roster at this week's decision stage, shared by the Roster and Feuds files (I116): the office's roster for this week
 * (after departures and the recoveries decided before it), less this week's release and plus this week's hire; or the
 * booker's roster once his cards are offered. `available` is who can work this week.
 */
function deskRoster(): { entries: OwnerRosterEntry[]; available: Set<string> } | null {
  const week = game!.world.week + 1;
  const ov = lastOwnerView && lastOwnerView.calendar.week === week ? lastOwnerView : null;
  if (!ov) return null;
  const o = game!.answers.owner;
  const hired = o?.hire ? ov.pool.find((x) => x.id === o.hire) : undefined;
  const entries = [...ov.roster.filter((r) => r.id !== o?.release && (r.status === 'active' || r.status === 'suspended')), ...(hired ? [{ ...hired, status: 'active' as const }] : [])];
  const bv = lastBookerView && lastBookerView.week === week ? lastBookerView.view : null;
  const available = new Set(bv ? bv.roster.map((r) => r.id) : entries.filter((r) => r.status === 'active').map((r) => r.id));
  return { entries, available };
}

/** A column of a sim table (D125 E4): its header, how to sort by it, and its cell. */
interface SimCol<T> { key: string; label: Child; /** The column's name, for a header that's an icon on a phone (D159). */ name?: string; title?: string; cls?: string; sort?: (x: T, y: T) => number; cell: (r: T) => Child }
/** A filter chip; chips in one group widen each other (Face or Heel), groups narrow (and on the card). */
interface SimFilter<T> { key: string; label: string; group?: string; test: (r: T) => boolean }
/** Each list's sort, direction, filters and search, remembered for the session and, where the browser allows, across visits. */
const listState = new Map<string, { sort: string; dir: 1 | -1; on: string[]; q: string }>();
function listStateOf(id: string, sort: string, dir: 1 | -1, on: readonly string[] = []) {
  if (!listState.has(id)) {
    let kept: { sort: string; dir: 1 | -1; on: string[]; q: string } | null = null;
    try { kept = JSON.parse(localStorage.getItem(`payoff-list-${id}`) ?? 'null'); } catch { /* not kept */ }
    listState.set(id, kept && typeof kept.sort === 'string' && (kept.dir === 1 || kept.dir === -1) && Array.isArray(kept.on) ? { ...kept, q: '' } : { sort, dir, on: [...on], q: '' });
  }
  return listState.get(id)!;
}
function keepListState(id: string): void { try { const st = listState.get(id); if (st) localStorage.setItem(`payoff-list-${id}`, JSON.stringify({ ...st, q: '' })); } catch { /* not kept */ } }
/**
 * A sortable, filterable table (D125 E4), shared by the boards: click a header to sort (again to reverse), filter chips,
 * an optional search box, and a count ("7 of 10"). Re-renders its own body in place, so the search box keeps its caret.
 */
function simTable<T>(id: string, rows: readonly T[], cols: ReadonlyArray<SimCol<T>>, opts: { filters?: ReadonlyArray<SimFilter<T>>; search?: (r: T) => string; sort: string; dir?: 1 | -1; empty: string; caption: string; /** Rows shown before Show more (search and filters cover them all). */ page?: number; /** Filters on when the list is first opened. */ defaultOn?: string[] }): HTMLElement {
  const st = listStateOf(id, opts.sort, opts.dir ?? -1, opts.defaultOn);
  let limit = opts.page ?? Infinity;
  const body = h('div', { id: `${id}-body` });
  const count = h('span', { class: 'note num', id: `${id}-count`, 'aria-live': 'polite', tabindex: -1 });
  const more = h('div', { class: 'sim-more' });
  const draw = () => {
    const on = (opts.filters ?? []).filter((f) => st.on.includes(f.key));
    const groups = new Map<string, Array<SimFilter<T>>>();
    for (const f of on) groups.set(f.group ?? f.key, [...(groups.get(f.group ?? f.key) ?? []), f]);
    const q = st.q.trim().toLowerCase();
    const col = cols.find((c) => c.key === st.sort && c.sort) ?? cols.find((c) => c.sort);
    const shown = rows.filter((r) => [...groups.values()].every((g) => g.some((f) => f.test(r))) && (!q || !opts.search || opts.search(r).toLowerCase().includes(q)));
    if (col?.sort) shown.sort((x, y) => st.dir * col.sort!(x, y));
    count.textContent = shown.length > limit ? `${limit} of ${shown.length} shown · ${rows.length} in all` : `${shown.length} of ${rows.length}`;
    const total = shown.length;
    shown.splice(limit);
    more.replaceChildren(total > shown.length ? h('button', { class: 'ghost', id: `${id}-more`, onclick: () => { limit += opts.page ?? total; draw(); document.getElementById(`${id}-more`)?.focus(); } }, `Show ${Math.min(opts.page ?? total, total - shown.length)} more`) : '');
    body.replaceChildren(shown.length ? h('div', { class: 'scroll' }, h('table', { class: 'sim-table' },
      h('caption', { class: 'visually-hidden' }, opts.caption),
      h('thead', {}, h('tr', {}, cols.map((c) => h('th', { class: c.cls ?? '', scope: 'col', 'aria-sort': c.sort && c.key === col?.key ? (st.dir === 1 ? 'ascending' : 'descending') : undefined, title: c.title },
        c.sort ? h('button', { class: 'th-sort', id: `${id}-sort-${c.key}`, 'aria-label': c.name ? `Sort by ${c.name}` : undefined, onclick: () => { if (st.sort === c.key) st.dir = st.dir === 1 ? -1 : 1; else { st.sort = c.key; st.dir = -1; } keepListState(id); draw(); } }, c.label, c.key === col?.key ? (st.dir === 1 ? ' ▲' : ' ▼') : '') : c.label)))),
      h('tbody', {}, shown.map((r) => h('tr', {}, cols.map((c) => h('td', { class: c.cls ?? '' }, c.cell(r)))))))) : h('p', { class: 'note' }, opts.empty));
  };
  draw();
  return h('div', { class: 'sim-list', id },
    h('div', { class: 'row sim-tools' },
      opts.search ? h('input', { type: 'search', id: `${id}-search`, placeholder: 'Search', 'aria-label': 'Search', value: st.q, autocomplete: 'off', oninput: (e: Event) => { st.q = (e.target as HTMLInputElement).value; draw(); } }) : null,
      (opts.filters ?? []).map((f) => h('button', { class: 'chip', id: `${id}-chip-${f.key}`, 'aria-pressed': String(st.on.includes(f.key)), onclick: (e: Event) => {
        st.on = st.on.includes(f.key) ? st.on.filter((k) => k !== f.key) : [...st.on, f.key];
        (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(st.on.includes(f.key)));
        keepListState(id); draw();
      } }, f.label)),
      count),
    body, more);
}

/** Where a wrestler pair is booked this week, on the cards as they stand ("Loop main", "Sat semi"). */
function weekCardsNow(): WeekCards | null {
  const g = game!;
  if (g.answers.cards) return g.answers.cards;
  if (g.draft?.key === 'cards') return g.draft.value as WeekCards;
  return step?.kind === 'decision' && step.decision.kind === 'cards' ? step.decision.proposal : null;
}
const SLOT_SHORT: Record<string, string> = { main: 'main', semi: 'semi', third: '3rd', fourth: '4th', fifth: '5th', opener: 'opener' };
function slotsThisWeek(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const cards = weekCardsNow();
  for (const cd of [cards?.loop, cards?.big]) {
    if (!cd) continue;
    cd.matches.forEach((m, i) => {
      const where = `${cd.kind === 'loop' ? 'Loop' : 'Sat'} ${SLOT_SHORT[positionLabel(i, cd.matches.length)] ?? ''}`.trim();
      for (const w of m.wrestlers) out.set(w, [...(out.get(w) ?? []), where]);
      const k = pairKeyOf(m.wrestlers[0], m.wrestlers[1]);
      out.set(k, [...(out.get(k) ?? []), where]);
    });
  }
  return out;
}

/** A running feud as the boards show it (D125 E3): heat and its change, weeks built, status, freshness, last result, this week's slot. */
interface FeudRow {
  a: string; b: string; key: string; weeks: number; heat: number | null; prev: number | null; status: 'hold' | 'now' | 'december' | 'late'; statusText: string; fresh: ReturnType<typeof freshness>;
  /** The last time they met: the week, the bout's ID (for its record, D181) and the result in words. */
  last: { stars: number | null; text: string; short: string; week: number; id?: string } | null; slot: string | null;
  /** The premise it's sold on (D178), as a line: its title and how the weeks have gone. */ premise: string | null;
  /** Its weeks to the Classic as the booker projects them, and its timing in one vocabulary (D181). */
  path: HeatPathWeek[]; timing: FeudTiming;
}
/**
 * A feud's timing (D181), worked out once for every place that says it. **Eligible for a payoff**: old enough
 * (BLOWOFF_MIN_WEEKS completed weeks). **Next payoff date**: the next big show it can end at, booked every week from now.
 * December's two facts apart: **eligible by December** (old enough by the Classic) and **stale by December** (past
 * MAX_RUN by then). From the booker's projected path where there is one, so the board and the detail can't disagree.
 */
interface FeudTiming { eligible: boolean; next: number | null; december: boolean; staleDecember: boolean }
function feudTiming(weeks: number, path: readonly HeatPathWeek[], end: number): FeudTiming {
  const now = game!.world.week + 1, o = feudOutlook(weeks);
  let next = path.find((p) => p.canEnd)?.week ?? null;
  if (next === null && !path.length) for (let wk = now; wk < now + 26; wk++) if (calendarWeek(wk).isBigShowWeek && weeks + (wk - now) >= C.BLOWOFF_MIN_WEEKS) { next = wk; break; }
  const atEnd = path.find((p) => p.week === end);
  return { eligible: o.now, next, december: atEnd ? atEnd.canEnd : o.december, staleDecember: atEnd ? atEnd.canEnd && atEnd.stale : o.december && o.stale };
}
/** A payoff date as the desk says it: the big show's Saturday, "Oct. 25", "this Saturday, Oct. 25" in its own week. */
const payoffDate = (wk: number) => `${wk === game!.world.week + 1 ? 'this Saturday, ' : ''}${dateShort(nightDate(wk, 'Sat'))}`;
function feudRows(): { rows: FeudRow[]; heatWeek: number | null; ended: WeekReport['feudsEnded'] } {
  const w = game!.world;
  const week = w.week + 1;
  const desk = deskRoster();
  const onRoster = desk ? new Set(desk.entries.map((r) => r.id)) : new Set(w.promotion?.roster ?? []);
  const out = (id: string) => desk !== null && !desk.available.has(id);
  const pv = plannerView();
  const bv = pv ? { week: pv.calendar.week, view: pv } : null;
  const prevHeat = game!.reports.at(-1)?.forecast?.heat;
  const slots = slotsThisWeek();
  // A short run (the First Champion, Channel 6) lays its feuds out to its own last week, not to a Classic it never reaches.
  const end = noClassic() ? Math.min(classicWeek(), horizon()) : classicWeek();
  const rows = w.relationships.filter((r) => r.program !== null && onRoster.has(r.a) && onRoster.has(r.b)).map((r): FeudRow => {
    const weeks = r.program!.weeks, key = pairKeyOf(r.a, r.b);
    const path = feudPath(r, week, end, pv), timing = feudTiming(weeks, path, end);
    const away = [r.a, r.b].filter(out);
    const need = C.BLOWOFF_MIN_WEEKS - weeks;
    const built = `${weeks} completed week${weeks === 1 ? '' : 's'}`;
    const status: FeudRow['status'] = away.length ? 'hold' : timing.eligible ? 'now' : timing.december ? 'december' : 'late';
    const date = timing.next !== null ? ` · next payoff date ${payoffDate(timing.next)}` : '';
    const statusText = away.length
      ? `On hold: ${away.map(nameOf).join(' and ')} can't work this week (${desk!.entries.find((x) => x.id === away[0])?.status ?? 'unavailable'})`
      : timing.eligible ? `Eligible for a payoff · ${built}${date}`
      : timing.december ? `Eligible by December · needs ${need} more week${need === 1 ? '' : 's'}${date}`
      : `Not eligible by December · needs ${C.BLOWOFF_MIN_WEEKS} completed weeks by then`;
    let last: FeudRow['last'] = null;
    const na = nameOf(r.a), nb = nameOf(r.b);
    outer: for (const rep of [...game!.reports].reverse()) for (const n of [...rep.nights].reverse()) for (const m of n.matches) if ((m.a === na && m.b === nb) || (m.a === nb && m.b === na)) {
      last = { stars: m.critic, text: `${m.winner ?? 'nobody'} won, ${FINISH_WORDS[m.finish] ?? m.finish} (${weekLabel(rep.week, false)})`, short: `${m.winner ?? 'no winner'}, ${FINISH_WORDS[m.finish] ?? m.finish}`, week: rep.week, ...(m.id ? { id: m.id } : {}) };
      break outer;
    }
    const pm = r.program!.premise;
    const premise = pm ? `${PREMISE_TITLE[pm.kind]} · ${pm.routes} week${pm.routes === 1 ? '' : 's'} on its route${pm.stalls ? ` · stalled ${pm.stalls}` : ''}` : null;
    return { a: r.a, b: r.b, key, weeks, heat: bv?.view.pairs.get(key)?.estHeat ?? null, prev: prevHeat?.[key] ?? null, status, statusText, fresh: freshness(weeks, C), last, slot: slots.get(key)?.join(', ') ?? null, premise, path, timing };
  });
  rows.sort((x, y) => (y.heat ?? 0) - (x.heat ?? 0) || y.weeks - x.weeks);
  return { rows, heatWeek: bv ? calendarWeek(bv.week).weekOfYear : null, ended: game!.reports.at(-1)?.feudsEnded ?? [] };
}
const STATUS_CHIP: Record<FeudRow['status'], [string, string]> = { now: ['Eligible for a payoff', 'ready'], december: ['Eligible by December', 'fresh-ok'], late: ['Not eligible by December', 'stale'], hold: ['On hold', 'peaking'] };
/** December's second fact (D181), apart from eligibility: fresh or stale at the Classic, for a feud eligible by then. */
const decemberWords = (r: FeudRow) => (!r.timing.december ? null : r.timing.staleDecember ? ['Stale by December', 'stale'] as const : ['Fresh in December', 'ready'] as const);
/** A heat bar: estimated heat 1–3 across the bar, with last week's change. */
function heatBar(r: FeudRow): HTMLElement {
  const pct = r.heat === null ? 0 : Math.round(100 * Math.max(0, Math.min(1, (r.heat - 1) / 2)));
  const d = r.heat !== null && r.prev !== null ? r.heat - r.prev : null;
  return h('span', { class: 'bar-cell' }, h('span', { class: 'bar heat', 'aria-hidden': 'true' }, h('span', { style: `width: ${pct}%` })),
    h('span', { class: 'num' }, r.heat === null ? '—' : blind() ? feudGrade(r.heat) : r.heat.toFixed(2)),
    d === null ? null : blind() ? h('span', { class: d > 0.005 ? 'good' : d < -0.005 ? 'bad' : 'note' }, d > 0.005 ? ' ▲' : d < -0.005 ? ' ▼' : ' –') : h('span', { class: `num ${d > 0.005 ? 'good' : d < -0.005 ? 'bad' : 'note'}`, title: 'Change since last week (the booker\'s estimate)' }, d > 0.005 ? ` ▲${d.toFixed(2)}` : d < -0.005 ? ` ▼${Math.abs(d).toFixed(2)}` : ' –'));
}
/** A weeks-built bar, marked where a feud can end (BLOWOFF_MIN_WEEKS) and where it goes stale (MAX_RUN). */
function builtBar(weeks: number): HTMLElement {
  const span = C.MAX_RUN + 4, at = (x: number) => `${Math.round((100 * Math.min(x, span)) / span)}%`;
  return h('span', { class: 'bar-cell' }, h('span', { class: 'bar built', 'aria-hidden': 'true' }, h('span', { style: `width: ${at(weeks)}` }), h('i', { class: 'mark', style: `left: ${at(C.BLOWOFF_MIN_WEEKS)}`, title: 'Eligible for a payoff from here' }), h('i', { class: 'mark stale', style: `left: ${at(C.MAX_RUN)}`, title: 'Goes stale past here' })),
    h('span', { class: 'num' }, `${weeks} wk`));
}

function feudsBoard(): HTMLElement {
  const { rows, ended } = feudRows();
  return h('div', { class: 'stack' },
    h('h2', { id: 'feuds-board-title' }, 'All feuds'),
    ended.length ? h('p', { class: 'note' }, `Ended last week: ${ended.map((e) => `${e.a} vs ${e.b} (${e.how === 'blowoff' ? 'blown off' : 'stopped working together'})`).join('; ')}.`) : null,
    simTable<FeudRow>('feuds-board', rows, [
      { key: 'feud', label: 'Feud', sort: (x, y) => (nameOf(y.a) < nameOf(x.a) ? 1 : -1), cell: (r) => h('span', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, pairFaces(r.a, r.b, 24), h('span', { class: 'cell-stack' }, h('span', {}, who(r.a), h('span', { class: 'note' }, ' vs '), who(r.b)), r.premise ? h('span', { class: 'note feud-premise', title: 'The premise this feud is sold on' }, r.premise) : null)) },
      { key: 'heat', label: 'Heat', title: 'The booker\'s estimate, and its change since last week', sort: (x, y) => (x.heat ?? 0) - (y.heat ?? 0), cell: heatBar },
      { key: 'weeks', label: 'Built', title: 'Completed weeks; marks where it\'s eligible for a payoff and where it goes stale', sort: (x, y) => x.weeks - y.weeks, cell: (r) => builtBar(r.weeks) },
      { key: 'status', label: 'Status', sort: (x, y) => ['hold', 'late', 'december', 'now'].indexOf(x.status) - ['hold', 'late', 'december', 'now'].indexOf(y.status) || (y.timing.next ?? 999) - (x.timing.next ?? 999),
        cell: (r) => h('span', { class: 'cell-stack' }, h('span', { class: `fresh ${STATUS_CHIP[r.status][1]}`, title: r.statusText }, STATUS_CHIP[r.status][0]),
          r.status !== 'hold' && r.timing.next !== null ? h('span', { class: 'note num feud-next' }, `Next payoff date · ${payoffDate(r.timing.next)}`) : null) },
      ...(noClassic() ? [] : [{ key: 'december', label: 'December', title: 'Fresh or stale at the Classic, for a feud eligible by then', cell: (r: FeudRow) => ((d) => (d ? h('span', { class: `fresh ${d[1]}` }, d[0]) : h('span', { class: 'note' }, '—')))(decemberWords(r)) }]),
      { key: 'last', label: 'Last result', sort: (x, y) => (x.last?.stars ?? -1) - (y.last?.stars ?? -1), cell: (r) => (r.last ? h('span', { class: 'cell-stack', title: r.last.text }, h('span', { class: 'stars' }, starText(r.last.stars)), h('span', { class: 'note' }, r.last.short)) : h('span', { class: 'note' }, '—')) },
      { key: 'slot', label: 'This week', cell: (r) => (r.slot ? h('span', {}, r.slot) : h('span', { class: 'note' }, 'not booked')) },
    ], {
      sort: 'heat', caption: 'Running feuds', empty: 'No feuds match.',
      search: (r) => `${nameOf(r.a)} ${nameOf(r.b)}`,
      filters: [
        { key: 'now', label: 'Eligible for a payoff', group: 'status', test: (r) => r.status === 'now' },
        { key: 'december', label: 'Eligible by December', group: 'status', test: (r) => r.status === 'december' || r.status === 'now' },
        { key: 'stale', label: 'Going stale', test: (r) => r.fresh === 'stale' || r.fresh === 'peaking' },
        { key: 'booked', label: 'On the card', test: (r) => r.slot !== null },
      ],
    }),
    h('p', { class: 'note' }, `Heat is the booker's estimate; its change is since last week's cards. A feud is eligible for a payoff after ${C.BLOWOFF_MIN_WEEKS} completed weeks; its next payoff date is the next big show it can end at, booked every week. It goes stale past ${C.MAX_RUN} weeks.`));
}

/** The sidebar's Feuds file (D125 E3): a compact list with the same chips and bars, sorted by heat, and the board. */
/** The booker's read for planning (D130): this week's cards view when there is one, else rebuilt from the world. */
function plannerView(): BookerView | null {
  if (step?.kind === 'decision' && step.decision.kind === 'cards') return step.decision.view;
  return game ? bookerViewOf(game.world, C) : null;
}
function feudsFile(): HTMLElement {
  const { rows, heatWeek, ended } = feudRows();
  // A short run (the First Champion, Channel 6) lays its feuds out to its own last week, not to a Classic it never reaches.
  const g = game!, now = g.world.week + 1, end = noClassic() ? Math.min(classicWeek(), horizon()) : classicWeek();
  const endedList = ended.length ? h('div', { class: 'item' }, h('b', {}, 'Ended last week'), ended.map((e) => h('p', { class: 'note' }, `${e.a} vs ${e.b}: ${e.how === 'blowoff' ? 'blown off' : 'over, because they stopped working together'}`))) : null;
  // The Feuds board sits below this list in the Feuds view (D134 M1), so there is nothing to open.
  const open = null;
  if (!rows.length) return h('div', { class: 'list' }, endedList, h('p', { class: 'note' }, 'No feuds are running. The booker starts them on the cards; a blowoff needs one that has run four weeks.'));
  const pv = plannerView();
  const plans = rows.map((r) => ({ r, path: r.path }));
  const classicOf = (x: { path: readonly HeatPathWeek[] }) => x.path.find((p) => p.week === end);
  const heatText = (v: number) => (blind() ? feudGrade(v) : v.toFixed(2));
  const names = (x: { r: FeudRow }) => `${nameOf(x.r.a)} vs ${nameOf(x.r.b)}`;
  // Ranked by the heat each will carry into the Classic; on Hard, by the heat letter he can see now, then by name (Codex P2).
  const rank = (x: (typeof plans)[number]) => (blind() ? GRADE_ORDER.indexOf(feudGrade(x.r.heat ?? 1)) : classicOf(x)?.heatIn ?? 0);
  const byRank = (x: (typeof plans)[number], y: (typeof plans)[number]) => rank(y) - rank(x) || (names(x) < names(y) ? -1 : 1);
  const eligible = plans.filter((x) => classicOf(x)?.canEnd && x.r.status !== 'hold').sort(byRank);
  const fresh = eligible.filter((x) => !classicOf(x)!.stale), stale = eligible.filter((x) => classicOf(x)!.stale);
  // The Classic's two featured bouts can each pay off a feud: the booker saves (or ends tonight) the strongest two.
  const saved = new Set((now === end ? eligible : fresh).slice(0, 2).map((x) => x.r.key));
  const list = (xs: typeof plans, withHeat: boolean) => xs.map((x, k) => [k ? ', ' : '', h('span', { class: 'cand' }, names(x)), withHeat && !blind() ? h('span', { class: 'note num' }, ` (heat ${heatText(classicOf(x)!.heatIn)} going in)`) : null]);
  const tonight = now === end;
  // Three different questions (D131 J3): the hottest feud (the crowd's investment), the best match on paper (the booker's
  // star forecast for a main event at the next big show) and who can end there.
  const nextBig = (() => { let wk = now; while (wk <= end && !calendarWeek(wk).isBigShowWeek) wk++; return wk <= end ? wk : null; })();
  const bigKind: Card['kind'] = nextBig === end ? 'tentpole' : 'big';
  const paper = new Map(plans.map((x) => [x.r.key, pv ? ((f0) => (f0 ? forecastBout({ view: pv } as CardsDecision, bigKind, [x.r.a, x.r.b], 0, 6, f0.recommended)?.stars.mid ?? null : null))(forecastBout({ view: pv } as CardsDecision, bigKind, [x.r.a, x.r.b], 0, 6, 20)) : null] as const));
  const live = plans.filter((x) => x.r.status !== 'hold');
  const hottest = live.reduce<(typeof plans)[number] | null>((b, x) => (x.r.heat !== null && (!b || (x.r.heat ?? 0) > (b.r.heat ?? 0)) ? x : b), null);
  const bestPaper = blind() ? null : live.reduce<(typeof plans)[number] | null>((b, x) => ((paper.get(x.r.key) ?? -1) > (b ? paper.get(b.r.key) ?? -1 : -1) ? x : b), null);
  const tags = (x: (typeof plans)[number]) => [
    hottest === x ? h('span', { class: 'badge tag-hot', title: 'The feud the crowd is most invested in: it sells tickets, and a blowoff pays it off' }, 'Hottest feud') : null,
    bestPaper === x ? h('span', { class: 'badge tag-paper', title: 'The booker\'s best star forecast for a main event at the next big show: what wins a rating' }, 'Best match on paper') : null,
    x.r.timing.eligible && x.r.status !== 'hold' ? h('span', { class: 'badge ok tag-ends', title: `Old enough for a blowoff: ${C.BLOWOFF_MIN_WEEKS} completed weeks` }, 'Eligible for a payoff') : null,
  ].filter(Boolean);
  const questions = hottest || bestPaper ? h('p', { class: 'note three-questions', id: 'three-questions' },
    hottest ? [h('b', {}, 'Hottest feud'), ` sells the house (${names(hottest)}). `] : null,
    bestPaper ? [h('b', {}, 'Best match on paper'), ` wins ratings (${names(bestPaper)}). `] : null,
    h('b', {}, 'Eligible for a payoff'), ` means old enough (${C.BLOWOFF_MIN_WEEKS} completed weeks); its `, h('b', {}, 'next payoff date'), ' is the next big show it can end at.') : null;
  return h('div', { class: 'list feud-list' },
    headlinerPanel(),
    !decemberOpen() ? null : h('div', { class: 'classic-strip', id: 'classic-strip' }, h('b', {}, `${classic()} · week ${wkNo(end)}${tonight ? ' · this Saturday' : ''}`),
      eligible.length ? [
        h('p', { id: 'classic-eligible' }, tonight ? 'Eligible for a payoff tonight: ' : 'Eligible by December and fresh in December: ', list(tonight ? eligible : fresh, true), tonight || fresh.length ? '.' : 'none: every eligible feud is stale by then.'),
        saved.size ? h('p', { id: 'classic-recommended' }, h('b', {}, tonight ? 'The booker would end tonight: ' : 'The booker would save: '), list(eligible.filter((x) => saved.has(x.r.key)), false), '.') : null,
        stale.length ? h('p', { class: 'warn-line', id: 'classic-stale' }, `${tonight ? 'Stale, its heat draining' : 'Stale by December'}: `, stale.length > 3 && !tonight ? `${stale.length === eligible.length ? 'every running feud' : `${stale.length} feuds`}` : list(stale, false), tonight ? '. Tonight is its last chance to pay off.' : '. End them sooner, at a big show while they\'re fresh, or start new feuds for December.') : null,
      ] : h('p', { class: 'note' }, `No running feud is eligible by December yet. A feud needs ${C.BLOWOFF_MIN_WEEKS} completed weeks by then.`)),
    questions, open, endedList,
    plans.map((x) => {
      const { r, path } = x;
      const line = feudPlan(r, path, end, saved.has(r.key));
      return h('div', { class: 'item feud-plan', id: `feud-item-${pairKey(r.a, r.b)}`, tabindex: -1 },
        shortlistBack === `cand-${r.a}-${r.b}` || shortlistBack === `cand-${r.b}-${r.a}` ? shortlistBackLink() : null,
        h('div', { class: 'fp-head' }, pairFaces(r.a, r.b, 22), h('b', {}, `${nameOf(r.a)} vs ${nameOf(r.b)}`), h('button', { class: 'link pin', id: `pin-${r.a}-${r.b}`, onclick: () => { planForm = null; dialogFor = { kind: 'plan', who: [r.a, r.b] }; dialogFocus = 'plan-pin'; render(); } }, ic('flag', 12), 'Plan')),
        tags(x).length ? h('div', { class: 'row fp-tags' }, tags(x)) : null,
        h('p', { class: 'fp-meta num' },
          r.heat !== null ? [`heat ${heatText(r.heat)}`, r.prev !== null && r.heat - r.prev > 0.005 ? h('span', { class: 'good' }, ' ▲') : r.prev !== null && r.heat - r.prev < -0.005 ? h('span', { class: 'bad' }, ' ▼') : null, ' · '] : null,
          `${r.weeks} wk built · `, r.status !== 'hold' && r.timing.next !== null ? h('span', { class: 'fp-next' }, `Next payoff date · ${payoffDate(r.timing.next)} · `) : null, r.slot ? h('span', { class: 'good' }, `on this week's card: ${r.slot}`) : h('span', { class: officeOrCards() === 'cards' ? 'bad' : 'note' }, 'not booked yet')),
        premiseStrip(r.a, r.b, r.weeks),
        path.length ? feudTimeline(path, now, end) : null,
        h('p', { class: `fp-plan ${line.cls}` }, h('b', {}, 'Booker: '), line.text),
        r.last ? h('p', { class: 'note' }, `Last time: ${r.last.text}`, r.last.id ? [' ', boutLink(r.last.week, r.last.id, `feud-last-${r.key}`)] : null) : null);
    }),
    h('p', { class: 'note', id: 'feuds-basis' }, `Heat is the booker's estimate for week ${heatWeek ?? '—'}${officeOrCards() === 'cards' ? '' : ', provisional until the Office is settled'}.${blind() ? '' : ' The timeline assumes the feud is booked every loop night.'} A feud is eligible for a payoff at a big show after ${C.BLOWOFF_MIN_WEEKS} completed weeks, goes stale past ${C.MAX_RUN}, and ends in any week it isn't booked.`));
}

/** Where the week stands: the Office step, the Cards step, or neither. */
const officeOrCards = () => (step?.kind === 'decision' ? step.decision.kind : null);

/** A feud's projected path from this week to the Lamplight Classic (D130), from the booker's current view. */
function feudPath(r: { a: string; b: string }, now: number, end: number, view: BookerView | null): HeatPathWeek[] {
  if (!view) return [];
  const f = boutForecast(view, { kind: 'loop', wrestlers: [r.a, r.b], label: positionLabel(4, 6), minutes: 15, matchCount: 6 }, C);
  const path = heatPath(view, r.a, r.b, view.calendar.week, end, f?.stars.mid ?? 2.25, C, (wk) => weekNights(calendarWeek(wk)).filter((n) => n.card === 'loop').length);
  return path.filter((p) => p.week >= now);
}

/** The booker's plan for a feud, in one line (D130; Codex I138: the Classic week, the two featured bouts, heat going in). */
function feudPlan(r: FeudRow, path: readonly HeatPathWeek[], end: number, saved: boolean): { text: string; cls: string } {
  if (r.status === 'hold') return { text: `${r.statusText}. It can't build until both can work.`, cls: 'warn' };
  const warn = officeOrCards() === 'cards' && !r.slot ? 'It isn\'t on this week\'s cards, so it will end unless you book it. ' : '';
  const wk = (w: number) => calendarWeek(w).weekOfYear;
  const show = (w: number) => (w === end ? classicShort() : `the week-${wk(w)} big show`);
  const at = (p: HeatPathWeek) => (blind() ? '' : ` (heat about ${p.heatIn.toFixed(2)} going in)`);
  const ends = path.filter((p) => p.canEnd), first = ends[0];
  const atClassic = path.find((p) => p.week === end);
  const staleFrom = path.find((p) => p.stale)?.week;
  const earlier = ends.filter((p) => !p.stale && p.week !== end);
  const best = earlier.reduce<HeatPathWeek | null>((b, p) => (!b || p.heatIn > b.heatIn ? p : b), null);
  const ready = r.weeks >= C.BLOWOFF_MIN_WEEKS;
  const from = first && !ready && first.week !== end ? `Next payoff date: ${payoffDate(first.week)}, ${show(first.week)}. ` : '';
  let text: string;
  if (!path.length) text = 'No read yet: the booker projects feuds once he has a read on both wrestlers.';
  else if (path[0]!.week === end) text = !first ? `Not eligible for a payoff tonight: it needs ${C.BLOWOFF_MIN_WEEKS} completed weeks.`
    : `Eligible for a payoff tonight at ${classicShort()}${path[0]!.stale ? ', and should: it\'s stale and its heat is draining' : ''}.${saved ? ' The booker would end it tonight.' : ' The booker would give the featured bouts to hotter feuds.'}`;
  else if (!first) text = `Not eligible by December (${r.weeks} wk built): use it to build heat for next year, or let it go.`;
  else if (path[0]!.stale) text = `Past its peak at ${r.weeks} weeks: its heat is draining. End it at ${show(first.week)}.`;
  else if (atClassic?.canEnd && !atClassic.stale && saved) text = `${from}Save it for ${classicShort()}: it's eligible there and fresh in December${at(atClassic)}.`;
  else if (best) text = `${from}Blow it off at ${show(best.week)}${at(best)}${staleFrom ? `, before it goes stale in week ${wk(staleFrom)}` : atClassic?.canEnd && !atClassic.stale ? `: ${classicShort()}'s featured bouts go to hotter feuds` : ''}.`;
  else if (atClassic?.canEnd && !atClassic.stale) text = `${from}It's eligible at ${classicShort()} too, lower on the card${at(atClassic)}.`;
  else text = `It goes stale${staleFrom ? ` from week ${wk(staleFrom)}` : ''}: end it at ${show(first.week)}.`;
  return { text: warn + text, cls: warn ? 'bad' : '' };
}

/**
 * A premise feud on the Feuds tab (D178): the premise beside the heat, its route as the plan, and its weeks so far, each
 * marked on its route, stalled (on the week it happened) or neither.
 */
function premiseStrip(a: string, b: string, weeks: number): HTMLElement | null {
  const g = game!, k = pairKeyOf(a, b);
  const pm = premiseOf(g.world.relationships.find((x) => x.key === k));
  if (!pm) return null;
  const since = g.world.week - weeks;
  const past = g.reports.filter((r) => r.week > since).flatMap((r) => (r.premises ?? []).filter((x) => pairKeyOf(...x.ids) === k).map((x) => ({ week: r.week, verdict: x.verdict })));
  const guide = premiseGuide(pm, a, b, nameOf);
  const MARK = { route: '✓', stall: '✗', neither: '·' } as const, WORD = { route: 'on its route', stall: 'stalled', neither: 'neither' } as const;
  return h('div', { class: 'fp-premise', id: `fp-premise-${a}-${b}` },
    h('p', {}, h('b', {}, `Sold as ${PREMISE_TITLE[pm.kind]}`), h('span', { class: 'note' }, ` · ${FIT_WORD[pm.fit].toLowerCase()} · ${pm.routes} week${pm.routes === 1 ? '' : 's'} on its route${pm.stalls ? `, stalled ${pm.stalls}` : ''}`)),
    h('p', { class: 'note' }, h('b', {}, 'The plan: '), guide.route, ' ', h('b', {}, 'The payoff: '), guide.payoff),
    past.length ? h('ol', { class: 'plain premise-weeks', 'aria-label': 'Its weeks so far' }, past.map((x) => h('li', { class: `premise-mark ${x.verdict}`, id: `fp-premise-${a}-${b}-${x.week}`, title: `Week ${wkNo(x.week)}: ${WORD[x.verdict]}` },
      h('span', { class: 'num' }, String(calendarWeek(x.week).weekOfYear)), ' ', MARK[x.verdict], x.verdict === 'stall' ? ' stalled' : ''))) : null);
}
/** A feud's weeks to the Lamplight Classic (D130): big shows marked, where it can end, where it's stale, and the heat going into each week. */
function feudTimeline(path: readonly HeatPathWeek[], now: number, end: number): HTMLElement {
  const top = Math.max(3, ...path.map((p) => p.heatIn));
  return h('div', { class: 'ftl', role: 'img', 'aria-label': `If booked every loop night: ${path.map((p) => `week ${wkNo(p.week)}${p.week === end ? `, ${classicShort()}` : p.big ? ', big show' : ''}${p.canEnd ? ', payoff date' : ''}${p.stale ? ', stale' : ''}${blind() ? '' : `, heat ${p.heatIn.toFixed(2)} going in`}`).join('; ')}`, style: `grid-template-columns: repeat(${path.length}, minmax(0, 1fr))` },
    path.map((p) => h('div', { class: `ftl-wk${p.big ? ' big' : ''}${p.week === end ? ' classic' : ''}${p.stale ? ' stale' : ''}${p.week === now ? ' now' : ''}`, title: `Week ${wkNo(p.week)}` },
      h('span', { class: 'ftl-bar' }, blind() ? null : h('i', { style: `height: ${Math.round(100 * Math.max(0.06, (p.heatIn - 1) / Math.max(0.5, top - 1)))}%` })),
      h('span', { class: 'ftl-mark' }, p.canEnd ? (p.week === end ? '★' : '◆') : ''),
      h('span', { class: 'ftl-num num' }, String(calendarWeek(p.week).weekOfYear)))));
}

/** A wrestler as the Roster board shows him (D125 E4). */
interface RosterRow { r: OwnerRosterEntry; name: string; feud: string | null; slot: string | null; pay: number | null; out: boolean }
function rosterRows(): RosterRow[] | null {
  const desk = deskRoster();
  if (!desk) return null;
  const w = game!.world, here = new Set(desk.entries.map((r) => r.id));
  const feudOf = new Map<string, string>();
  for (const r of w.relationships) if (r.program && here.has(r.a) && here.has(r.b)) { feudOf.set(r.a, `vs ${nameOf(r.b)} (${r.program.weeks} wk)`); feudOf.set(r.b, `vs ${nameOf(r.a)} (${r.program.weeks} wk)`); }
  const slots = slotsThisWeek();
  const pay = lastOwnerView?.history.at(-1)?.pay ?? {};
  return desk.entries.map((r) => ({ r, name: nameOf(r.id), feud: feudOf.get(r.id) ?? null, slot: slots.get(r.id)?.join(', ') ?? null, pay: pay[r.id] ?? null, out: !desk.available.has(r.id) }));
}
/** The Talent screen's open tab (D128 H2). */
let talentTab: 'roster' | 'free' | 'other' = 'roster';
/** The Office decision, while it's this week's step: signing and releasing happen only then. */
const officeStep = () => (step?.kind === 'decision' && step.decision.kind === 'owner' ? step.decision : null);
/** Turn a wrestler, or take the turn back, in the Office's draft (D128 H4). */
function talentTurn(id: string): void {
  const d = officeStep();
  if (!d) return;
  const o = draftFor<OwnerDraft>('owner', () => ownerInit(d.proposal));
  const turns = o.turns ?? [];
  if (o.release === id && !turns.includes(id)) return; // he's being released: no turn
  setDraft('owner', { ...o, turns: turns.includes(id) ? turns.filter((x) => x !== id) : [...turns, id] });
}
const otherSide = (a: string | undefined) => (a === 'face' ? 'heel' : 'face');
/** What the Office's draft does this week, in words: signing, release and turns. */
const talentMoves = (o: OwnerDraft) => [`sign ${o.hire ? nameOf(o.hire) : 'nobody'}`, `release ${o.release ? nameOf(o.release) : 'nobody'}`, ...(o.turns?.length ? [`turn ${o.turns.map((id) => nameOf(id)).join(', ')}`] : []), ...(o.raises?.length ? [`raise ${o.raises.map((id) => nameOf(id)).join(', ')}`] : []), ...(Object.keys(o.moves ?? {}).length ? [`switch ${Object.entries(o.moves!).map(([id, mv]) => `${nameOf(id)} to the ${moveName(mv)}`).join(', ')}`] : [])].join(' · ');
/** Raise him to his worth this week, or take it back, in the Office's draft (D163). */
function talentRaise(id: string): void {
  const d = officeStep();
  if (!d) return;
  const o = draftFor<OwnerDraft>('owner', () => ownerInit(d.proposal));
  const raises = o.raises ?? [];
  if (o.release === id && !raises.includes(id)) return; // he's being released: no raise
  const next = raises.includes(id) ? raises.filter((x) => x !== id) : [...raises, id].sort();
  setDraft('owner', { ...o, raises: next });
}
/** Switch his move to Stan's other suggestion, or take the switch back, in the Office's draft (D196). */
function talentMoveSwitch(id: string, to: string): void {
  const d = officeStep();
  if (!d) return;
  const o = draftFor<OwnerDraft>('owner', () => ownerInit(d.proposal));
  const moves = { ...(o.moves ?? {}) };
  if (moves[id] === to) delete moves[id]; else moves[id] = to;
  setDraft('owner', { ...o, moves });
}
/** Sign or release from the Talent screen, into the Office's draft (one of each a week, as the office allows). */
function talentPick(kind: 'hire' | 'release', id: string | null): void {
  const d = officeStep();
  if (!d) return;
  const o = draftFor<OwnerDraft>('owner', () => ownerInit(d.proposal));
  if (kind === 'release' && id && o.turns?.includes(id)) return; // he's being turned: no release
  setDraft('owner', { ...o, [kind]: id });
}

/**
 * The Talent screen (D128 H2): the promotion's people in a standard sports-sim table, a tab each for your roster, the
 * free agents (this week's prospects) and other promotions (later). Signing and releasing are done here at the Office
 * step; at other steps it's a file to read.
 */
function talentScreen(): HTMLElement {
  const rows = rosterRows();
  const d = officeStep(), o = d ? draftFor<OwnerDraft>('owner', () => ownerInit(d.proposal)) : null;
  const pool = (d?.view ?? lastOwnerView)?.pool ?? [];
  const tab = (id: typeof talentTab, label: string, n: number | null, locked = false) => h('button', { class: talentTab === id ? 'tab on' : 'tab', id: `talent-tab-${id}`, role: 'tab', 'aria-selected': String(talentTab === id), 'aria-pressed': String(talentTab === id), onclick: () => { talentTab = id; render(); } },
    locked ? ic('lock', 13) : null, label, n !== null ? h('span', { class: 'count' }, ` ${n}`) : null);
  // On Hard a grade sorts by its letter band, so equal-looking letters keep one order either way (Codex R12).
  const gv = (v: number) => (blind() ? bandRank(v) : v);
  const g = <T extends { r: OwnerRosterEntry }>(k: 'physicality' | 'storytelling' | 'persona') => (x: T, y: T) => gv(x.r.est[k]) - gv(y.r.est[k]);
  const wrestlerCell = (r: OwnerRosterEntry, name: string) => h('span', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, face(r.id, 28), h('span', { class: 'stack', style: 'gap: 0' }, h('span', { class: 'row', style: 'gap: 6px' }, who(r.id), titleOf(game?.world)?.holder === r.id ? h('span', { class: 'badge title-badge', id: `champion-${r.id}`, title: `Holds the ${titleOf(game?.world)!.name}` }, ic('trophy', 12), 'Champion') : null), r.legalName && !name.includes(r.legalName) ? h('span', { class: 'note' }, r.legalName) : null));
  const gradeCols = <T extends { r: OwnerRosterEntry }>(): Array<SimCol<T>> => [
    { key: 'ring', label: [ic('ring', 14), h('span', { class: 'th-word' }, 'Ring')], name: 'Ring', title: 'Ring work (the office\'s estimate)', cls: 'r', sort: g<T>('physicality'), cell: (x) => grade(x.r.est.physicality) },
    { key: 'talk', label: [ic('mic', 14), h('span', { class: 'th-word' }, 'Talk')], name: 'Talk', title: 'Talk', cls: 'r', sort: g<T>('storytelling'), cell: (x) => grade(x.r.est.storytelling) },
    { key: 'look', label: [ic('eye', 14), h('span', { class: 'th-word' }, 'Look')], name: 'Look', title: 'Look', cls: 'r', sort: g<T>('persona'), cell: (x) => grade(x.r.est.persona) },
    { key: 'pot', label: 'Potential', title: 'Potential: how good a wrestler can become, as your booker reads it, then progress: how close the wrestler is now (100: at the peak)', cls: 'r', sort: (x, y) => potentialSortKey(potentialFor(x.r.id, game?.world, x.r) ?? NO_POT, level(), 'grade') - potentialSortKey(potentialFor(y.r.id, game?.world, y.r) ?? NO_POT, level(), 'grade'), cell: (x) => { const p = potentialFor(x.r.id, game?.world, x.r); return p ? h('b', { title: `${Cap(p.pace)}.` }, potentialText(p, level()).grade) : h('span', { class: 'note' }, 'Not yet scouted'); } },
    { key: 'prog', label: 'Progress', title: 'Progress toward the wrestler\'s potential', cls: 'r wide-only', sort: (x, y) => potentialSortKey(potentialFor(x.r.id, game?.world, x.r) ?? NO_POT, level(), 'progress') - potentialSortKey(potentialFor(y.r.id, game?.world, y.r) ?? NO_POT, level(), 'progress'), cell: (x) => { const p = potentialFor(x.r.id, game?.world, x.r); return p ? potentialText(p, level(), divOfId(x.r.id)).progress : '—'; } },
    { key: 'star', label: [ic('spark', 14), h('span', { class: 'th-word' }, 'Star Power')], name: 'Star Power', title: 'Star Power', cls: 'r num', sort: (x, y) => x.r.starPower - y.r.starPower, cell: (x) => String(Math.round(x.r.starPower)) },
    { key: 'record', label: 'Record', sort: (x, y) => ['trouble', 'doubts', 'reliable'].indexOf(x.r.record ?? 'doubts') - ['trouble', 'doubts', 'reliable'].indexOf(y.r.record ?? 'doubts'), cell: (x) => (x.r.record ? h('span', { class: x.r.record === 'trouble' ? 'bad' : '' }, RECORD_SHORT[x.r.record] ?? x.r.record) : '—') },
  ];
  // While the sandbox's opening allowance lasts (D135), a signing draws its charge from it and can't overdraw it.
  const al = d?.view.allowance;
  const cantAfford = (id: string) => !!al && (al.charges[id] ?? Infinity) > al.left;
  const action = (kind: 'hire' | 'release', id: string) => {
    const on = o?.[kind] === id, turning = kind === 'release' && o?.turns?.includes(id) === true;
    if (kind === 'hire' && !on && cantAfford(id)) return h('button', { class: 'chip', id: `sign-${id}`, disabled: true, title: `${pro(id).He}'d charge ${dollars(al!.charges[id] ?? 0)}, more than the ${dollars(al!.left)} left of the allowance.` }, 'Sign');
    return h('button', { class: on ? 'chip on' : 'chip', id: `${kind === 'hire' ? 'sign' : 'release'}-${id}`, 'aria-pressed': String(on), disabled: turning && !on, title: turning ? `${pro(id).He}'s being turned this week: take the turn back to release ${pro(id).him} instead.` : undefined, onclick: () => talentPick(kind, on ? null : id) },
      on ? (kind === 'hire' ? 'Signing ✓' : 'Releasing ✓') : (kind === 'hire' ? 'Sign' : 'Release'));
  };
  // Ring style (D164 step 4): how each works, from the profile catalog; the size only for a giant.
  const styleCol = <T extends { r: OwnerRosterEntry }>(): SimCol<T> => ({ key: 'style', label: 'Style', title: 'Ring style: how the wrestler works, not how well', sort: (x: T, y: T) => (styleShort(x.r.id) < styleShort(y.r.id) ? -1 : styleShort(x.r.id) > styleShort(y.r.id) ? 1 : 0), cell: (x: T) => h('span', { class: 'style-cell' }, styleShort(x.r.id)) });
  // A mixed run's tables name each wrestler's division, and filter by it (D144).
  const divCols = <T extends { r: OwnerRosterEntry }>(): Array<SimCol<T>> => (mixedGame() ? [{ key: 'division', label: 'Division', sort: (x: T, y: T) => (divOfId(x.r.id) < divOfId(y.r.id) ? -1 : divOfId(x.r.id) > divOfId(y.r.id) ? 1 : 0), cell: (x: T) => h('span', { class: `badge div-${divOfId(x.r.id)}` }, divOfId(x.r.id) === 'women' ? 'Women' : 'Men') }] : []);
  const divFilters = <T extends { r: OwnerRosterEntry }>() => (mixedGame() ? (['men', 'women'] as const).map((dv) => ({ key: dv, label: dv === 'women' ? 'Women' : 'Men', group: 'division', test: (x: T) => divOfId(x.r.id) === dv })) : []);
  let body: HTMLElement;
  if (talentTab === 'roster') {
    body = !rows ? h('p', { class: 'note' }, 'The roster appears with your first decision of the week.') : simTable<RosterRow>('roster-board', rows, [
      { key: 'name', label: 'Wrestler', sort: (x, y) => (y.name < x.name ? 1 : -1), cell: (x) => wrestlerCell(x.r, x.name) },
      { key: 'side', label: 'Side', sort: (x, y) => ((x.r.alignment ?? '') < (y.r.alignment ?? '') ? -1 : 1), cell: (x) => sideCell(x.r, o) },
      styleCol<RosterRow>(),
      ...divCols<RosterRow>(),
      { key: 'age', label: 'Age', cls: 'r num', sort: (x, y) => (x.r.age ?? 0) - (y.r.age ?? 0), cell: (x) => String(x.r.age ?? '—') },
      ...gradeCols<RosterRow>(),
      { key: 'face', label: 'Face', title: 'Work as a face, by the booker\'s read', cls: 'r', sort: (x, y) => (x.r.sides ? gv(x.r.sides.face) : -99) - (y.r.sides ? gv(y.r.sides.face) : -99), cell: (x) => sideGrade(x.r, 'face') },
      { key: 'heel', label: 'Heel', title: 'Work as a heel, by the booker\'s read', cls: 'r', sort: (x, y) => (x.r.sides ? gv(x.r.sides.heel) : -99) - (y.r.sides ? gv(y.r.sides.heel) : -99), cell: (x) => sideGrade(x.r, 'heel') },
      { key: 'feud', label: 'Feud', cell: (x) => (x.feud ? x.feud : h('span', { class: 'note' }, '—')) },
      { key: 'slot', label: 'This week', cell: (x) => (x.out ? h('span', { class: 'bad' }, x.r.status) : x.slot ? x.slot : h('span', { class: 'note' }, 'not booked')) },
      ...(rows?.some((x) => x.r.deal) ? [{ key: 'deal', label: 'Deal', title: 'The weekly guarantee and points of the deal, and the week it ends', cls: 'r', sort: (x: RosterRow, y: RosterRow) => (x.r.deal?.guarantee ?? 0) - (y.r.deal?.guarantee ?? 0), cell: (x: RosterRow) => dealCell(x.r) }] : []),
      { key: 'pay', label: 'Pay/wk', cls: 'r num', title: rows?.some((x) => x.r.deal) ? 'Last week\'s guarantee and payoffs' : 'Last week\'s retainer and payoffs', sort: (x, y) => (x.pay ?? 0) - (y.pay ?? 0), cell: (x) => {
        if (x.pay === null) return '—';
        // Last week's figure opens his check and pay envelope (D179 slice 1).
        const wk = lastOwnerView?.history.at(-1)?.week, c = wk !== undefined ? checkFor(game?.pay, x.r.id, wk) : null;
        return c ? h('button', { class: 'link num pay-open', id: `pay-${x.r.id}`, title: 'Open last week\'s check and pay envelope', onclick: () => openPay(x.r.id, c.week, `pay-${x.r.id}`) }, dollars(x.pay)) : dollars(x.pay);
      } },
      ...(d ? [{ key: 'act', label: '', cell: (x: RosterRow) => h('span', { class: 'row', style: 'gap: 4px; flex-wrap: nowrap' }, turnButton(x.r, d.view.calendar.week, o!), raiseButton(x.r, d.view.calendar.week, o!), x.r.status === 'active' ? action('release', x.r.id) : null) }] : []),
    ], {
      sort: 'star', caption: 'Your roster', empty: 'Nobody matches.',
      search: (x) => `${x.name} ${x.r.legalName ?? ''}`,
      filters: [
        { key: 'face', label: 'Face', group: 'side', test: (x) => x.r.alignment === 'face' },
        { key: 'heel', label: 'Heel', group: 'side', test: (x) => x.r.alignment === 'heel' },
        { key: 'feud', label: 'In a feud', test: (x) => x.feud !== null },
        { key: 'booked', label: 'On the card', test: (x) => x.slot !== null },
        { key: 'out', label: 'Unavailable', test: (x) => x.out },
        ...(rows?.some((x) => x.r.deal) ? [{ key: 'short', label: 'Underpaid', test: (x: RosterRow) => !!x.r.deal && shortOf(x.r.deal) !== 'no' }] : []),
        ...divFilters<RosterRow>(),
      ],
    });
  } else if (talentTab === 'free') {
    type FreeRow = { r: OwnerRosterEntry; name: string };
    const free: FreeRow[] = pool.map((r) => ({ r, name: r.name ?? nameOf(r.id) }));
    body = simTable<FreeRow>('free-agents', free, [
      { key: 'name', label: 'Wrestler', sort: (x, y) => (y.name < x.name ? 1 : -1), cell: (x) => wrestlerCell(x.r, x.name) },
      { key: 'side', label: 'Side', cell: (x) => x.r.alignment ?? h('span', { class: 'note' }, 'to be decided') },
      styleCol<FreeRow>(),
      ...divCols<FreeRow>(),
      { key: 'age', label: 'Age', cls: 'r num', sort: (x, y) => (x.r.age ?? 0) - (y.r.age ?? 0), cell: (x) => String(x.r.age ?? '—') },
      ...gradeCols<FreeRow>(),
      ...(free.some((x) => x.r.ask) ? [{ key: 'ask', label: 'Asks', title: `What each would sign for: a weekly guarantee and points, for ${PAYROLL[1].TERM} weeks`, cls: 'r num', sort: (x: FreeRow, y: FreeRow) => (x.r.ask?.guarantee ?? 0) - (y.r.ask?.guarantee ?? 0), cell: (x: FreeRow) => (x.r.ask ? `${dollars(x.r.ask.guarantee)} · ${pointsText(x.r.ask.points)} pts` : '—') }] : []),
      ...(al ? [{ key: 'charge', label: 'Charge', title: 'What the signing draws from the opening allowance', cls: 'r num', sort: (x: FreeRow, y: FreeRow) => (al.charges[x.r.id] ?? 0) - (al.charges[y.r.id] ?? 0), cell: (x: FreeRow) => h('span', { class: cantAfford(x.r.id) ? 'bad' : '' }, dollars(al.charges[x.r.id] ?? 0)) }] : []),
      ...(d ? [{ key: 'act', label: '', cell: (x: FreeRow) => action('hire', x.r.id) }] : []),
    ], { sort: 'ring', caption: al ? `Free agents · through week ${wkNo(game!.world.promotion?.allowance?.until ?? 8)} a signing draws on the allowance: ${dollars(al.left)} left` : 'Free agents', empty: 'No free agents are waiting this week.', search: (x) => `${x.name} ${x.r.legalName ?? ''}`, ...(mixedGame() ? { filters: divFilters<FreeRow>() } : {}) });
  } else {
    body = h('div', { class: 'locked-tab' }, ic('lock', 18), h('p', {}, 'Other promotions\' rosters will show here once your scouts cover the neighbouring territories.'), h('p', { class: 'note' }, `For now ${profile().shortName} is the only promotion on ${profile().circuitName}.`));
  }
  return h('div', { class: 'stack talent' },
    h('h2', { id: 'talent-title' }, 'Talent'),
    h('div', { class: 'tabs talent-tabs', role: 'tablist' }, tab('roster', 'Your roster', rows?.length ?? null), tab('free', 'Free agents', pool.length), tab('other', 'Other promotions', null, true)),
    d && o ? h('p', { class: 'talent-week', id: 'talent-week' }, h('b', {}, 'This week: '), `${talentMoves(o)}. `, h('span', { class: 'note' }, 'One signing and one release a week; they take effect when you confirm the office. A turn counts on this week\'s cards. A wrestler can\'t be turned and released in the same week.'))
      : h('p', { class: 'note', id: 'talent-week' }, 'Signing and releasing happen at the Office step at the start of each week.'),
    body,
    talentTab !== 'other' ? h('p', { class: 'note' }, `Ring work, talk and look are your office's estimates, not the truth; Face and Heel are the booker's read of each side, with the side each works now in bold. A turned wrestler starts the new side at ${Math.round(100 * C.TURN_START_SHARE)}% of it and comes round over ${C.TURN_RAMP_WEEKS} weeks, and can't turn again for ${C.TURN_COOLDOWN_WEEKS} weeks. The record is a wrestler's reputation for doing business as booked.`) : null);
}

/** His side, with a turn this week or one still coming round (D128 H4). */
function sideCell(r: OwnerRosterEntry, o: OwnerDraft | null): HTMLElement | string {
  if (o?.turns?.includes(r.id)) return h('span', { class: 'turning' }, `${r.alignment ?? '—'} → ${otherSide(r.alignment)}`, h('span', { class: 'note' }, ' this week'));
  if (r.turnShare !== undefined && r.turnShare < 1) return h('span', { class: 'stack', style: 'gap: 0' }, r.alignment ?? '—', h('span', { class: 'note' }, `turned, ${Math.round(100 * r.turnShare)}% there`));
  return r.alignment ?? '—';
}
/** The booker's grade for one side; the side he works now in bold. */
function sideGrade(r: OwnerRosterEntry, side: 'face' | 'heel'): HTMLElement | string {
  const v = r.sides?.[side];
  if (v === undefined) return h('span', { class: 'note', title: `The booker has no read on ${pro(r.id).him} yet` }, '?');
  return r.alignment === side ? h('b', {}, grade(v)) : grade(v);
}
/** Turn him, or take it back; held while a recent turn cools down. */
function turnButton(r: OwnerRosterEntry, week: number, o: OwnerDraft): HTMLElement {
  const on = o.turns?.includes(r.id) === true;
  const ok = canTurn(r.turnedWeek, week, C), releasing = o.release === r.id;
  const x = pro(r.id);
  const away = r.status !== 'active' ? ` ${x.He}'s ${r.status} this week: the turn and its ${C.TURN_RAMP_WEEKS} weeks of coming round start now, while ${x.he}'s out.` : '';
  return h('button', { class: on ? 'chip on' : 'chip', id: `turn-${r.id}`, 'aria-pressed': String(on), disabled: (!ok || releasing) && !on,
    title: releasing ? `${x.He}'s being released this week: take the release back to turn ${x.him} instead.` : ok ? `Push ${x.him} as a ${otherSide(r.alignment)} from this week.${away}` : `Turned in week ${wkNo(r.turnedWeek!)}; ${x.he} can turn again in ${((x, now) => (x.year > now.year ? `week ${x.weekOfYear} of next year` : `week ${x.weekOfYear}`))(calendarWeek(r.turnedWeek! + C.TURN_COOLDOWN_WEEKS), calendarWeek(week))}`,
    onclick: () => talentTurn(r.id) }, on ? 'Turning ✓' : `Turn ${otherSide(r.alignment)}`);
}

/**
 * Whether he can be raised this week (D163): underpaid (the Roster's mark, so the button tells no more than the mark
 * does), active, on a deal that isn't ending within the raise's clear weeks, and not already leaving.
 */
const canRaise = (r: OwnerRosterEntry, week: number) => r.status === 'active' && !!r.deal && !r.leaving && shortOf(r.deal) !== 'no'
  && r.deal.endsWeek > week + RAISE_CLEAR_WEEKS && r.deal.worth > r.deal.guarantee;
/** Raise him to his worth now, or take it back (D163): a new year-long deal at his ask, his grievance settled. */
function raiseButton(r: OwnerRosterEntry, week: number, o: OwnerDraft): HTMLElement | null {
  const on = o.raises?.includes(r.id) === true;
  if (!on && !canRaise(r, week)) return null;
  const x = pro(r.id), dl = r.deal!, releasing = o.release === r.id;
  const terms = level() === 'easy' ? ` at about ${dollars(dl.worth)} a week, up from ${dollars(dl.guarantee)}` : level() === 'standard' ? ` at ${worthText(dl, r.id).replace(/^worth /, '')}, up from ${dollars(dl.guarantee)}` : ` at ${x.his} ask, up from ${dollars(dl.guarantee)}`;
  return h('button', { class: on ? 'chip on' : 'chip', id: `raise-${r.id}`, 'aria-pressed': String(on), disabled: releasing && !on,
    title: releasing ? `${x.He}'s being released this week: take the release back to raise ${x.him} instead.` : `Re-sign ${x.him} this week for a year${terms}. It settles what ${x.he}'s owed.`,
    onclick: () => talentRaise(r.id) }, on ? 'Raising ✓' : 'Raise');
}

const CHANNEL_ICONS: Record<string, string> = { sports_page: 'newspaper', office_memo: 'memo', phone_call: 'phone', tv_letter: 'tv' };
/** A clipping's photo of its subjects, for a sports-page item (D124). */
const clipPhoto = (it: { id?: string; channel?: string; subjects?: readonly string[] }) => it.channel === 'sports_page' && it.subjects && it.subjects.length >= 2
  ? raw(clippingPhotoSvg(it.id ?? it.subjects.join('|'), it.subjects.slice(0, 2).map((s) => ({ id: s, ...portraitOpts(s) }))), 'clip-photo-wrap') : null;
/**
 * A week's mail as the page shows it: its report's items, and any item the world still holds that this week owns but
 * no report kept (Codex R14). A report made before 0.19.2's window change left a Saturday's clipping for the next week,
 * whose report, made after it, doesn't take it; the world still has it, so it's shown with the week it belongs to.
 */
function mailOf(r: WeekReport): WeekReport['items'] {
  const g = game!;
  const inReports = new Set(g.reports.flatMap((x) => x.items.map((it) => it.id)).filter((x): x is string => !!x));
  const extra = g.world.inbox.filter((it) => !inReports.has(it.id) && ownsMail(it, r.week) && RENDERED_CLAIMS.includes(it.claim))
    .map((it) => ({ id: it.id, channel: it.channel, subjects: [...it.subjects], ...renderItem(it, directory(g.world)) }));
  return extra.length ? [...r.items, ...extra] : r.items;
}
function inboxFile(): HTMLElement {
  // The last three weeks' mail, newest first, each item once.
  const seenIds = new Set<string>();
  const items = game!.reports.slice(-3).reverse().flatMap((r) => mailOf(r)).filter((it) => !it.id || (!seenIds.has(it.id) && !!seenIds.add(it.id)));
  // A deal memo is about one wrestler (its last subject, as the engine discloses it): it links to his file (D181).
  const dealOf = (it: WeekReport['items'][number]) => ((id) => (/^Re: .+'s deal$/.test(it.headline) && id && game!.world.wrestlers[id] ? id : null))(it.subjects?.at(-1));
  return items.length ? h('div', { class: 'list' }, items.map((it, k) => h('div', { class: `item clip ${it.channel ?? ''}`, id: it.id ? `inbox-${it.id}` : undefined, tabindex: -1 }, h('div', { class: 'mast' }, ic(CHANNEL_ICONS[it.channel ?? ''] ?? 'memo', 13), it.masthead), clipPhoto(it), h('b', {}, it.headline), h('p', { class: 'note' }, it.body),
    ((id) => (id ? h('button', { class: 'link', id: `inbox-file-${k}`, onclick: () => { dialogFor = { kind: 'wrestler', id, back: `inbox-file-${k}` }; render(); } }, `Open ${nameOf(id)}'s file`) : null))(dealOf(it)))))
    : h('p', { class: 'note' }, game!.reports.length ? 'Nothing new in the last three weeks. Papers, memos and calls arrive here as the weeks run.' : 'Nothing on your desk yet. Papers, memos and calls arrive here as the weeks run.');
}
/** Open the Inbox at one item, from a broken finish's evidence (D119 item 11). */
function showInboxItem(itemId: string): void {
  openFile('inbox');
  const el = document.getElementById(`inbox-${itemId}`);
  if (!el) return;
  el.scrollIntoView({ block: 'center' });
  el.focus({ preventScroll: true });
  el.classList.add('flash');
}


/** Money (in cents) or counts in a few characters for a chart: $13.7k, 3.2k, 950. */
const compact = (n0: number, money: boolean) => { const n = money ? n0 / 100 : n0; const a = Math.abs(n), sign = n < 0 ? '−' : ''; const v = a >= 1000 ? `${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}k` : String(Math.round(a)); return `${sign}${money ? '$' : ''}${v}`; };
/** A week's label for a chart's axis: "Oct wk 1". */
/** A week on a chart's axis: its Monday's date, "Nov. 17" (I202). */
const trendLabel = (week: number) => dateShort(nightDate(week, 'Mon'));
/** XML-escaped text for an SVG built as a string. */
const svgText = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/**
 * One measure by week as columns (D125 E5 trend charts): a single series, so no legend (the title names it). Columns at
 * most 24px with a 4px rounded data end, square at a zero baseline (net can go below it); the latest value labelled;
 * every column titled for hover. The Books table below is the table view.
 */
function columnChart(id: string, title: string, rows: ReadonlyArray<{ label: string; v: number }>, money: boolean, tone: 'money' | 'crowd' | 'net'): HTMLElement {
  const W = 300, H = 92, top = 16, bottom = 16, side = 2;
  const max = Math.max(0, ...rows.map((r) => r.v)), min = Math.min(0, ...rows.map((r) => r.v));
  const span = max - min || 1, plot = H - top - bottom;
  const y = (v: number) => top + ((max - v) / span) * plot, zero = y(0);
  const slot = (W - 2 * side) / rows.length, bw = Math.max(3, Math.min(24, slot - 2));
  const bar = (x: number, v: number) => {
    const y1 = y(v), h0 = Math.abs(zero - y1), r = Math.min(4, h0, bw / 2);
    if (h0 < 0.5) return `M${x} ${zero}h${bw}`;
    return v >= 0
      ? `M${x} ${zero}V${y1 + r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 + r}V${zero}Z`
      : `M${x} ${zero}V${y1 - r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 - r}V${zero}Z`;
  };
  const last = rows.at(-1)!;
  const lx = side + (rows.length - 1) * slot + slot / 2;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${svgText(`${title}: ${rows.map((r) => `${r.label} ${compact(r.v, money)}`).join(', ')}`)}" focusable="false">`
    + `<text x="0" y="10" class="tc-tick">${svgText(compact(max, money))}</text>`
    + `<line x1="0" x2="${W}" y1="${zero}" y2="${zero}" class="tc-base"/>`
    + rows.map((r, k) => `<path class="tc-bar${r.v < 0 ? ' neg' : ''}" d="${bar(side + k * slot + (slot - bw) / 2, r.v)}"><title>${svgText(`${r.label}: ${money ? (r.v < 0 ? '−' : '') + dollars(Math.abs(r.v)) : Math.round(r.v).toLocaleString('en-US')}`)}</title></path>`).join('')
    + `<text x="${Math.min(W - 2, lx + bw / 2 + 2)}" y="${Math.max(10, y(Math.max(0, last.v)) - 4)}" text-anchor="end" class="tc-value">${svgText(compact(last.v, money))}</text>`
    + `<text x="0" y="${H - 3}" class="tc-tick">${svgText(rows[0]!.label)}</text><text x="${W}" y="${H - 3}" text-anchor="end" class="tc-tick">${svgText(last.label)}</text>`
    + '</svg>';
  return h('figure', { class: `trend-chart tone-${tone}`, id }, h('figcaption', { class: 'label' }, title), raw(svg, 'tc-svg'));
}
/** Open a week's report at one night, from the Books (D159, flow pass 2); Back returns to that week in the Books. */
function openWeekNight(week: number, day: string): void {
  dialogFor = { kind: 'week', week, night: day, back: `books-week-${week}` };
  render();
}
/**
 * Occupancy by town and week (D125 E5): a sequential heatmap, one hue, fuller is darker, the 2px surface gap between
 * cells; each cell titled with the crowd and the hall. Saturday's shows are a row of their own.
 */
function occupancyGrid(reports: readonly WeekReport[]): HTMLElement | null {
  const towns: string[] = [];
  const cell = new Map<string, { att: number; cap: number; day: string }>();
  const rowOf = (n: WeekReport['nights'][number]) => (n.kind === 'loop' ? n.town : n.kind === 'tentpole' ? `${n.town} · Classic` : `${n.town} · Saturday`);
  for (const r of reports) for (const n of r.nights) {
    if (n.capacity <= 0) continue;
    const row = rowOf(n);
    if (!towns.includes(row)) towns.push(row);
    const k = `${row}|${r.week}`, c0 = cell.get(k) ?? { att: 0, cap: 0, day: n.day };
    cell.set(k, { att: c0.att + n.attendance, cap: c0.cap + n.capacity, day: c0.day });
  }
  if (!towns.length) return null;
  const L = 112, W = 300, gap = 2, cw = Math.max(6, Math.min(24, (W - L) / reports.length - gap)), ch = 16;
  const H = towns.length * (ch + gap) + 14;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Occupancy by town and week: the table below has every value" focusable="false">`
    + towns.map((t, i) => `<text x="0" y="${i * (ch + gap) + ch - 4}" class="tc-tick">${svgText(t.length > 22 ? `${t.slice(0, 21)}…` : t)}</text>`
      + reports.map((r, j) => {
        const c0 = cell.get(`${t}|${r.week}`);
        if (!c0) return '';
        const occ = Math.min(1, c0.att / c0.cap);
        return `<rect class="tc-cell tc-link" data-week="${r.week}" data-day="${svgText(c0.day)}" x="${L + j * (cw + gap)}" y="${i * (ch + gap)}" width="${cw}" height="${ch}" rx="2" fill-opacity="${(0.16 + 0.84 * occ).toFixed(2)}"><title>${svgText(`${t}, ${trendLabel(r.week)}: ${Math.round(occ * 100)}% (${c0.att.toLocaleString('en-US')} of ${c0.cap.toLocaleString('en-US')})`)}</title></rect>`;
      }).join('')).join('')
    + `<text x="${L}" y="${H - 2}" class="tc-tick">${svgText(trendLabel(reports[0]!.week))}</text>${reports.length > 1 ? `<text x="${Math.max(L + 2 * (cw + gap) + 40, L + reports.length * (cw + gap) - gap)}" y="${H - 2}" text-anchor="end" class="tc-tick">${svgText(trendLabel(reports.at(-1)!.week))}</text>` : ''}`
    + '</svg>';
  // The same values as a table, folded away (Codex R8): town (Saturday apart), week, seats filled.
  const table = h('details', { class: 'occ-table', id: 'occupancy-table' }, h('summary', {}, 'Occupancy as a table'),
    h('div', { class: 'scroll' }, h('table', {}, h('tr', {}, h('th', {}, 'Town'), h('th', {}, 'Week'), h('th', { class: 'r' }, 'Seats filled'), h('th', { class: 'r' }, 'Full')),
      towns.flatMap((t) => reports.map((r) => ({ t, r, c0: cell.get(`${t}|${r.week}`) })).filter((x) => x.c0).map(({ t, r, c0 }) => h('tr', {},
        h('td', {}, h('button', { class: 'link', id: `occ-${r.week}-${c0!.day}`, onclick: () => openWeekNight(r.week, c0!.day) }, t)), h('td', {}, trendLabel(r.week)), h('td', { class: 'r num' }, `${c0!.att.toLocaleString('en-US')} of ${c0!.cap.toLocaleString('en-US')}`), h('td', { class: 'r num' }, `${Math.round(Math.min(1, c0!.att / c0!.cap) * 100)}%`)))))));
  // A cell opens that town's night in that week's report (D159, flow pass 2); the table's town links do the same by keyboard.
  const pick = (e: Event) => { const c = (e.target as Element).closest?.('rect[data-week]'); if (c) openWeekNight(Number(c.getAttribute('data-week')), c.getAttribute('data-day') ?? ''); };
  return h('figure', { class: 'trend-chart tone-crowd', id: 'trend-occupancy', onclick: pick }, h('figcaption', { class: 'label' }, 'Occupancy by town: open a cell for its night'), raw(svg, 'tc-svg'),
    h('div', { class: 'tc-scale', 'aria-hidden': 'true' }, h('span', { class: 'note' }, 'Empty'), h('span', { class: 'tc-ramp' }), h('span', { class: 'note' }, 'Full')), table);
}
/** A headed panel of the Books: a titled box, so each part reads apart from the next. */
const bookPanel = (id: string, icon: string, title: string, ...body: Child[]) =>
  h('section', { class: 'book-panel', id, 'aria-labelledby': `${id}-title` }, h('h3', { class: 'book-panel-head', id: `${id}-title` }, ic(icon, 16), title), ...body);
const signedDollars = (c: number) => `${c >= 0 ? '+' : '−'}${dollars(Math.abs(c))}`;
const weekGate = (r: WeekReport) => r.nights.reduce((a, n) => a + n.gate, 0);
const weekCrowd = (r: WeekReport) => r.nights.reduce((a, n) => a + n.attendance, 0);
/** The towns whose histories are open in the Circuit returns (I208): a town with earlier visits opens them under its row. */
const openTowns = new Set<string>();
/** A town's loop visits, newest first, up to six. */
const townVisits = (t: string): Array<{ r: WeekReport; n: WeekReport['nights'][number] }> =>
  [...game!.reports].reverse().flatMap((r) => r.nights.filter((n) => n.kind === 'loop' && n.town === t && n.capacity > 0).map((n) => ({ r, n }))).slice(0, 6);
const fullPct = (n: WeekReport['nights'][number]) => Math.round(Math.min(1, n.attendance / n.capacity) * 100);
/** A visit against the office's forecast for it (none on Hard, or before forecasts were kept). */
function townVerdict(r: WeekReport, t: string, n: WeekReport['nights'][number]): 'below' | 'as' | 'above' | null {
  const f = blind() ? undefined : r.forecast?.towns?.[t];
  return !f ? null : n.attendance < f.low ? 'below' : f.floorOnly || n.attendance <= f.high ? 'as' : 'above';
}
/** A ledger section: a strong rule, a small heading with anything that acts on the section beside it, then the body. */
const ledgerSection = (id: string, title: string, aside: Child, ...body: Child[]) =>
  h('section', { class: 'ledger-sec', id, 'aria-labelledby': `${id}-title` },
    h('div', { class: 'ledger-sec-head' }, h('h3', { id: `${id}-title`, tabindex: '-1' }, title), aside), ...body);
/**
 * The circuit's returns for the towns the Books were opened for (I207, I208): one lead observation, then one table, a
 * row a town at its last visit; a town with earlier visits opens them under its row. The lead (the review after I218)
 * says the one thing worth reading first and leaves the rest to the table: the biggest move on the visit before (the
 * towns that share it, at what price), else how the houses met the office's forecast, then the lightest house.
 */
function circuitReturns(towns: readonly string[], picked: boolean): HTMLElement | null {
  const per = towns.map((t) => ({ t, visits: townVisits(t) })).filter((x) => x.visits.length);
  if (!per.length) return null;
  const forecasts = per.some((x) => x.visits.some((v) => townVerdict(v.r, x.t, v.n) !== null));
  const latest = per.map((x) => ({ t: x.t, ...x.visits[0]! }));
  const said = circuitLead(per, latest, forecasts);
  // One main event over every night shown is said once, under the table; otherwise each row names its own.
  const mainOf = (n: WeekReport['nights'][number]) => { const m = n.matches.find((x) => x.slot === 'main'); return m ? `${m.a} vs ${m.b}` : ''; };
  const mains = latest.map((v) => mainOf(v.n));
  const shared = latest.length > 1 && mains.every((m) => m && m === mains[0]);
  const slug = (t: string) => t.replace(/[^A-Za-z0-9]+/g, '-');
  const cells = (t: string, r: WeekReport, n: WeekReport['nights'][number]) => {
    const f = forecasts ? r.forecast?.towns?.[t] : undefined, v = townVerdict(r, t, n);
    const m = n.matches.find((x) => x.slot === 'main');
    return [
      h('td', { class: 'when' }, h('button', { class: 'link', id: `visit-${r.week}-${n.day}-${slug(t)}`, onclick: () => openWeekNight(r.week, n.day) }, nightLabel(r.week, n.day as Weekday))),
      h('td', { class: 'r num' }, `${n.attendance.toLocaleString('en-US')} / ${n.capacity.toLocaleString('en-US')}`),
      h('td', { class: 'r num' }, `${fullPct(n)}%`),
      h('td', { class: 'r num' }, price(visitPrice(r, n))),
      forecasts ? h('td', { class: 'fc num' }, f ? [f.floorOnly ? `${f.low.toLocaleString('en-US')}+` : countRange(f.low, f.high), ' · ', h('span', { class: v === 'below' ? 'bad' : v === 'above' ? 'good' : '' }, v === 'below' ? 'Below' : v === 'above' ? 'Above' : 'As forecast')] : '—') : null,
      shared ? null : h('td', { class: 'main' }, m ? [`${m.a} vs ${m.b}`, m.critic !== null ? h('span', { class: 'note' }, ` · ${starText(q4(m.critic))}`) : null] : h('span', { class: 'note' }, '—')),
    ];
  };
  const history = per.some((x) => x.visits.length > 1);
  const nights = ['', 'one', 'both', 'all three', 'all four', 'all five', 'all six'][latest.length] ?? `all ${latest.length}`;
  return ledgerSection('books-visits', 'Circuit returns', picked ? h('button', { class: 'link', id: 'books-visits-all', onclick: () => { booksTowns = null; openTowns.clear(); focusAfter = 'books-visits-title'; render(); } }, 'Show all the circuit') : null,
    h('p', { class: 'ledger-said', id: 'books-visits-said' }, said),
    h('div', { class: 'scroll' }, h('table', { class: 'visits-table ledger-table' },
      h('tr', {}, h('th', {}, 'Town'), h('th', {}, 'Night'), h('th', { class: 'r' }, 'Paid / capacity'), h('th', { class: 'r' }, 'House'), h('th', { class: 'r' }, 'Ticket'), forecasts ? h('th', {}, 'Office forecast') : null, shared ? null : h('th', {}, 'Main event')),
      per.flatMap(({ t, visits }) => {
        const open = openTowns.has(t), earlier = visits.length - 1;
        const name = earlier ? h('button', { class: 'link town-toggle', id: `visits-town-${slug(t)}`, 'aria-expanded': String(open), onclick: () => { if (open) openTowns.delete(t); else openTowns.add(t); focusAfter = `visits-town-${slug(t)}`; render(); } },
          t, h('span', { class: 'note' }, ` ${open ? '▾' : '▸'}`, h('span', { class: 'earlier-n' }, ` ${earlier} earlier`))) : t;
        return [h('tr', { class: 'town-row' }, h('td', { class: 'town' }, name), ...cells(t, visits[0]!.r, visits[0]!.n)),
          ...(open ? visits.slice(1).map(({ r, n }) => h('tr', { class: 'history' }, h('td', { class: 'town note' }, 'earlier'), ...cells(t, r, n))) : [])];
      }))),
    h('p', { class: 'note' }, shared ? [h('span', { class: 'label' }, `Main event on ${nights} nights `), mains[0]!, '. '] : null,
      `Open a night for its card${history ? '; a town with earlier visits opens its history' : ''}.`));
}
type TownVisit = { r: WeekReport; n: WeekReport['nights'][number] };
/**
 * The Circuit returns' lead (the review after I218), without claiming a cause (I208): "Cedar Falls and Lone Pine each
 * gained 12 percentage points at $2.25. Lone Pine still drew the lightest house." The first sentence is the biggest move
 * on the visit before, shared by the towns that made it; with no visit before, how the houses met the office's forecast
 * (the misses first), or the fullest house. The second names the lightest house when more than one town is shown.
 */
function circuitLead(per: ReadonlyArray<{ t: string; visits: readonly TownVisit[] }>, latest: ReadonlyArray<{ t: string } & TownVisit>, forecasts: boolean): string {
  const at = (vs: ReadonlyArray<TownVisit>) => { const ps = new Set(vs.map((v) => visitPrice(v.r, v.n))); return ps.size === 1 ? ` at ${price([...ps][0]!)}` : ''; };
  const each = (n: number) => (n > 1 ? 'each ' : '');
  const pts = (d: number) => `${Math.abs(d)} percentage point${Math.abs(d) === 1 ? '' : 's'}`;
  if (latest.every((v) => v.n.attendance >= v.n.capacity)) return `${latest.length > 1 ? 'Every town' : latest[0]!.t} sold out${at(latest)}.`;
  const moves = per.filter((x) => x.visits.length > 1).map((x) => ({ t: x.t, now: x.visits[0]!, was: x.visits[1]!, d: fullPct(x.visits[0]!.n) - fullPct(x.visits[1]!.n) }));
  let lead: string, leaders: string[] = [], rose = false;
  const big = moves.length ? Math.max(...moves.map((m) => Math.abs(m.d))) : 0;
  if (moves.length && big > 0) {
    // The biggest move, with every town that made the same one (gains first when a gain and a loss are as big).
    const up = moves.filter((m) => m.d === big), down = moves.filter((m) => m.d === -big), ms = up.length ? up : down;
    leaders = ms.map((m) => m.t); rose = up.length > 0;
    const was = new Set(ms.map((m) => visitPrice(m.was.r, m.was.n))), now = ms.map((m) => m.now);
    const priceMove = was.size === 1 && at(now) && [...was][0] !== visitPrice(now[0]!.r, now[0]!.n) ? ` as the ticket went from ${price([...was][0]!)} to ${price(visitPrice(now[0]!.r, now[0]!.n))}` : at(now);
    lead = `${listNames(leaders)} ${each(ms.length)}${rose ? 'gained' : 'lost'} ${pts(big)} on the visit before${priceMove}.`;
  } else if (moves.length) {
    lead = `${moves.length === latest.length && latest.length > 1 ? 'Every town' : listNames(moves.map((m) => m.t))} drew the same house as the visit before${at(latest)}.`;
  } else if (forecasts) {
    const off = (['below', 'above'] as const).map((k) => ({ k, ts: latest.filter((v) => townVerdict(v.r, v.t, v.n) === k) })).find((x) => x.ts.length);
    if (off) { leaders = off.ts.map((v) => v.t); lead = `${listNames(leaders)} ${off.ts.length > 1 ? (off.ts.length === 2 ? 'both ' : 'all ') : ''}drew ${off.k} the office's forecast${at(off.ts)}.`; }
    else lead = `${latest.length > 1 ? 'Every town' : latest[0]!.t} drew as the office forecast${at(latest)}.`;
  } else {
    const top = [...latest].sort((x, y) => fullPct(y.n) - fullPct(x.n))[0]!;
    leaders = [top.t];
    lead = `${top.t} drew the fullest house, ${fullPct(top.n)}% full${at([top])}.`;
  }
  if (latest.length < 2) return lead;
  const light = [...latest].sort((x, y) => x.n.attendance / x.n.capacity - y.n.attendance / y.n.capacity)[0]!;
  if (light.n.attendance >= light.n.capacity) return lead;
  const still = leaders.includes(light.t) && rose && leaders.length > 0;
  return `${lead} ${light.t} ${still ? 'still drew' : 'drew'} the lightest house${still ? '' : `, ${fullPct(light.n)}% full`}.`;
}
function booksFile(): HTMLElement {
  const g = game!;
  if (!g.reports.length) return h('p', { class: 'note' }, 'Your books fill in as the weeks run.');
  const cash = g.world.promotion?.cash ?? g.reports.at(-1)!.cashAfter, change = cash - g.scenario.startCash;
  // This year's December budget only: last year's is in its review (D135 S5).
  const thisYear = calendarWeek(g.world.week + 1).year;
  const budget = [...g.reports].reverse().find((r) => r.budget && calendarWeek(r.week).year === thisYear)?.budget;
  const yearReports = scorecard() ? g.reports.filter((r) => calendarWeek(r.week).year === thisYear) : g.reports;
  // A long run charts its recent half-year, and keeps a line a year (D135 S3).
  const charted = scorecard() ? g.reports.slice(-RECENT_WEEKS) : g.reports;
  const last = g.reports.at(-1)!, lastNet = last.cashAfter - last.cashBefore;
  const fullest = last.nights.filter((n) => n.capacity > 0).reduce<WeekReport['nights'][number] | null>((b, n) => (!b || n.attendance / n.capacity > b.attendance / b.capacity ? n : b), null);
  // One open ledger (I208): the promotion and the week at its head, the cash first, then the sections under rules.
  const head = h('header', { class: 'ledger-head' },
    h('div', {}, h('p', { class: 'ledger-promo' }, g.world.promotion?.name ?? 'Harbor City Wrestling'), h('h2', { class: 'ledger-title' }, 'The Books')),
    // The ledger is dated by the week its accounts close on, while the game's header shows the week being played (the review after I218).
    h('p', { class: 'ledger-week', id: 'ledger-week' }, h('span', { class: 'label' }, 'Last closed week'), h('span', {}, `Week ${calendarWeek(last.week).weekOfYear}`), h('span', {}, weekSpan(last.week))));
  const behind = scorecard() ? 'where you opened' : 'where you took over';
  const figure = (id: string, label: string, value: Child, sub: Child, tone = '') =>
    h('div', { class: `ledger-figure${tone ? ` ${tone}` : ''}`, id }, h('span', { class: 'label' }, label), h('b', { class: 'ledger-value num' }, value), h('span', { class: 'note' }, sub));
  const totals = h('div', { class: 'ledger-totals', id: 'books-summary' },
    figure('fig-cash', 'Cash on hand', dollars(cash), `${change >= 0 ? `${dollars(change)} ahead of` : `${dollars(-change)} behind`} ${behind}${scorecard() ? '' : ` · you need more than ${dollars(g.scenario.startCash)} at the end`}`, 'lead'),
    figure('fig-last', 'Week\'s net', signedDollars(lastNet), `Gate ${dollars(weekGate(last))} · ${weekCrowd(last).toLocaleString('en-US')} paid`, lastNet >= 0 ? 'up' : 'down'),
    figure('fig-gate', scorecard() ? `${yearName(thisYear)}'s gate` : 'Gate so far', dollars(yearReports.reduce((a, r) => a + weekGate(r), 0)), `${yearReports.length} week${yearReports.length === 1 ? '' : 's'}`));
  const weeks = h('div', { class: 'scroll books-weeks' }, h('table', { id: 'books-table', class: 'ledger-table' }, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Paid'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net')),
    yearReports.slice().reverse().map((r) => {
      const net = r.cashAfter - r.cashBefore;
      return h('tr', {},
        h('td', {}, h('button', { class: 'link', id: `books-week-${r.week}`, onclick: () => { dialogFor = { kind: 'week', week: r.week }; render(); } }, weekLabel(r.week, false)),
          r.nights.some((n) => n.kind !== 'loop') ? h('button', { class: 'link books-bill', id: `books-bill-${r.week}`, 'aria-label': `Show File, ${weekLabel(r.week, false)}`, onclick: () => openShow(r.week, `books-bill-${r.week}`) }, ic('ticket', 12), 'Show File') : null),
        h('td', { class: 'r num' }, weekCrowd(r).toLocaleString('en-US')),
        h('td', { class: 'r num' }, dollars(weekGate(r))), h('td', { class: `r num ${net >= 0 ? 'up' : 'down'}` }, signedDollars(net)));
    })));
  const weeksNote = h('p', { class: 'note' }, scorecard()
    ? (yearReports.length ? `${yearName(thisYear)}'s weeks; open one for its night-by-night report.${g.reviews?.length ? ' Earlier years are under Past years.' : ''}` : `${yearName(thisYear)}'s weeks fill in as they run.${g.reviews?.length ? ' Earlier years are under Past years.' : ''}`)
    : 'Open a week for its night-by-night report.');
  const label = (r: WeekReport) => trendLabel(r.week);
  const two = charted.length >= 2;
  const lineage = lineageTable();
  return h('div', { class: 'books ledger' }, h('div', { class: 'ledger-sheet' },
    head, totals,
    // The towns the Books were opened for, or else last week's whole circuit (I208).
    booksTowns?.length ? circuitReturns(booksTowns, true) : circuitReturns([...new Set(last.nights.filter((n) => n.kind === 'loop').map((n) => n.town))], false),
    ledgerSection('books-money', 'Weekly accounts', null,
      weeks, weeksNote,
      budget ? h('p', { class: 'note', id: 'books-budget' }, `December budget: ${dollars(budget.production)} production, ${dollars(budget.promotion)} promotion.`) : null,
      two ? h('div', { class: 'trends', id: 'trends-money' },
        columnChart('trend-gate', 'Gate by week', charted.map((r) => ({ label: label(r), v: weekGate(r) })), true, 'money'),
        columnChart('trend-net', 'Net by week', charted.map((r) => ({ label: label(r), v: r.cashAfter - r.cashBefore })), true, 'net')) : null,
      payrollTable()),
    ledgerSection('books-crowds', 'Crowds', null,
      fullest ? h('p', { class: 'ledger-said', id: 'fig-fullest' }, h('span', { class: 'label' }, 'Fullest house last week '), `${fullest.town}, ${fullPct(fullest)}%`,
        h('span', { class: 'note' }, ` · ${fullest.attendance.toLocaleString('en-US')} of ${fullest.capacity.toLocaleString('en-US')} · ${nightLabel(last.week, fullest.day as Weekday)}`)) : null,
      two ? h('div', { class: 'trends', id: 'trends-crowd' },
        columnChart('trend-crowd', 'Crowd by week', charted.map((r) => ({ label: label(r), v: weekCrowd(r) })), false, 'crowd'),
        occupancyGrid(charted)) : null),
    g.world.tv && g.world.week >= g.world.tv.offered - (g.world.tv.rolling ? 1 : 0) ? ledgerSection('books-tv', g.world.tv.station.name, null, tvBooks()) : null,
    g.world.presence ? ledgerSection('books-draws', 'Who draws where', null, drawsPanel()) : null,
    recordsSection(),
    lineage ? ledgerSection('books-title', titleOf(game?.world)!.name, null, lineage) : null,
    scorecard() && g.reviews?.length ? ledgerSection('books-years', 'Past years', null, yearsTable()) : null));
}

/** The Books' Records section, landed on from the paper's record line (D162 part 2). */
function openRecords(scope: 'season' | 'all' = recordScope): void {
  recordScope = scope;
  openFile('books');
  const el = document.getElementById('books-records');
  if (el) { el.scrollIntoView({ block: 'start' }); document.getElementById('books-records-title')?.focus({ preventScroll: true }); }
}
/** A name on a board as it was billed then, opening the wrestler's card when the record kept who it was. */
function billedName(id: string | undefined, name: string, bid: string): Child {
  return id && game!.world.wrestlers[id] ? h('button', { class: 'name', id: bid, 'data-wrestler': id, onclick: () => { dialogFor = { kind: 'wrestler', id, back: bid }; render(); } }, name) : name;
}
/** A show on a board: its night and town, opening that night in the week's report. */
function recordShow(week: number, day: string, town: string, bid: string): HTMLElement {
  const c = calendarWeek(week), other = c.year !== seasonOfWeek(game!.reports.at(-1)?.week ?? week);
  return h('button', { class: 'link', id: bid, onclick: () => { dialogFor = { kind: 'week', week, night: day, back: bid }; render(); } },
    `${nightLabel(week, day as Weekday)}${other ? `, ${yearName(c.year)}` : ''} · ${town}`);
}
/**
 * The promotion's record book (D162 part 2): Best Matches, Biggest Crowds and Peak Star Power, five each, for this
 * season or All Time, every entry opening what's behind it. Read from the reports and the Star Power book the weekly
 * commit keeps, so a reload, compaction or rebuild shows the same entries.
 */
function recordsSection(): HTMLElement | null {
  const g = game!;
  if (!g.reports.length) return null;
  const seasons = recordSeasons(g.reports, g.stars), season = seasonOfWeek(g.reports.at(-1)!.week);
  // A run inside one season has one view; the switch appears once there's a second.
  const both = seasons.length > 1, scope = both && recordScope === 'all' ? 'all' as const : { season };
  const matches = bestMatches(g.reports, scope), crowds = biggestCrowds(g.reports, scope), stars = peakStars(g.stars, scope), prem = g.world.premises ? premiseFeuds(g.reports, scope) : [];
  const rank = (r: number, list: ReadonlyArray<{ rank: number }>) => h('span', { class: 'rec-rank num' }, list.filter((x) => x.rank === r).length > 1 ? `T${r}` : String(r));
  const board = (id: string, title: string, note: string, rows: HTMLElement[], empty: string) => h('section', { class: 'rec-board', id, 'aria-labelledby': `${id}-h` },
    h('h4', { class: 'rec-h', id: `${id}-h` }, title), h('p', { class: 'note rec-what' }, note),
    rows.length ? h('ol', { class: 'rec-list' }, rows) : h('p', { class: 'note' }, empty));
  const since = g.stars && g.stars.since > (g.reports[0]?.week ?? 0) ? g.stars.since : null;
  const notes = [
    g.run?.rebuilt ? `Rebuilt from a save made on ${g.run.rebuilt}: these records are the rebuilt run's.` : null,
    since !== null ? `Star Power tracked since ${weekLabel(since, false).replace(/^Year \d+ · /, '')}${calendarWeek(since).year !== season ? `, ${yearName(calendarWeek(since).year)}` : ''}.` : null,
  ].filter((x): x is string => !!x);
  return ledgerSection('books-records', 'Records',
    both ? h('div', { class: 'tabs rec-tabs', role: 'group', 'aria-label': 'Records for' },
      h('button', { class: 'tab', id: 'records-season', 'aria-pressed': String(scope !== 'all'), onclick: () => { recordScope = 'season'; focusAfter = 'records-season'; render(); } }, `${yearName(season)}`),
      h('button', { class: 'tab', id: 'records-all', 'aria-pressed': String(scope === 'all'), onclick: () => { recordScope = 'all'; focusAfter = 'records-all'; render(); } }, 'All Time')) : null,
    h('div', { class: 'rec-boards' },
      board('rec-matches', 'Best Matches', 'By the official rating. The same pairing on two nights is two performances.', matches.map((m, k) => h('li', { class: 'rec-row', id: `rec-match-${k}` },
        rank(m.rank, matches), h('b', { class: 'rec-value stars' }, starText(m.official)),
        h('span', { class: 'rec-what' }, billedName(m.ids?.[0], m.a, `rec-match-${k}-a`), ' vs ', billedName(m.ids?.[1], m.b, `rec-match-${k}-b`),
          h('small', {}, `${m.winner === null ? 'No result' : `${m.winner} won`}, ${FINISH_WORDS[m.finish] ?? m.finish} · ${showWord(m.kind)}`)),
        h('span', { class: 'rec-when' }, recordShow(m.week, m.day, m.town, `rec-match-${k}-show`)))), 'No rated matches yet.'),
      board('rec-crowds', 'Biggest Crowds', 'Paid attendance, with the building\'s capacity beside it.', crowds.map((c, k) => h('li', { class: 'rec-row', id: `rec-crowd-${k}` },
        rank(c.rank, crowds), h('b', { class: 'rec-value num' }, c.attendance.toLocaleString('en-US')),
        h('span', { class: 'rec-what' }, venueLink(c.townId, c.town, `rec-crowd-${k}-venue`), h('small', {}, `of ${c.capacity.toLocaleString('en-US')}${c.attendance >= c.capacity ? ', sold out' : ''} · ${showWord(c.kind)}`)),
        h('span', { class: 'rec-when' }, recordShow(c.week, c.day, c.town, `rec-crowd-${k}-show`)))), 'No shows yet.'),
      board('rec-stars', 'Peak Star Power', 'Each wrestler\'s highest, once, kept after leaving.', stars.map((x, k) => h('li', { class: 'rec-row', id: `rec-star-${k}` },
        rank(x.rank, stars), h('b', { class: 'rec-value num' }, String(x.sp)),
        h('span', { class: 'rec-what rec-who' }, g.world.wrestlers[x.id] ? face(x.id, 24) : null, billedName(x.id, x.name, `rec-star-${k}-name`),
          h('small', {}, g.world.promotion?.roster.includes(x.id) ? 'on the roster' : 'no longer on the roster')),
        h('span', { class: 'rec-when note' }, `Week ${calendarWeek(Math.max(1, x.week)).weekOfYear} · ${weekSpan(Math.max(1, x.week)).replace(/, \d{4}$/, '')}${calendarWeek(Math.max(1, x.week)).year !== season ? `, ${yearName(calendarWeek(Math.max(1, x.week)).year)}` : ''}`))), 'No Star Power recorded yet.'),
      // The feuds sold on a premise (D178), newest first: each names its premise and whether it paid off as the crowd wanted.
      g.world.premises ? board('rec-premises', 'Premise Feuds', 'Feuds sold on a premise, newest first, and whether the blowoff was the payoff the crowd wanted.', prem.map((x, k) => h('li', { class: 'rec-row', id: `rec-premise-${k}` },
        h('span', { class: `rec-rank premise-mark ${x.paidOff ? 'payoff' : x.paidOff === false ? 'nopayoff' : ''}` }, x.paidOff ? '✓' : x.paidOff === false ? '✗' : '·'),
        h('b', { class: 'rec-value' }, PREMISE_TITLE[x.kind]),
        h('span', { class: 'rec-what' }, `${x.a} vs ${x.b}`, h('small', {}, x.how === 'apart' ? 'ended before its blowoff' : x.paidOff ? 'paid off as the crowd wanted' : x.paidOff === false ? 'blown off, but not the payoff the crowd wanted' : 'blown off')),
        h('span', { class: 'rec-when note' }, `Week ${calendarWeek(x.week).weekOfYear} · ${weekSpan(x.week).replace(/, \d{4}$/, '')}`))), 'No premise feud has ended yet.') : null),
    g.cards?.length ? h('section', { class: 'rec-board pc-check', id: 'rec-cards', 'aria-labelledby': 'rec-cards-h' },
      h('h4', { class: 'rec-h', id: 'rec-cards-h' }, 'Picture Cards'),
      h('p', { class: 'note rec-what' }, 'The printer\'s checklist: every card handed out, by number, as it was printed.'),
      h('ol', { class: 'rec-list pc-checklist' }, g.cards.map((c) => h('li', { class: 'rec-row', id: `rec-card-${c.no}` },
        h('span', { class: 'rec-rank' }, String(c.no)), cardFront(c, 'pc-card pc-thumb'),
        h('span', { class: 'rec-what' }, billedName(c.id, c.name, `rec-card-${c.no}-name`), h('small', {}, c.kind === 'champion' ? `Champion · ${c.line}` : c.line)),
        h('span', { class: 'rec-when note' }, cardsLink(c, `rec-card-${c.no}-show`, `${dateShort(fromIsoDay(c.date))}, ${c.town}`)))))) : null,
    notes.length ? h('p', { class: 'note', id: 'records-notes' }, notes.join(' ')) : null);
}
/** The paper's record line (D162 part 2): an all-time record this week took outright, with the way to the Records. */
function recordLine(r: WeekReport): HTMLElement | null {
  const set = newRecords(game!.reports, r.week);
  if (!set.length) return null;
  const words = set.map((x) => x.board === 'match'
    ? `${x.now.a} vs ${x.now.b}, ${starText(x.now.official)}, is the promotion's best match, past ${x.was.a} vs ${x.was.b} (${starText(x.was.official)})`
    : `${x.now.attendance.toLocaleString('en-US')} in ${x.now.town} is the promotion's biggest crowd, past ${x.was.attendance.toLocaleString('en-US')} in ${x.was.town}`);
  return h('p', { class: 'fp-record', id: 'fp-record' }, h('span', { class: 'label' }, 'New promotion record'), ' ', `${words.join('; ')}.`, ' ',
    h('button', { class: 'link', id: 'fp-records', onclick: () => openRecords('all') }, ic('books', 13), 'The Records'));
}

type Reign = NonNullable<ReturnType<typeof titleOf>>['lineage'][number];
/** The reign a week's title change began (D167 slice 3): the new champion's, won that week. */
function reignOf(r: WeekReport): Reign | null {
  if (r.champ?.kind !== 'new') return null;
  return titleOf(game?.world)?.lineage.findLast((x) => x.won === r.week) ?? null;
}
/** How a reign began, in a line: the night, the town, from whom, the finish and the official stars. */
const wonLine = (x: Reign): string => `Won it ${nightLabel(x.won, x.day)} in ${townIn(game!.world, x.townId)}, ${x.from ? `from ${nameOf(x.from)}` : 'when it was vacant'}, ${x.finish}${x.starsRaw !== null ? `, ${starText(q4(x.starsRaw))} official` : ''}.`;
/**
 * A reign's photograph for the office wall (D167 slice 3), the same wherever it's shown: it's drawn from the champion's
 * ID with a fixed pose (only a mask changes it), so a turn or a birthday later doesn't retake it.
 */
function championPhoto(x: Reign, anim: boolean, cls: string): HTMLElement {
  const t = titleOf(game?.world);
  return raw(championPhotoSvg(x.holder, { masked: isMaskedRingName(nameOf(x.holder)) }, `Photograph: ${nameOf(x.holder)}${t ? `, ${t.name}` : ''}, from ${nightLabel(x.won, x.day)}`), `champ-pic ${cls}${anim ? ' pv-anim' : ''}`);
}
/** The Books' championship section, landed on from the wall. */
function openLineage(): void {
  openFile('books');
  const el = document.getElementById('lineage');
  if (el) { el.scrollIntoView({ block: 'start' }); el.focus({ preventScroll: true }); }
}
/**
 * The title changes hands (D167 slice 3): on the week's results, the new champion's photograph goes up on the office
 * wall beside the last few champions', once (it swings on its nail and settles; the flash goes off). The record says how
 * it was won; the Books keep the lineage with the same photographs.
 */
function titleWall(r: WeekReport): HTMLElement | null {
  const x = reignOf(r), t = titleOf(game?.world);
  if (!x || !t) return null;
  const k = t.lineage.indexOf(x), before = t.lineage.slice(Math.max(0, k - 3), k);
  return h('figure', { class: 'title-wall', id: 'title-wall', onclick: (e: Event) => skipReveal(e.currentTarget as HTMLElement) },
    h('div', { class: 'tw-wall' }, before.map((p) => championPhoto(p, false, 'tw-old')), championPhoto(x, firstReveal(`champ:${r.week}`), 'tw-new')),
    h('figcaption', { class: 'tw-copy' },
      h('span', { class: 'label' }, `On the office wall · ${t.name}`),
      h('b', { id: 'tw-name' }, `${nameOf(x.holder)}, champion`),
      h('span', { id: 'tw-line' }, wonLine(x)),
      before.length ? h('span', { class: 'note' }, `Beside ${before.length === 1 ? 'the last champion' : `the last ${countWord(before.length)} champions`}: ${listNames(before.map((p) => nameOf(p.holder)))}.`) : h('span', { class: 'note' }, 'The first photograph on the wall.'),
      h('button', { class: 'link', id: 'tw-lineage', onclick: openLineage }, ic('books', 13), 'The lineage in the Books')));
}
/** The championship's lineage (D138): every reign, newest first, dated, with how it began and ended. */
function lineageTable(): HTMLElement | null {
  const t = titleOf(game?.world);
  if (!t) return null;
  const ENDED: Record<string, string> = { lost: 'lost it', retired: 'retired', departed: 'left', released: 'released' };
  const HOW: Record<string, string> = { clean: 'clean', dirty: 'dirty' };
  return h('div', { class: 'stack', style: 'gap: 6px', id: 'lineage', tabindex: -1 },
    h('p', { class: 'lineage-now' }, `${championLine()}.`),
    h('details', { class: 'fold-note', id: 'title-rules' }, h('summary', {}, 'How the title changes hands'),
      h('p', { class: 'note' }, 'Only on a clean or a dirty win in a title match at a big show; a DQ or a no contest leaves it where it is, and the champion\'s leaving vacates it. Prestige follows the title matches\' official ratings.')),
    t.lineage.length ? h('div', { class: 'scroll' }, h('table', { id: 'lineage-table' },
      h('tr', {}, h('th', {}, 'Champion'), h('th', {}, 'Won'), h('th', {}, 'From'), h('th', { class: 'r' }, 'Defenses'), h('th', {}, 'Ended')),
      t.lineage.slice().reverse().map((r) => h('tr', {},
        // The night it was won opens that week's Show File (D168): the bill, the house and the photograph.
        h('td', { class: 'lineage-who' }, championPhoto(r, false, 'lineage-pic'), nameOf(r.holder)), h('td', {}, game!.reports.some((x) => x.week === r.won) ? h('button', { class: 'link', id: `lineage-night-${r.won}`, onclick: () => openShow(r.won, `lineage-night-${r.won}`) }, Cap(dated(r.won))) : Cap(dated(r.won)), ` in ${townIn(game!.world, r.townId)}, ${HOW[r.finish] ?? r.finish}${r.starsRaw !== null ? `, ${starText(q4(r.starsRaw))} official` : ''}`),
        h('td', {}, r.from ? nameOf(r.from) : 'vacant'), h('td', { class: 'r num' }, String(r.defenses)),
        h('td', {}, r.ended === undefined ? 'reigning' : `${ENDED[r.endedBy ?? ''] ?? r.endedBy}, ${dated(r.ended)}`))))) : null);
}

/** The weeks a long run's charts show (D135 S3): the occupancy grid fits about this many. */
const RECENT_WEEKS = 26;
/** A long run's years in the Books (D135 S3): each closed year, and this one so far. */
function yearsTable(): HTMLElement | null {
  const g = game!, rows: YearFacts[] = [...(g.reviews ?? []), ...(g.year ? [g.year] : [])];
  if (!rows.length) return null;
  return h('div', { class: 'scroll' }, h('table', { id: 'years-table' },
    h('tr', {}, h('th', {}, 'Year'), h('th', { class: 'r' }, 'Weeks'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Cash at the end'), h('th', {}, 'Best match'), h('th', { class: 'r' }, 'Blown off')),
    rows.slice().reverse().map((f) => h('tr', {},
      h('td', {}, `${yearName(f.year)}${g.year === f ? ' (so far)' : ''}`), h('td', { class: 'r num' }, String(f.weeks)), h('td', { class: 'r num' }, dollars(f.gate)),
      h('td', { class: 'r num' }, dollars(f.cashEnd)), h('td', {}, f.best ? `${f.best.a} vs ${f.best.b}, ${starText(f.best.official)}` : '—'), h('td', { class: 'r num' }, String(f.blowoffs))))));
}

// ---- the desk ---------------------------------------------------------------------

function desk(): HTMLElement {
  const w = game!.world;
  const s = step!;
  const glyph = s.kind === 'done' ? 'play' : s.kind !== 'decision' ? 'alert' : ({ owner: 'desk', cards: 'ticket', refusal: 'hand', recovery: 'alert', renewal: 'edit', broadcast: 'tv' } as const)[s.decision.kind];
  // The Cards open on the show itself (D191): the circuit and the week's dates, then the running order.
  const atCards = s.kind === 'decision' && s.decision.kind === 'cards';
  const head = atCards
    ? h('div', { class: 'desk-head show-head' }, weekSteps(), h('div', { class: 'show-title' }, h('h2', { id: 'desk-title', tabindex: -1 }, circuitWord()), h('span', { class: 'show-dates num' }, weekSpan(w.week + 1))))
    : h('div', { class: 'desk-head' }, weekSteps(), h('span', { class: 'label' }, weekLabel(w.week + 1)), h('div', { class: 'title-row' }, raw(iconSvg(glyph, 22), `desk-glyph g-${s.kind === 'decision' ? s.decision.kind : s.kind}`), h('h2', { id: 'desk-title', tabindex: -1 }, deskTitle(s))));
  let body: Child;
  deskBar = null;
  if (s.kind === 'done') body = runWeekPanel(s.result);
  else if (s.kind === 'invalid') body = invalidPanel(s.key, s.message);
  else if (s.kind === 'error') body = errorPanel(s.message);
  else body = decisionPanel(s.decision);
  // Built after the body, which creates this decision's draft and sets the desk's bar (D146).
  const bar = deskBar as BarSpec | null;
  deskBar = null;
  // The hand-off choices sit in the bar's Delegate… beside the one primary action (D180).
  const menu = s.kind === 'decision' ? delegateMenu(`${game!.world.week}:${s.decision.key}`) : null;
  if (bar && menu) {
    // Just before the primary action, so the two read together; at the end when the bar has none.
    const k = bar.actions.findIndex((x) => x instanceof HTMLElement && x.classList.contains('primary'));
    bar.actions = k < 0 ? [...bar.actions, menu] : [...bar.actions.slice(0, k), menu, ...bar.actions.slice(k)];
  }
  return h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' }, head, atCards ? showLine() : officeFold(), guideCoach(), plansStrip(), atCards ? null : officePriority(), body, s.kind === 'decision' ? (bar ? null : menu) : playAheadBox(), bar ? actionBar(bar) : null);
}
/** Whether the bar's Delegate… is open, kept across renders of the same step, and the step it was open on. */
let delegateOpen = false;
let delegateFor = '';
/** Delegate… (D180): the existing hand-off and play-ahead choices, opened over the bar. It closes when the step changes
 * (playing ahead moves through weeks without a decision), on Escape, and on a click outside it. */
function delegateMenu(stepKey: string): HTMLElement {
  if (stepKey !== delegateFor) { delegateOpen = false; delegateFor = stepKey; }
  return h('details', { class: 'delegate-menu', id: 'delegate-menu', open: delegateOpen, ontoggle: (e: Event) => { delegateOpen = (e.target as HTMLDetailsElement).open; } },
    h('summary', { class: 'dm-summary' }, 'Delegate…'),
    h('div', { class: 'dm-panel' }, delegationBox()));
}

/** The show a plan runs to, in words. */
function showName(week: number): string {
  return game && calendarWeek(week).isTentpole ? classic() : `the week ${wkNo(week)} big show`;
}
/** What the plans need from the page (D132 K3): names, blowoff eligibility, and who's on the roster after the Office. */
function planCtx(): PlanContext {
  const w = game!.world;
  const roster = step?.kind === 'decision' && step.decision.kind === 'cards' ? new Set(step.decision.view.roster.map((r) => r.id)) : new Set(w.promotion?.roster ?? []);
  return {
    name: nameOf,
    pronouns: pro,
    canBlowoff: (a, b, cd) => cd.kind !== 'loop' && (w.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b))?.program?.weeks ?? -1) >= C.BLOWOFF_MIN_WEEKS,
    available: (id) => roster.has(id),
    unavailable: (id) => unavailableWhy(id, roster),
    running: (a, b) => !!w.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b))?.program,
    built: (a, b) => w.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b))?.program?.weeks ?? 0,
    minWeeks: C.BLOWOFF_MIN_WEEKS,
  };
}
/** The house a Special Attraction adds where there's room (D164 step 5): demand goes as appeal^0.8. */
/** The house lift an attraction's appeal is worth where there's room (demand goes as appeal^0.8); his own, or the touring giant's. */
const attractionPct = (a: Attraction) => Math.round((Math.pow(1 + (a.appeal ?? ATTRACTION_APPEAL), 0.8) - 1) * 100);
/** A wrestler's Special Attraction record (D164 step 5), a public fact; null for everyone else. */
const attractionOf = (id: string): Attraction | null => game?.world.wrestlers[id]?.attraction ?? null;
/** "weeks 40–49 · 2 of 3 dates left" as it stands in `week`. */
function attractionDates(a: Attraction, week: number): string {
  const left = attractionDatesLeft(a, week);
  return `weeks ${a.from}–${a.to}${a.dates !== undefined && left !== null ? ` · ${left} of ${a.dates} date${a.dates === 1 ? '' : 's'} left` : ''}`;
}
/** Whether a bout has a Special Attraction who can work this week. */
const boutAttraction = (m: Pick<MatchBooking, 'wrestlers'>, week: number): string | null => m.wrestlers.find((x) => { const a = attractionOf(x); return a !== null && attractionOpen(a, week); }) ?? null;
/**
 * The card's attraction line (D164 step 5): who's on the poster and what he should add, or, in his window with dates
 * left, that he isn't on this card. Empty when the territory has none this week.
 */
/**
 * Whether an attraction's date this week is one the booker would have saved for a big show but can't (I245): not a big
 * show, fewer dates left than weeks in his window, and without him the roster is a bout short of the minimum card.
 */
function neededDate(id: string, a: Attraction, week: number): boolean {
  if (!game || calendarWeek(week).isBigShowWeek || (attractionDatesLeft(a, week) ?? Infinity) >= a.to - week + 1) return false;
  const w = game.world;
  const here = (w.promotion?.roster ?? []).filter((x) => w.wrestlers[x]!.status === 'active' && attractionOpen(w.wrestlers[x]!.attraction, week));
  const divs = (ids: string[]) => ids.map((x) => divOfId(x));
  return legalPairCount(divs(here.filter((x) => x !== id))) < Math.min(C.MIN_CARD_MATCHES, legalPairCount(divs(here)));
}
function attractionLine(card: Card, week: number): string {
  const on = card.matches.map((m) => boutAttraction(m, week)).find((x) => x !== null);
  if (on) {
    const a = attractionOf(on)!;
    const lift = blind() ? `${pro(on).He}'s on the poster, so the house should come up where there's room.` : `${pro(on).He}'s on the poster: about +${attractionPct(a)}% on the house where there's room.`;
    // A visiting star with terms (D192): paid from the Saturday's gate, and he doesn't lose without his manager's word.
    if (a.deal) return `In person: ${nameOf(on)}, ${a.hook}. ${lift} ${Cap(pro(on).his)} cut: ${termsText(a.deal)}. ${lossAgreedFor(a, week) || managerReply()?.agreed ? `${Cap(pro(on).his)} manager agreed to a loss tonight.` : `${pro(on).He} wins, or it ends in a disqualification or a draw: a loss needs ${pro(on).his} manager's word.`} This is one of ${pro(on).his} dates (${attractionDates(a, week)}).`;
    return `Special attraction: ${nameOf(on)}, ${a.hook}. ${lift} This week spends one of ${pro(on).his} dates (${attractionDates(a, week)}).${neededDate(on, a, week) ? ` It isn't a big show, but without ${pro(on).him} the roster can't fill the card, so ${bookerName()} spends the date rather than save it.` : ''}`;
  }
  const roster = game?.world.promotion?.roster ?? [];
  const idle = roster.find((x) => { const a = attractionOf(x); return a !== null && game!.world.wrestlers[x]!.status === 'active' && attractionOpen(a, week); });
  if (!idle) return '';
  const a = attractionOf(idle)!;
  return `Special attraction ${nameOf(idle)} isn't on this card (${attractionDates(a, week)}). The booker saves ${pro(idle).his} dates for big shows.`;
}
/**
 * Why a wrestler can't work this week, as the office knows it (Codex R10): gone from the promotion (and how), leaving
 * this week, suspended, or not fit to work. Null when he can work.
 */
function unavailableWhy(id: string, available: ReadonlySet<string>): string | null {
  const w = game!.world, x = w.wrestlers[id];
  if (!x || !(w.promotion?.roster ?? []).includes(id)) return x?.status === 'retired' ? 'has retired' : x?.status === 'released' ? 'was released' : x?.attraction ? 'has finished his tour of the territory' : 'has left the promotion';
  const week = w.week + 1, ov = lastOwnerView && lastOwnerView.calendar.week === week ? lastOwnerView : null;
  // A Special Attraction outside his window, or with his dates spent (D164 step 5).
  if (x.attraction && !attractionOpen(x.attraction, week)) return week < x.attraction.from ? `is a special attraction, in the territory from week ${x.attraction.from}` : 'has worked all his dates';
  if (ov && !ov.roster.some((r) => r.id === id)) return 'is leaving the promotion this week';
  if (game!.answers.owner?.release === id) return 'is being released this week';
  if (x.status === 'suspended' || ov?.roster.find((r) => r.id === id)?.status === 'suspended') return 'is suspended';
  if (!available.has(id)) return 'isn\'t fit to work this week';
  return null;
}
/** The cards as they stand at the Cards step: the draft, or the booker's proposal. */
function cardsNow(): WeekCards | null {
  if (step?.kind !== 'decision' || step.decision.kind !== 'cards') return null;
  return game!.draft?.key === 'cards' ? (game!.draft.value as WeekCards) : step.decision.proposal;
}
/**
 * The cards a played week will run, read back from its result (I141): every bout as booked on each night, after every
 * refusal and recovery was settled, and only the promos that ran. A substitution can change a bout from one loop night
 * to the next, so each night's version counts, once each (Codex R8); a bout reads as booked, never as a double-cross
 * turned it. This is what the plans are checked against before a week commits.
 */
function cardsRun(result: TickResult): WeekCards {
  const byCard = new Map<string, { id: string; kind: Card['kind']; matches: Array<{ index: number; m: MatchBooking }> }>();
  const seen = new Set<string>();
  for (const e of result.events) {
    if (e.type !== 'match_result') continue;
    const p = e.payload as { matchId: string; cardId: string; cardKind: Card['kind']; index: number; booked: { winner: string; finish: MatchBooking['finish']; minutes: number; blowoff: boolean } };
    const m: MatchBooking = { id: p.matchId, wrestlers: [e.participants[0]!, e.participants[1]!], plannedWinner: p.booked.winner, finish: p.booked.finish, minutes: p.booked.minutes, ...(p.booked.blowoff ? { blowoff: true } : {}) };
    const k = JSON.stringify([p.cardId, p.index, m]);
    if (seen.has(k)) continue;
    seen.add(k);
    const cd = byCard.get(p.cardId) ?? { id: p.cardId, kind: p.cardKind, matches: [] };
    byCard.set(p.cardId, cd);
    cd.matches.push({ index: p.index, m });
  }
  const segSeen = new Set<string>();
  const segs: SegmentBooking[] = result.events.filter((e) => e.type === 'segment' && e.payload.ran === true).map((e) => ({ id: String(e.payload.segmentId), wrestlerId: String(e.payload.wrestlerId), ...(e.payload.targetId ? { targetId: String(e.payload.targetId) } : {}) }))
    .filter((x) => { const k = JSON.stringify(x); if (segSeen.has(k)) return false; segSeen.add(k); return true; });
  // Running order kept (opener first, the main event last); a bout that changed between nights is listed beside itself.
  const cards = [...byCard.values()].map((cd) => ({ id: cd.id, kind: cd.kind, matches: cd.matches.sort((x, y) => x.index - y.index).map((x) => x.m) }));
  const loop = cards.find((cd) => cd.kind === 'loop') ?? { id: 'loop', kind: 'loop' as const, matches: [] };
  const big = cards.find((cd) => cd.kind !== 'loop');
  return { loop: { ...loop, segments: segs }, ...(big ? { big } : {}) };
}
/** The plans a played week would break, from what it will actually run. */
function runConflicts(result: TickResult): PlanConflict[] {
  if (!game?.plans?.length) return [];
  const wk = game.world.week + 1, cards = cardsRun(result), ctx = planCtx();
  return withScriptConflicts(planConflicts(game.plans, cards, wk, ctx), scriptConflicts(game.scripts ?? [], activePlans(game.plans, wk), cards, wk, ctx));
}
/** What a "Run anyway" covers: this save, this week, the cards that run and the plans (I141). Anything else asks again. */
function planKey(result: TickResult): string {
  const wk = game!.world.week + 1;
  return JSON.stringify([game!.world.identity.seed, game!.world.week, cardsRun(result), activePlans(game!.plans ?? [], wk), scriptBeats(game!.scripts ?? [], wk).map((x) => [x.script.id, x.beat, x.blowoff])]);
}
/** A week that breaks a plan, waiting on the owner's word. Not saved: a reload asks again. */
let planAsk: { key: string; conflicts: PlanConflict[] } | null = null;
/** The run the owner said to go ahead with in spite of a plan; any change to it asks again. */
let planAck: string | null = null;
/**
 * The one plan check (Codex, I141): a week about to commit is checked against the plans, from the cards it will
 * actually run, whichever button got it here. True when it stops to ask: the week's decisions stay as they are.
 */
function planStops(result: TickResult): boolean {
  const conflicts = runConflicts(result);
  if (!conflicts.length) return false;
  const key = planKey(result);
  if (planAck === key) return false;
  planAsk = { key, conflicts };
  return true;
}
/** Apply a plan's fix to the cards as they are now (I141): the draft at the Cards step, or the approved cards after. */
/** The plan conflicts as things stand: the cards being decided, or the week ready to run. */
function conflictsNow(): PlanConflict[] {
  if (!game?.plans?.length) return [];
  if (step?.kind === 'done') return runConflicts(step.result);
  const cards = cardsNow();
  if (!cards) return [];
  const wk = game.world.week + 1, ctx = planCtx();
  return withScriptConflicts(planConflicts(game.plans, cards, wk, ctx), scriptConflicts(game.scripts ?? [], activePlans(game.plans, wk), cards, wk, ctx));
}
function applyPlanFix(c0: PlanConflict): void {
  // Recomputed now (Codex R9): a beat changed since the warning was shown gets today's fix, not the old one.
  const c = c0.fix && 'edits' in c0.fix ? (conflictsNow().find((x) => x.plan.id === c0.plan.id && x.fix && 'edits' in x.fix) ?? null) : c0;
  if (!c) { planAsk = null; cardsNotice = `Already as planned: ${planText(c0.plan, planCtx(), showName)}.`; focusAfter = 'plans-strip'; render(); return; }
  const fix = c.fix;
  if (!fix || !game) return;
  planAsk = null;
  view = 'week';
  const note = `Fixed for your plan: ${planText(c.plan, planCtx(), showName)}.`;
  if ('edits' in fix) {
    const now = cardsNow();
    if (now) { setDraft('cards', applyEdits(now, fix.edits), false); cardsNotice = note; }
    else if (game.answers.cards) { game.answers = { ...game.answers, cards: applyEdits(game.answers.cards, fix.edits) }; addMine(fix.edits.map((x) => x.id)); afterChange(); }
    focusAfter = 'plans-strip';
    save(); render();
    return;
  }
  if ('reschedule' in fix) { rescheduleScript(fix.reschedule); return; }
  if (fix.start) { bookPair(fix.book[0], fix.book[1]); return; }
  if (step?.kind !== 'decision' || step.decision.kind !== 'cards' || !step.decision.proposal.big) return;
  const n = step.decision.proposal.big.matches.length;
  builds = { ...builds, week: game.world.week + 1, big: { slots: [{ wrestlers: fix.book, blowoff: true, blowoffBy: 'owner' }, ...new Array<BoutPlan | null>(n - 1).fill(null)], active: 0, pick: 'feuds', problems: [], fixes: [], listOpen: false }, started: true };
  cardTab = 'big';
  focusAfter = 'bout-title';
  save(); render();
}
/** Run the week now, if it's ready and nothing stops it. */
function runReadyWeek(): void {
  if (step?.kind === 'done') commitWeek(step.result);
  else render();
}
/**
 * "Your plans" (D132 K3, I141), at the head of the desk whenever a plan is running: each plan in a line; where the
 * cards break one (the draft at the Cards step, the cards that will run once they're approved), why, with its
 * one-click fix; and the question when a week about to run breaks one.
 */
function plansStrip(): HTMLElement | null {
  const g = game;
  if (!g || !step || screen !== 'play') return null;
  const wk = g.world.week + 1, live = activePlans(g.plans ?? [], wk);
  if (!live.length) return null;
  const ctx = planCtx();
  const building = !!(builds.week === wk && (touched(builds.loop) || touched(builds.big)));
  const atCards = step.kind === 'decision' && step.decision.kind === 'cards';
  const cards = atCards && !building ? cardsNow() : null;
  // At the Office there are no cards yet, but a wrestler who can't work this week is already known (Codex R10).
  const clashes = step.kind === 'done' ? runConflicts(step.result) : cards ? withScriptConflicts(planConflicts(live, cards, wk, ctx), scriptConflicts(g.scripts ?? [], live, cards, wk, ctx))
    : live.map((p) => unavailableConflict(p, ctx)).filter((x): x is PlanConflict => x !== null);
  const fixBtn = (c: PlanConflict, at = 'plan-fix') => {
    if (!c.fix) return null;
    // Reschedule only when there's somewhere to move it; otherwise say why (Codex R9).
    if ('reschedule' in c.fix) { const r = reschedulePlan(c.fix.reschedule); if ('why' in r) return h('span', { class: 'note', id: `${at}-why-${c.plan.id}` }, r.why); }
    return ('edits' in c.fix) || ('reschedule' in c.fix) || atCards ? h('button', { class: 'link', id: `${at}-${c.plan.id}`, onclick: () => applyPlanFix(c) }, c.fix.label) : null;
  };
  const ask = planAsk && step.kind === 'done' && planAsk.key === planKey(step.result) ? planAsk : null;
  return h('aside', { class: 'plans-strip', id: 'plans-strip', tabindex: -1, 'aria-label': 'Your plans' },
    ask ? h('div', { class: 'msg warn plan-ask', id: 'plan-ask', tabindex: -1, role: 'alert' },
      h('p', {}, h('b', {}, 'Before this week runs: '), ask.conflicts.length === 1 ? 'it breaks one of your plans.' : `it breaks ${ask.conflicts.length} of your plans.`),
      h('ul', { class: 'plain' }, ask.conflicts.map((c) => h('li', {}, h('b', {}, planText(c.plan, ctx, showName)), ': ', c.text, ' ', fixBtn(c, 'plan-askfix')))),
      h('div', { class: 'row' },
        h('button', { class: 'ghost', id: 'plan-anyway', onclick: () => {
          // Revalidated on acceptance: what runs now must be what was asked about (Codex, I141).
          if (step?.kind !== 'done') { planAsk = null; render(); return; }
          const key = planKey(step.result);
          if (key !== ask.key) { planAsk = null; planStops(step.result); focusAfter = 'plan-ask'; render(); return; }
          planAck = key; planAsk = null; runReadyWeek();
        } }, 'Run anyway'),
        g.answers.cards ? h('button', { id: 'plan-change-cards', onclick: () => { planAsk = null; changeAnswer('cards'); } }, 'Change the cards') : null,
        h('button', { class: 'link', id: 'plan-cancel', onclick: () => { planAsk = null; focusAfter = 'plans-strip'; render(); } }, 'Not yet'))) : null,
    ask ? null : h('div', { class: 'row plans-head' }, h('b', {}, ic('flag', 14), 'Your plans'), building ? h('span', { class: 'note' }, 'checked when you finish the card or hand it off') : null),
    ask ? null : h('ul', { class: 'plain' }, live.map((p) => {
      const c = clashes.find((x) => x.plan.id === p.id);
      const last = p.until === wk;
      const checked = step!.kind === 'done' || cards !== null;
      return h('li', { id: `plan-${p.id}`, class: c ? 'clash' : '' },
        h('span', {}, planText(p, ctx, showName)), ' ',
        c ? [h('span', { class: 'bad' }, `· ${c.text} `), fixBtn(c)] : h('span', { class: 'note' }, checked ? (last ? '· this week ✓' : '· on track ✓') : last ? '· this week' : ''),
        ' ', h('button', { class: 'link unpin', id: `unpin-${p.id}`, 'aria-label': `Unpin: ${planText(p, ctx, showName)}`, onclick: () => { g.plans = (g.plans ?? []).filter((x) => x.id !== p.id); dropScriptOf(p.id); focusAfter = 'plans-strip'; afterScriptChange(); } }, 'Unpin'));
    })));
}
/**
 * Book a pairing this week (D133 L1): into the loop card's builder, as its main event when that slot is free, else the
 * slot being built or the first open one. The player then chooses (or hands the booker) the winner, finish and length.
 */
function bookPair(a: string, b: string): void {
  if (placePair(a, b)) { save(); }
  render();
}
/** Put a pair on this week's loop card builder (bookPair), without saving or rendering; false if it couldn't. */
function placePair(a: string, b: string): boolean {
  if (!game || step?.kind !== 'decision' || step.decision.kind !== 'cards') return false;
  const n = step.decision.proposal.loop.matches.length;
  const cur = touched(builds.loop) ? builds.loop! : null;
  const slots = cur ? [...cur.slots] : new Array<BoutPlan | null>(n).fill(null);
  if (slots.some((x) => x?.wrestlers && pairKeyOf(x.wrestlers[0], x.wrestlers[1]) === pairKeyOf(a, b))) { cardTab = 'loop'; view = 'week'; focusAfter = 'bout-title'; return false; }
  const at = slots[0] === null ? 0 : cur && slots[cur.active] === null ? cur.active : slots.findIndex((x) => x === null);
  if (at < 0) { cardsNotice = 'The loop card is full: clear a bout to book this pairing.'; return false; }
  slots[at] = { wrestlers: [a, b] };
  builds = { ...builds, week: game.world.week + 1, started: true, loop: { ...(cur ?? { pick: 'feuds' as const, problems: [], fixes: [] }), slots, active: at, listOpen: false, problems: [], fixes: [] } };
  cardTab = 'loop';
  view = 'week';
  focusAfter = 'step-winner';
  return true;
}
/** A Classic headliner candidate (D133 L1): a running feud, or a new pairing started this week. */
interface Headliner { a: string; b: string; running: boolean; weeks: number; /** When to start it: now for a running feud; for a new pairing, the week that brings the most heat into the Classic. */ start: number; /** A new pairing's last week to start and still be ready, booked every week from then. */ lastStart: number; /** Past MAX_RUN by the Classic: its heat drains, but it can still be blown off. */ stale: boolean; /** Running feuds a new pairing could end. */ breaks?: Array<[string, string]>; /** The booker's stars as the Classic's main event, with the heat it goes in with. */ stars: number | null; heatIn: number; heatNow: number | null; /** Its appeal as the Classic's main event (§5.2), with the heat it goes in with: what it adds to the house. */ draw: number; tags: string[] }
/** The shortlist, worked out once per campaign, view and week (Codex R8: never carried into another campaign). */
let headlinerMemo: { key: string; view: BookerView; list: Headliner[] } | null = null;
/** The view with a pair's heat set to `heat`: what the booker's forecasts read when the pair goes in with that heat. */
const withHeat = (pv: BookerView, a: string, b: string, heat: number): BookerView => ({ ...pv, pairs: new Map(pv.pairs).set(pairKeyOf(a, b), { ...(pv.pairs.get(pairKeyOf(a, b))!), estHeat: heat }) });
/** The booker's view with a pairing's feud starting in week `start` (for projecting a pairing that hasn't started). */
const startedView = (pv: BookerView, a: string, b: string, start: number): BookerView => ({ ...pv, pairs: new Map(pv.pairs).set(pairKeyOf(a, b), { ...(pv.pairs.get(pairKeyOf(a, b))!), program: { startWeek: start, weeks: 0 } }) });
const loopNightsOf = (wk: number) => weekNights(calendarWeek(wk)).filter((n) => n.card === 'loop').length;
/**
 * A pairing's projection to the Classic in week `end` (D133 L1), booked together every week from its start: a running
 * feud from now; a new pairing from the start week that brings the most heat into the Classic (too early and it runs
 * stale, its heat draining; too late and it hasn't built). Null if it can't be blown off there whenever it starts.
 */
function toClassic(pv: BookerView, a: string, b: string, now: number, end: number): { start: number; path: HeatPathWeek[]; at: HeatPathWeek } | null {
  const pair = pv.pairs.get(pairKeyOf(a, b));
  if (!pair) return null;
  const f = boutForecast(pv, { kind: 'loop', wrestlers: [a, b], label: positionLabel(4, 6), minutes: 15, matchCount: 6 }, C);
  const stars = f?.stars.mid ?? 2.25;
  if (pair.program) {
    const path = heatPath(pv, a, b, pv.calendar.week, end, stars, C, loopNightsOf);
    const at = path.find((x) => x.week === end);
    return at && at.canEnd ? { start: now, path, at } : null;
  }
  let best: { start: number; path: HeatPathWeek[]; at: HeatPathWeek } | null = null;
  for (let st = now; st <= end - C.BLOWOFF_MIN_WEEKS; st++) {
    const path = heatPath(startedView(pv, a, b, st), a, b, st, end, stars, C, loopNightsOf);
    const at = path.find((x) => x.week === end);
    if (at && at.canEnd && (!best || at.heatIn > best.at.heatIn + 1e-9)) best = { start: st, path, at };
  }
  return best;
}
/**
 * Two or three pairings that could headline the Classic (D133 L1): only those that can be blown off there without
 * going stale: a running feud booked every week from now, or a new pairing started in its window. Picked for different reasons, kept apart: the best shot at the 4★ goal
 * (the booker's forecast for a Classic main event, with the heat it goes in with; not on Hard), the hottest going in (a
 * running feud: the crowd's investment), and the biggest draw (its appeal as the Classic's main event, §5.2). A new pairing counts only for wrestlers not already in a feud that could headline.
 */
function headlinerCandidates(): Headliner[] {
  const g = game!, pv = plannerView();
  const now = g.world.week + 1, end = classicWeek();
  if (!pv || now > end) return [];
  const key = `${g.world.identity.seed}|${g.world.week}|${step?.kind === 'decision' ? step.decision.key : step?.kind}|${level()}|${JSON.stringify(g.answers.owner ?? null)}`;
  if (headlinerMemo?.key === key && headlinerMemo.view === pv) return headlinerMemo.list;
  const mainLabel = positionLabel(5, 6), mainHype = defaultAllocation(Array.from({ length: 6 }, (_, k) => positionLabel(k, 6)), C)[5]!.hype;
  const desk = deskRoster();
  const sp = new Map(pv.roster.filter((r) => !desk || desk.available.has(r.id)).map((r) => [r.id, r.starPower]));
  const evals: Headliner[] = [];
  for (const pair of pv.pairs.values()) {
    if (!sp.has(pair.a) || !sp.has(pair.b) || !canMeet(pair.a, pair.b)) continue;
    const running = !!pair.program;
    const tc = toClassic(pv, pair.a, pair.b, now, end);
    if (!tc) continue;
    const { start, at } = tc;
    // Stars and draw both read the heat the pair goes in to the Classic with, as the heat label does (Codex R8). On Hard
    // the office has only today's heat to go on.
    const heat = blind() ? pair.estHeat : at.heatIn;
    const view = withHeat(running ? pv : startedView(pv, pair.a, pair.b, start), pair.a, pair.b, heat);
    const f0 = forecastBout({ view }, 'tentpole', [pair.a, pair.b], 0, 6, 20);
    const stars = f0 ? forecastBout({ view }, 'tentpole', [pair.a, pair.b], 0, 6, f0.recommended)?.stars.mid ?? null : null;
    const draw = boutDrawEstimate(view, [pair.a, pair.b], mainLabel, fHype(mainHype, 6, pair.storyAngle === true), C);
    evals.push({ a: pair.a, b: pair.b, running, weeks: pair.program?.weeks ?? 0, start, lastStart: end - C.BLOWOFF_MIN_WEEKS, stale: at.stale, stars, heatIn: at.heatIn, heatNow: running ? pair.estHeat : null, draw, tags: [] });
  }
  // A new pairing can displace the feuds its wrestlers are in now: each keeps only while its pair works together every
  // week. Every one of them is named (a wrestler can be in two, kept by a promo), Codex R8.
  const feudsOf = new Map<string, string[]>();
  for (const p of pv.pairs.values()) if (p.program) { feudsOf.set(p.a, [...(feudsOf.get(p.a) ?? []), p.b]); feudsOf.set(p.b, [...(feudsOf.get(p.b) ?? []), p.a]); }
  const pool = evals.map((x) => (x.running ? x : { ...x, breaks: [x.a, x.b].flatMap((id) => (feudsOf.get(id) ?? []).map((o) => [id, o] as [string, string])) }));
  const picked: Headliner[] = [];
  const add = (x: Headliner | undefined, tag: string) => {
    if (!x) return;
    const had = picked.find((y) => y.a === x.a && y.b === x.b);
    if (had) had.tags.push(tag); else picked.push({ ...x, tags: [tag] });
  };
  const byStars = pool.filter((x) => x.stars !== null).sort((x, y) => y.stars! - x.stars!);
  if (!blind()) add(byStars[0], 'Best shot at 4★');
  // The hottest is a running feud: the crowd's investment, not a projection for a pairing that hasn't started. On Hard
  // the office ranks by what it can see now, the heat letter.
  add(blind() ? [...pool].filter((x) => x.running).sort((x, y) => (y.heatNow ?? 0) - (x.heatNow ?? 0))[0] : [...pool].filter((x) => x.running).sort((x, y) => y.heatIn - x.heatIn)[0], blind() ? 'Hottest now' : 'Hottest going in');
  add([...pool].sort((x, y) => y.draw - x.draw)[0], 'Biggest draw');
  // A place left over (one pairing took two badges) goes to a credible pairing with a reason the others don't have
  // (D182): a running feud the crowd already cares about, one that needs fewer weeks before the Classic than any picked,
  // or a new pairing that breaks none of your feuds. Credible: not stale, and on Normal within 0.75★ of the best shot.
  const same = (x: Headliner, y: Headliner) => x.a === y.a && x.b === y.b;
  const credible = (x: Headliner) => !x.stale && (blind() || x.stars === null || (byStars[0]?.stars ?? 0) - x.stars <= 0.75);
  const free = () => pool.filter((x) => credible(x) && !picked.some((y) => same(x, y)));
  const runway = (x: Headliner) => end - x.start;
  const spare: Array<[string, () => Headliner | undefined]> = [
    ['Already hot', () => free().filter((x) => x.running).sort((x, y) => (blind() ? (y.heatNow ?? 0) - (x.heatNow ?? 0) : y.heatIn - x.heatIn))[0]],
    ['Needs less runway', () => free().filter((x) => runway(x) < Math.min(...picked.map(runway))).sort((x, y) => runway(x) - runway(y) || (y.stars ?? 0) - (x.stars ?? 0))[0]],
    ['Keeps your other feuds intact', () => free().filter((x) => !x.running && !x.breaks?.length).sort((x, y) => (blind() ? y.draw - x.draw : (y.stars ?? 0) - (x.stars ?? 0)))[0]],
  ];
  for (const [tag, find] of spare) { if (picked.length >= 3) break; const x = find(); if (x) picked.push({ ...x, tags: [tag] }); }
  for (const x of blind() ? [...pool].sort((x, y) => y.draw - x.draw) : byStars) { if (picked.length >= 3) break; if (!picked.some((y) => same(x, y))) picked.push({ ...x, tags: [] }); }
  headlinerMemo = { key, view: pv, list: picked.slice(0, 3) };
  return headlinerMemo.list;
}
/** The headliner plan, if one is running. */
const headlinerPlan = (): Plan | undefined => game?.plans?.find((p) => p.headliner && !p.result && p.until >= game!.world.week + 1);
/** Make a pairing the Classic's headliner: one end plan for the Classic, replacing any earlier headliner or plan for the pair. */
function pinHeadliner(a: string, b: string): void {
  const g = game!, now = g.world.week + 1, end = classicWeek();
  // Laid out week by week to the Classic (D134 M2), from the week it should start; a clash with another script keeps it a plan only.
  const pv = plannerView(), tc = pv ? toClassic(pv, a, b, now, end) : null;
  const start = tc ? tc.start : now;
  focusAfter = 'headliner';
  if (!scriptClash([a, b], start, end)) { g.scripts = (g.scripts ?? []).filter((x) => !x.headliner); addScript(a, b, start, end, true); return; }
  const p: Plan = { id: `headliner-${a}-${b}`, kind: 'end', who: [a, b], until: end, made: now, headliner: true };
  g.plans = [...(g.plans ?? []).filter((x) => x.result || !(x.headliner || (x.who.length === 2 && pairKey(x.who[0]!, x.who[1]!) === pairKey(a, b)))), p];
  save(); render();
}
/** Booked together on the cards as they stand (a match, or a promo one cuts on the other). */
function bookedTogether(a: string, b: string): boolean | null {
  const cards = cardsNow();
  if (!cards) return null;
  const k = pairKeyOf(a, b);
  const built = (['loop', 'big'] as const).some((w) => builds[w]?.slots.some((x) => x?.wrestlers && pairKeyOf(x.wrestlers[0], x.wrestlers[1]) === k));
  return built || [cards.loop, cards.big].some((cd) => cd && (cd.matches.some((m) => pairKeyOf(m.wrestlers[0], m.wrestlers[1]) === k) || (cd.segments ?? []).some((x) => x.targetId !== undefined && pairKeyOf(x.wrestlerId, x.targetId) === k)));
}
/**
 * The December plan (D133 L1), at the head of the Feuds tab: with no headliner, the shortlist, each with Make it the
 * headliner (and, at the Cards, Book this pairing); with one, where it stands at each big show to the Classic and the
 * next thing it needs.
 */
/** December's shortlist is searched from October, or once the player asks for it (D135 S3): a January search is costly and early. */
/** The Classic the player asked to look for a headliner for early, if any (it lapses with that Classic). */
let decemberAsked: number | null = null;
/**
 * December's shortlist and strip show for this year's Classic from October (week 40), or once asked for (D135 S3). In
 * week 52 the next Classic is a year away: the window is closed, though the next Classic's date is known (Codex R9).
 */
const decemberOpen = (): boolean => {
  const now = game!.world.week + 1, classicWk = classicWeek();
  return decemberAsked === classicWk || (calendarWeek(now).weekOfYear >= 40 && calendarWeek(classicWk).year === calendarWeek(now).year);
};
/**
 * Open a shortlisted feud (D159, flow pass 2): a running one at its place in the Feuds list, a new pairing in the
 * planner, each with a link back to the same candidate in the shortlist.
 */
let shortlistBack: string | null = null;
function openShortlistFeud(a: string, b: string, running: boolean, start: number): void {
  shortlistBack = `cand-${a}-${b}`;
  if (running) { focusAfter = `feud-item-${pairKey(a, b)}`; render(); return; }
  // The shortlist is for the Classic (D181): the planner opens at it, starting in the shortlist's best week.
  const ends = endOptions(a, b), end = classicWeek(), now = game!.world.week + 1;
  plannerForm = { a, b, end: ends.includes(end) ? end : ends.at(-1) ?? null, ...(start > now ? { start } : {}) };
  focusAfter = 'planner-end';
  render();
}
/** The link back to the shortlist, where a shortlisted feud was opened from. */
const shortlistBackLink = () => (shortlistBack ? h('button', { class: 'link', id: 'shortlist-back', onclick: () => { const to = shortlistBack!; shortlistBack = null; plannerForm = null; focusAfter = document.getElementById(to) ? to : 'headliner'; render(); } }, ic('back', 13), 'Back to the shortlist') : null);
/**
 * Three Saturdays in the Feuds tab (D192): his dates and their towns, then the locals who've faced him, each with that
 * first match's house and stars (what his manager reads) and their Star Power since the takeover (the star ending).
 */
function visitorPanel(): HTMLElement | null {
  const g = game!, sc = g.scenario, x = THREE_SATURDAYS, id = sc.visitor;
  const a = id ? g.world.wrestlers[id]?.attraction : undefined;
  if (!id || !a) return null;
  const worked = new Set(a.worked ?? []);
  const sats = satSaturdays().filter((s) => x.dates.includes(s.week));
  const faced = (a.met ?? []).filter((m) => g.world.promotion?.roster.includes(m.id));
  const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
  return h('section', { class: 'panel headliner', id: 'visitor-panel' },
    h('h3', {}, `${nameOf(id)} in person`),
    h('p', { class: 'note' }, `${Cap(a.hook)}. Star Power ${spOf(id)}. ${worked.size >= x.dates.length ? 'His dates are done.' : `He works ${sats.filter((s) => !worked.has(s.week)).map((s) => `${saturdayWords(s.week)} in ${townAt(s.townIndex)}`).join(', ')}.`}`),
    faced.length ? h('div', { class: 'scroll' }, h('table', { class: 'visitor-faced', id: 'visitor-faced' },
      h('tr', {}, h('th', {}, 'Faced him'), h('th', {}, 'First match'), h('th', { class: 'r' }, 'House'), h('th', { class: 'r' }, 'Stars'), h('th', { class: 'r' }, 'Star Power since the takeover')),
      faced.map((m) => h('tr', {}, h('th', { scope: 'row' }, who(m.id)), h('td', {}, `week ${wkNo(m.week)}`), h('td', { class: 'r num' }, m.house.toLocaleString('en-US')), h('td', { class: 'r num' }, starsText(m.stars)),
        h('td', { class: `r num ${satGain(m.id) >= x.starGain ? 'good' : ''}` }, `${spOf(m.id)} (${signed(satGain(m.id))})`)))))
      : h('p', { class: 'note' }, `Nobody has faced him yet. Whoever does, then headlines week ${wkNo(x.endWeek)}'s Saturday ${x.starGain} Star Power better than at the takeover, is the local star the run is looking for.`),
    a.manager && faced.length ? h('p', { class: 'note' }, managerTerms(a.manager)) : null);
}
function headlinerPanel(): HTMLElement | null {
  if (champRun() || beltRun()) return championPanel();
  if (tvRun()) return stationPanel();
  if (satRun()) return visitorPanel();
  const g = game!, now = g.world.week + 1, end = classicWeek();
  if (now > end || screen !== 'play') return null;
  if (!headlinerPlan() && !decemberOpen()) return h('section', { class: 'panel headliner', id: 'headliner' },
    h('h3', {}, `${Cap(classicShort())}'s headliner`),
    h('p', { class: 'note' }, `The office starts looking for ${classic()}'s headliner in October. You can lay a feud out to week ${wkNo(end)} in the planner any time.`),
    h('button', { id: 'december-early', onclick: () => { decemberAsked = classicWeek(); render(); } }, 'Look for candidates now'));
  const atCards = step?.kind === 'decision' && step.decision.kind === 'cards';
  const hp = headlinerPlan();
  const names = (a: string, b: string) => `${nameOf(a)} vs ${nameOf(b)}`;
  const bookBtn = (a: string, b: string, start = now) => (atCards && start <= now && bookedTogether(a, b) === false ? h('button', { id: `book-pair-${a}-${b}`, onclick: () => bookPair(a, b) }, ic('edit', 13), 'Book this pairing') : null);
  if (hp) {
    const [a, b] = hp.who as [string, string];
    const rel = g.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(a, b));
    const running = !!rel?.program;
    const pv = plannerView();
    const tc = pv ? toClassic(pv, a, b, now, end) : null;
    const start = tc ? tc.start : null;
    const path = tc ? tc.path.filter((x) => x.big && x.week >= now) : [];
    const together = bookedTogether(a, b);
    const atClassic = path.find((x) => x.week === end);
    const need = now === end ? (together ? 'Tonight: it\'s on the card. Make it the main event\'s blowoff.' : 'Tonight: book it as the main event and end it.')
      : !running ? (start === null ? 'It\'s too late to start this feud and end it at the Classic: choose another.'
        : start > now ? (together ? `Booked together this week, it starts earlier than the office advises: by the Classic it will have run stale, its heat draining. Week ${wkNo(start)} is the best start.` : `Start it in week ${wkNo(start)}: that brings the most heat into the Classic. Earlier and it runs stale; later and it hasn't built.`)
        : together ? 'Booked together this week: the feud starts.' : `Start it: book them together this week (a match, or a promo one cuts on the other).${atClassic && start === end - C.BLOWOFF_MIN_WEEKS ? ' This is the last week it can start and still be ready.' : ''}`)
      : together === false ? 'Book them together this week, or the feud ends.' : together ? 'On the card together this week ✓. Keep booking them every week.' : 'Book them together at the Cards this week: a feud ends in any week they don\'t work together.';
    return h('section', { class: 'headliner', id: 'headliner', tabindex: -1, 'aria-labelledby': 'headliner-title' },
      h('div', { class: 'row', style: 'justify-content: space-between' }, h('b', { id: 'headliner-title' }, `Your headliner for ${classic()}`),
        h('button', { class: 'link', id: 'headliner-change', onclick: () => { g.plans = (g.plans ?? []).filter((x) => x.id !== hp.id); g.scripts = (g.scripts ?? []).filter((x) => `script-${x.id}` !== hp.id); focusAfter = 'headliner'; afterScriptChange(); } }, 'Choose another')),
      h('div', { class: 'fp-head' }, pairFaces(a, b, 22), h('b', {}, names(a, b)), h('span', { class: 'note' }, running ? ` · ${rel!.program!.weeks} wk built` : ' · not started')),
      path.length ? h('ul', { class: 'plain hl-steps', id: 'headliner-steps' }, path.map((x) => h('li', { class: x.week === now ? 'now' : '' },
        h('b', {}, x.week === end ? Cap(classicShort().replace(/^the /, '')) : `Week ${wkNo(x.week)}`), ' · ',
        x.canEnd ? `${x.week === end ? 'the payoff' : 'a payoff date'} · ${payoffDate(x.week)}` : `still building (${x.built} of ${C.BLOWOFF_MIN_WEEKS} weeks)`,
        x.stale ? h('span', { class: 'bad' }, ' · stale') : null, !blind() && x.week === end ? h('span', { class: 'note' }, ` · heat about ${x.heatIn.toFixed(2)} going in`) : null))) : null,
      h('p', { class: together === false || (!running && start !== null && start <= now && !together) || (!running && start !== null && start > now && together) ? 'warn-line' : 'note', id: 'headliner-need' }, h('b', {}, 'Next: '), need),
      bookBtn(a, b, start ?? end + 1));
  }
  const list = headlinerCandidates();
  if (!list.length) return h('section', { class: 'headliner', id: 'headliner', tabindex: -1 }, h('b', {}, `${Cap(classicShort().replace(/^the /, ''))} headliner`), h('p', { class: 'note' }, 'No pairing on the roster can be built and blown off there in time any more.'));
  return h('section', { class: 'headliner', id: 'headliner', tabindex: -1, 'aria-labelledby': 'headliner-title' },
    h('b', { id: 'headliner-title' }, `Plan December: who headlines ${classic()}?`),
    h('p', { class: 'note' }, 'Each is eligible for a payoff there if they work together every week. Stars win the rating goal; heat fills the house.'),
    h('ul', { class: 'plain hl-list', id: 'headliner-list' }, list.map((x) => h('li', { id: `cand-${x.a}-${x.b}`, tabindex: -1 },
      h('div', { class: 'fp-head' }, pairFaces(x.a, x.b, 22), h('b', {}, names(x.a, x.b))),
      x.tags.length ? h('div', { class: 'row fp-tags' }, x.tags.map((t) => h('span', { class: `badge ${t.startsWith('Best') ? 'tag-paper' : t.startsWith('Hottest') || t === 'Already hot' ? 'tag-hot' : t.startsWith('Biggest') ? 'tag-draw' : 'tag-spare'}` }, t))) : null,
      // Three aligned lines (D159, flow pass 2), so a rating outlook and a timing risk read as the trade-off they are.
      h('div', { class: 'hl-rows num' },
        blind() ? null : [h('span', { class: 'so-k' }, 'Rating outlook'), h('span', { class: 'so-v' }, x.stars !== null ? `about ${starText(q4(x.stars))} on paper as ${classicShort()}'s main event, with that heat` : '—')],
        h('span', { class: 'so-k' }, 'Heat'), h('span', { class: 'so-v' }, blind() ? (x.heatNow !== null ? `${feudGrade(x.heatNow)} now` : 'none yet: a new pairing') : `about ${x.heatIn.toFixed(2)} going in${x.running ? '' : ', if it starts on time'}`),
        h('span', { class: 'so-k' }, 'Timing risk'), h('span', { class: `so-v${x.stale || x.breaks?.length ? ' warn' : ''}` }, x.running
          ? (x.stale ? `stale by December: ${x.weeks + end - now} weeks built by then, its heat draining` : `none: fresh in December, ${x.weeks + end - now} weeks built by then`)
          : [`a new pairing: best start ${x.start > now ? `week ${wkNo(x.start)}` : 'this week'}${x.lastStart > x.start ? `, last start week ${wkNo(x.lastStart)}` : x.lastStart === now ? ', and this is the last week it can start' : ''}`,
            x.breaks?.length ? `; it could end ${x.breaks.map(([p, q]) => `${nameOf(p)} vs ${nameOf(q)}`).join(' and ')}, unless ${x.breaks.length === 1 ? 'that pair keeps' : 'those pairs keep'} working together each week too (a promo counts)` : '']),
      ),
      h('div', { class: 'row' }, h('button', { id: `headline-${x.a}-${x.b}`, onclick: () => pinHeadliner(x.a, x.b) }, ic('flag', 13), 'Make it the headliner'), bookBtn(x.a, x.b, x.start),
        h('button', { class: 'link', id: `open-feud-${x.a}-${x.b}`, onclick: () => openShortlistFeud(x.a, x.b, x.running, x.start) }, x.running ? 'Open feud' : 'Lay it out'))))));
}

/** A pairing for the First Champion's belt (D168): to crown its first champion, or to challenge him at the first defense. */
interface TitleCandidate { a: string; b: string; running: boolean; weeks: number; stars: number | null; heat: number; draw: number; tags: string[] }
let titleCandMemo: { key: string; view: BookerView; list: TitleCandidate[] } | null = null;
/**
 * The First Champion's shortlist (D168), as December's is drawn (D133 L1) but for this Saturday's show: complete pairings
 * the belt's division can put on the line, with the booker's stars as a big show's main event, the heat and the draw,
 * picked for different reasons. With a holder, only his challengers.
 */
function titleCandidates(holder: string | null): TitleCandidate[] {
  const g = game!, pv = plannerView(), t = titleOf(g.world);
  if (!pv || !t) return [];
  const key = `${g.world.identity.seed}|${g.world.week}|${step?.kind === 'decision' ? step.decision.key : step?.kind}|${level()}|${holder}|${JSON.stringify(g.answers.owner ?? null)}`;
  if (titleCandMemo?.key === key && titleCandMemo.view === pv) return titleCandMemo.list;
  const mainLabel = positionLabel(5, 6), mainHype = defaultAllocation(Array.from({ length: 6 }, (_, k) => positionLabel(k, 6)), C)[5]!.hype;
  const desk = deskRoster();
  const ok = new Set(pv.roster.filter((r) => (!desk || desk.available.has(r.id)) && (t.division === 'open' || divOfId(r.id) === 'men')).map((r) => r.id));
  const pool: TitleCandidate[] = [];
  for (const pair of pv.pairs.values()) {
    if (!ok.has(pair.a) || !ok.has(pair.b) || !canMeet(pair.a, pair.b)) continue;
    if (holder && pair.a !== holder && pair.b !== holder) continue;
    const f0 = forecastBout({ view: pv }, 'big', [pair.a, pair.b], 0, 6, 20);
    const stars = f0 ? forecastBout({ view: pv }, 'big', [pair.a, pair.b], 0, 6, f0.recommended)?.stars.mid ?? null : null;
    const draw = boutDrawEstimate(pv, [pair.a, pair.b], mainLabel, fHype(mainHype, 6, pair.storyAngle === true), C);
    pool.push({ a: pair.a, b: pair.b, running: !!pair.program, weeks: pair.program?.weeks ?? 0, stars, heat: pair.estHeat, draw, tags: [] });
  }
  const picked: TitleCandidate[] = [];
  const add = (x: TitleCandidate | undefined, tag: string) => {
    if (!x) return;
    const had = picked.find((y) => y.a === x.a && y.b === x.b);
    if (had) had.tags.push(tag); else picked.push({ ...x, tags: [tag] });
  };
  // The Vacant Belt (D177): the scenario's own pairing first, the veteran against the prospect.
  if (beltRun()) {
    const { veteran, prospect } = beltMen();
    add(pool.find((x) => (x.a === veteran && x.b === prospect) || (x.a === prospect && x.b === veteran)), 'The veteran and the prospect');
  }
  const byStars = pool.filter((x) => x.stars !== null).sort((x, y) => y.stars! - x.stars! || y.draw - x.draw);
  if (!blind()) add(byStars[0], 'Best match on paper');
  add(pool.filter((x) => x.running).sort((x, y) => y.heat - x.heat)[0], 'Hottest rivalry');
  add([...pool].sort((x, y) => y.draw - x.draw)[0], 'Biggest draw');
  const most = beltRun() ? 4 : 3;
  for (const x of blind() ? [...pool].sort((x, y) => y.draw - x.draw) : byStars) { if (picked.length >= most) break; if (!picked.some((y) => y.a === x.a && y.b === x.b)) picked.push({ ...x, tags: [] }); }
  titleCandMemo = { key, view: pv, list: picked.slice(0, most) };
  return titleCandMemo.list;
}
/** Saturday's main event as the cards stand this week (the builder's, else the booker's), as a pair key; null with no big card. */
function bigMainKey(): string | null {
  if (step?.kind !== 'decision' || step.decision.kind !== 'cards') return null;
  const b = builds.big?.slots[0]?.wrestlers;
  if (touched(builds.big) && b) return pairKeyOf(b[0], b[1]);
  const cards = game!.draft?.key === step.decision.key ? game!.draft.value as WeekCards : step.decision.proposal as WeekCards;
  const m = cards.big?.matches.at(-1);
  return m ? pairKeyOf(m.wrestlers[0], m.wrestlers[1]) : null;
}
/**
 * Put a pairing in Saturday's main event (D168): slot 0 of the big card's builder, the title bout once the belt is open,
 * clearing any other bout on that card either man was in. The player then chooses the winner, finish and length.
 */
function placeBigMain(a: string, b: string): void {
  if (!game || step?.kind !== 'decision' || step.decision.kind !== 'cards' || !step.decision.proposal.big) return;
  const n = step.decision.proposal.big.matches.length;
  const cur = touched(builds.big) ? builds.big! : null;
  const slots = cur ? [...cur.slots] : new Array<BoutPlan | null>(n).fill(null);
  for (let i = 0; i < slots.length; i++) { const w = slots[i]?.wrestlers; if (w && (w.includes(a) || w.includes(b))) slots[i] = null; }
  slots[0] = { wrestlers: [a, b] };
  builds = { ...builds, week: game.world.week + 1, started: true, big: { ...(cur ?? { pick: 'feuds' as const, problems: [], fixes: [] }), slots, active: 0, listOpen: false, problems: [], fixes: [] } };
  cardTab = 'big';
  view = 'week';
  focusAfter = 'step-winner';
  save(); render();
}
/**
 * The championship at the head of the Feuds tab in the First Champion (D168), in December's headliner's place: a bare
 * wall before the belt is announced; then the pairings that could crown its first champion, each with what it sets up,
 * bookable as Saturday's main event on the night; then the champion and his challengers for the first defense.
 */
function championPanel(): HTMLElement | null {
  const g = game!, now = g.world.week + 1, t = titleOf(g.world);
  if (screen !== 'play' || now > horizon()) return null;
  if (!t) return h('section', { class: 'headliner', id: 'champion', tabindex: -1, 'aria-labelledby': 'champion-title' },
    h('figure', { class: 'title-wall', id: 'champion-wall' }, h('div', { class: 'tw-wall' }, raw(wallPlaceSvg(false, 'A bare place on the office wall, with a nail and a paler patch where a photograph would hang'), 'champ-pic tw-new')),
      h('figcaption', { class: 'tw-copy' }, h('span', { class: 'label' }, 'On the office wall'), h('b', { id: 'champion-title' }, 'No champion, ever'),
        h('span', { id: 'champion-none' }, `There's a bare place where a champion's photograph would hang. Announce the belt at the Office${now < FIRST_CHAMPION.announceWeek ? ` by week ${wkNo(FIRST_CHAMPION.announceWeek)}` : ''}, and the men who could be its first champion are listed here.`))));
  const holder = t.holder;
  const crowning = t.crowning ?? now;
  const atCards = step?.kind === 'decision' && step.decision.kind === 'cards' && !!step.decision.proposal.big;
  const open = now >= crowning && calendarWeek(now).isBigShowWeek;
  const mainKey = atCards ? bigMainKey() : null;
  const belt = beltRun();
  const failed = !belt && !holder && now > crowning;
  const names = (a: string, b: string) => `${nameOf(a)} vs ${nameOf(b)}`;
  const sets = (x: TitleCandidate): string => holder
    ? (x.running ? `A feud ${x.weeks} week${x.weeks === 1 ? '' : 's'} built: the crowd already wants to see it settled.` : 'No feud between them yet: book them together before the defense to build some heat.')
    : x.running ? `A feud ${x.weeks} week${x.weeks === 1 ? '' : 's'} built: whoever loses is a ready-made first challenger, the rematch coming with its heat.`
      : 'A fresh pairing: whoever wins, the first defense needs a challenger built in the weeks after.';
  const list = titleCandidates(holder);
  const head = holder ? `${nameOf(holder)} holds the ${t.name}`
    : belt ? `The ${t.name} is vacant` : failed ? `The ${t.name} is still vacant` : `Who will be the first ${t.name.replace(/ Championship$/, '')} champion?`;
  const lead = belt ? beltLead(t, holder, now)
    : holder ? (now <= FIRST_CHAMPION.defenseWeek ? `The first defense is at ${now === FIRST_CHAMPION.defenseWeek ? 'this Saturday\'s show' : `week ${wkNo(FIRST_CHAMPION.defenseWeek)}'s show`}: the challengers.` : 'The challengers.')
    : failed ? `The crowning didn't produce a champion: a DQ, a draw or a no contest leaves the belt vacant. It can still be won at week ${wkNo(nextBigShow(now))}'s show${nextBigShow(now) >= FIRST_CHAMPION.defenseWeek ? ', though no defense would follow' : ''}.`
      : `${now === crowning ? 'Crowned this Saturday' : `Crowned at week ${wkNo(crowning)}'s show`}, in the main event. Any two of the men can meet for it; a clean or a dirty finish crowns the winner, and a DQ, a draw or a no contest leaves it vacant.`;
  // While it waits for its first champion, the belt hangs on the office wall's nail (D168).
  const waiting = !holder && !t.lineage.length;
  return h('section', { class: 'headliner', id: 'champion', tabindex: -1, 'aria-labelledby': 'champion-title' },
    waiting ? h('figure', { class: 'title-wall', id: 'champion-wall' }, h('div', { class: 'tw-wall' }, raw(wallPlaceSvg(true, `The ${t.name} hanging by its strap from the nail on the office wall, where its first champion's photograph will go`), 'champ-pic tw-new')),
      h('figcaption', { class: 'tw-copy' }, h('span', { class: 'label' }, `On the office wall · ${t.name}`), h('b', { id: 'champion-title' }, head), h('span', { id: 'champion-lead', class: failed ? 'warn-line' : '' }, lead)))
      : [h('div', { class: 'fp-head' }, holder ? face(holder, 26) : ic('trophy', 16), h('b', { id: 'champion-title' }, head)),
        h('p', { class: failed ? 'warn-line' : 'note', id: 'champion-lead' }, lead)],
    belt ? beltPair() : null,
    list.length ? h('ul', { class: 'plain hl-list', id: 'champion-list' }, list.map((x) => h('li', { id: `tcand-${x.a}-${x.b}`, tabindex: -1 },
      h('div', { class: 'fp-head' }, pairFaces(x.a, x.b, 22), h('b', {}, names(x.a, x.b))),
      x.tags.length ? h('div', { class: 'row fp-tags' }, x.tags.map((tg) => h('span', { class: `badge ${tg.startsWith('Best') ? 'tag-paper' : tg.startsWith('Hottest') ? 'tag-hot' : 'tag-draw'}` }, tg))) : null,
      h('div', { class: 'hl-rows num' },
        blind() ? null : [h('span', { class: 'so-k' }, 'Rating outlook'), h('span', { class: 'so-v' }, x.stars !== null ? `about ${starText(q4(x.stars))} on paper as a big show's main event` : '—')],
        h('span', { class: 'so-k' }, 'Heat'), h('span', { class: 'so-v' }, x.running ? (blind() ? `${feudGrade(x.heat)} now` : `about ${x.heat.toFixed(2)} now`) : 'none yet: no feud between them'),
        h('span', { class: 'so-k' }, holder ? 'The defense' : 'What it sets up'), h('span', { class: 'so-v' }, sets(x))),
      atCards && open ? (mainKey === pairKeyOf(x.a, x.b) ? h('p', { class: 'note good', id: `tbooked-${x.a}-${x.b}` }, ic('check', 13), ' Saturday\'s main event: choose its winner and finish at the Cards.')
        : h('div', { class: 'row' }, h('button', { id: `book-title-${x.a}-${x.b}`, onclick: () => placeBigMain(x.a, x.b) }, ic('edit', 13), 'Book this pairing')))
        : null))) : h('p', { class: 'note' }, holder ? `No one on the roster can challenge ${nameOf(holder)} for it right now.` : 'No two men on the roster can meet for it right now.'));
}
/**
 * Channel 6 in the Feuds tab (D166, D172): the station's run so far and who it has made known where. Before the offer,
 * a word on what's coming.
 */
function stationPanel(): HTMLElement | null {
  const g = game!, now = g.world.week + 1, tv = g.world.tv;
  if (screen !== 'play' || !tv || now > horizon()) return null;
  const head = h('div', { class: 'fp-head' }, ic('tv', 16), h('b', { id: 'station-title' }, `${tv.station.name} · ${tv.station.callSign}`));
  if (now <= tv.offered) return h('section', { class: 'headliner', id: 'station', tabindex: -1, 'aria-labelledby': 'station-title' }, head,
    h('p', { class: 'note' }, `The station has been asking about your shows. Its offer is expected in week ${wkNo(tv.offered)}.`));
  const known = knownOnAir(tv);
  return h('section', { class: 'headliner', id: 'station', tabindex: -1, 'aria-labelledby': 'station-title' }, head,
    h('p', { class: 'note', id: 'station-status' }, tv.status === 'renewed' ? `Renewed: it airs to week ${wkNo(tv.until)} at ${dollars(tv.fee)} a week.` : tv.status === 'passed' ? 'It passed on the show: no more episodes.' : now < tv.from ? `The pilot starts in week ${wkNo(tv.from)}.` : `The pilot: it decides at the end of week ${wkNo(tv.decide)}.`),
    h('p', { class: 'note' }, stationLine(tv)),
    known.length ? h('div', {}, h('span', { class: 'label' }, 'Known from television'),
      h('ul', { class: 'plain', id: 'station-known' }, known.slice(0, 5).map((k) => h('li', {}, who(k.id), h('span', { class: 'note' }, ` · ${k.where}`))))) : null);
}
/** Who television has made known, most first (D166): by the reach-weighted recognition across the station's towns. */
function knownOnAir(tv: Television): Array<{ id: string; v: number; where: string }> {
  const g = game!, by = new Map<string, Array<{ town: string; v: number }>>();
  // The engine keeps recognition by wrestler, then town (Codex, channel-6 review: it was read the other way round).
  for (const [id, rec] of Object.entries(tv.recognition)) for (const [townId, v] of Object.entries(rec)) if (v >= 0.05) {
    const list = by.get(id) ?? []; list.push({ town: g.world.towns.find((t) => t.id === townId)?.name ?? townId, v }); by.set(id, list);
  }
  const word = (v: number) => v >= 0.5 ? 'well known' : v >= 0.25 ? 'known' : 'a familiar face';
  return [...by.entries()].filter(([id]) => g.world.promotion?.roster.includes(id))
    .map(([id, list]) => { list.sort((a, b) => b.v - a.v); return { id, v: list.reduce((a, x) => a + x.v, 0), where: list.map((x) => `${word(x.v)} in ${x.town}`).join(', ') }; })
    .sort((a, b) => b.v - a.v);
}
/** Channel 6's line at the Office (D172): the pilot's start, the station's decision, and the September show. */
function tvPriorities(): Priority[] {
  const g = game!, now = g.world.week + 1, tv = g.world.tv, out: Priority[] = [];
  if (!tv) return out;
  const toStation = tvRun() ? { id: 'priority-go', label: 'See the station', to: () => { openFile('feuds'); const el = document.getElementById('station'); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); } }
    : { id: 'priority-go', label: 'See the station', to: () => { openFile('books'); focusAfter = 'books-tv'; render(); } };
  const toOffer = { id: 'priority-go', label: 'Answer it', to: () => { const el = document.getElementById('tv-offer'); el?.scrollIntoView({ block: 'center' }); (document.getElementById('tv-accept') as HTMLElement | null)?.focus({ preventScroll: true }); } };
  if (g.world.tvMarket && tv.status === 'offered' && now === tv.offered) {
    out.push(officeStep() ? { tier: 1, kind: 'tv-offer', icon: 'tv', text: `${tv.station.name} offers a weekly pilot: accept or decline it here this week. No answer is a no.`, go: toOffer }
      : { tier: 1, kind: 'tv-offer', icon: 'tv', text: `You answered ${tv.station.name}'s offer at the Office.` });
    return out;
  }
  if (!onAir(tv, now) && !(tvRun() && now === CHANNEL_SIX.endWeek)) return out;
  if (now === tv.from) out.push({ tier: 2, kind: 'tv', icon: 'tv', text: `${tv.station.name} tapes its first episode this week. After the cards you choose what it airs.`, go: toStation });
  else if (tv.status === 'pilot' && now >= tv.from && tv.decide - now <= 3 && now <= tv.decide) out.push({ tier: 2, kind: 'tv', icon: 'tv', text: `${tv.station.name} decides at the end of ${now === tv.decide ? 'this week' : `week ${wkNo(tv.decide)}`}. ${stationLine(tv)}`, go: toStation });
  else if (tv.rolling && tv.status === 'renewed' && tv.until - now <= 3) out.push({ tier: 2, kind: 'tv', icon: 'tv', text: `${tv.station.name} decides on another season at the end of ${now === tv.until ? 'this week' : `week ${wkNo(tv.until)}`}. ${stationLine(tv)}`, go: toStation });
  if (tvRun() && now === CHANNEL_SIX.endWeek) out.push({ tier: 1, kind: 'tv-show', icon: 'ticket', text: `September's big show is this Saturday: it needs to gross ${dollars(CHANNEL_SIX.houseGate)}.` });
  return out;
}

/** The week's broadcast (D166, D172) in its results: the bout, the interview, the audience and the money. */
function tvRundown(t: WeekTv | undefined, id: string): HTMLElement | null {
  const e = t?.episode;
  if (!t || !e) return null;
  const b = e.bout;
  const boutText = b ? `${b.winner ? `${b.winner} over ${b.winner === b.a ? b.b : b.a}` : `${b.a} vs ${b.b}`}, ${FINISH_TEXT[b.finish] ?? b.finish}` : null;
  const aired = boutText ? `${boutText}${e.interview ? `, and ${e.interview.name} talking` : ''}` : e.interview ? `no bout, an interview with ${e.interview.name}` : 'no bout and no interview';
  // The Channel 6 review: what aired, how it drew against the station's bar, and one reason, before the money.
  return h('p', { class: 'tv-line', id }, ic('tv', 14), ' ', h('b', {}, `${t.station} aired ${aired}. `),
    h('span', { class: 'num' }, `Audience ${e.audience.toFixed(1)}`), `, ${e.audience >= RENEW_BAR ? 'over' : 'under'} the ${score2(RENEW_BAR)} the station wants: ${tvReason(e)} `,
    h('span', { class: 'note' }, `Taped ${e.day} in ${e.town}${b ? b.decisive ? ' · settled on the air' : ' · it builds' : ''} · production −${dollars(e.production)}, fee +${dollars(e.rights)}${e.pickedBy === 'booker' ? ' · the booker\'s pick' : ''}`));
}
/** The one reason an episode drew what it did (the Channel 6 review), from the station's own sum (D166). */
function tvReason(e: NonNullable<WeekTv['episode']>): string {
  const b = e.bout, star = b ? AUDIENCE.perStar * Math.max(0, b.stars ?? 0) : 0, talk = e.interview ? AUDIENCE.talk * e.interview.talk : 0;
  if (e.audience >= RENEW_BAR) {
    if (b && star >= talk) return `mostly the bout's ${starText(b.stars)} (${AUDIENCE.perStar} points a star).`;
    if (e.interview) return `mostly ${e.interview.name}'s talk.`;
    return 'faces the towns know.';
  }
  if (!b) return `with no bout, an episode has only its interview and the faces the towns know.`;
  if ((b.stars ?? 0) < 2.5) return `the bout's ${starText(b.stars)} held it back (${AUDIENCE.perStar} points a star).`;
  if (!e.interview) return `no interview: a natural on the microphone is worth up to ${AUDIENCE.talk} points.`;
  if (e.interview.talk < 0.45) return `${e.interview.name} is stiff on the microphone.`;
  return 'a repeat from the week before, or faces the towns don\'t know yet.';
}

/** A week in text with its year, "week 14 of 1953" (Codex, channel-6 review: a future week's number alone read as this year's). */
const wkDated = (wk: number): string => { const c = calendarWeek(Math.max(1, wk)); return `week ${c.weekOfYear} of ${yearName(c.year)}`; };
/** A station score or its bar, to two decimals wherever the two are compared (Codex: 20.48 printed as 20.5 against a 20.5 bar). */
const score2 = (x: number): string => x.toFixed(2);
/** The loop card's first night in a week: where the station tapes. */
const firstLoopNight = (wk: number): Weekday => (weekNights(calendarWeek(wk)).find((n) => n.card === 'loop')?.day ?? 'Mon') as Weekday;
/** The pilot's episodes, first broadcast to the decision. */
const pilotWeeks = (tv: Television): number => tv.decide - tv.from + 1;
/** What the whole pilot costs the office if it runs every episode: production less the pilot fee, each week (cents). */
const pilotNet = (tv: Television): number => pilotWeeks(tv) * (tv.production - tv.pilotFee);
/**
 * The pilot's money as the office reads it (the Year From Scratch playtest): what a week costs us and what the whole
 * pilot does, with the sign in the words ("Pilot costs us $200 a week · $2,600 over 13 weeks"), never a bare "net".
 */
function pilotMoney(tv: Television): string {
  const week = tv.production - tv.pilotFee, n = pilotWeeks(tv);
  if (week === 0) return `Pilot breaks even: the station's ${dollars(tv.pilotFee)} a week covers production`;
  return `Pilot ${week > 0 ? 'costs us' : 'pays us'} ${dollars(Math.abs(week))} a week · ${dollars(Math.abs(pilotNet(tv)))} over ${n} weeks`;
}
/** What this week's episode costs or earns, net, in words. */
const episodeNetText = (tv: Television): string => { const net = tv.production - (tv.status === 'renewed' ? tv.fee : tv.pilotFee); return net > 0 ? `costs ${dollars(net)} net` : `earns ${dollars(-net)} net`; };
const samePairs = (x: readonly [string, string], y: readonly [string, string]) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);

/**
 * What a pairing's broadcast does to it on this loop card (Codex, channel-6 review): the station aired it in the last two
 * weeks, so in the towns it reaches the bout draws less (settled on the air) or more (left unsettled) than the office's
 * forecast, which reads only recent crowds, can tell. The bout's own appeal, by town; the whole gate depends on the rest
 * of the card and the building. On Hard, the booker's word instead of the figure. Page only: nothing simulated reads it.
 */
function tvRematchLine(card: Card, week: number): string {
  const g = game!, tv = g.world.tv;
  if (!tv || !card.matches.length) return '';
  const fr = freezeTv(tv, week);
  if (!fr.aired.length) return '';
  const covered = loopTowns(calendarWeek(week)).filter((id) => (tv.station.reach[id] ?? 0) > 0);
  const town = (id: string) => g.world.towns.find((t) => t.id === id)?.name ?? id;
  const out: string[] = [];
  for (const m of card.matches) {
    const eps = fr.aired.filter((e) => e.pair && e.finish && samePairs(e.pair, m.wrestlers));
    if (!eps.length || !covered.length) continue;
    const e = eps[0]!, who = `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`;
    const saidOf = (x: typeof e) => x.finish === 'clean' ? 'settled it clean' : x.finish === 'dirty' ? 'settled it with a dirty finish' : 'left it unsettled';
    const whenOf = (x: typeof e) => x.age === 1 ? 'last week' : 'two weeks ago';
    // Two broadcasts of the same pairing both still count (the Channel 6 review: a figure that added both read as one):
    // each is named, with how much of it is left.
    const said = eps.map((x) => `${saidOf(x)} ${whenOf(x)}${eps.length > 1 ? ` (${Math.round((AFTERGLOW[x.age - 1] ?? 0) * 100)}% of it still counts)` : ''}`).join(' and ');
    if (blind()) { out.push(`The booker: "${town(covered[0]!)} saw ${who} ${e.finish === 'clean' || e.finish === 'dirty' ? 'settle it' : 'leave it unsettled'} on ${tv.station.name} ${whenOf(e)}."`); continue; }
    const by = covered.map((t) => {
      const r = tv.station.reach[t]!;
      const story = eps.reduce((a, x) => a + (x.finish === 'clean' ? -SPEND : x.finish === 'dirty' ? -SPEND_DIRTY : BUILD) * r * (AFTERGLOW[x.age - 1] ?? 0), 0);
      return { t, pct: Math.round((Math.max(0.4, 1 + story) - 1) * 100) };
    }).filter((x) => x.pct !== 0);
    if (!by.length) continue;
    out.push(`${who}: ${tv.station.name} ${said}, so ${eps.length > 1 ? 'together they make this bout draw' : 'this bout draws'} ${by.map((x) => `${x.pct > 0 ? '+' : '−'}${Math.abs(x.pct)}% in ${town(x.t)}`).join(', ')} against what the office's range assumes.`);
  }
  return out.join(' ');
}

/** A pairing's broadcast in the last two weeks, for its matchup row (the Channel 6 review): "Settled on Channel 6 last week". */
function tvTag(a: string, b: string, week: number): string | null {
  const tv = game?.world.tv;
  if (!tv) return null;
  const e = freezeTv(tv, week).aired.find((x) => x.pair && x.finish && samePairs(x.pair, [a, b]));
  if (!e) return null;
  return `${e.finish === 'clean' || e.finish === 'dirty' ? 'Settled' : 'Built'} on ${tv.station.name} ${e.age === 1 ? 'last week' : 'two weeks ago'}`;
}
/** What made an episode's audience (D166's figure, taken apart): the bout's stars, a result, the interview, repeats, known faces. */
function episodeParts(e: Episode, prev: Episode | undefined): Array<{ what: string; v: number }> {
  const parts: Array<{ what: string; v: number }> = [];
  if (e.bout) {
    parts.push({ what: starText(e.bout.starsRaw), v: AUDIENCE.perStar * Math.max(0, e.bout.starsRaw ?? 0) });
    if (e.bout.decisive) parts.push({ what: 'a result', v: AUDIENCE.decisive });
  }
  if (e.interview) parts.push({ what: `${nameOf(e.interview.wrestlerId)} talking`, v: AUDIENCE.talk * e.interview.talk });
  const rerunPair = !!(e.bout && prev?.bout && prev.week === e.week - 1 && samePairs(e.bout.wrestlers, prev.bout.wrestlers));
  const rerunVoice = !!(e.interview && prev?.interview && prev.week === e.week - 1 && prev.interview.wrestlerId === e.interview.wrestlerId);
  if (rerunPair) parts.push({ what: 'the same pairing as the week before', v: -AUDIENCE.rerunPair });
  if (rerunVoice) parts.push({ what: 'the same speaker as the week before', v: -AUDIENCE.rerunVoice });
  const familiar = e.audience - AUDIENCE.base - parts.reduce((a, p) => a + p.v, 0);
  if (familiar >= 0.05) parts.push({ what: 'known faces', v: familiar });
  return parts;
}

/** The best audience an episode can draw (the station's own parts, all at their top). */
const AUDIENCE_MOST = AUDIENCE.base + AUDIENCE.perStar * 5 + AUDIENCE.decisive + AUDIENCE.talk + AUDIENCE.familiar;
/**
 * The renewal count in one line, the same on every screen (the Channel 6 playtest, D184): how many of the judged six
 * have aired, their average, and what the rest need. "5 of 6 counted · 20.86 average · 18.70 needed tonight".
 */
function renewalLine(r: RenewalCount): string {
  const of = `${r.counted.length} of ${JUDGED_EPISODES} counted`, avg = r.average !== null ? ` · ${score2(r.average)} average` : '';
  if (r.need === null) return `${of}${avg}`;
  const need = Math.max(0, r.need);
  const what = !r.counted.length ? `the six need to average ${score2(RENEW_BAR)}` : r.toCome === 1 ? `${score2(need)} needed tonight` : `${score2(need)} average needed over the ${countWord(r.toCome)} to come`;
  const verdict = !r.counted.length ? '' : need > AUDIENCE_MOST ? ' (out of reach)' : need <= AUDIENCE.base ? ' (only a collapse misses it)' : '';
  return `${of}${avg} · ${what}${verdict}`;
}
/** Before the judged six: the auditions, and when the judging runs. */
function renewalStatus(r: RenewalCount, now: number): string {
  return now < r.first ? `auditions; the station judges weeks ${wkNo(r.first)}–${wkNo(r.by)}, which need to average ${score2(RENEW_BAR)}` : renewalLine(r);
}
function tvJudged(tv: Television, now: number): HTMLElement | null {
  const r = renewalCount(tv, now);
  if (!r) return null;
  const prevOf = (e: Episode) => tv.episodes.find((x) => x.week === e.week - 1);
  const advice: string[] = [];
  const recent = [...r.auditions, ...r.counted].slice(-3);
  if (recent.some((e) => episodeParts(e, prevOf(e)).some((p) => p.what.startsWith('the same pairing')))) advice.push(`Featuring the same pairing two weeks running cost ${AUDIENCE.rerunPair} points: rotate the bout.`);
  if (recent.some((e) => !e.interview)) advice.push(`An episode without an interview gives up to ${AUDIENCE.talk} points: a natural on the microphone is worth nearly all of them.`);
  else if (recent.some((e) => e.interview && e.interview.talk < 0.45)) advice.push(`A stiff talker adds little: ${AUDIENCE.talk} points go to the best talk. Put your best talker on.`);
  if (recent.length && recent.reduce((a, e) => a + (e.bout?.starsRaw ?? 0), 0) / recent.length < 2.5) advice.push(`Each star the featured bout earns adds ${AUDIENCE.perStar} points: feature the card's best match, not its biggest.`);
  if (recent.some((e) => e.bout && !e.bout.decisive)) advice.push(`A result on the air adds ${AUDIENCE.decisive} points, but a settled pairing sells fewer tickets in the station's towns for two weeks.`);
  const row = (e: Episode) => h('tr', {}, h('td', {}, weekLabel(e.week, false)), h('td', { class: 'r num' }, e.audience.toFixed(2)),
    h('td', { class: 'note' }, [`${AUDIENCE.base} base`, ...episodeParts(e, prevOf(e)).map((p) => `${p.v >= 0 ? '+' : '−'}${Math.abs(p.v).toFixed(1)} ${p.what}`)].join(' · ')));
  const head = () => h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Audience'), h('th', {}, 'What made it'));
  // One count for every screen (D184): the judged six by their weeks; earlier episodes are auditions and count for nothing.
  return h('div', { class: 'stack', id: 'tv-judged' },
    h('span', { class: 'label' }, `What the station judges${r.season ? ' this season' : ''}: weeks ${wkNo(r.first)}–${wkNo(r.by)}, decided at the end of ${wkDated(r.by)}`),
    h('p', { class: 'num', id: 'tv-need' }, now < r.first ? Cap(renewalStatus(r, now)) + '.' : `${Cap(renewalLine(r))}.`),
    r.counted.length ? h('div', { class: 'scroll' }, h('table', { class: 'ledger-table', id: 'tv-judged-table' }, head(), r.counted.map(row),
      h('tr', { class: 'ledger-total' }, h('th', { scope: 'row' }, `Average of ${r.counted.length} counted`), h('td', { class: 'r num', id: 'tv-judged-mean' }, score2(r.average!)), h('td', { class: 'note' }, `the station wants ${score2(RENEW_BAR)} over all six`)))) : null,
    r.auditions.length ? h('div', { class: 'stack', id: 'tv-auditions' }, h('span', { class: 'label' }, `Auditions (not counted): ${r.auditions.length} episode${r.auditions.length === 1 ? '' : 's'}`),
      h('div', { class: 'scroll' }, h('table', { class: 'ledger-table', id: 'tv-auditions-table' }, head(), r.auditions.map(row)))) : null,
    advice.length ? h('ul', { class: 'plain', id: 'tv-advice' }, advice.map((x) => h('li', { class: 'note' }, x))) : null);
}

/**
 * The station in the Books (D172; Codex's channel-6 review): this deal first, its money, what the station will judge and
 * who it has made known; every broadcast the run has had, earlier deals included, in an archive of its own.
 */
/** The town the Books' recognition chart shows (D178 slice 2b); null is the station's home town. */
let booksKnowTown: string | null = null;
const seriesMemo = new WeakMap<Television, Map<string, TownSeries | null>>();
/** A town's chart for this deal, kept while the deal's record is the same object (it's replaced each week). */
function seriesFor(tv: Television, townId: string): TownSeries | null {
  const g = game!, memo = seriesMemo.get(tv) ?? new Map<string, TownSeries | null>();
  seriesMemo.set(tv, memo);
  const k = `${g.world.week}|${townId}`;
  if (!memo.has(k)) memo.set(k, townSeries(tv, g.world.week, townId, g.world.promotion?.roster ?? [], [g.scenario.draw, g.scenario.breakout]));
  return memo.get(k)!;
}
/** A short label for a line's end: the billed name's last word, quotes dropped. */
const shortName = (id: string) => (nameOf(id).replace(/["“”]/g, '').split(/\s+/).at(-1) ?? nameOf(id));
/**
 * Who a town knows from the broadcast, week by week (D178 slice 2b): one line for each wrestler the chart follows
 * (Channel 6's proven draw and overlooked performer first, then whoever the town knows best), a dot on each week he
 * was on the air, the town's exposure under it. Under the Presence rules only: a deal without them has no record of
 * its weeks. Hard reads in words.
 */
function knownChart(tv: Television): HTMLElement | null {
  const g = game!;
  if (!g.world.presence || !tv.presence) return null;
  const towns = g.world.towns.filter((t) => (tv.station.reach[t.id] ?? 0) > 0);
  if (!towns.length) return null;
  const home = stationHome(tv.station);
  const townId = booksKnowTown && towns.some((t) => t.id === booksKnowTown) ? booksKnowTown : home ?? towns[0]!.id;
  const s = seriesFor(tv, townId);
  if (!s || s.weeks.length < 2 || !s.ids.length) return null;
  const townName = g.world.towns.find((t) => t.id === townId)?.name ?? townId;
  const W = 360, H = 132, top = 14, bottom = 18, left = 2, right = 84;
  const n = s.weeks.length, plotW = W - left - right, plotH = H - top - bottom;
  const maxV = Math.max(0.2, ...s.weeks.flatMap((w) => w.values));
  const yMax = Math.min(1, Math.ceil(maxV * 10) / 10);
  const x = (k: number) => left + (n === 1 ? plotW / 2 : (k / (n - 1)) * plotW);
  const y = (v: number) => top + (1 - v / yMax) * plotH;
  const val = (v: number) => (blind() ? knownWord(v) : `${Math.round(v * 100)}`);
  const lines = s.ids.map((id, i) => {
    const pts = s.weeks.map((w, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)} ${y(w.values[i]!).toFixed(1)}`).join('');
    const dots = (s.appeared[id] ?? []).map((wk) => s.weeks.findIndex((w) => w.week === wk)).filter((k) => k >= 0)
      .map((k) => `<circle class="kc-dot ks-${i + 1}" cx="${x(k).toFixed(1)}" cy="${y(s.weeks[k]!.values[i]!).toFixed(1)}" r="4"><title>${svgText(`${nameOf(id)} on the air, ${weekLabel(s.weeks[k]!.week, false)}`)}</title></circle>`).join('');
    return `<path class="kc-line ks-${i + 1}" d="${pts}"/>${dots}`;
  }).join('');
  // Direct labels at each line's end, pushed apart so they don't overlap.
  const ends = s.ids.map((id, i) => ({ i, id, y: y(s.weeks.at(-1)!.values[i]!) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k]!.y - ends[k - 1]!.y < 12) ends[k]!.y = ends[k - 1]!.y + 12;
  const labels = ends.map((e) => `<text class="kc-label" x="${(x(n - 1) + 6).toFixed(1)}" y="${(e.y + 3.5).toFixed(1)}">${svgText(shortName(e.id))}</text>`).join('');
  // The hover layer: a band for each week with every followed wrestler's figure.
  const bandW = n > 1 ? plotW / (n - 1) : plotW;
  const bands = s.weeks.map((w, k) => `<rect class="kc-hit" x="${(x(k) - bandW / 2).toFixed(1)}" y="${top}" width="${bandW.toFixed(1)}" height="${plotH}"><title>${svgText(`${weekLabel(w.week, false)}: ${s.ids.map((id, i) => `${nameOf(id)} ${val(w.values[i]!)}`).join(', ')}`)}</title></rect>`).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${svgText(`Who ${townName} knows from television, week by week: ${s.ids.map((id, i) => `${nameOf(id)} ${val(s.weeks.at(-1)!.values[i]!)} now`).join(', ')}`)}" focusable="false">`
    + `<text x="0" y="10" class="tc-tick">${svgText(blind() ? knownWord(yMax) : String(Math.round(yMax * 100)))}</text>`
    + `<line x1="${left}" x2="${W - right}" y1="${y(0)}" y2="${y(0)}" class="tc-base"/>`
    + lines + labels + bands
    + `<text x="${left}" y="${H - 3}" class="tc-tick">${svgText(trendLabel(s.weeks[0]!.week))}</text><text x="${W - right}" y="${H - 3}" text-anchor="end" class="tc-tick">${svgText(trendLabel(s.weeks.at(-1)!.week))}</text>`
    + '</svg>';
  const e = s.weeks.at(-1)!.exposure;
  const pick = towns.length > 1 ? h('div', { class: 'modes kc-towns', role: 'group', 'aria-label': 'Town' },
    towns.map((t) => h('button', { id: `kc-town-${t.id}`, 'aria-pressed': String(t.id === townId), onclick: () => { booksKnowTown = t.id; focusAfter = `kc-town-${t.id}`; render(); } }, t.name))) : null;
  const legend = h('ul', { class: 'kc-legend' }, s.ids.map((id, i) => h('li', {}, h('span', { class: `kc-swatch ks-${i + 1}`, 'aria-hidden': 'true' }), who(id),
    id === g.scenario.draw ? h('span', { class: 'note' }, ' · your draw') : id === g.scenario.breakout ? h('span', { class: 'note' }, ' · the one nobody books on top') : null)),
    h('li', { class: 'note' }, h('span', { class: 'kc-dot-key', 'aria-hidden': 'true' }), 'on the air that week'));
  const table = h('details', { class: 'files', id: 'kc-table' }, h('summary', {}, 'The weeks as a table'),
    h('div', { class: 'scroll' }, h('table', { class: 'ledger-table' }, h('tr', {}, h('th', {}, 'Week'), s.ids.map((id) => h('th', { class: 'r' }, nameOf(id))), h('th', { class: 'r' }, 'Watching')),
      s.weeks.slice().reverse().map((w) => h('tr', {}, h('td', {}, weekLabel(w.week, false)),
        s.ids.map((id, i) => h('td', { class: 'r num' }, `${val(w.values[i]!)}${(s.appeared[id] ?? []).includes(w.week) ? ' · on' : ''}`)),
        h('td', { class: 'r num' }, blind() ? (w.exposure >= 0.35 ? 'long' : w.exposure > 0 ? 'starting' : '—') : `${Math.round(w.exposure * 100)}%`))))));
  return h('div', { class: 'stack known-chart', id: 'tv-known-chart' },
    h('span', { class: 'label' }, `Who ${townName} knows`), pick,
    h('figure', { class: 'trend-chart', id: 'kc-figure' }, raw(svg, 'tc-svg')), legend,
    h('p', { class: 'note', id: 'kc-exposure' }, `${townName} is ${exposureWords(e)}${level() === 'easy' && e > 0 ? ` (watching ${Math.round(e * 100)}%: a pairing it knows better than your roster's average draws that much more)` : ''}.`),
    table);
}

const drawsMemo = new WeakMap<World, TownDraw[]>();
function drawsNow(): TownDraw[] {
  const w = game!.world;
  if (!drawsMemo.has(w)) drawsMemo.set(w, townDraws(w, C));
  return drawsMemo.get(w)!;
}
/** A ratio of two bookings in words (Normal, Hard) or as a share (Easy). */
function aheadWords(ratio: number): string {
  const r = ratio >= 1 ? ratio : 1 / ratio;
  if (level() === 'easy') return r < 1.02 ? 'level' : `${Math.round((r - 1) * 100)}% more`;
  return r < 1.02 ? 'level' : r < 1.08 ? 'a little more' : r < 1.2 ? 'more' : 'much more';
}
/**
 * Who draws where (D178 slice 2b): each town's best main events this week, by wrestler (his best opponent there, from
 * the pair's heat, their Star Power, their sides and what the town knows from television), the signal and how long
 * the town has watched. In Wrestling on Channel 6, the proven draw against the overlooked performer, town by town.
 */
function drawsPanel(): HTMLElement | null {
  const g = game!, w = g.world;
  if (!w.presence) return null;
  const draws = drawsNow();
  if (!draws.some((d) => d.top.length)) return null;
  const signal = (r: number) => r >= 0.9 ? 'clear' : r >= 0.5 ? 'fair' : r > 0 ? 'faint' : 'none';
  const { draw, breakout } = g.scenario;
  const both = draw && breakout && w.wrestlers[draw]?.status === 'active' && w.wrestlers[breakout]?.status === 'active';
  const vs = both ? w.towns.map((t) => ({ t, c: compareDraws(w, C, breakout!, draw!, t.id) })).filter((x) => x.c) : [];
  return h('div', { class: 'stack', id: 'draws' },
    h('p', { class: 'note' }, 'Each town\'s best main events this week: the wrestler, his best opponent there, and what the town knows of them from television. Heat sells everywhere; what a town has watched on the set sells only where the signal reaches.'),
    h('div', { class: 'scroll' }, h('table', { class: 'ledger-table', id: 'draws-table' },
      h('tr', {}, h('th', {}, 'Town'), h('th', {}, 'Signal'), h('th', {}, 'Best main event'), h('th', {}, 'Next')),
      draws.map((d) => {
        const t = w.towns.find((x) => x.id === d.townId)!, [a, b] = d.top;
        const cell = (x: typeof a) => x ? [who(x.id), h('span', { class: 'note' }, ` vs ${nameOf(x.opponent)}`)] : '—';
        return h('tr', { id: `draws-${d.townId}` }, h('td', {}, t.name), h('td', { class: 'note' }, `${signal(d.reach)}${d.exposure > 0 && !blind() ? ` · watching ${Math.round(d.exposure * 100)}%` : ''}`), h('td', {}, cell(a)), h('td', {}, cell(b)));
      }))),
    vs.length ? h('div', { id: 'draws-crossover' }, h('span', { class: 'label' }, `${nameOf(breakout!)} and ${nameOf(draw!)}`),
      h('ul', { class: 'plain' }, vs.map(({ t, c }) => h('li', { id: `draws-vs-${t.id}` }, h('b', {}, t.name), h('span', { class: 'note' }, ` · ${signal(w.tv?.station.reach[t.id] ?? 0)} signal`), ': ',
        c!.ratio >= 0.98 && c!.ratio < 1.02 ? `their best main events draw about the same` : `${nameOf(c!.ahead)}'s best main event draws ${aheadWords(c!.ratio)} than ${nameOf(c!.ahead === breakout ? draw! : breakout!)}'s`)))) : null);
}

function tvBooks(): HTMLElement | null {
  const g = game!, tv = g.world.tv;
  if (!tv) return null;
  const now = g.world.week + 1;
  const aired = g.reports.filter((r) => r.tv?.episode);
  // This deal's broadcasts: from its first week (a new offer starts a fresh deal; an earlier one's stay in the archive).
  const hasDeal = tv.status !== 'offered' && tv.status !== 'declined';
  const deal = hasDeal ? aired.filter((r) => r.week >= tv.from) : [];
  const earlier = aired.filter((r) => !deal.includes(r));
  const live = tv.status === 'pilot' || tv.status === 'renewed';
  const sums = (rs: readonly WeekReport[]) => ({ spent: rs.reduce((a, r) => a + r.tv!.episode!.production, 0), fees: rs.reduce((a, r) => a + r.tv!.episode!.rights, 0) });
  const { spent, fees } = sums(deal), all = sums(aired);
  const recovered = deal.filter((r) => r.tv!.episode!.recovered).length;
  // An earlier deal the owner accepted whose broadcasts an older version didn't keep: said, not guessed at.
  const lost = !earlier.length && (g.log ?? []).some((e) => e.answers.owner?.television === 'accept' && e.week < tv.offered);
  const reach = Object.entries(tv.station.reach).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]);
  const known = knownOnAir(tv);
  const rows = (rs: readonly WeekReport[], withYear: boolean) => rs.slice().reverse().map((r) => { const e = r.tv!.episode!; return h('tr', {}, h('td', {}, weekLabel(r.week, withYear)),
    h('td', { class: 'note' }, [e.bout ? `${e.bout.a} vs ${e.bout.b} (${FINISH_TEXT[e.bout.finish] ?? e.bout.finish})` : 'no bout', e.interview ? `${e.interview.name} talks` : null].filter(Boolean).join(' · ')),
    h('td', { class: 'r num' }, e.audience.toFixed(1)), h('td', { class: 'r num' }, signedDollars(e.rights - e.production))); });
  const head = h('tr', {}, h('th', {}, 'Week'), h('th', {}, 'Aired'), h('th', { class: 'r' }, 'Audience'), h('th', { class: 'r' }, 'Net'));
  return h('div', { class: 'stack', id: 'books-tv-body' },
    hasDeal ? h('p', { class: 'ledger-said', id: 'tv-money' }, h('span', { class: 'label' }, live ? 'This deal so far ' : 'The last deal '), `${deal.length} episode${deal.length === 1 ? '' : 's'}: production −${dollars(spent)}, fees +${dollars(fees)}, `, h('b', { class: fees - spent >= 0 ? 'up' : 'down' }, signedDollars(fees - spent)),
      h('span', { class: 'note' }, ` · ${tv.status === 'renewed' ? `renewed at ${dollars(tv.fee)} a week` : tv.status === 'passed' ? 'it passed' : tv.status === 'cancelled' ? 'you took it off the air' : `pilot fee ${dollars(tv.pilotFee)} against ${dollars(tv.production)} production a week`}`)) : null,
    g.world.tvMarket ? h('p', { class: 'note', id: 'tv-status' }, stationStatus(tv)) : null,
    h('p', { class: 'note', id: 'tv-reach' }, `Its signal: ${reach.map(([id, r]) => `${g.world.towns.find((t) => t.id === id)?.name ?? id} ${r >= 0.9 ? 'clear' : r >= 0.5 ? 'fair' : 'faint'}`).join(' · ')}. Seen free on the air, a settled pairing sells fewer tickets there for two weeks; its known faces sell more.`),
    live ? tvJudged(tv, now) : null,
    known.length ? h('div', { id: 'tv-known' }, h('span', { class: 'label' }, 'Known from television'),
      h('ul', { class: 'plain' }, known.slice(0, 5).map((k) => h('li', {}, who(k.id), h('span', { class: 'note' }, ` · ${k.where}`))))) : null,
    knownChart(tv),
    deal.length ? h('div', { class: 'scroll' }, h('table', { id: 'tv-table', class: 'ledger-table' }, head, rows(deal, false))) : null,
    recovered ? h('p', { class: 'note', id: 'tv-recovered' }, `${Cap(countWord(recovered))} of this deal's episodes ${recovered === 1 ? 'was' : 'were'} saved by an older version without ${recovered === 1 ? 'its' : 'their'} rundown: rebuilt from the station's own record, the money exactly and the names as billed today.`) : null,
    deal.length >= 2 ? h('div', { class: 'trends' }, columnChart('trend-audience', 'Audience by episode', deal.map((r) => ({ label: trendLabel(r.week), v: Math.round(r.tv!.episode!.audience * 10) })), false, 'crowd')) : null,
    earlier.length || lost ? h('details', { class: 'files', id: 'tv-archive' }, h('summary', {}, `All ${tv.station.name} broadcasts`),
      h('p', { class: 'ledger-said', id: 'tv-all-money' }, `${aired.length} episode${aired.length === 1 ? '' : 's'} across every deal: production −${dollars(all.spent)}, fees +${dollars(all.fees)}, `, h('b', { class: all.fees - all.spent >= 0 ? 'up' : 'down' }, signedDollars(all.fees - all.spent))),
      lost ? h('p', { class: 'note', id: 'tv-lost' }, 'An earlier deal\'s broadcasts were saved by an older version that didn\'t keep them: they aren\'t listed or counted here.') : null,
      aired.length ? h('div', { class: 'scroll' }, h('table', { id: 'tv-all', class: 'ledger-table' }, head, rows(aired, true))) : null) : null);
}

/** The Vacant Belt's two men (D177): the scenario's ids, while they're still on the roster. */
function beltMen(): { veteran: string | null; prospect: string | null } {
  const g = game!, on = (id: string | undefined) => (id && g.world.promotion?.roster.includes(id) ? id : null);
  return { veteran: on(g.scenario.veteran), prospect: on(g.scenario.prospect) };
}
const spOf = (id: string) => Math.round(game!.world.wrestlers[id]?.starPower ?? 0);
/** The takeover's letter (D177): who left with the belt, the slip the office ran, and the two men the owner is handed. */
function beltIntro(): HTMLElement {
  const g = game!, sc = g.scenario, w = g.world, t = titleOf(w);
  const gone = sc.departed ? w.wrestlers[sc.departed] : undefined;
  const office = sc.departedTo;
  // The books, not a stock story (I245): each Saturday's price, house and gate, and what they add up to. A save from
  // before the capacity was recorded reads Harbor City's hall.
  const hall = w.towns[0]?.capacity;
  const slip = (sc.slip ?? []).map((n) => (n.capacity === undefined && hall !== undefined ? { ...n, capacity: hall } : n));
  const { veteran, prospect } = beltMen();
  return h('div', { id: 'intro-belt' },
    h('p', {}, `${gone ? nameOf(sc.departed!) : 'The champion'} has gone to ${office ?? 'another office'}, and the ${t?.name ?? 'championship'} is vacant. It was the office's draw, crowned on January's Saturday.`),
    slip.length ? h('p', { id: 'intro-books' }, slipStory(slip)) : null,
    h('p', {}, `Two Saturdays decide what comes next: April's (week ${wkNo(VACANT_BELT.aprilWeek)}) and May's (week ${wkNo(VACANT_BELT.endWeek)}). `,
      veteran ? h('span', { id: 'intro-veteran' }, `${nameOf(veteran)} is the veteran who does business, Star Power ${spOf(veteran)}. `) : null,
      prospect ? h('span', { id: 'intro-prospect' }, `${nameOf(prospect)} is the newcomer worth building, Star Power ${spOf(prospect)}: he draws, but the crowd hasn't made him a star yet.`) : null));
}
/** The Vacant Belt's goals (D177), each with where it stands. */
function beltGoals(): HTMLElement {
  const g = game!, w = g.world, t = titleOf(w), holder = t?.holder ?? null;
  return h('section', { class: 'panel' }, h('h3', {}, 'Goals'),
    h('div', { class: 'goals', id: 'belt-goals' },
      h('div', { class: 'goal' }, h('i', {}, holder ? '✓' : '·'), h('span', {}, holder ? `A new champion: ${nameOf(holder)}` : `Crown a new champion (April's or May's Saturday, in the main event)`)),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `Week ${wkNo(VACANT_BELT.endWeek)}: May's Saturday grosses ${dollars(VACANT_BELT.houseGate)} or more`)),
      h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, `A champion with Star Power ${VACANT_BELT.starPower} or more${holder ? ` (${nameOf(holder)}: ${spOf(holder)} now)` : ''}`))));
}
/** The Feuds tab's lead for the Vacant Belt (D177). */
function beltLead(t: NonNullable<ReturnType<typeof titleOf>>, holder: string | null, now: number): string {
  const may = VACANT_BELT.endWeek;
  if (holder) return now <= may ? `May's Saturday (week ${wkNo(may)}) decides the run: his Star Power is ${spOf(holder)} against the ${VACANT_BELT.starPower} it needs, and the house has to gross ${dollars(VACANT_BELT.houseGate)}. Defend it on top, or let it be won again.` : 'The challengers.';
  const left = [VACANT_BELT.aprilWeek, may].filter((wk) => wk >= now);
  return `${t.lineage.length ? `${nameOf(t.lineage.at(-1)!.holder)} took it to ${game!.scenario.departedTo ?? 'another office'}. ` : ''}It's won in the main event of a big show${left.length ? `: ${left.map((wk) => (wk === now ? 'this Saturday' : `week ${wkNo(wk)}'s`)).join(' or ')}` : ''}. A clean or a dirty finish crowns the winner; a DQ, a draw or a no contest leaves it vacant.`;
}
/** The veteran and the prospect, side by side (D177). */
function beltPair(): HTMLElement | null {
  const { veteran, prospect } = beltMen();
  if (!veteran && !prospect) return null;
  const row = (id: string, role: string, why: string) => h('div', { class: 'fp-head', id: `belt-${role}` }, face(id, 22), h('b', {}, nameOf(id)), h('span', { class: 'note' }, ` · the ${role}, Star Power ${spOf(id)} · ${why}`));
  return h('div', { class: 'belt-pair', id: 'belt-pair' },
    veteran ? row(veteran, 'veteran', 'reliable, and a star already') : null,
    prospect ? row(prospect, 'prospect', `a newcomer${spOf(prospect) < VACANT_BELT.starPower ? `, ${VACANT_BELT.starPower - spOf(prospect)} short of the ${VACANT_BELT.starPower} May needs` : ''}: wins, and a title, make him a star`) : null);
}
/** The Vacant Belt's line at the Office (D177): the Saturdays the belt can be won on, and May's bars. */
function beltPriorities(): Priority[] {
  const g = game!, now = g.world.week + 1, t = titleOf(g.world), out: Priority[] = [];
  const toBelt = (label: string) => ({ id: 'priority-go', label, to: () => { openFile('feuds'); const el = document.getElementById('champion'); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); } });
  if (!t) return out;
  const may = VACANT_BELT.endWeek, next = [VACANT_BELT.aprilWeek, may].find((wk) => wk >= now);
  if (!t.holder && next !== undefined) {
    if (now === next) out.push({ tier: 1, kind: 'crowning', icon: 'trophy', text: `The ${t.name} is vacant: it can be won in Saturday's main event${now === may ? ', the last chance' : ''}.`, short: 'Vacant title · this Saturday', go: toBelt('See the candidates') });
    else if (next - now <= 4) out.push({ tier: 2, kind: 'crowning', icon: 'trophy', text: `The ${t.name} is vacant: it can be won at week ${wkNo(next)}'s show, ${next - now === 1 ? 'next week' : `in ${next - now} weeks`}.`, short: `Vacant title · ${saturdayWords(next)}`, go: toBelt('See the candidates') });
  }
  if (now === may) out.push({ tier: 1, kind: 'may', icon: 'ticket', text: `May's Saturday decides the run: it has to gross ${dollars(VACANT_BELT.houseGate)}, and the champion needs Star Power ${VACANT_BELT.starPower}. The ticket price is set at the Office.` });
  return out;
}

/** Three Saturdays' men (D192): the visitor, the champion and the prospect, while they're on the roster. */
function satMen(): { visitor: string | null; champion: string | null; prospect: string | null } {
  const g = game!, on = (id: string | undefined) => (id && g.world.promotion?.roster.includes(id) ? id : null);
  return { visitor: on(g.scenario.visitor), champion: on(g.scenario.champion), prospect: on(g.scenario.prospect) };
}
/** A wrestler's Star Power gained since the takeover (D192), signed. */
const satGain = (id: string) => Math.round((game!.world.wrestlers[id]?.starPower ?? 0) - (game!.scenario.takeoverStarPower?.[id] ?? game!.world.wrestlers[id]?.starPower ?? 0));
/** The money ending's line so far (D192): his dates' net against full houses without him. */
function satMoney(): { dates: number; net: number; without: number } {
  const g = game!, v = g.scenario.visitor, dates = v ? visitorDates(g.world, v) : [];
  return { dates: dates.length, net: dates.reduce((s, d) => s + d.net, 0), without: (g.scenario.without ?? 0) * dates.length };
}
/** The telegram, the terms and the office's voices (D192). */
function satIntro(): HTMLElement {
  const g = game!, sc = g.scenario, x = THREE_SATURDAYS, hall = g.world.towns[0]!, second = g.world.towns[x.townIndex];
  const { visitor, champion, prospect } = satMen();
  const a = sc.visitor ? g.world.wrestlers[sc.visitor]?.attraction : undefined;
  const [d1, , d3] = x.dates as [number, number, number];
  const said = (who: string, line: string, id: string) => h('blockquote', { class: 'advice', id }, h('p', {}, `“${line}”`), h('p', { class: 'note' }, who));
  return h('div', { id: 'intro-sat' },
    h('p', { class: 'telegram', id: 'intro-telegram' }, `${nameOf(sc.visitor).toUpperCase()} AVAILABLE THREE SATURDAYS STOP GUARANTEE PLUS SHARE OF GATE STOP SEND DATES AND PROPOSED OPPONENTS`),
    h('p', {}, `${nameOf(sc.visitor)} is a national name: Star Power ${visitor ? spOf(visitor) : '?'}, more than anyone you have. He works the Saturdays of weeks ${x.dates.map((wk) => wkNo(wk)).join(', ')} (${saturdayWords(d1)} to ${saturdayWords(d3)}), then he's gone. Week ${wkNo(x.endWeek)}'s Saturday is the one after.`),
    a?.deal ? h('p', { id: 'intro-terms' }, `His terms: ${termsText(a.deal)}, in place of a payoff. His manager has a counteroffer, open until the first date. He doesn't lose unless his manager agrees, and he doesn't work for the belt.`) : null,
    h('p', {}, 'His dates can come out ahead three ways, and one is enough:'),
    h('ul', { class: 'plain', id: 'intro-endings' },
      h('li', {}, h('b', {}, 'The money. '), `Charge for him: his three dates have to clear ${dollars(x.money)} more than three full ${hall.name} houses at today's price would without him.`),
      h('li', {}, h('b', {}, 'A local star. '), `Put him with one of yours: a man who faces him, then headlines week ${wkNo(x.endWeek)}'s Saturday ${x.starGain} Star Power better than today, before ${x.starHouse.toLocaleString('en-US')}.`),
      h('li', {}, h('b', {}, 'A town. '), `Take a date to ${second?.name ?? 'the second town'}, then give it week ${wkNo(x.endWeek)}'s Saturday too, and draw ${x.townHouse.toLocaleString('en-US')} there.`)),
    said(`The accountant`, `Three full houses without him, at ${price(g.world.promotion?.ticketPrice ?? 0)}, leave ${dollars((sc.without ?? 0) * 3)} after the payoffs and the rent. He has to beat that, after his cut.`, 'intro-accountant'),
    said(`${Cap(bookerName())}, your booker`, `${prospect ? `Put ${nameOf(prospect)} across from him.` : 'Put one of ours across from him.'} Whoever stands with him on the poster comes out a bigger man, and the town remembers who was there.`, 'intro-booker'),
    champion ? said(`${nameOf(champion)}, your champion`, 'He can have the Saturdays. He doesn\'t get near the belt.', 'intro-champ') : null);
}
/** Three Saturdays' goals (D192), each with where it stands. */
function satGoals(): HTMLElement {
  const g = game!, x = THREE_SATURDAYS, second = g.world.towns[x.townIndex], now = g.world.week + 1;
  const m = satMoney();
  const v = g.scenario.visitor, a = v ? g.world.wrestlers[v]?.attraction : undefined;
  const best = (a?.met ?? []).filter((f) => g.world.promotion?.roster.includes(f.id)).sort((p, q) => satGain(q.id) - satGain(p.id))[0];
  const final = satSaturdays().find((s) => s.week === x.endWeek);
  const there = !!second && (visitorDates(g.world, v ?? '').some((d) => d.townId === second.id) || satSaturdays().some((s) => x.dates.includes(s.week) && s.week >= now && s.townIndex === x.townIndex));
  const signed = (n: number) => `${n < 0 ? '−' : '+'}${dollars(Math.abs(n))}`;
  return h('section', { class: 'panel' }, h('h3', {}, 'Goals'),
    h('div', { class: 'goals', id: 'sat-goals' },
      h('div', { class: 'goal', id: 'sat-goal-money' }, h('i', {}, '·'), h('span', {}, `The money: his dates clear ${dollars(x.money)} over full houses without him${m.dates ? ` (${signed(m.net - m.without)} after ${m.dates} date${m.dates === 1 ? '' : 's'})` : ''}`)),
      h('div', { class: 'goal', id: 'sat-goal-star' }, h('i', {}, '·'), h('span', {}, `A local star: a man who faced him headlines week ${wkNo(x.endWeek)}, Star Power +${x.starGain} on the takeover, before ${x.starHouse.toLocaleString('en-US')}${best ? ` (${nameOf(best.id)}: ${satGain(best.id) >= 0 ? '+' : '−'}${Math.abs(satGain(best.id))} so far)` : ''}`)),
      h('div', { class: 'goal', id: 'sat-goal-town' }, h('i', {}, '·'), h('span', {}, `A town: a date in ${second?.name ?? 'the second town'} and week ${wkNo(x.endWeek)}'s Saturday there, ${x.townHouse.toLocaleString('en-US')} or more${there || final?.townIndex === x.townIndex ? ` (${[there ? 'a date there' : null, final?.townIndex === x.townIndex ? `week ${wkNo(x.endWeek)} there` : null].filter(Boolean).join(', ')})` : ''}`))),
    h('p', { class: 'note' }, 'One is enough.'));
}
/** Three Saturdays' lines at the Office (D192): the counteroffer before his first date, his dates, the last date's ask. */
function satPriorities(): Priority[] {
  const g = game!, now = g.world.week + 1, x = THREE_SATURDAYS, out: Priority[] = [];
  const sv = satVisitor();
  const toOffice = (label: string) => ({ id: 'priority-go', label, to: () => { const el = document.getElementById('visitor'); el?.scrollIntoView({ block: 'start' }); (el?.querySelector('input, select') as HTMLElement | null)?.focus({ preventScroll: true }); } });
  if (sv && counterOpen(sv.a) && now < x.dates[0]!) out.push({ tier: 2, kind: 'visitor', icon: 'ticket', text: `${nameOf(sv.id)}'s first date is week ${wkNo(x.dates[0]!)}. His manager's counteroffer and the towns of his dates are set at the Office.`, short: `${nameOf(sv.id)} · ${saturdayWords(x.dates[0]!)}`, go: toOffice('See his terms') });
  if (sv && x.dates.includes(now)) out.push({ tier: 1, kind: 'visitor', icon: 'ticket', text: `${nameOf(sv.id)} works Saturday's show${lossOpen(sv.a, now) ? ': his last date, and the one week his manager will hear about a loss' : ''}. Charge for him, and put someone of yours across from him.`, short: `${nameOf(sv.id)} · this Saturday`, go: toOffice('See his dates') });
  if (now === x.endWeek) out.push({ tier: 1, kind: 'visitor-after', icon: 'ticket', text: `The Saturday after he leaves decides the run: who headlines it, where, and the price.` });
  return out;
}

/** The First Champion's line at the Office (D168): the announcement, the crowning and the defense, as each comes due. */
function championPriorities(): Priority[] {
  const g = game!, now = g.world.week + 1, t = titleOf(g.world), out: Priority[] = [];
  const toCommission = { id: 'priority-go', label: 'Announce it', to: () => { const el = document.getElementById('commission'); el?.scrollIntoView({ block: 'center' }); (document.getElementById('commission-on') as HTMLElement | null)?.focus({ preventScroll: true }); } };
  const toChampion = (label: string) => ({ id: 'priority-go', label, to: () => { openFile('feuds'); const el = document.getElementById('champion'); el?.scrollIntoView({ block: 'start' }); el?.focus({ preventScroll: true }); } });
  if (!t) {
    if (officeStep()) out.push(now >= FIRST_CHAMPION.announceWeek
      ? { tier: 1, kind: 'commission', icon: 'trophy', text: 'The championship is announced this week: name the belt and set its crowning night.', go: toCommission }
      : { tier: 4, kind: 'commission', icon: 'trophy', text: `The territory has never had a champion: the office proposes announcing one at week ${wkNo(FIRST_CHAMPION.announceWeek)}'s show. You can announce it sooner.`, go: toCommission });
    else if (now >= FIRST_CHAMPION.announceWeek) out.push({ tier: 2, kind: 'commission', icon: 'trophy', text: 'There\'s still no championship: announce it at next week\'s Office.' });
    return out;
  }
  const crowning = t.crowning ?? now;
  if (!t.holder) {
    if (now === crowning) out.push({ tier: 1, kind: 'crowning', icon: 'trophy', text: `Crowning night: choose who meets for the ${t.name} in Saturday's main event.`, go: toChampion('See the candidates') });
    else if (now < crowning && crowning - now <= 4) out.push({ tier: 2, kind: 'crowning', icon: 'trophy', short: `Crowning · ${saturdayWords(crowning)}`, text: `The ${t.name}'s first champion is crowned at week ${wkNo(crowning)}'s show, ${crowning - now === 1 ? 'next week' : `in ${crowning - now} weeks`}.`, go: toChampion('See the candidates') });
    else if (now > crowning) out.push({ tier: calendarWeek(now).isBigShowWeek ? 1 : 2, kind: 'crowning', icon: 'alert', text: `The ${t.name} is ${t.lineage.length ? 'vacant again' : 'still vacant'}: it can be won at week ${wkNo(nextBigShow(now))}'s show.`, go: toChampion('See the candidates') });
    return out;
  }
  const d = FIRST_CHAMPION.defenseWeek;
  if (now === d) out.push({ tier: 1, kind: 'defense', icon: 'trophy', text: `The first defense: ${nameOf(t.holder)} puts the ${t.name} on the line this Saturday.`, go: toChampion('See the challengers') });
  else if (now < d && d - now <= 4) out.push({ tier: 2, kind: 'defense', icon: 'trophy', text: `${nameOf(t.holder)}'s first defense is at week ${wkNo(d)}'s show, ${d - now === 1 ? 'next week' : `in ${d - now} weeks`}: build a challenger.`, go: toChampion('See the challengers') });
  return out;
}

/**
 * The Office's one live decision (D159, flow pass 2), ahead of the rest of the desk at the Office and the Cards, with a
 * way into it. Deadline first: this week's decision, then a deadline within four weeks, then a warning from last week,
 * then December's headliner while the shortlist is open (the line takes the December nudge's place). Only facts the
 * page already shows, at the reader's level. Not during the guide. A refusal or a renewal takes the whole desk.
 */
interface Priority { tier: 1 | 2 | 3 | 4; kind: string; icon: string; text: string; /** The Cards' line (D191): "Vacant title · April 26". */ short?: string; go?: { id: string; label: string; to: () => void } }
/** A Saturday as the Cards' line says it: "April 26". */
const saturdayWords = (wk: number) => dateFull(saturdayOf(wk)).replace(/, \d{4}$/, '');
function officePriorities(): Priority[] {
  const g = game!, now = g.world.week + 1, cal = calendarWeek(now), end = classicWeek();
  const out: Priority[] = [];
  const atCards = step?.kind === 'decision' && step.decision.kind === 'cards';
  if (champRun()) out.push(...championPriorities());
  if (beltRun()) out.push(...beltPriorities());
  if (satRun()) out.push(...satPriorities());
  if (tvRun() || tvMarketRun()) out.push(...tvPriorities());
  // 1. This week's decision: Saturday's main event on a big week.
  if (cal.isBigShowWeek) {
    const show = cal.isTentpole ? `${Cap(classicShort())}'s main event` : 'Saturday\'s main event';
    const cards = atCards ? (g.draft?.key === 'cards' ? g.draft.value as WeekCards : (step as Extract<StepResult, { kind: 'decision' }>).decision.proposal as WeekCards) : null;
    const main = cards?.big?.matches.at(-1);
    out.push(main
      ? { tier: 1, kind: 'main-event', icon: 'ticket', text: `${show}: ${nameOf(main.wrestlers[0])} vs ${nameOf(main.wrestlers[1])} is on the bill.`, go: { id: 'priority-go', label: `Book ${cal.isTentpole ? 'it' : 'Saturday\'s main event'}`, to: () => document.getElementById('book-main')?.click() } }
      : { tier: 1, kind: 'main-event', icon: 'ticket', text: `${cal.isTentpole ? Cap(classicShort()) : 'A big show'} this Saturday in ${homeTown()}: once the office is settled, book its main event.` });
  }
  // December's budget is committed at this week's Office.
  const od = officeStep();
  if (od && isEventBudgetWeek(od.view.calendar, C)) out.push({ tier: 1, kind: 'budget', icon: 'desk', text: `December's budget is set this week: it's paid now for ${classicShort()}, and money added later buys less.`,
    go: { id: 'priority-go', label: 'Go to the budget', to: () => { const el = document.getElementById('prod'); el?.scrollIntoView({ block: 'center' }); el?.focus({ preventScroll: true }); } } });
  // 2. A deadline within four weeks: a deal running out, December's headliner.
  const v = officeStep()?.view ?? lastOwnerView;
  const ending = (v?.roster ?? []).filter((r) => r.status === 'active' && r.deal && r.deal.endsWeek > now && r.deal.endsWeek <= now + 4)
    .sort((x, y) => x.deal!.endsWeek - y.deal!.endsWeek)[0];
  if (ending) {
    const n = ending.deal!.endsWeek - now;
    out.push({ tier: 2, kind: 'deal', icon: 'edit', text: `${nameOf(ending.id)}'s deal runs out in week ${wkNo(ending.deal!.endsWeek)}, ${n === 1 ? 'next week' : `in ${n} weeks`}: ${worthText(ending.deal!, ending.id)}.`,
      // A link from a contract opens that wrestler's file (D181), and closes back to it.
      go: { id: 'priority-go', label: `Open ${nameOf(ending.id)}'s file`, to: () => { dialogFor = { kind: 'wrestler', id: ending.id, back: 'priority-go' }; render(); } } });
  }
  const december = !headlinerPlan() && now < end && decemberOpen() ? headlinerCandidates()[0] : undefined;
  const due = december ? (december.running ? end : Math.max(now, december.start)) : null;
  const plan = { id: 'plan-december', label: 'Choose a headliner', to: () => { openFile('feuds'); document.getElementById('headliner')?.scrollIntoView({ block: 'start' }); } };
  if (december && due !== null && due <= now + 4) out.push({ tier: 2, kind: 'december', icon: 'flag', go: plan,
    text: december.running ? `${Cap(classicShort())} is ${end - now === 0 ? 'this week' : `${end - now} week${end - now === 1 ? '' : 's'} away`}: choose its headliner.` : `December's headliner: ${nameOf(december.a)} vs ${nameOf(december.b)} ${due === now ? 'should start this week' : `should start in week ${wkNo(due)}`} to be ready for ${classicShort()}.` });
  // 3. A warning from last week: towns under a third full at the price, a feud going stale.
  const r = g.reports.at(-1);
  if (r && r.week === now - 1) {
    const thin = thinTowns(r);
    const atPrice = r.forecast?.price ?? (() => { const n = r.nights.find((x) => x.kind === 'loop' && x.attendance > 0); return n ? Math.round(n.gate / n.attendance) : null; })();
    if (thin.length) out.push({ tier: 3, kind: 'thin', icon: 'alert', text: `${listNames(thin)} ${thin.length === 1 ? 'was' : 'were'} under a third full${atPrice ? ` at ${price(atPrice)}` : ''} last week.`,
      go: { id: 'priority-go', label: thin.length === 1 ? `Compare ${thin[0]}'s visits` : 'Compare their visits', to: () => openFile('books', thin) } });
  }
  // A wrestler sore about his pay, whose deal isn't coming up soon: the raise is the fix (D163).
  const sore = (v?.roster ?? []).filter((x) => x.deal && shortOf(x.deal) === 'sore' && canRaise(x, now))
    .sort((x, y) => y.deal!.weeksShort - x.deal!.weeksShort || (x.id < y.id ? -1 : 1))[0];
  if (sore) out.push({ tier: 3, kind: 'sore', icon: 'alert', text: `${nameOf(sore.id)} has been paid under ${pro(sore.id).his} worth for ${sore.deal!.weeksShort} weeks, and it's telling on ${pro(sore.id).his} loyalty: raise ${pro(sore.id).him} from the Roster.`,
    go: { id: 'priority-go', label: `Open ${nameOf(sore.id)}'s file`, to: () => { dialogFor = { kind: 'wrestler', id: sore.id, back: 'priority-go' }; render(); } } });
  const stale = feudRows().rows.find((x) => x.fresh === 'stale' && x.status !== 'hold');
  if (stale) out.push({ tier: 3, kind: 'stale', icon: 'alert', text: `${nameOf(stale.a)} vs ${nameOf(stale.b)} is going stale: its heat is draining. End it at a big show.`,
    go: { id: 'priority-go', label: 'Open Feuds', to: () => openFile('feuds') } });
  // 4. December's headliner, while the shortlist is open and nothing's due.
  if (december && !(due !== null && due <= now + 4)) out.push({ tier: 4, kind: 'december', icon: 'flag', go: plan,
    text: `Plan December: choose the feud to headline ${classic()}, and the office will track what it needs each week.` });
  return out.sort((x, y) => x.tier - y.tier);
}
function officePriority(): HTMLElement | null {
  const g = game;
  if (!g || g.guide || step?.kind !== 'decision' || (step.decision.kind !== 'owner' && step.decision.kind !== 'cards')) return null;
  const p = officePriorities()[0];
  if (!p) return null;
  return h('p', { class: `office-priority tier-${p.tier}`, id: 'office-priority', 'data-kind': p.kind }, ic(p.icon, 14), h('span', {}, p.tier === 1 ? h('b', {}, 'This week · ') : p.tier === 2 ? h('b', {}, 'Coming up · ') : p.tier === 3 ? h('b', {}, 'Heads up · ') : null, p.text),
    p.go ? [' ', h('button', { class: 'link', id: p.go.id, onclick: p.go.to }, p.go.label)] : null);
}

/** The big shows from this week to the end: the shows a plan can run to. */
function planShows(): number[] {
  const g = game!, out: number[] = [];
  for (let wk = g.world.week + 1, end = Math.min(classicWeek(), horizon()); wk <= end; wk++) if (calendarWeek(wk).isBigShowWeek) out.push(wk);
  return out;
}
let planForm: { kind: PlanKind; until: number } | null = null;
/** Pin a plan for a feud (keep it going, or end it at a show) or a wrestler (protect him, or a clean win) (D132 K3). */
function planDialog(who: string[]): HTMLElement {
  const g = game!, now = g.world.week + 1, ctx = planCtx();
  const feud = who.length === 2;
  const kinds: Array<[PlanKind, string]> = feud ? [['keep', 'Keep it going until'], ['end', 'End it at']] : [['protect', `${pro(who[0]!).He} doesn't lose through`], ['clean-win', `Give ${pro(who[0]!).him} a clean win by`]];
  const weeks = feud ? (g.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(who[0]!, who[1]!))?.program?.weeks ?? 0) : 0;
  const shows = planShows();
  const canEndAt = (wk: number) => weeks + (wk - now) >= C.BLOWOFF_MIN_WEEKS;
  if (!planForm || !kinds.some(([k]) => k === planForm!.kind)) planForm = { kind: kinds[0]![0], until: shows.at(-1) ?? now };
  const f = planForm;
  const options = f.kind === 'end' ? shows.filter(canEndAt) : shows;
  if (!options.includes(f.until)) f.until = options.at(-1) ?? now;
  const mine = (g.plans ?? []).filter((p) => !p.result && p.who.length === who.length && p.who.every((x) => who.includes(x)));
  const pin = () => {
    if (!options.length) return;
    const p: Plan = { id: `${f.kind}-${who.join('-')}-${f.until}`, kind: f.kind, who: [...who], until: f.until, made: now };
    const same = (x: Plan) => (feud && x.who.length === 2 ? pairKey(x.who[0]!, x.who[1]!) === pairKey(p.who[0]!, p.who[1]!) : x.who.join() === p.who.join());
    g.plans = [...(g.plans ?? []).filter((x) => x.id !== p.id && !(same(x) && !x.result && (x.kind === p.kind || (feud && (x.kind === 'keep' || x.kind === 'end'))))), p];
    // A new keep or end plan for a pair replaces its laid-out script too (Codex R9), so the booker stops following it.
    if (feud) g.scripts = (g.scripts ?? []).filter((x) => !scriptActive(x) || pairKey(x.who[0], x.who[1]) !== pairKey(p.who[0]!, p.who[1]!));
    planForm = null;
    dialogFor = null;
    save(); render();
  };
  return h('div', { class: 'stack plan-dialog' },
    h('h2', { id: 'dialog-title' }, feud ? `${nameOf(who[0]!)} vs ${nameOf(who[1]!)}` : nameOf(who[0]!)),
    h('fieldset', { class: 'setting' }, h('legend', { class: 'label' }, 'Plan'),
      kinds.map(([k, label]) => h('label', { class: 'check-row', for: `plan-kind-${k}` }, h('input', { type: 'radio', name: 'plan-kind', id: `plan-kind-${k}`, checked: f.kind === k, onchange: () => { f.kind = k; render(); } }), h('span', {}, label)))),
    h('label', { class: 'label', for: 'plan-until' }, 'Show'),
    options.length ? h('select', { id: 'plan-until', onchange: (e: Event) => { f.until = Number((e.target as HTMLSelectElement).value); } }, options.map((wk) => h('option', { value: wk, selected: wk === f.until }, `${showName(wk)} (week ${wkNo(wk)})`)))
      : h('p', { class: 'note', id: 'plan-none' }, f.kind === 'end' ? `This feud can't be blown off at a big show before the end: it needs ${C.BLOWOFF_MIN_WEEKS} completed weeks.` : 'No big shows are left.'),
    h('p', { class: 'note' }, 'Your plans show at the Office and the Cards. When a card would break one, you\'re told why with a one-click fix, and asked before it runs or is handed off.'),
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'plan-pin', disabled: !options.length, onclick: pin }, ic('flag', 14), 'Pin this plan')),
    mine.length ? h('div', { class: 'stack', style: 'gap: 4px' }, h('span', { class: 'label' }, 'Pinned'),
      h('ul', { class: 'plain' }, mine.map((p) => h('li', {}, planText(p, ctx, showName), ' ', h('button', { class: 'link', id: `unpin-${p.id}`, onclick: () => { g.plans = (g.plans ?? []).filter((x) => x.id !== p.id); dropScriptOf(p.id); afterScriptChange(); } }, 'Unpin'))))) : null);
}

/** Move the guide on from `from` to `to`, if that's where it is (D132 K2). */
function guideTo(from: GuideStep, to: GuideStep): void {
  if (game?.guide?.step === from) game.guide = { step: to };
}
/** End the guide, finished or skipped; it isn't offered again by default. */
function guideEnd(): void {
  if (game) delete game.guide;
  setFlag(GUIDE_KEY);
  setup.guide = false;
  focusAfter = 'desk-title';
  save(); render();
}
/** Open the loop main event the booker picked, with his length set, for the player to choose its winner and finish. */
function guideBookMain(): void {
  if (step?.kind !== 'decision' || step.decision.kind !== 'cards') return;
  // A loop card already being built is the player's work: the guide picks it up where it is, never replaces it (Codex, I141).
  if (touched(builds.loop)) {
    cardTab = 'loop';
    guideTo('book', 'details');
    focusAfter = 'bout-title';
    save(); render();
    return;
  }
  const main = step.decision.proposal.loop.matches.at(-1)!;
  const n = step.decision.proposal.loop.matches.length;
  builds.loop = { slots: [{ wrestlers: [main.wrestlers[0], main.wrestlers[1]], minutes: main.minutes, minutesBy: 'booker' }, ...new Array<BoutPlan | null>(n - 1).fill(null)], active: 0, pick: 'feuds', problems: [], fixes: [], listOpen: false };
  builds.started = true;
  cardTab = 'loop';
  guideTo('book', 'details');
  focusAfter = 'step-winner';
  save(); render();
}
/** The element the guide's current step is about, outlined on the page. */
function guideTarget(): string | null {
  const st = guideStep();
  if (!st || step?.kind !== 'decision' && st !== 'finish') return null;
  if (st === 'price') return 'price';
  if (st === 'book') return 'guide-book';
  // The first of the bout's direct controls (D146) still without a choice, then Lock.
  if (st === 'details') return !document.querySelector('#step-winner [aria-pressed="true"]') ? 'step-winner' : !document.querySelector('#step-finish [aria-pressed="true"]') ? 'step-finish' : 'lock-bout';
  if (st === 'finish') return document.getElementById('complete-rest') ? 'complete-rest' : document.getElementById('complete-card') ? 'complete-card' : document.getElementById('run-booker') && !document.getElementById('approve-run')?.offsetParent ? 'run-booker' : 'approve-run';
  return 'week-headline';
}
/**
 * The first-week guide (D132 K2): one short card at the head of the desk for each step, with the control it's about
 * outlined. On Easy each step also says why the recommended choice works. Skippable at any step.
 */
/**
 * Keep the guide in phase with the week (Codex, I141): a step whose controls aren't on screen (after a reload, a
 * discarded build, or a week played another way) moves to the step whose controls are.
 */
function reconcileGuide(): void {
  const g = game;
  if (!g?.guide || !step) return;
  const at = step.kind === 'decision' ? step.decision.kind : null;
  const st = g.guide.step;
  if (st === 'price' && at === 'cards') g.guide = { step: 'book' };
  else if ((st === 'book' || st === 'details' || st === 'finish') && at === 'owner') g.guide = { step: g.reports.length ? 'result' : 'price' };
  else if (st === 'result' && at !== 'owner' && step.kind !== 'done') { delete g.guide; setFlag(GUIDE_KEY); }
}
/** The guide's step as shown: "details" with no loop card being built shows the booking step again. */
const guideStep = (): GuideStep | null => { const st = game?.guide?.step ?? null; return st === 'details' && !builds.loop ? 'book' : st; };
/** Where each guide step sits (D180): at the control it's about, not at the head of the desk. */
type GuidePlace = 'head' | 'office' | 'bout' | 'results';
const GUIDE_PLACE: Record<GuideStep, GuidePlace> = { price: 'office', book: 'head', details: 'bout', finish: 'head', result: 'results' };
function guideCoach(place: GuidePlace = 'head'): HTMLElement | null {
  const g0 = game?.guide;
  if (!g0 || !step) return null;
  const g = { step: guideStep()! };
  if (GUIDE_PLACE[g.step] !== place) return null;
  const easy = level() === 'easy';
  const at = step.kind === 'decision' ? step.decision.kind : null;
  let title: string, text: string, why = '', action: HTMLElement | null = null;
  if (g.step === 'price' && at === 'owner') {
    title = 'Step 1 of 4 · The office';
    text = scorecard() && !game!.reports.length
      ? 'Your office has filled in a ticket price. It has no crowds to go on yet, so this first one is the standard price: a higher one earns more a seat but draws fewer people. Keep it and confirm.'
      : `Your office has filled in a ticket price${noClassic() ? '' : ' and a December budget'}. A higher price earns more a seat but draws fewer people. Keep the suggestion${noClassic() ? '' : 's'} and confirm.`;
    why = scorecard() && !game!.reports.length ? 'After a month of crowds the office starts setting its price from them, balancing the house against the gate.' : 'The office sets its price from the last few weeks of crowds, so it balances the house against the gate.';
  } else if (g.step === 'book' && at === 'cards') {
    const main = step.kind === 'decision' && step.decision.kind === 'cards' ? step.decision.proposal.loop.matches.at(-1)! : null;
    title = 'Step 2 of 4 · Your main event';
    text = `Your booker has picked ${main ? `${nameOf(main.wrestlers[0])} vs ${nameOf(main.wrestlers[1])}` : 'a main event'} to headline the loop. You decide who wins and how.`;
    why = 'The main event draws the crowd and carries the most production, so it\'s where your choices move the most.';
    action = h('button', { class: 'primary', id: 'guide-book', onclick: guideBookMain }, 'Choose its winner and finish');
  } else if (g.step === 'details' && at === 'cards') {
    title = 'Step 2 of 4 · Winner and finish';
    text = 'Pick a winner: a win moves star power to the winner, most of all a clean one. The finish comes next, beside its comparison.';
    why = 'The booker\'s calls are marked. He usually puts the bigger draw over, and a dirty finish keeps a young feud\'s heat building toward a blowoff later.';
  } else if (g.step === 'finish' && at === 'cards') {
    title = 'Step 3 of 4 · Let the booker do the rest';
    text = 'That\'s your main event. Press Booker finishes card in the bar below, and he fills the card around it; then run the week.';
    why = 'The booker fills the undercard to his own plan, keeping running feuds on the card so they don\'t end.';
  } else if (g.step === 'result' && at === 'owner') {
    title = 'Step 4 of 4 · How it went';
    text = `That's the weekly loop: the office, the cards, the run. The headline sums up the week, with the numbers a click away. From here it's yours: ${tvRun() ? `play ahead when the week looks after itself; Channel 6 writes in week ${wkNo(CHANNEL_SIX.offerWeek)}, and from week ${wkNo(CHANNEL_SIX.pilotWeek)} you choose what it airs after the cards` : champRun() ? `announce the championship at the Office in week ${wkNo(FIRST_CHAMPION.announceWeek)}, and see who could be its first champion in the Feuds tab` : beltRun() ? `see the vacant belt and the men who could win it in the Feuds tab; it can be won in the main event of April's Saturday (week ${wkNo(VACANT_BELT.aprilWeek)}) or May's (week ${wkNo(VACANT_BELT.endWeek)})` : scorecard() ? 'lay out a feud from the Feuds tab, and play ahead to the next big show when the week looks after itself' : 'plan December from the Feuds tab'}.`;
    action = h('button', { class: 'primary', id: 'guide-done', onclick: guideEnd }, 'Got it');
  } else return null;
  // The last step is one line beside the results (D180): the lesson, Got it and Skip.
  if (place === 'results') return h('aside', { class: 'coach coach-line', id: 'guide-coach', 'aria-label': 'Guide' },
    h('p', {}, h('b', {}, `${title}. `), text, ' ', action, ' ', h('button', { class: 'link', id: 'guide-skip', onclick: guideEnd }, 'Skip the guide')));
  return h('aside', { class: 'coach', id: 'guide-coach', 'aria-label': 'Guide' },
    h('div', { class: 'row coach-head' }, h('b', {}, title), h('button', { class: 'link', id: 'guide-skip', onclick: guideEnd }, 'Skip the guide')),
    h('p', {}, text), easy && why ? h('p', { class: 'note coach-why' }, h('b', {}, 'Why: '), why) : null, action);
}

const NO_PLAN: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
/** The draft keeps both modes' choices; what is submitted is one or the other (D119 item 8). */
function effectivePlan(p: RecoveryPlan): RecoveryPlan {
  if (p.verify) return { ...NO_PLAN, verify: true };
  const { verify: _v, ...rest } = p;
  return rest;
}

/** The player's unsaved edit to the decision on the desk, if it differs from where it started (D119 item 3). */
function pendingEdit(): { valid: boolean; apply: (a: WeekAnswers) => WeekAnswers } | null {
  const s = step;
  if (!game || !s || s.kind !== 'decision' || !game.draft || game.draft.key !== s.decision.key || game.draft.week !== game.world.week + 1) return null;
  const d = s.decision, v = game.draft.value;
  switch (d.kind) {
    case 'owner': {
      const o = v as OwnerDraft, init = ownerInit(d.proposal), budget = isEventBudgetWeek(d.view.calendar, C);
      if (!o.turns?.length && !o.raises?.length && !(o.prodChange ?? 0) && !(o.promoChange ?? 0) && o.price === init.price && o.hire === init.hire && o.release === init.release && (!budget || (Math.round(o.production) === init.production && Math.round(o.promotion) === init.promotion))) return null;
      return { valid: !ownerOver(d, o), apply: (a) => ({ ...a, owner: ownerDecisionOf(d, o) }) };
    }
    case 'cards': {
      const wc = v as WeekCards;
      if (JSON.stringify(wc) === JSON.stringify(d.proposal) && badMinutes.size === 0) return null;
      return { valid: badMinutes.size === 0 && [wc.loop, wc.big].every((cd) => !cd || cardMinutes(cd, C) <= showMinutes(cd.kind, C)), apply: (a) => ({ ...a, cards: wc }) };
    }
    case 'recovery': {
      const plan = effectivePlan(v as RecoveryPlan);
      if (JSON.stringify(plan) === JSON.stringify(NO_PLAN)) return null;
      return { valid: checkRecoveryPlan(d.incident.legal, plan) === null, apply: (a) => ({ ...a, recoveries: { ...a.recoveries, [d.key]: plan } }) };
    }
    case 'refusal': return null;
    case 'renewal': return null;
    case 'broadcast': {
      const p = v as BroadcastPick, st = deskStart(d);
      if (p.matchId === d.proposal.matchId && p.interview === d.proposal.interview) return null;
      // The desk's start from Consider for TV isn't an edit: handing off keeps the booker's pick (the Channel 6 review).
      if (p.matchId === st.matchId && p.interview === st.interview) return null;
      return { valid: true, apply: (a) => ({ ...a, broadcast: p }) };
    }
  }
}

/** Handing the rest of the week to the office (D119 items 3, 4), after the decision's own controls. */
function delegationBox(): HTMLElement {
  if (hasBuilds()) {
    const d = (step as Extract<StepResult, { kind: 'decision' }>).decision as CardsDecision;
    const finish = (then: (cards: WeekCards) => void) => () => {
      const cards = completeBuilds(d, handoffBase(d));
      if (!cards) { save(); render(); return; }
      builds = settled();
      then(cards);
    };
    const discard = (then: () => void) => () => { builds = settled(); game!.draft = null; badMinutes.clear(); then(); };
    return h('div', { class: 'delegate', id: 'delegate-row' },
      h('span', { class: 'label' }, 'Hand the rest of this week to your office'),
      handoffPreview(d),
      h('div', { class: 'row' },
        h('button', { id: 'complete-delegate', onclick: finish((cards) => delegate((a) => ({ ...a, cards }), false)) }, 'Complete my card and delegate'),
        h('button', { class: 'ghost', id: 'accept-rest', onclick: discard(() => delegate((a) => a, false)) }, 'Discard my build and use the office\'s proposal')),
      h('p', { class: 'note' }, 'The booker completes your card around the bouts you\'ve booked; if he can\'t, you stay here to fix it.'),
      playAheadBox(null, { finish, discard }));
  }
  const edit = pendingEdit();
  return h('div', { class: 'delegate', id: 'delegate-row' },
    h('span', { class: 'label' }, 'Hand the rest of this week to your office'),
    edit
      ? h('div', { class: 'row' },
        h('button', { id: 'keep-delegate', disabled: !edit.valid, onclick: () => delegate(edit.apply, false) }, 'Keep my edits and delegate the rest'),
        h('button', { class: 'ghost', id: 'accept-rest', onclick: () => delegate((a) => a, false) }, 'Use the office\'s proposals'))
      : h('div', { class: 'row' },
        h('button', { id: 'delegate-run', onclick: () => delegate((a) => a, true) }, 'Delegate and run this week'),
        h('button', { class: 'ghost', id: 'accept-rest', onclick: () => delegate((a) => a, false) }, 'Delegate, then review')),
    edit && !edit.valid ? h('p', { class: 'note' }, 'Your change has a problem, so it can\'t be kept as it is: fix it, or use the office\'s proposals.') : null,
    h('p', { class: 'note' }, 'The office decides the rest its own way.'),
    playAheadBox(edit));
}
/**
 * Before a hand-off, exactly what the booker will book around the owner's bouts (D126 trust pass): each card being
 * built, bout by bout, marked yours or his; or why he can't complete it, so nothing is handed off blind.
 */
function handoffPreview(d: CardsDecision): HTMLElement {
  const plan = planHandoff(d, handoffBase(d));
  const cards = (['loop', 'big'] as const).filter((w) => touched(builds[w]) && (w === 'loop' || d.proposal.big));
  const title = (which: 'loop' | 'big') => (which === 'loop' ? 'Loop card' : d.proposal.big!.kind === 'tentpole' ? Cap(classicShort().replace(/^the /, '')) : 'Saturday');
  if (!plan.ok) {
    return h('details', { class: 'handoff-preview', id: 'handoff-preview', open: !game?.guide }, h('summary', {}, 'What the booker will book'),
      h('p', { class: 'error' }, `Nothing can be handed off yet: the ${title(plan.which).toLowerCase()} needs fixing.`),
      (plan.problems ?? (plan.alert ? [plan.alert.replace(/ Nothing was handed off.*$/, '')] : [])).map((x) => h('p', { class: 'note' }, x)));
  }
  return h('details', { class: 'handoff-preview', id: 'handoff-preview', open: true },
    h('summary', {}, 'What the booker will book'),
    cards.map((which) => {
      const b = builds[which]!, card = which === 'loop' ? plan.cards.loop : plan.cards.big!;
      const bouts = [...card.matches].reverse();
      const base = which === 'loop' ? d.proposal.loop : d.proposal.big!;
      const kept = new Set((card.segments ?? []).map((x) => x.id));
      const dropped = (base.segments ?? []).filter((x) => !kept.has(x.id));
      return h('div', { class: 'stack', style: 'gap: 2px' }, h('b', {}, title(which)),
        h('ol', { class: 'preview-list' }, bouts.map((m, k) => {
          const sl = b.slots[k];
          const pairing = sl?.wrestlers !== undefined;
          const details = pairing && !!sl!.plannedWinner && !!sl!.finish && Number.isInteger(sl!.minutes);
          // The booker's own suggestion, left unlocked, stays his (D166 polish 2).
          const own = ownerSlot(b, k);
          const whose = sl?.locked === true || (details && own) ? 'yours' : pairing && own ? 'your pairing · booker\'s details' : 'booker';
          return h('li', {}, h('span', { class: 'note' }, `${slotTitle(k, bouts.length)} · `), `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`,
            h('span', { class: 'note num' }, ` · ${nameOf(m.plannedWinner)} wins, ${FINISH_WORDS[m.finish] ?? m.finish} · ${m.minutes} min${m.blowoff ? ' · ends the feud' : ''}${m.title ? ' · title match' : ''} · `), h('span', { class: `whose${whose === 'booker' ? '' : ' mine'}` }, whose));
        })),
        card.matches.some((m) => m.title) ? h('p', { class: 'note', id: `handoff-title-${which}` }, 'The title match is the booker\'s choice for a card he completes: the champion\'s bout, or the highest eligible bout while it\'s vacant. Change it on the lineup after.') : null,
        dropped.length ? h('p', { class: 'note' }, `Promo${dropped.length === 1 ? '' : 's'} dropped: ${dropped.map((x) => (x.targetId ? `${nameOf(x.wrestlerId)} on ${nameOf(x.targetId)}` : nameOf(x.wrestlerId))).join('; ')} (not on the card).`) : null);
    }));
}
/** Redraw the delegation box in place after an edit that doesn't re-render (typing a length or a budget). */
function refreshDelegation(): void {
  const el = document.getElementById('delegate-row');
  if (el && step?.kind === 'decision') el.replaceWith(delegationBox());
}

/** "Play to week…" (D119 item 5): the office decides every week up to the target's first decision. */
function playAheadBox(edit: ReturnType<typeof pendingEdit> = null, build?: { finish: (then: (cards: WeekCards) => void) => () => void; discard: (then: () => void) => () => void }): HTMLElement | null {
  const g = game!, now = g.world.week + 1;
  // A scorecard run can also play through the year's end, stopping at its review (D135 S3).
  const end = scorecard() ? horizon() + 1 : horizon();
  if (now >= end) return null;
  const weeks = Array.from({ length: end - now }, (_, k) => now + 1 + k);
  const nextBig = weeks.find((wk) => calendarWeek(wk).isBigShowWeek) ?? end;
  const label = (wk: number) => { if (scorecard() && wk > yearEnd(now)) return 'Through the year\'s end, to its review'; const c = calendarWeek(wk); const tvl = tvRun() ? (wk === CHANNEL_SIX.pilotWeek ? ' · first episode' : wk === CHANNEL_SIX.decideWeek ? ' · the station decides' : '') : ''; return `Week ${c.weekOfYear} · ${weekSpan(wk).replace(/, \d{4}$/, '')}${c.isTentpole ? ` · ${classic()}` : c.isBigShowWeek ? ' · big show' : ''}${tvl}`; };
  const go = (prep: (a: WeekAnswers) => WeekAnswers) => () => {
    const target = Number((document.getElementById('play-target') as HTMLSelectElement).value);
    const pause = (document.getElementById('play-pause') as HTMLInputElement).checked;
    playAhead(target, pause, prep);
  };
  return h('details', { class: 'play-ahead', id: 'play-ahead' },
    h('summary', {}, 'Play ahead…'),
    h('div', { class: 'stack' },
      h('label', { class: 'field' }, h('span', { class: 'label' }, 'Play to'),
        h('select', { id: 'play-target' }, weeks.map((wk) => h('option', { value: wk, selected: wk === nextBig }, label(wk))))),
      h('label', {}, h('input', { type: 'checkbox', id: 'play-pause' }), ' Pause for refusals and broken finishes'),
      h('p', { class: 'note' }, 'The office decides every week until the first decision of the week you pick, with the normal simulation. It stops early if the promotion folds.'),
      build
        ? h('div', { class: 'row' },
          h('button', { id: 'play-keep', onclick: build.finish((cards) => go((a) => ({ ...a, cards }))()) }, 'Complete my card and play ahead'),
          h('button', { class: 'ghost', id: 'play-office', onclick: build.discard(() => go((a) => a)()) }, 'Discard my build and play ahead'))
        : edit
        ? h('div', { class: 'row' },
          h('button', { id: 'play-keep', disabled: !edit.valid, onclick: go(edit.apply) }, 'Keep my edits and play ahead'),
          h('button', { class: 'ghost', id: 'play-office', onclick: go((a) => a) }, 'Use the office\'s proposals and play ahead'))
        : h('button', { id: 'play-go', onclick: go((a) => a) }, 'Play ahead')));
}

function recapPanel(r: Recap): HTMLElement {
  return h('section', { class: 'panel recap', id: 'recap', 'aria-label': 'What happened while you played ahead' },
    h('div', { class: 'row section-head', style: 'justify-content: space-between' }, h('h3', {}, r.rows.length ? `Played ${r.rows.length} week${r.rows.length === 1 ? '' : 's'}` : 'Play ahead'),
      h('button', { class: 'ghost', id: 'recap-close', onclick: () => { recap = null; render(); } }, 'Dismiss')),
    r.rows.length ? h('div', { class: 'scroll' }, h('table', {}, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net'), h('th', {}, 'What happened')),
      r.rows.map((x) => h('tr', {}, h('td', {}, x.label), h('td', { class: 'r num' }, dollars(x.gate)), h('td', { class: 'r num' }, `${x.net >= 0 ? '+' : '−'}${dollars(Math.abs(x.net))}`), h('td', { class: 'note' }, x.notes.join('; ') || '—'))))) : null,
    h('p', { class: 'note' }, r.stop), recapOffer(r));
}
/**
 * The station's offer in Play ahead's stop (D174, Codex): accept or decline it here and Play ahead carries on toward the
 * week it was going to, or open the Office to read the terms first. No answer is still a no only when the week is run.
 */
function recapOffer(r: Recap): HTMLElement | null {
  const tv = game?.world.tv;
  if (!r.offer || !tv || !tvOfferDue(game!.world)) return null;
  const { target, pause } = r.offer;
  const go = (x: 'accept' | 'decline') => () => { recap = null; playAhead(target, pause, (a) => a, x); };
  return h('div', { class: 'stack', id: 'recap-offer' },
    h('p', { class: 'note' }, `${tv.station.name} offers a weekly pilot from ${wkDated(tv.from)}, and its decision at the end of ${wkDated(tv.decide)}. ${pilotMoney(tv)}.`),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'recap-accept', onclick: go('accept') }, 'Accept the pilot and play on'),
      h('button', { id: 'recap-decline', onclick: go('decline') }, 'Decline and play on'),
      h('button', { class: 'ghost', id: 'recap-office', onclick: () => { recap = null; openFile('week'); render(); const el = document.getElementById('tv-offer'); el?.scrollIntoView({ block: 'center' }); (document.getElementById('tv-accept') as HTMLElement | null)?.focus({ preventScroll: true }); } }, 'Open the Office')));
}

function deskTitle(s: StepResult): string {
  if (s.kind === 'done') return 'Ready to run the week';
  if (s.kind === 'invalid') return 'That won\'t work';
  if (s.kind === 'error') return 'Something went wrong';
  switch (s.decision.kind) {
    case 'owner': return isEventBudgetWeek(s.decision.view.calendar, C) ? 'The office, and December\'s budget' : 'The office';
    case 'cards': return 'The booker\'s cards';
    case 'refusal': return 'A wrestler refuses';
    case 'recovery': return 'A broken finish';
    case 'renewal': return `${nameOf(s.decision.situation.wrestlerId)}'s deal ends`;
    case 'broadcast': return `${s.decision.tv.station.name}'s broadcast`;
  }
}

/** A rejection as the owner reads it: without the engine's prefix or a bout's id ("big-3: …"), one sentence a problem. */
const plainRejection = (message: string): string => message.replace(/^tick: /, '').replace(/(^|; )\w+(?:-\w+)*-S?\d+: /g, '$1').split('; ').map((x) => Cap(x)).join('. ');
function invalidPanel(key: string, message: string): HTMLElement {
  const which = key === 'owner' ? 'your office decisions' : key === 'cards' ? 'the cards' : key.startsWith('refusal') ? 'your answer to the refusal' : key.startsWith('renewal') ? 'your offer' : key === 'broadcast' ? 'the broadcast' : 'your answer to the broken finish';
  return h('div', { class: 'stack' }, h('p', { class: 'error' }, plainRejection(message)),
    h('button', { id: 'change-decision', onclick: () => changeAnswer(key) }, `Change ${which}`));
}

function errorPanel(message: string): HTMLElement {
  return h('div', { class: 'stack' },
    h('p', {}, 'The simulation hit a problem that none of your decisions caused. Starting the week\'s decisions over usually clears it; if it happens again, it\'s a bug worth reporting.'),
    h('p', { class: 'note num' }, message),
    h('button', { id: 'restart-week', onclick: () => answer(() => ({})) }, 'Start the week\'s decisions over'));
}

/**
 * Take back an answer to change it. The cards come back as they were submitted, the built card included, rather than as
 * the booker's proposal (D126 F2).
 */
function changeAnswer(key: string): void {
  if (!game) return;
  const kept = key === 'cards' ? game.answers.cards : undefined;
  const office = key === 'owner' ? game.answers.owner : undefined;
  answer((a) => clearKey(a, key));
  // The Office reopens as it was set, not as the office suggested (D180): changing it starts from your choices.
  if (office && step?.kind === 'decision' && step.decision.kind === 'owner') { setDraft(step.decision.key, ownerDraftOf(office), false); render(); }
  if (kept && step?.kind === 'decision' && step.decision.kind === 'cards' && JSON.stringify(kept) !== JSON.stringify(step.decision.proposal)) {
    cardsNotice = 'Your cards are back as you submitted them.';
    setDraft(step.decision.key, kept);
  }
}

/**
 * The owner's work on the Cards, held while the Office is changed (D180): the builds and an edited card. When the Cards
 * come back, his own bouts are restored and the booker's are booked again for the new office.
 */
let heldCards: { week: number; key: string; loop?: Build; big?: Build; draft?: WeekCards; proposal: WeekCards } | null = null;

/** The Office in one line once it's set (D180): "$1.50 · no signings · budget unchanged". */
function officeLine(o: OwnerDecisions, cards = false): string {
  return [
    cards ? `${price(o.ticketPrice)} admission` : price(o.ticketPrice),
    o.hire ? `sign ${nameOf(o.hire)}` : cards ? null : 'no signings',
    o.release ? `release ${nameOf(o.release)}` : null,
    o.turns?.length ? `turn ${listNames(o.turns.map((id) => nameOf(id)))}` : null,
    noClassic() ? null : o.eventBudget !== undefined ? (o.eventBudget ? `December budget ${dollars(o.eventBudget.production + o.eventBudget.promotion)}` : 'no December budget')
      : o.eventBudgetChange ? 'budget changed' : cards ? null : 'budget unchanged',
    o.commission ? `announce the ${o.commission.name}` : null,
    o.television === 'accept' ? 'accept the pilot' : o.television === 'decline' ? 'decline the pilot' : o.television === 'off' ? 'take the show off the air' : null,
    visitorWords(o.visitor),
    o.moves?.length ? o.moves.map((x) => `${nameOf(x.id)} to the ${moveName(x.move)}`).join(', ').replace(/^/, 'switch ') : null,
  ].filter(Boolean).join(' · ');
}
/** The Office folded to its line, with Change (D180), on every step after it until the week runs. */
function officeFold(): HTMLElement | null {
  const o = game?.answers.owner;
  if (!o || step?.kind !== 'decision' || step.decision.kind === 'owner') return null;
  return h('div', { class: 'office-fold', id: 'office-fold' },
    h('span', { class: 'label' }, 'The office'), h('span', { class: 'num', id: 'office-line' }, officeLine(o)),
    h('button', { class: 'link', id: 'change-office', onclick: changeOffice }, 'Change'));
}
/**
 * The Cards' one line under the show's name (D191): the admission and the office's other calls, which open the Office,
 * and the week's priority beside them in its short form ("Vacant title · April 26"), which opens what it's about. A
 * priority with no short form keeps its own line.
 */
function showLine(): Child {
  const o = game?.answers.owner;
  const p = game && !game.guide ? officePriorities()[0] : undefined;
  if (!o && !p) return null;
  const short = p?.short ? h('span', { class: `office-priority short tier-${p.tier}`, id: 'office-priority', 'data-kind': p.kind },
    p.go ? h('button', { class: 'link', id: p.go.id, onclick: p.go.to }, p.short, h('span', { class: 'sr-only' }, `: ${p.text} ${p.go.label}`)) : h('span', { title: p.text }, p.short)) : null;
  return [h('div', { class: 'show-line', id: 'office-fold' },
    o ? h('button', { class: 'link', id: 'change-office', onclick: changeOffice }, h('span', { class: 'num', id: 'office-line' }, officeLine(o, true)), h('span', { class: 'sr-only' }, ': change the office')) : null,
    short), p && !p.short ? officePriority() : null];
}
/** Reopen the Office from a later step, holding the owner's bouts on the Cards for when they come back. */
function changeOffice(): void {
  if (!game || step?.kind !== 'decision') return;
  const d = step.decision, wk = game.world.week + 1;
  heldCards = null;
  if (d.kind === 'cards') {
    const draft = game.draft?.key === d.key && game.draft.week === wk ? game.draft.value as WeekCards : undefined;
    const b = builds.week === wk ? builds : { week: wk };
    heldCards = { week: wk, key: d.key, proposal: d.proposal, ...(b.loop ? { loop: b.loop } : {}), ...(b.big ? { big: b.big } : {}), ...(draft && JSON.stringify(draft) !== JSON.stringify(d.proposal) ? { draft } : {}) };
    if (!heldCards.loop && !heldCards.big && !heldCards.draft) heldCards = null;
  }
  focusAfter = 'price';
  changeAnswer('owner');
}
/**
 * The held Cards back after the Office changed (D180): the owner's bouts kept where their wrestlers can still work, the
 * booker's cleared for him to book again, and a line that says which.
 */
function restoreHeld(d: CardsDecision): string {
  const held = heldCards!;
  heldCards = null;
  const can = new Set(d.view.roster.map((r) => r.id));
  const works = (ids: ReadonlyArray<string | undefined>) => ids.every((x) => !x || can.has(x));
  let kept = 0, again = 0;
  const lost: string[] = [];
  for (const which of ['loop', 'big'] as const) {
    const b = held[which];
    if (!b) continue;
    if (which === 'big' && !d.proposal.big) continue;
    const slots = b.slots.map((x, k) => {
      if (!x) return null;
      if (!ownerSlot(b, k)) { again++; return null; }
      const who = x.wrestlers ? [...x.wrestlers] : [x.one];
      if (!works(who)) { lost.push(who.filter((y): y is string => !!y).map((y) => nameOf(y)).join(' vs ')); return null; }
      kept++;
      return x;
    });
    if (slots.some((x) => x)) { builds[which] = { ...b, slots, suggested: [], problems: [], fixes: [], choose: false }; builds.started = true; }
  }
  if (builds.big && !builds.loop) cardTab = 'big';
  if (held.draft && !held.loop && !held.big) {
    // An edited card: his changed bouts stay, the ones he left as the booker had them are the booker's new ones.
    const merge = (mine: Card | undefined, was: Card | undefined, now: Card | undefined): Card | null => {
      if (!mine || !now) return now ?? null;
      if (!was || mine.matches.length !== now.matches.length || was.matches.length !== now.matches.length) return null;
      const matches = mine.matches.map((m, i) => (bookingSig(m) === bookingSig(was.matches[i]!) ? (again++, now.matches[i]!) : (kept++, m)));
      const ids = matches.flatMap((m) => [...m.wrestlers]);
      return new Set(ids).size === ids.length && works(ids) ? { ...now, matches } : null;
    };
    const loop = merge(held.draft.loop, held.proposal.loop, d.proposal.loop), big = merge(held.draft.big, held.proposal.big, d.proposal.big);
    if (loop && (big || !d.proposal.big)) setDraft(d.key, { ...d.proposal, loop, ...(big ? { big } : {}) }, false);
    else return 'The new office changed who can work, so your edits to the cards didn\'t fit: the booker proposed them again.';
  }
  const parts = [kept ? `Your ${kept === 1 ? 'bout is' : `${kept} bouts are`} kept as you booked ${kept === 1 ? 'it' : 'them'}.` : null,
    again ? `The booker's ${again === 1 ? 'bout is' : `${again} bouts are`} booked again for the new office.` : null,
    lost.length ? `${listNames(lost)} came off: not everyone in ${lost.length === 1 ? 'it' : 'them'} can work now.` : null];
  return parts.filter(Boolean).join(' ');
}

function clearKey(a: WeekAnswers, key: string): WeekAnswers {
  if (key === 'owner') { const { owner: _o, ...rest } = a; return rest; }
  if (key === 'cards') { const { cards: _c, ...rest } = a; return rest; }
  if (key === 'broadcast') { const { broadcast: _b, ...rest } = a; return rest; }
  const refusals = { ...a.refusals }; delete refusals[key];
  const recoveries = { ...a.recoveries }; delete recoveries[key];
  const renewals = { ...a.renewals }; delete renewals[key];
  return { ...a, refusals, recoveries, ...(a.renewals ? { renewals } : {}) };
}

/** One line of the Ready screen's receipt: what will run, and whether it is the office's proposal or the player's own. */
interface ReceiptRow { what: string; detail: string; mine: boolean; key: string }

/** What will run this week (D119 item 3), each answer compared with what the office proposed at that point. */
function receipt(): ReceiptRow[] {
  const g = game!, a = g.answers, ck = JSON.stringify([a, g.mine ?? null]);
  if (receiptCache?.key === ck) return receiptCache.rows;
  const proposalOf = (key: string): unknown => { const s = stepScripted(g.world, clearKey(a, key)); return s.kind === 'decision' && s.decision.key === key ? s.decision.proposal : undefined; };
  const mine = (key: string, value: unknown) => JSON.stringify(proposalOf(key)) !== JSON.stringify(value);
  const rows: ReceiptRow[] = [];
  for (const [key, r] of Object.entries(a.renewals ?? {})) {
    const id = key.slice('renewal:'.length).split('/')[0]!;
    rows.push({ what: `${nameOf(id)}'s deal`, key, mine: mine(key, r), detail: r.kind === 'accept' ? `sign at ${pro(id).his} ask` : r.kind === 'let_go' ? `let ${pro(id).him} go` : `offer ${dollars(r.guarantee)} a week and ${pointsText(r.points)} points` });
  }
  if (a.owner) {
    const o = a.owner, b = o.eventBudget;
    rows.push({ what: 'The office', key: 'owner', mine: mine('owner', o), detail: [`tickets ${price(o.ticketPrice)}`, o.hire ? `sign ${nameOf(o.hire)}` : null, o.release ? `release ${nameOf(o.release)}` : null, o.turns?.length ? `turn ${o.turns.map((t) => nameOf(t)).join(", ")}` : null, b ? `December budget ${dollars(b.production)} production, ${dollars(b.promotion)} promotion` : null, o.commission ? `announce the ${o.commission.name}` : null].filter(Boolean).join(' · ') });
  }
  // Whose each main event is (D166 polish 2): the owner's when he booked it, the booker's when he approved it as it stood.
  const ownIds = g.mine?.week === g.world.week + 1 ? g.mine.ids : null;
  if (a.cards) rows.push({ what: a.cards.big ? 'The cards' : 'The card', key: 'cards', mine: ownIds ? ownIds.length > 0 : mine('cards', a.cards), detail: [a.cards.loop, a.cards.big].filter((cd): cd is Card => cd !== undefined).map((cd) => `${cd.kind === 'loop' ? 'loop' : cd.kind === 'tentpole' ? 'tentpole' : 'Saturday'}: ${nameOf(cd.matches.at(-1)!.wrestlers[0])} vs ${nameOf(cd.matches.at(-1)!.wrestlers[1])} on top${ownIds ? (ownIds.includes(cd.matches.at(-1)!.id) ? ' (you booked it)' : ' (the booker\'s, approved)') : ''}, ${cardMinutes(cd, C)} min${((t) => (t ? `, the title on ${nameOf(t.wrestlers[0])} vs ${nameOf(t.wrestlers[1])}` : ''))(cd.matches.find((m) => m.title))}`).join(' · ') });
  if (a.broadcast && g.world.tv) {
    const b = a.broadcast, m = a.cards?.loop.matches.find((x) => x.id === b.matchId);
    rows.push({ what: `${g.world.tv.station.name}`, key: 'broadcast', mine: mine('broadcast', b), detail: [m ? `air ${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}` : 'no bout', b.interview ? `${nameOf(b.interview)} talks` : 'no interview'].join(' · ') });
  }
  for (const [key, r] of Object.entries(a.refusals ?? {})) rows.push({ what: `Refusal by ${nameOf(key.split(':')[2])}`, key, mine: mine(key, r), detail: REFUSAL_WORDS(pro(key.split(':')[2] ?? ''))[r] ?? r });
  for (const [key, p] of Object.entries(a.recoveries ?? {})) rows.push({ what: 'Broken finish', key, mine: mine(key, p), detail: p.verify ? 'look into it first' : [p.storyAngle && 'story angle', p.suspendWeeks > 0 && `suspend ${p.suspendWeeks} weeks`, p.makeItRight && 'make it right with the town', p.fire && 'fire'].filter(Boolean).join(', ') || 'nothing' });
  receiptCache = { key: ck, rows };
  return rows;
}
const REFUSAL_WORDS = (x: Pronouns): Record<string, string> => ({ pay: `pay ${x.him}`, change_finish: 'change the finish', threaten: `lean on ${x.him}`, call_bluff: `call ${x.his} bluff` });

function runWeekPanel(r: TickResult): HTMLElement {
  const rows = receipt();
  deskBar = { where: 'run', status: h('p', { class: 'ab-next' }, 'Nothing runs until you press ', h('b', {}, 'Run the week'), '.'), actions: [
      h('button', { class: 'ghost', id: 'restart-week', onclick: () => answer(() => ({})) }, 'Start the week\'s decisions over'),
      h('button', { class: 'primary', id: 'run-week', onclick: () => commitWeek(r) }, ic('play', 15), 'Run the week')] };
  return h('div', { class: 'stack' },
    h('p', {}, `Everything for ${weekLabel(r.summary.calendar.week).replace(/^Year \d+ · /, '')} is decided. The shows run ${loopDays(r.summary.calendar.week)}${r.summary.calendar.isBigShowWeek ? ', with the big show on Saturday' : ''}.`),
    rows.length ? h('ul', { class: 'receipt', id: 'receipt' }, rows.map((x) => h('li', {},
      h('b', {}, x.what), h('span', { class: 'note' }, x.detail), h('span', { class: `whose${x.mine ? ' mine' : ''}` }, x.mine ? 'yours' : 'office'),
      x.key === 'owner' || x.key === 'cards' || x.key === 'broadcast' ? h('button', { class: 'link', id: `revise-${x.key}`, onclick: () => changeAnswer(x.key) }, x.key === 'owner' ? 'Change the office decisions' : x.key === 'cards' ? 'Change the cards' : 'Change the broadcast') : null))) : null);
}

function decisionPanel(d: Decision): Child {
  switch (d.kind) {
    case 'owner': return ownerPanel(d);
    case 'cards': return cardsPanel(d);
    case 'refusal': return refusalPanel(d);
    case 'recovery': return recoveryPanel(d);
    case 'renewal': return renewalPanel(d);
    case 'broadcast': return broadcastPanel(d);
  }
}

// ---- the office ---------------------------------------------------------------------

interface OwnerDraft { /** The First Champion's belt, announced this week (D168), or null. */ commission?: { name: string; crowning: number } | null; /** The sandbox's station (D174): the answer to its offer, or taking the show off the air. */ television?: 'accept' | 'decline' | 'off' | null; price: number; hire: string | null; release: string | null; production: number; promotion: number; /** Signed dollar changes to a committed event budget (D127 G4); 0 or absent means none. */ prodChange?: number; promoChange?: number; /** Wrestlers to turn this week (D128 H4). */ turns?: string[]; /** Wrestlers to raise to their worth this week (D163). */ raises?: string[]; /** Three Saturdays (D192): the owner's word on the visiting star. */ visitor?: VisitorDraft; /** Signature moves (D196): wrestlers switched to Stan's other suggestion this week, by ID. */ moves?: Record<string, string> }

const ownerInit = (p: OwnerDecisions): OwnerDraft => ({ ...(p.commission ? { commission: { name: p.commission.name, crowning: p.commission.crowning } } : {}), price: p.ticketPrice, hire: p.hire, release: p.release, production: Math.round((p.eventBudget?.production ?? 0) / 100), promotion: Math.round((p.eventBudget?.promotion ?? 0) / 100) });
/** The Office's draft from a decision already made (D180), so Change reopens it as it was set. */
const ownerDraftOf = (o: OwnerDecisions): OwnerDraft => ({
  ...ownerInit(o),
  ...(o.eventBudgetChange ? { prodChange: Math.round(o.eventBudgetChange.production / 100), promoChange: Math.round(o.eventBudgetChange.promotion / 100) } : {}),
  ...(o.turns?.length ? { turns: [...o.turns] } : {}), ...(o.raises?.length ? { raises: [...o.raises] } : {}),
  ...(o.television ? { television: o.television } : {}),
  ...(o.visitor ? { visitor: visitorDraftOf(o.visitor) } : {}),
  ...(o.moves?.length ? { moves: Object.fromEntries(o.moves.map((x) => [x.id, x.move])) } : {}),
});
const ownerTotal = (o: OwnerDraft) => Math.max(0, Math.round(o.production)) + Math.max(0, Math.round(o.promotion));
/** The committed event budget for this year, in cents (from the promotion's record), or zeros. */
const committedBudget = (cal: OwnerView['calendar']) => { const eb = game?.world.promotion?.eventBudget; return eb && eb.year === cal.year ? { production: eb.production as number, promotion: eb.promotion as number } : { production: 0, promotion: 0 }; };
/** What a budget change costs and returns this week, and the budget after it (D127 G4, O107). */
function budgetChange(cal: OwnerView['calendar'], o: OwnerDraft) {
  const rates = eventAdjustRates(cal, C), now = committedBudget(cal);
  const dp = Math.round(o.prodChange ?? 0) * 100, dm = Math.round(o.promoChange ?? 0) * 100;
  const paid = Math.max(0, dp) + Math.max(0, dm), refund = Math.round((Math.max(0, -dp) + Math.max(0, -dm)) * rates.refund);
  const after = (x: number, d: number) => (d >= 0 ? x + Math.round(d * rates.raise) : x + d);
  return { rates, now, dp, dm, paid, refund, after: { production: after(now.production, dp), promotion: after(now.promotion, dm) }, tooDeep: now.production + dp < 0 || now.promotion + dm < 0 };
}
const ownerOver = (d: Extract<Decision, { kind: 'owner' }>, o: OwnerDraft) => (isEventBudgetWeek(d.view.calendar, C) && ownerTotal(o) * 100 > d.view.cash)
  || (eventAdjustRates(d.view.calendar, C).raise > 0 && ((b) => b.tooDeep || b.paid - b.refund > d.view.cash)(budgetChange(d.view.calendar, o)));
function ownerDecisionOf(d: Extract<Decision, { kind: 'owner' }>, o: OwnerDraft): OwnerDecisions {
  return {
    ticketPrice: o.price as Cents, hire: o.hire, release: o.release,
    ...(isEventBudgetWeek(d.view.calendar, C) ? { eventBudget: ownerTotal(o) > 0 ? { production: (Math.round(o.production) * 100) as Cents, promotion: (Math.round(o.promotion) * 100) as Cents } : null } : {}),
    ...(eventAdjustRates(d.view.calendar, C).raise > 0 && ((o.prodChange ?? 0) !== 0 || (o.promoChange ?? 0) !== 0) ? { eventBudgetChange: { production: Math.round(o.prodChange ?? 0) * 100, promotion: Math.round(o.promoChange ?? 0) * 100 } } : {}),
    ...(o.turns?.filter((t) => t !== o.release).length ? { turns: o.turns.filter((t) => t !== o.release) } : {}),
    ...(o.raises?.filter((t) => t !== o.release).length ? { raises: o.raises.filter((t) => t !== o.release) } : {}),
    ...(o.commission ? { commission: { name: o.commission.name, crowning: o.commission.crowning } } : {}),
    ...(o.television && tvAnswerOpen(o.television) ? { television: o.television } : {}),
    ...((ask) => (ask ? { visitor: ask } : {}))(visitorAsk(o.visitor)),
    ...((xs) => (xs.length ? { moves: xs } : {}))(moveSwitchesOf(o)),
  };
}
/** The Office's move switches (D196) the engine can take this week: his own man, not released, to Stan's other suggestion. */
function moveSwitchesOf(o: OwnerDraft): Array<{ id: string; move: string }> {
  const w = game?.world;
  if (!w?.moves) return [];
  return Object.entries(o.moves ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)).flatMap(([id, move]) => {
    const m = moveOf(w, id);
    return m && id !== o.release && w.promotion?.roster.includes(id) && m.choices.includes(move) && move !== m.id ? [{ id, move }] : [];
  });
}
/** Whether this week's Office can give that answer to the station (D174): its offer this week, or a show on the air. */
const tvAnswerOpen = (x: 'accept' | 'decline' | 'off'): boolean => { const w = game?.world; return !!w && (x === 'off' ? !!w.tvMarket && onAir(w.tv, w.week + 1) : tvOfferDue(w)); };
/**
 * The sandbox's station at the Office (D174): its offer to accept or decline in the letter's week (no answer is a no),
 * and, while a show is on the air, taking it off after this week's episode: no fee, and the station stays away a year.
 */
function tvOfficeSection(o: OwnerDraft, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void): HTMLElement | null {
  const g = game!, tv = g.world.tv, now = g.world.week + 1;
  if (!tv || !g.world.tvMarket) return null;
  const reached = Object.entries(tv.station.reach).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).map(([id]) => g.world.towns.find((t) => t.id === id)?.name ?? id);
  if (tvOfferDue(g.world)) {
    const choice = (x: 'accept' | 'decline', label: string) => h('label', { class: 'check-row', for: `tv-${x}` },
      h('input', { type: 'radio', name: 'tv-answer', id: `tv-${x}`, checked: o.television === x, onchange: () => set({ television: x }) }), h('span', {}, label));
    return h('div', { class: 'form-sub', id: 'tv-offer' }, h('h3', {}, `${tv.station.name}'s offer`),
      h('p', { class: 'note', id: 'tv-offer-terms' }, `A weekly pilot from week ${wkNo(tv.from)}: one bout and one interview from the loop card, aired free across ${reached.join(', ')}. You pay ${dollars(tv.production)} a week to produce it; the station pays ${dollars(tv.pilotFee)} a week, and ${dollars(tv.fee)} once renewed. It decides at the end of week ${wkNo(tv.decide)} on the last ${JUDGED_EPISODES} episodes; renewed, it runs in ${SEASON_WEEKS}-week seasons, each judged the same way.`),
      h('ul', { class: 'plain tv-dates', id: 'tv-offer-dates' },
        h('li', {}, h('span', { class: 'label' }, 'First taping '), `${nightLabel(tv.from, firstLoopNight(tv.from))}, ${yearName(calendarWeek(tv.from).year)} (${wkDated(tv.from)})`),
        h('li', {}, h('span', { class: 'label' }, 'The whole pilot '), `${pilotWeeks(tv)} episodes. ${pilotMoney(tv)} (${dollars(tv.production)} production less the ${dollars(tv.pilotFee)} pilot fee)`),
        h('li', {}, h('span', { class: 'label' }, 'Its decision '), `at the end of ${wkDated(tv.decide)}`)),
      h('fieldset', { class: 'stack', id: 'tv-answer' }, h('legend', { class: 'label' }, 'Your answer'),
        choice('accept', `Accept: the first episode is taped in week ${wkNo(tv.from)}`),
        choice('decline', `Decline: the station won't ask again for a year`)),
      h('p', { class: 'help', id: 'tv-offer-help' }, o.television ? 'You can take the show off the air at any week\'s Office, with no fee; the station then stays away a year.' : 'No answer this week is a no.'));
  }
  if (!onAir(tv, now)) return null;
  return h('div', { class: 'form-sub', id: 'tv-air' }, h('h3', {}, `On ${tv.station.name}`),
    h('p', { class: 'note' }, stationLine(tv)),
    h('label', { class: 'check-row', for: 'tv-off' }, h('input', { type: 'checkbox', id: 'tv-off', checked: o.television === 'off', onchange: (e: Event) => set({ television: (e.target as HTMLInputElement).checked ? 'off' : null }) }),
      h('span', {}, 'Take the show off the air after this week\'s episode')),
    h('p', { class: 'help', id: 'tv-off-cost' }, `This week's episode still airs and ${episodeNetText(tv)}${o.television === 'off' ? '' : ', whether or not you leave'}.`),
    o.television === 'off' ? h('p', { class: 'help warn', id: 'tv-off-help' }, `No fee to leave. This week's episode is the last, and ${tv.station.name} won't write again before ${wkDated(now + OFFER.retryWeeks)}.`) : null);
}
/** The names the office offers for the First Champion's belt (D168). */
const beltNames = (): string[] => [...new Set([FIRST_CHAMPION.name, `${homeTown()} Heavyweight Championship`, `${profile().shortName} Heavyweight Championship`])];
/** The big shows a belt announced in week `now` can be crowned at, through the run's end. */
const crowningDates = (now: number): number[] => { const out: number[] = []; for (let wk = now + 1; wk <= Math.min(horizon(), now + 20); wk++) if (calendarWeek(wk).isBigShowWeek) out.push(wk); return out; };
/**
 * The First Champion's announcement at the Office (D168): the belt's name and its crowning night, proposed by the office
 * at the April Saturday; it can be announced sooner. Once announced it's done: the belt is the promotion's from then on.
 */
function commissionSection(v: OwnerView, o: OwnerDraft, p: OwnerDecisions, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void): HTMLElement {
  const now = v.calendar.week, dates = crowningDates(now);
  const pick = o.commission ?? { name: FIRST_CHAMPION.name, crowning: dates.find((wk) => wk >= FIRST_CHAMPION.crownWeek) ?? dates[0] ?? now + 1 };
  const last = pick.crowning >= FIRST_CHAMPION.endWeek;
  return h('div', { class: 'form-sub', id: 'commission' }, h('h3', {}, 'The championship'),
    h('p', { class: 'note' }, p.commission
      ? `The territory has never had a champion. The office proposes announcing the belt at this Saturday's show, with its first champion crowned at the next one.`
      : `The territory has never had a champion. The office proposes announcing one at the April Saturday (week ${wkNo(FIRST_CHAMPION.announceWeek)}); you can announce it sooner.`),
    h('label', { class: 'check-row', for: 'commission-on' }, h('input', { type: 'checkbox', id: 'commission-on', checked: !!o.commission, disabled: !dates.length, onchange: (e: Event) => set({ commission: (e.target as HTMLInputElement).checked ? pick : null }) }),
      h('span', {}, 'Announce the belt this week')),
    o.commission ? [
      h('div', { class: 'form-row' }, h('label', { class: 'label', for: 'commission-name' }, 'Its name'),
        h('select', { id: 'commission-name', onchange: (e: Event) => set({ commission: { ...o.commission!, name: (e.target as HTMLSelectElement).value } }) }, beltNames().map((x) => h('option', { value: x, selected: x === o.commission!.name }, x))),
        h('span', { class: 'help' }, 'Printed on the bills and in the lineage for good.')),
      h('div', { class: 'form-row' }, h('label', { class: 'label', for: 'commission-crowning' }, 'Crowned at'),
        h('select', { id: 'commission-crowning', onchange: (e: Event) => set({ commission: { ...o.commission!, crowning: Number((e.target as HTMLSelectElement).value) } }) },
          dates.map((wk) => h('option', { value: wk, selected: wk === o.commission!.crowning }, `${nightLabel(wk, 'Sat')} · week ${wkNo(wk)}`))),
        h('span', { class: `help${last ? ' warn' : ''}`, id: 'commission-when' }, last ? 'The last Saturday of the run: there\'s no first defense after it.'
          : 'Until then it can\'t be put on the line. Any two of the men can meet for it; the winner of a clean or a dirty finish is the first champion.')),
    ] : null);
}
/** The owner's word on the visiting star, as the Office's lines say it (D192). */
function visitorWords(ask: OwnerDecisions['visitor'] | null | undefined): string | null {
  if (!ask) return null;
  return [
    ...(ask.towns ?? []).map((t) => `week ${wkNo(t.week)}'s Saturday in ${townAt(t.townIndex)}`),
    ask.counter ? `take ${nameOf(ask.id)}'s counteroffer` : null,
    ask.loss ? `ask ${nameOf(ask.id)}'s manager to put ${nameOf(ask.loss.local)} over` : null,
  ].filter(Boolean).join(' · ') || null;
}
/** The manager's answer to this week's ask, worked out from the record he reads (D192): null when nothing was asked. */
function managerReply(): { local: string; agreed: boolean; text: string } | null {
  const x = satVisitor(), local = game?.answers.owner?.visitor?.loss?.local;
  if (!x || !local) return null;
  const r = answerFor(x.a, local, game!.world.week + 1);
  if (!r) return null;
  return r.agreed
    ? { local, agreed: true, text: `${nameOf(x.id)}'s manager agreed: ${nameOf(local)} can beat him on Saturday, for ${dollars(r.fee)} on top of his terms. Book it in the main event.` }
    : { local, agreed: false, text: `${nameOf(x.id)}'s manager said no. ${refusalWords(r.reason, x.a, local, nameOf)} He has to win, or it ends in a disqualification or a draw.` };
}
/**
 * Three Saturdays at the Office (D192): his terms and his manager's counter (before his first date), the town each
 * later Saturday plays, his dates and the one after he leaves, and on his last date, asking his manager for the loss.
 */
function visitorSection(o: OwnerDraft, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void): HTMLElement | null {
  const x = satVisitor();
  if (!x) return null;
  const { id, a } = x, g = game!, now = g.world.week + 1, d = o.visitor ?? {};
  const put = (patch: Partial<VisitorDraft>) => set({ visitor: { ...d, ...patch } });
  const hall = g.world.towns[0]!, fullGate = hall.capacity * o.price;
  const sats = movableSaturdays(g.world.saturdays, now);
  const left = attractionDatesLeft(a, now) ?? 0;
  const faced = facedHim(a, (m) => !!g.world.promotion?.roster.includes(m));
  const pick = (local: string | null, label: string) => h('label', { class: 'check-row', for: `visitor-loss-${local ?? 'none'}` },
    h('input', { type: 'radio', name: 'visitor-loss', id: `visitor-loss-${local ?? 'none'}`, checked: (d.loss ?? null) === local, onchange: () => put(local ? { loss: local } : { loss: undefined }) }), h('span', {}, label));
  return h('div', { class: 'form-sub', id: 'visitor' }, h('h3', {}, `${nameOf(id)} in person`),
    h('p', { class: 'note', id: 'visitor-terms' }, `${a.countered ? 'His manager\'s counter, taken' : 'His terms'}: ${termsText(a.deal!)}, paid from each Saturday he works. ${left} date${left === 1 ? '' : 's'} left. A full ${hall.name} house at ${price(o.price)} pays him ${dollars(feeFor(a.deal!, fullGate))}.`),
    counterOpen(a) ? h('label', { class: 'check-row', for: 'visitor-counter' },
      h('input', { type: 'checkbox', id: 'visitor-counter', checked: !!d.counter, onchange: (e: Event) => put({ counter: (e.target as HTMLInputElement).checked || undefined }) }),
      h('span', {}, `Take his manager's counter: ${termsText(a.counter!)}. A full house pays him ${dollars(feeFor(a.counter!, fullGate))}. Open until his first date.`)) : null,
    sats.length ? h('div', { class: 'scroll' }, h('table', { class: 'visitor-dates', id: 'visitor-dates' },
      h('tr', {}, h('th', {}, 'Saturday'), h('th', {}, ''), h('th', {}, 'Town')),
      sats.map((s) => h('tr', { 'data-week': s.week },
        h('th', { scope: 'row' }, `${nightLabel(s.week, 'Sat')} · week ${wkNo(s.week)}`),
        h('td', { class: 'note' }, THREE_SATURDAYS.dates.includes(s.week) ? 'his date' : 'after he leaves'),
        h('td', {}, h('select', { id: `visitor-town-${s.week}`, 'aria-label': `Town for week ${wkNo(s.week)}'s Saturday`, onchange: (e: Event) => put({ towns: { ...d.towns, [s.week]: Number((e.target as HTMLSelectElement).value) } }) },
          g.world.towns.map((t, i) => h('option', { value: i, selected: i === (d.towns?.[s.week] ?? s.townIndex) }, `${t.name} · holds ${t.capacity.toLocaleString('en-US')}`)))))))) : null,
    sats.length ? h('p', { class: 'help', id: 'visitor-towns-help' }, `A Saturday away from ${hall.name} plays that town's hall; his date there leaves the town talking for weeks after.`) : null,
    lossOpen(a, now) ? h('fieldset', { class: 'stack', id: 'visitor-loss' }, h('legend', { class: 'label' }, 'His last date'),
      h('p', { class: 'note', id: 'visitor-manager' }, managerTerms(a.manager!)),
      faced.length ? [pick(null, 'Don\'t ask: he wins, or it ends in a disqualification or a draw'),
        ...faced.map((m) => pick(m.id, `Ask him to put ${nameOf(m.id)} over: their first match drew ${m.house.toLocaleString('en-US')} and rated ${starsText(m.stars)}`))]
        : h('p', { class: 'note' }, 'Nobody on the roster has faced him yet, so there\'s no one to ask for.'),
      h('p', { class: 'help' }, 'You can ask once. His answer comes before the cards.')) : null);
}
const RECORD_SHORT: Record<string, string> = { reliable: 'reliable record', doubts: 'mixed record', trouble: 'trouble record' };
/** One line of the office's file on a wrestler: estimates, star power, record (the owner's information, never the truth). */

/**
 * The payroll receipt (D156, salary step 2), in a world with personal deals: the guarantees owed this week, whoever is
 * booked, and last week's pay split into guarantees and payoffs, so a renewal can be judged against the whole bill.
 */
function payrollReceipt(v: OwnerView): HTMLElement | null {
  const dealt = v.roster.filter((r) => r.deal);
  if (!dealt.length) return null;
  const working = dealt.filter((r) => r.status === 'active');
  const owed = working.reduce((a, r) => a + r.deal!.guarantee, 0);
  const last = v.history.at(-1);
  const paid = last ? Object.values(last.pay).reduce((a, x) => a + x, 0) : 0;
  const g = last?.guarantees ?? 0;
  const soon = dealt.filter((r) => !r.leaving && r.deal!.endsWeek <= v.calendar.week + 4).length;
  // This week's renewals are already in the guarantees (D160); the ones not renewed are paid this week and gone after it.
  const going = dealt.filter((r) => r.leaving).length;
  return h('div', { class: 'payroll', id: 'payroll-receipt' },
    h('p', {}, h('b', {}, 'Payroll · '), `${dollars(owed)} in guarantees this week, ${working.length} wrestler${working.length === 1 ? '' : 's'} working${working.length < dealt.length ? ` (${dealt.length - working.length} sidelined, unpaid)` : ''}.`),
    last ? h('p', { class: 'note' }, `Last week: ${dollars(paid)} in all, ${dollars(g)} guaranteed and ${dollars(paid - g)} in payoffs.`) : null,
    going ? h('p', { class: 'note', id: 'payroll-leaving' }, `${going} not renewed: paid this week as advertised, then off the payroll.`) : null,
    soon ? h('p', { class: 'note' }, `${soon} deal${soon === 1 ? '' : 's'} end${soon === 1 ? 's' : ''} within four weeks.`) : null);
}

function ownerPanel(d: Extract<Decision, { kind: 'owner' }>): HTMLElement {
  const v = d.view, p = d.proposal;
  const o = draftFor<OwnerDraft>('owner', () => ownerInit(p));
  const budgetWeek = isEventBudgetWeek(v.calendar, C);
  const stepC = Math.round(C.PRICE_STEP * 100);
  // Four steps either way. Three Saturdays (D192, I270) offers every price up to his cash-in prices ($4.00), so his
  // dates can be priced from the takeover's Office and the Saturday after he leaves can go back to the old price.
  const lo = satRun() ? Math.round(C.PRICE_FLOOR * 100) : o.price - 4 * stepC, hi = satRun() ? Math.max(SAT_TOP_PRICE, o.price + 4 * stepC) : o.price + 4 * stepC;
  const prices = Array.from({ length: Math.round((hi - lo) / stepC) + 1 }, (_, k) => lo + k * stepC).filter((x) => isValidPrice(x as Cents, C));
  const active = v.roster.filter((r) => r.status === 'active');
  const set = (patch: Partial<OwnerDraft>, rerender = true) => { const cur = game!.draft?.key === 'owner' ? game!.draft.value as OwnerDraft : o; Object.assign(cur, patch); if (cur !== o) Object.assign(o, cur); setDraft('owner', cur, rerender); };
  const over = () => ownerOver(d, o);
  const totalLine = () => over() ? `${dollars(ownerTotal(o) * 100)}: more than the ${dollars(v.cash)} you have` : `${dollars(ownerTotal(o) * 100)} · leaves ${dollars(v.cash - ownerTotal(o) * 100)}`;
  /** Typing in a budget field updates the figures in place, so the Confirm button stays put for the next click. */
  const refreshBudget = () => {
    const lift = document.getElementById('lift'), sum = document.getElementById('budget-total'), btn = document.getElementById('confirm-owner') as HTMLButtonElement | null;
    if (lift) lift.textContent = liftText(o.production);
    if (sum) { sum.textContent = totalLine(); sum.title = totalLine(); sum.className = `form-total form-value num ${over() ? 'error' : ''}`; }
    if (btn) btn.disabled = over();
    // Reset is there only while there's something to reset (D180): it comes and goes in place.
    const ro = document.getElementById('reset-owner');
    if (!!ro !== !!pendingEdit()) { if (ro) ro.remove(); else document.getElementById('confirm-owner')?.parentElement?.prepend(resetButton()); }
    const line = document.getElementById('owner-commit-line');
    if (line) line.replaceWith(commitLine());
    refreshDelegation();
  };
  const resetButton = () => h('button', { class: 'ghost', id: 'reset-owner', onclick: () => { game!.draft = null; commitNote('Back to the office\'s suggestions.', 'owner'); save(); render(); } }, 'Reset to the suggestions');
  /**
   * What Run will commit, beside Review cards (D180, D181): the changes from the office's suggestions, before → after,
   * and on the budget week the December money, which Run commits whether or not it was changed.
   */
  const init = ownerInit(p);
  const budgetDelta = (o.prodChange ?? 0) + (o.promoChange ?? 0);
  const changeText = () => Cap([
    o.price !== init.price ? (o.price === v.ticketPrice ? `tickets stay ${price(o.price)}` : `tickets ${price(v.ticketPrice)} → ${price(o.price)}`) : null,
    o.hire !== init.hire ? (o.hire ? `sign ${nameOf(o.hire)}` : 'sign nobody') : null,
    o.release !== init.release ? (o.release ? `release ${nameOf(o.release)}` : 'release nobody') : null,
    o.turns?.length ? `turn ${listNames(o.turns.map((id) => nameOf(id)))}` : null,
    o.raises?.filter((id) => id !== o.release).length ? `raise ${listNames(o.raises.filter((id) => id !== o.release).map((id) => nameOf(id)))}` : null,
    budgetWeek && !over() ? `${dollars(ownerTotal(o) * 100)} committed to December` : null,
    !budgetWeek && budgetDelta > 0 ? `${dollars(budgetDelta * 100)} more committed to December` : null,
    !budgetWeek && budgetDelta < 0 ? `${dollars(-budgetDelta * 100)} less for December` : null,
    // Answers that commit something whether or not they were changed: a championship announced, the station's offer.
    o.commission ? `announce the ${o.commission.name}, crowned in week ${wkNo(o.commission.crowning)}` : null,
    tvOfferDue(game!.world) ? (o.television === 'accept' ? `accept ${game!.world.tv!.station.name}'s pilot` : `decline ${game!.world.tv!.station.name}'s pilot`) : o.television === 'off' && tvAnswerOpen('off') ? 'take the show off the air after this week' : null,
    visitorWords(visitorAsk(o.visitor)),
  ].filter(Boolean).join(' · '));
  /**
   * What the week will run with that differs from today (D146, D183), said beside Run on the cards: the price as
   * today's → the new one, the signing and release, the turns and the budget. Empty when the office changes nothing.
   */
  const runsWith = () => [
    o.price !== v.ticketPrice ? `tickets ${price(v.ticketPrice)} → ${price(o.price)}` : null,
    o.hire ? `sign ${nameOf(o.hire)}` : null, o.release ? `release ${nameOf(o.release)}` : null,
    o.turns?.length ? `turn ${listNames(o.turns.map((id) => nameOf(id)))}` : null,
    o.raises?.filter((id) => id !== o.release).length ? `raise ${listNames(o.raises.filter((id) => id !== o.release).map((id) => nameOf(id)))}` : null,
    budgetWeek ? `December budget ${dollars(ownerTotal(o) * 100)}` : (o.prodChange ?? 0) || (o.promoChange ?? 0) ? 'a change to the December budget' : null,
    o.commission ? `announce the ${o.commission.name}, crowned in week ${wkNo(o.commission.crowning)}` : null,
    tvOfferDue(game!.world) ? (o.television === 'accept' ? `accept ${game!.world.tv!.station.name}'s pilot` : `decline ${game!.world.tv!.station.name}'s pilot`) : o.television === 'off' && tvAnswerOpen('off') ? 'take the show off the air after this week' : null,
    visitorWords(visitorAsk(o.visitor)),
  ].filter(Boolean).join(' · ');
  const commitLine = () => h('p', { class: 'ab-next', id: 'owner-commit-line' }, over()
    ? h('span', { class: 'error' }, `The budget is more than the ${dollars(v.cash)} you have.`)
    : changeText() || null);
  const lastGate = v.history.slice(-4);
  const gate4 = lastGate.reduce((a, wk) => a + wk.shows.reduce((x, s) => x + s.gate, 0), 0) / Math.max(1, lastGate.length);
  const numberField = (id: string, label: string, key: 'production' | 'promotion') => dollarField(h('input', { type: 'number', id, min: 0, step: 500, value: Math.round(o[key]) || '', placeholder: '0', 'aria-label': label,
    oninput: (e: Event) => { set({ [key]: Math.max(0, Number((e.target as HTMLInputElement).value) || 0) } as Partial<OwnerDraft>, false); refreshBudget(); } }));
  const whose = (mine: boolean) => (mine ? 'yours' : 'proposed');
  // Review cards commits nothing (D180): the Office stays open to change until the week runs.
  deskBar = { where: 'owner', status: commitLine(), actions: [
      pendingEdit() ? resetButton() : null,
      h('button', { class: 'primary', id: 'confirm-owner', disabled: over(), onclick: () => { guideTo('price', 'book'); const runs = runsWith(); if (runs) commitNote(`This week's office: ${runs}.`, 'cards'); else committed = null; answer((a) => ({ ...a, owner: ownerDecisionOf(d, o) })); } }, 'Review cards', ic('forward', 14))] };
  return h('div', { class: 'stack' },
    h('p', { class: 'note' }, v.history.length ? `Lately about ${dollars(gate4)} a week at the gate.` : 'No shows yet, so no gate to go on.'),
    payrollReceipt(v),
    h('div', { class: 'form sheet', id: 'office-sheet' },
      guideCoach('office'),
      h('div', { class: 'form-row' }, h('label', { class: 'label', for: 'price' }, 'Ticket price'),
        h('select', { id: 'price', onchange: (e: Event) => set({ price: Number((e.target as HTMLSelectElement).value) }) }, prices.map((x) => h('option', { value: x, selected: x === o.price }, price(x)))),
        h('span', { class: 'help num', id: 'price-now', title: `${attendanceLine(v, o.price)} Current ${price(v.ticketPrice)} → ${whose(o.price !== p.ticketPrice)} ${price(o.price)}` }, h('span', { id: 'price-attendance' }, attendanceLine(v, o.price)), h('br', {}), h('span', { class: 'note' }, `Current ${price(v.ticketPrice)} → ${whose(o.price !== p.ticketPrice)} ${price(o.price)}`),
          ((gl) => gl ? [h('br', {}), h('span', { id: 'price-goal', class: gl.short ? 'error' : '' }, gl.text), gl.ladder ? [h('br', {}), h('span', { class: 'note', id: 'price-ladder' }, gl.ladder)] : null] : null)(gateGoalLine(o.price)),
          ((road) => road ? [h('br', {}), h('span', { class: 'note', id: 'price-road' }, road)] : null)(roadLastVisits(v.calendar)))),
      h('div', { class: 'form-row', id: 'talent-row' }, h('span', { class: 'label' }, 'Talent'),
        h('button', { id: 'open-talent', onclick: () => { talentTab = v.pool.length && !o.release ? 'free' : 'roster'; openFile('roster'); } }, ic('roster', 14), 'Open Talent'),
        h('span', { class: 'help', id: 'talent-summary' }, `Sign ${o.hire ? nameOf(o.hire) : 'nobody'}${o.hire && o.hire === p.hire ? ' (the office\'s pick)' : ''} · release ${o.release ? nameOf(o.release) : 'nobody'}${o.turns?.length ? ` · turn ${o.turns.map((id) => nameOf(id)).join(', ')}` : ''}`,
          h('span', { class: 'note' }, ` · ${active.length} on the roster, ${v.pool.length} free agent${v.pool.length === 1 ? '' : 's'}`))),
      champRun() && !titleOf(game!.world) ? commissionSection(v, o, p, set) : null,
      tvOfficeSection(o, set),
      visitorSection(o, set),
      budgetWeek ? h('div', { class: 'form-sub', id: 'budget-set' }, h('h3', {}, 'December event budget'),
        h('p', { class: 'note' }, p.eventBudget ? `Paid now for ${classicShort()} in week 51. You can change it later, but late money buys less.` : `Paid now for ${classicShort()} in week 51. You can change it later, but late money buys less. The office suggests none: an owner like yours keeps ${bufferWeeks(v.archetype, C)} weeks of costs in reserve. You can still spend what you choose.`),
        budgetGrid([
          { item: 'Production', forId: 'prod', committed: 0, field: numberField('prod', 'Production budget in dollars', 'production'), effect: h('span', { id: 'lift' }, liftText(o.production)) },
          { item: 'Promotion', forId: 'promo', committed: 0, field: numberField('promo', 'Promotion budget in dollars', 'promotion'), effect: 'Sells the night, up to a full house. A big promise sets a big expectation.' },
        ], [h('span', { class: `form-total num ${over() ? 'error' : ''}`, id: 'budget-total', 'aria-live': 'polite', title: totalLine() }, totalLine()), `Cash on hand ${dollars(v.cash)}`]))
        : eventAdjustRates(v.calendar, C).raise > 0 ? budgetAdjustSection(v, o, set, refreshBudget) : null));
}

/** A dollar field (D180): a narrow number box with its dollar sign, in place of a wide zero-filled input. */
const dollarField = (input: HTMLElement): HTMLElement => h('span', { class: 'dollar-field' }, h('span', { class: 'df-sign', 'aria-hidden': 'true' }, '$'), input);
/**
 * The December budget as a compact grid (D180): Item / Committed / Change / Effect, a row a part, and the total under
 * it; the Change column holds the dollar fields.
 */
function budgetGrid(rows: Array<{ item: string; forId: string; committed: number; field: HTMLElement; effect: Child }>, total: [Child, string | null]): HTMLElement {
  return h('div', { class: 'scroll' }, h('table', { class: 'budget-grid', id: 'budget-grid' },
    h('tr', {}, h('th', {}, 'Item'), h('th', { class: 'r' }, 'Committed'), h('th', {}, 'Change'), h('th', {}, 'Effect')),
    rows.map((r) => h('tr', {}, h('th', { scope: 'row' }, h('label', { for: r.forId }, r.item)),
      h('td', { class: 'r num' }, dollars(r.committed)), h('td', { class: 'bg-field' }, r.field), h('td', { class: 'note' }, r.effect))),
    h('tr', { class: 'bg-total' }, h('th', { scope: 'row' }, 'Total'), h('td', {}), h('td', { colspan: 2 }, total[0], total[1] ? h('span', { class: 'note' }, ` · ${total[1]}`) : null))));
}

/**
 * The December budget after it's set (D127 G4): a standing section from the week after the commitment to the week
 * before the tentpole. A raise is paid in full and buys less the nearer December is; a cut refunds less.
 */
/** What production buys at the Lamplight Classic: the lift, except at Hard (D128 H3). */
const liftText = (dollarsIn: number) => (blind() ? `Production lifts ${classicShort()}'s matches, with diminishing returns.` : `Production lifts ${classicShort()}'s matches ×${occasionLift(Math.max(0, dollarsIn), C).toFixed(2)} (diminishing returns).`);
function budgetAdjustSection(v: OwnerView, o: OwnerDraft, set: (patch: Partial<OwnerDraft>, rerender?: boolean) => void, refresh: () => void): HTMLElement {
  const b = budgetChange(v.calendar, o);
  const cents2 = (x: number) => Math.round(100 * x);
  const line = () => {
    const x = budgetChange(v.calendar, o);
    if (x.tooDeep) return 'A cut can\'t take a part below nothing.';
    const lx = (cents: number) => (blind() ? '' : ` (lifts the matches ×${occasionLift(cents / 100, C).toFixed(2)})`);
    if (!x.dp && !x.dm) return `Production ${dollars(x.now.production)}${lx(x.now.production)} · Promotion ${dollars(x.now.promotion)}`;
    return `After: production ${dollars(x.after.production)}${blind() ? '' : ` (×${occasionLift(x.after.production / 100, C).toFixed(2)})`} · promotion ${dollars(x.after.promotion)}${x.paid ? ` · costs ${dollars(x.paid)}` : ''}${x.refund ? ` · refunds ${dollars(x.refund)}` : ''}${x.paid - x.refund > v.cash ? ': more than you have' : ''}`;
  };
  const field = (id: string, label: string, key: 'prodChange' | 'promoChange') => dollarField(h('input', { type: 'number', id, step: 500, value: Math.round(o[key] ?? 0) || '', placeholder: '0', 'aria-label': label, 'aria-describedby': 'adjust-total',
    oninput: (e: Event) => { set({ [key]: Math.round(Number((e.target as HTMLInputElement).value) || 0) } as Partial<OwnerDraft>, false); const t = document.getElementById('adjust-total'); if (t) t.textContent = line(); refresh(); } }));
  const lx = blind() ? '' : ` ×${occasionLift(b.now.production / 100, C).toFixed(2)} now.`;
  return h('div', { class: 'form-sub', id: 'budget-adjust' }, h('h3', {}, 'December budget'),
    h('p', { class: 'note' }, `Committed in week ${eventWeeks(C).commit} and spent on ${classicShort()} in week ${eventWeeks(C).tentpole}. You can raise or cut it each week, but late money buys less: this week a raise buys about ${cents2(b.rates.raise)}¢ of effect per $1, and a cut refunds about ${cents2(b.rates.refund)}¢.`),
    budgetGrid([
      { item: 'Production', forId: 'prod-change', committed: b.now.production, field: field('prod-change', 'Change to production in dollars (negative cuts)', 'prodChange'), effect: `Lifts ${classicShort()}'s matches, with diminishing returns.${lx}` },
      { item: 'Promotion', forId: 'promo-change', committed: b.now.promotion, field: field('promo-change', 'Change to promotion in dollars (negative cuts)', 'promoChange'), effect: `Builds buzz in ${homeTown()} and sells the night.` },
    ], [h('span', { class: 'form-total num', id: 'adjust-total', 'aria-live': 'polite' }, line()), null]));
}

// ---- the cards ---------------------------------------------------------------------

function cardsPanel(d: Extract<Decision, { kind: 'cards' }>): HTMLElement {
  const cards = draftFor<WeekCards>('cards', () => structuredClone(d.proposal) as WeekCards);
  const roster = d.view.roster;
  const programOf = (a: string, b: string) => d.view.pairs.get(pairKeyOf(a, b))?.program ?? null;
  /** The latest draft: every edit reads it, so earlier edits made without a re-render are never lost (I111). */
  const latest = (): WeekCards => (game!.draft?.key === 'cards' ? game!.draft.value as WeekCards : cards);
  const cardOf = (which: 'loop' | 'big') => (which === 'loop' ? latest().loop : latest().big!);
  /** Apply an edit to one card of the latest draft; drops promos whose speaker or target left the card, and says so. */
  const edit = (which: 'loop' | 'big', fn: (list: MatchBooking[]) => MatchBooking[], rerender = true) => {
    const all = latest(), card = cardOf(which);
    // A swap that takes the champion out of the title match moves it to his bout, or takes it off (D138).
    const list = keepTitleLegal(card.kind, fn([...card.matches]), bookingBelt(titleOf(game!.world), d.view));
    const booked = new Set(list.flatMap((m) => m.wrestlers));
    const before = card.segments ?? [];
    const segments = before.filter((x) => booked.has(x.wrestlerId) && (x.targetId === undefined || booked.has(x.targetId)));
    const dropped = before.filter((x) => !segments.includes(x)).map((x) => `${nameOf(x.wrestlerId)}'s promo${x.targetId ? ` on ${nameOf(x.targetId)}` : ''}`);
    if (dropped.length) cardsNotice = `Dropped ${dropped.join(' and ')}: the wrestler is no longer on the card.`;
    const next: Card = { ...card, matches: list, ...(card.segments ? { segments } : {}) };
    setDraft('cards', which === 'loop' ? { ...all, loop: next } : { ...all, big: next }, rerender || dropped.length > 0);
  };
  const byId = (which: 'loop' | 'big', id: string, fn: (m: MatchBooking) => MatchBooking, rerender = true) => edit(which, (list) => list.map((m) => (m.id === id ? fn(m) : m)), rerender);
  /**
   * Who's on the microphone (D164): each promo with its speaker's Talk by the booker's read. A better talker builds the
   * feud's heat further, so the booker hands the promo to him, face or heel.
   */
  const promosLine = (which: 'loop' | 'big'): HTMLElement | null => {
    const segs = (cardOf(which).segments ?? []).filter((x) => x.targetId !== undefined);
    if (!segs.length) return null;
    const talk = (id: string) => { const r = d.view.roster.find((x) => x.id === id); return r ? ` (Talk ${grade(r.est.storytelling)})` : ''; };
    return h('p', { id: `${which}-promos`, class: 'note' }, `On the microphone: ${segs.map((x) => `${nameOf(x.wrestlerId)}${talk(x.wrestlerId)} on ${nameOf(x.targetId!)}`).join('; ')}.`);
  };
  /** The show's running time (D116): matches plus promos against its limit. */
  const timeOf = (card: Card) => {
    const used = cardMinutes(card, C), limit = showMinutes(card.kind, C);
    const ring = card.matches.reduce((a, m) => a + m.minutes, 0), promos = card.segments?.length ?? 0;
    // One line to scan (D183): the minutes and the promos; what's in the ring and what's to spare go in the details.
    // The promos are on the running order (D191), so the line is the minutes.
    const text = `${used} of ${limit} min${used > limit ? ` · Cut ${used - limit} minute${used - limit === 1 ? '' : 's'} to approve.` : ''}`;
    const ringText = `${ring} minutes in the ring${promos ? `, ${used - ring} on the microphone` : ''}; ${used > limit ? `${used - limit} over` : `${limit - used} to spare`}.`;
    return { over: used > limit, text, ringText };
  };
  const anyOver = () => [latest().loop, latest().big].some((cd) => cd !== undefined && timeOf(cd).over) || badMinutes.size > 0;
  /** Typing a length updates the running time and the Approve button in place (no re-render, so the field keeps focus). */
  /** Every booking the pair has on this week's cards as they stand, with the booker's forecast stars (D125 E2). */
  const weekBookings = (a: string, b: string): WeekBooking[] => {
    const out: WeekBooking[] = [];
    for (const which of ['loop', 'big'] as const) {
      const cd = which === 'loop' ? latest().loop : latest().big;
      if (!cd) continue;
      cd.matches.forEach((m, i) => {
        if (pairKeyOf(m.wrestlers[0], m.wrestlers[1]) !== pairKeyOf(a, b)) return;
        const f = forecastBout(d, cd.kind, m.wrestlers, cd.matches.length - 1 - i, cd.matches.length, m.minutes, cd.allocation?.[i]);
        if (f) out.push({ card: which, stars: f.stars.mid, finish: m.finish, blowoff: m.blowoff === true });
      });
    }
    return out;
  };
  const promoFor = (a: string, b: string) => promoSpeaker([latest().loop, latest().big].flatMap((cd) => cd?.segments ?? []), a, b);
  const boutForecastOf = (which: 'loop' | 'big', i: number): BoutForecast | null => {
    const cd = cardOf(which), m = cd.matches[i]!;
    return forecastBout(d, cd.kind, m.wrestlers, cd.matches.length - 1 - i, cd.matches.length, m.minutes, cd.allocation?.[i]);
  };
  /** A bout's forecast line in the lineup: stars, heat now → after, and a note when its length works against it. */
  const boutMeta = (which: 'loop' | 'big', i: number): string => {
    const m = cardOf(which).matches[i]!, [a, b] = m.wrestlers, prog = programOf(a, b), f = boutForecastOf(which, i);
    return [prog ? `Feud, ${prog.weeks} wk` : null, f ? (blind() ? bookerWords(f) : `est. ${starRangeShort(f)}`) : null, heatLine(heatAfter(d, m.wrestlers, weekBookings(a, b), promoFor(a, b))),
      f?.length === 'long' ? `long for this pair (he'd book ${f.recommended})` : f?.length === 'short' ? `rushed (he'd book ${f.recommended})` : null].filter(Boolean).join(' · ');
  };
  /** The running order's line under a pairing (D191): the feud and a length that works against it; the forecast is in the details. */
  const boutStory = (which: 'loop' | 'big', i: number): string => {
    const m = cardOf(which).matches[i]!, prog = programOf(m.wrestlers[0], m.wrestlers[1]), f = boutForecastOf(which, i);
    return [prog ? `Feud, ${prog.weeks} wk` : null, f?.length === 'long' ? `long for this pair (he'd book ${f.recommended})` : f?.length === 'short' ? `rushed (he'd book ${f.recommended})` : null].filter(Boolean).join(' · ');
  };
  /** The card's crowd on its summary line, without the comparison with his card (that's in the details, D191). */
  const expectShort = () => cardCrowd(d, cardOf('loop')).short.replace(/ \([^()]*\)$/, '');
  /** Easy's precise forecast for a bout, in its Edit panel (D183): the row keeps the range. */
  const centreLine = (which: 'loop' | 'big', i: number): string => {
    const f = boutForecastOf(which, i);
    return f && level() === 'easy' ? `The booker's forecast: ${starRange(f)}.` : '';
  };
  /** The card's forecast: its expected best bout and average. */
  const cardForecast = (which: 'loop' | 'big'): string => {
    const fs = cardOf(which).matches.map((_, i) => boutForecastOf(which, i)).filter((f): f is BoutForecast => f !== null);
    if (!fs.length || blind()) return '';
    const best = Math.max(...fs.map((f) => f.stars.mid)), avg = fs.reduce((x, f) => x + f.stars.mid, 0) / fs.length;
    return `The booker's forecast: best bout about ${starText(q4(best))} · average about ${starText(q4(avg))}`;
  };
  /** The booker's warnings for a card as it stands, by engine index (opener first). */
  const cardWarnings = (which: 'loop' | 'big'): Map<number, BookingWarning[]> => {
    const cd = cardOf(which), n = cd.matches.length;
    const ws = bookingWarnings(d.view, cd.kind, [...cd.matches].reverse(), C);
    const out = new Map<number, BookingWarning[]>();
    for (const w of ws) if (w.index !== null) out.set(n - 1 - w.index, [...(out.get(n - 1 - w.index) ?? []), w]);
    return out;
  };
  const warnNodes = (ws: readonly BookingWarning[] | undefined) => (ws ?? []).map((w) => h('p', { class: 'warn-line booking-warn' }, ic('alert', 12), ` ${w.text}`));
  const refreshForecasts = (which: 'loop' | 'big') => {
    const warns = cardWarnings(which);
    cardOf(which).matches.forEach((m, i) => {
      const el = document.getElementById(`${which}-${m.id}-fc`); if (el) el.textContent = boutMeta(which, i);
      const story = document.getElementById(`${which}-${m.id}-story`); if (story) story.textContent = boutStory(which, i);
      const centre = document.getElementById(`${which}-${m.id}-centre`); if (centre) centre.textContent = centreLine(which, i);
      document.getElementById(`${which}-${m.id}-warn`)?.replaceChildren(...warnNodes(warns.get(i)));
    });
    const el = document.getElementById(`${which}-forecast`);
    if (el) el.textContent = cardForecast(which);
    const att = document.getElementById(`${which}-attraction`);
    if (att) att.textContent = attractionLine(cardOf(which), d.view.calendar.week);
    // The crowd this loop card should draw, live as it's edited (D125 E2 card level).
    const crowd = which === 'loop' ? document.getElementById('loop-crowd') : null;
    if (crowd) crowd.textContent = cardCrowdLine(d, cardOf('loop'));
    const expect = which === 'loop' ? document.getElementById('loop-expect') : null;
    if (expect) expect.textContent = expectShort();
    const aired = which === 'loop' ? document.getElementById('loop-tv') : null;
    if (aired) aired.textContent = tvRematchLine(cardOf('loop'), d.view.calendar.week);
  };
  /**
   * The week's bar before any build (D146, Codex review): with the booker's cards untouched, his run is offered (the
   * primary on a loop week; on a big night booking the main event is); once they differ, Approve and run is the one
   * primary. The same rule at render and after every inline edit, both ways, so restoring the cards restores the bar.
   */
  const weekBarRule = (same: boolean, bigNight: boolean): { book: string; runBooker: string | null; approve: string | null } =>
    same ? { book: bigNight ? 'primary' : 'secondary', runBooker: bigNight ? 'secondary' : 'primary', approve: null } : { book: 'secondary', runBooker: null, approve: 'primary' };
  const runBookerButton = (bigNight: boolean, cls: string) => h('button', { class: cls, id: 'run-booker', disabled: approvalBlocked(), onclick: approve(true) }, ic('play', 15), bigNight ? 'Run the booker\'s cards' : 'Run the booker\'s card');
  const syncWeekBar = (same: boolean) => {
    const bigNight = !!latest().big, rule = weekBarRule(same, bigNight);
    const bm = document.getElementById('book-main'), ar = document.getElementById('approve-run') as HTMLButtonElement | null;
    if (bm && !bm.dataset.row) bm.className = rule.book;
    const rb = document.getElementById('run-booker');
    if (rule.runBooker === null) rb?.remove();
    else if (rb) rb.className = rule.runBooker;
    else if (ar) ar.before(runBookerButton(bigNight, rule.runBooker));
    if (ar) { ar.hidden = rule.approve === null; ar.className = rule.approve ?? ''; }
  };
  const refreshTime = (which: 'loop' | 'big') => {
    const t = timeOf(cardOf(which)), el = document.getElementById(`${which}-time`);
    if (el) { el.textContent = t.text; el.className = `runtime num ${t.over ? 'error' : 'note'}`; }
    const ringEl = document.getElementById(`${which}-ring`);
    if (ringEl) ringEl.textContent = t.ringText;
    const tab = document.getElementById(`${which}-tab-time`), cd = cardOf(which);
    if (tab) { tab.textContent = `${cardMinutes(cd, C)}/${showMinutes(cd.kind, C)}`; tab.className = `num${t.over ? ' bad' : ''}`; }
    for (const bid of ['approve-cards', 'approve-run']) { const b = document.getElementById(bid) as HTMLButtonElement | null; if (b) b.disabled = approvalBlocked(); }
    // The week's own Run button and the bar's Approve and run follow the draft too: label, state and whether shown (Codex, I141).
    const ar = document.getElementById('approve-run') as HTMLButtonElement | null;
    const same = !badMinutes.size && JSON.stringify(latest()) === JSON.stringify(d.proposal);
    // The booker's own run gives way once the cards differ, leaving one primary (D146); Approve and run takes its place.
    // In the builder the bar's own Lock & next is the primary; Approve and run stays out of it (D146).
    if (document.querySelector('.builder')) { if (ar) ar.hidden = true; }
    else if (!builds.loop && !builds.big) syncWeekBar(same);
    else if (ar) ar.hidden = false;
    // The bar's reset follows the draft too.
    const rc = document.getElementById('reset-cards') as HTMLButtonElement | null;
    if (rc) rc.disabled = same;
    const wc = document.getElementById('week-choice'), fresh = weekChoice();
    if (wc && fresh) wc.replaceWith(fresh); else wc?.remove();
    document.getElementById('card-status')?.replaceWith(cardStatus());
    refreshDelegation();
  };
  const cardName = (which: 'loop' | 'big') => (which === 'loop' ? 'Loop' : cardOf('big').kind === 'tentpole' ? Cap(classicShort().replace(/^the /, '')) : 'Saturday');
  /** The sticky bar's status (D119 item 6): what's over, what's flagged, and a way to the first problem. */
  const cardStatus = (): HTMLElement => {
    const which = (['loop', 'big'] as const).filter((x) => x === 'loop' || latest().big);
    const over = which.filter((x) => timeOf(cardOf(x)).over).map((x) => `${cardMinutes(cardOf(x), C) - showMinutes(cardOf(x).kind, C)} min over on the ${cardName(x).toLowerCase()} card`);
    // Problems only (D183): the minutes are on the card and on its tab, so a card that fits says nothing here.
    const text = badMinutes.size ? `${badMinutes.size} length${badMinutes.size === 1 ? '' : 's'} to fix` : over.length ? over.join(' · ') : '';
    const firstBad = [...badMinutes.keys()][0] ?? (over.length ? `${which.find((x) => timeOf(cardOf(x)).over)}-time` : null);
    return h('div', { class: 'row', id: 'card-status' },
      h('span', { class: badMinutes.size || over.length ? 'error' : 'note num', 'aria-live': 'polite' }, text),
      firstBad ? h('button', { class: 'link', id: 'first-error', onclick: () => goTo(firstBad) }, 'Go to it') : null);
  };
  /** Show the card holding an element (switching tabs if needed) and focus it. */
  const goTo = (elId: string) => {
    const which = elId.startsWith('big') ? 'big' : 'loop';
    if (cardTab !== which) { cardTab = which; render(); }
    const el = document.getElementById(elId);
    el?.scrollIntoView({ block: 'center' });
    (el as HTMLElement | null)?.focus?.({ preventScroll: true });
  };
  /** A minutes field: whole minutes from 1 to 60 (D117). Anything else stays on screen, flagged, and holds approval. */
  const onMinutes = (which: 'loop' | 'big', matchId: string, fieldId: string) => (e: Event) => {
    const el = e.target as HTMLInputElement, raw = el.value.trim(), v = Number(raw);
    const ok = /^\d+$/.test(raw) && v >= 1 && v <= 60;
    const err = document.getElementById(`${fieldId}-error`);
    if (ok) { badMinutes.delete(fieldId); if (!badMinutes.size) cardsAlert = ''; byId(which, matchId, (x) => ({ ...x, minutes: v }), false); }
    else badMinutes.set(fieldId, el.value);
    el.setAttribute('aria-invalid', String(!ok));
    if (err) err.hidden = ok;
    refreshTime(which);
    if (ok) refreshForecasts(which);
  };
  /** Swap in a wrestler: from the bench, or from another bout on this card (the two trade places). Either way the blowoff is off (D114). */
  const swapIn = (which: 'loop' | 'big', matchId: string, k: 0 | 1, id: string) => edit(which, (list) => {
    type Mut = { -readonly [K in keyof MatchBooking]: MatchBooking[K] } & { wrestlers: [string, string] };
    const out: Mut[] = list.map((x) => ({ ...x, wrestlers: [x.wrestlers[0], x.wrestlers[1]] }));
    const m = out.find((x) => x.id === matchId)!;
    const old = m.wrestlers[k];
    if (id === old || id === m.wrestlers[1 - k]) return list;
    const other = out.find((x) => x !== m && x.wrestlers.includes(id));
    if (other) {
      const ok = other.wrestlers[0] === id ? 0 : 1;
      other.wrestlers[ok] = old;
      if (other.plannedWinner === id) other.plannedWinner = old;
      delete other.blowoff;
    }
    m.wrestlers[k] = id;
    if (m.plannedWinner === old) m.plannedWinner = id;
    delete m.blowoff;
    return out;
  });
  const active: 'loop' | 'big' = latest().big && cardTab === 'big' ? 'big' : 'loop';
  const SLOT_NAMES: Record<string, string> = { main: 'Main event', semi: 'Semi', opener: 'Opener', third: 'Third', fourth: 'Fourth', fifth: 'Fifth', sixth: 'Sixth' };
  /** A card as a lineup (D121): one row per bout with its winner, finish, minutes and blowoff; one bout opens for swaps and moves. */
  /**
   * The bout's job in the booker's words (D165), where it explains his choice: shown while the bout is booked his way (his
   * winner and finish), gone once the owner changes either.
   */
  const boutJob = (card: Card, m: MatchBooking, slot: PositionLabel): HTMLElement | null => {
    const [a, b] = m.wrestlers;
    const started = (card.segments ?? []).some((sg) => sg.targetId && pairKeyOf(sg.wrestlerId, sg.targetId) === pairKeyOf(a, b));
    const program = d.view.pairs.get(pairKeyOf(a, b))?.program != null || started;
    const [idea] = boutIdeas(d.view, a, b, { label: slot, kind: card.kind, program, blowoff: m.blowoff === true }, C);
    if (idea.winner !== m.plannedWinner || idea.finish !== m.finish) return null;
    // Only a reason that says more than the winner and finish already do (D183).
    if (!reasonAdds(idea.why)) return null;
    return h('p', { class: 'note bout-job', id: `${card.kind === 'loop' ? 'loop' : 'big'}-${m.id}-job` }, h('b', {}, `${jobTitle(idea.job, nameOf(idea.winner))}: `), ideaReason(idea.why, idea.finish, nameOf, pro, level() as IdeaLevel));
  };
  const cardEditor = (which: 'loop' | 'big') => {
    const card = cardOf(which);
    const ms = card.matches;
    const big = which === 'big';
    const boutOf = new Map(ms.flatMap((m) => m.wrestlers.map((w) => [w, m] as const)));
    const t = timeOf(card);
    const warns = cardWarnings(which);
    // The belt as this week is booked: a champion released or fired at the Office has already left it vacant (Codex R11).
    const belt = big ? bookingBelt(titleOf(game!.world), d.view) : undefined;
    const inBuild = !!(builds.loop || builds.big);
    // The booker's note on the towns, by the bout it's about (D191); while a card is being built it stays above the builder.
    const crowds = inBuild ? null : cardCrowds(which);
    // The promos on the running order (D191), each by the bout between its two, else by its speaker's; the rest after.
    const segs = card.segments ?? [];
    const segAt = new Map<string, SegmentBooking[]>();
    const segHome = (sg: SegmentBooking) => (sg.targetId ? ms.find((m) => pairKeyOf(m.wrestlers[0], m.wrestlers[1]) === pairKeyOf(sg.wrestlerId, sg.targetId!)) : undefined) ?? ms.find((m) => m.wrestlers.includes(sg.wrestlerId));
    const loose: SegmentBooking[] = [];
    for (const sg of segs) { const m = segHome(sg); if (m) segAt.set(m.id, [...(segAt.get(m.id) ?? []), sg]); else loose.push(sg); }
    const promoWords = (sg: SegmentBooking) => `Promo · ${shortName(sg.wrestlerId)}${sg.targetId ? ` on ${shortName(sg.targetId)}` : ''}`;
    const beltNote = !belt ? null : ms.some((m) => carriesTitle(m, belt)) ? null
      : belt.holder !== null && !ms.some((m) => m.wrestlers.includes(belt.holder!)) ? `${nameOf(belt.holder)}, the champion, isn't on this card: no title defense tonight.`
      : `No title match on this card. Tick Title on ${belt.holder === null ? 'a bout to put the vacant championship on the line' : 'the champion\'s bout to put it on the line'}.`;
    return h('div', { class: 'stack', id: `${which}-card`, hidden: which !== active },
      builds.loop || builds.big ? ((main) => showArt(card.kind, main ? main.wrestlers : null))(ms[ms.length - 1]) : null,
      h('div', { class: 'card-head' },
        h('div', { class: 'stack', style: 'gap: 2px' },
          h('div', { class: 'row', style: 'gap: 12px; align-items: baseline' },
            card.kind === 'loop' ? h('h3', { class: 'days', id: `${which}-card-title`, tabindex: -1 }, loopDays(game!.world.week + 1).replace(' to ', '–')) : h('h3', { class: 'bill', id: `${which}-card-title`, tabindex: -1 }, card.kind === 'tentpole' ? `${classic()} · Saturday` : 'Big show · Saturday'),
            which === (latest().big ? 'big' : 'loop') && !builds.loop && !builds.big ? null : h('button', { id: `build-${which}`, onclick: () => startBuild(which) }, card.kind === 'loop' ? 'Book the loop card\'s main event' : 'Build the card')),
          card.kind === 'tentpole' ? h('p', { class: 'card-note' }, 'The night\'s focus is split between the main event and the semi-final. Mark the feud to end tonight as the blowoff.') : null,
          beltNote ? h('p', { class: 'card-note', id: `${which}-title-note` }, beltNote) : null),
        h('div', { class: 'stack', style: 'gap: 2px; justify-items: end' },
          // The numbers worth scanning on one line (D183); the rest behind Forecast details.
          h('p', { class: 'card-sum num' }, h('span', { id: `${which}-time`, class: `runtime num ${t.over ? 'error' : 'note'}`, 'aria-live': 'polite' }, t.text),
            which === 'loop' ? h('span', { id: 'loop-expect', class: 'note' }, expectShort()) : null),
          which === 'loop' ? h('p', { id: 'loop-tv', class: 'note' }, tvRematchLine(cardOf('loop'), d.view.calendar.week)) : null,
          h('p', { id: `${which}-attraction`, class: 'note attraction-line' }, attractionLine(cardOf(which), d.view.calendar.week)),
          // Everything the running order doesn't need to be read (D191): his reasons, each bout's forecast, the crowds' figures.
          detailsBox(`${which}-details`, 'Forecast details', [
            !inBuild && which === (latest().big ? 'big' : 'loop') ? styleCall() : null,
            h('p', { id: `${which}-ring`, class: 'note num' }, t.ringText),
            h('p', { id: `${which}-forecast`, class: 'note num' }, cardForecast(which)),
            which === 'loop' ? h('p', { id: 'loop-crowd', class: 'note num' }, cardCrowdLine(d, cardOf('loop'))) : null,
            h('ul', { class: 'plain bout-forecasts', id: `${which}-bout-forecasts` }, [...ms].reverse().map((m) => {
              const i = ms.indexOf(m);
              return h('li', { class: 'note num' }, `${SLOT_NAMES[positionLabel(i, ms.length)] ?? positionLabel(i, ms.length)} · ${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}: `, h('span', { id: `${which}-${m.id}-fc` }, boutMeta(which, i)));
            })),
            crowds && crowds.figs.length ? h('div', { class: 'crowd-call', id: 'crowd-call' }, crowds.figs,
              level() === 'easy' ? h('p', { class: 'note' }, 'Effects on each town\'s demand, before the card\'s draw, the town\'s popularity and a sellout: not changes to the final attendance.') : null) : null,
            promosLine(which)]))),
      h('div', { class: `lineup${big ? '' : ' loop'}` },
        h('div', { class: 'lineup-head', 'aria-hidden': 'true' }, ['Slot', 'Matchup', 'Winner', 'Finish', 'Min', big ? 'Blowoff' : null, ''].filter((x) => x !== null).map((x) => h('span', {}, x))),
        ms.map((m, i) => {
          const slot = positionLabel(i, ms.length);
          const [a, b] = m.wrestlers;
          const prog = programOf(a, b);
          const canBlow = prog !== null && prog.weeks >= C.BLOWOFF_MIN_WEEKS;
          const id = (x: string) => `${which}-${m.id}-${x}`;
          const open = openBout === id('');
          const label = `${which === 'loop' ? 'Loop card' : card.kind === 'tentpole' ? Cap(classicShort().replace(/^the /, '')) : 'Big show'}, ${slot} bout`;
          const option = (r: (typeof roster)[number], k: 0 | 1) => {
            const from = boutOf.get(r.id);
            return h('option', { value: r.id, selected: r.id === m.wrestlers[k] }, from && from !== m ? `${r.name} (from ${nameOf(from.wrestlers[0])} vs ${nameOf(from.wrestlers[1])})` : r.name);
          };
          return h('div', { class: `bout${slot === 'main' ? ' main' : ''}${open ? ' open' : ''}` },
            h('div', { class: 'c-slot slot' }, SLOT_NAMES[slot] ?? slot),
            h('div', { class: 'c-match' }, h('div', { class: 'versus' }, who(a), h('em', {}, 'vs'), who(b)),
              belt && carriesTitle(m, belt) ? h('span', { class: 'badge title-badge', id: id('title-badge') }, ic('trophy', 12), belt.holder === null ? `For the vacant ${belt.name}` : `${nameOf(belt.holder)} defends the ${belt.name}`) : null,
              belt && carriesTitle(m, belt) && m.finish === 'dq' ? h('span', { class: 'note', id: id('title-dq') }, belt.holder === null ? ' A DQ leaves the title vacant.' : ' A DQ keeps the title with the champion.') : null,
              boutAttraction(m, game!.world.week + 1) ? h('span', { class: 'badge attraction-badge', id: id('attraction'), title: attractionOf(boutAttraction(m, game!.world.week + 1)!)!.hook }, ic('star', 12), 'Special attraction') : null,
              // The feud and the promos on one line under the pairing (D191).
              h('div', { class: 'meta' }, h('span', { id: id('story') }, boutStory(which, i)),
                (segAt.get(m.id) ?? []).map((sg) => h('span', { class: 'bout-promo', id: id(`promo-${sg.id}`) }, promoWords(sg)))),
              crowds && crowds.at === m.id ? h('p', { class: 'bout-says', id: 'booker-crowds' }, h('b', {}, `${Cap(bookerName())}: `), `"${crowds.say}"`) : null,
              // On a loop week the main event's row is the way to rebook it (D191); a big night keeps it in the bar.
              slot === 'main' && which === 'loop' && !latest().big && !inBuild ? h('button', { class: 'link book-main-row', id: 'book-main', 'data-row': 'true', onclick: () => startBuild('loop') }, 'Book a different main event') : null),
            h('div', { class: 'c-win' }, h('label', { class: 'cell-label', for: id('winner') }, 'Winner'),
              h('select', { id: id('winner'), 'aria-label': `${label}: winner`, onchange: (e: Event) => byId(which, m.id, (x) => ({ ...x, plannedWinner: (e.target as HTMLSelectElement).value })) },
                [a, b].map((w) => h('option', { value: w, selected: m.plannedWinner === w }, nameOf(w))))),
            h('div', { class: 'c-fin' }, h('label', { class: 'cell-label', for: id('finish') }, 'Finish'),
              h('select', { id: id('finish'), 'aria-label': `${label}: finish`, onchange: (e: Event) => byId(which, m.id, (x) => ({ ...x, finish: (e.target as HTMLSelectElement).value as FinishType })) },
                (['clean', 'dirty', 'dq'] as const).map((f) => h('option', { value: f, selected: m.finish === f }, FINISH_WORDS[f])))),
            h('div', { class: 'c-min' }, h('label', { class: 'cell-label', for: id('minutes') }, 'Minutes'),
              h('input', { type: 'number', id: id('minutes'), 'aria-label': `${label}: minutes`, min: 1, max: 60, step: 1, inputmode: 'numeric',
                value: badMinutes.get(id('minutes')) ?? m.minutes, 'aria-invalid': String(badMinutes.has(id('minutes'))), 'aria-describedby': id('minutes-error'), oninput: onMinutes(which, m.id, id('minutes')) }),
              h('span', { class: 'unit', 'aria-hidden': 'true' }, 'min')),
            big ? h('div', { class: 'c-blow' },
              h('label', { title: canBlow ? 'End this feud tonight' : prog ? `This feud has run ${prog.weeks} weeks; a blowoff needs ${C.BLOWOFF_MIN_WEEKS}` : 'Only a running feud can be blown off' },
                h('input', { type: 'checkbox', id: id('blowoff'), 'aria-label': `${label}: blowoff`, disabled: !canBlow && m.blowoff !== true, checked: m.blowoff === true, onchange: (e: Event) => byId(which, m.id, (x) => withBlowoff(x, (e.target as HTMLInputElement).checked)) }),
                h('span', { class: 'cell-label', style: 'display: inline; margin: 0 0 0 4px' }, 'Blowoff')),
              canBlow ? h('span', { class: 'badge ok' }, ic('bell', 12), 'Eligible') : h('span', { class: 'note' }, prog ? `${prog.weeks} of ${C.BLOWOFF_MIN_WEEKS} wk` : 'No feud'),
              belt ? h('label', { title: canBeTitleBout(belt, card.kind, m) ? (belt.holder === null ? 'Put the vacant championship on the line: a clean or dirty win takes it' : 'Put the championship on the line: it changes hands only on a clean or dirty win')
                : belt.eligible && !m.wrestlers.every((x) => belt.eligible!.includes(x)) ? `Only eligible wrestlers compete for the ${belt.name}` : 'The champion isn\'t in this bout' },
                h('input', { type: 'checkbox', id: id('title'), 'aria-label': `${label}: title match`, disabled: !canBeTitleBout(belt, card.kind, m) && !carriesTitle(m, belt), checked: carriesTitle(m, belt), onchange: (e: Event) => edit(which, (list) => setTitleBout(list, m.id, (e.target as HTMLInputElement).checked, belt)) }),
                h('span', { class: 'cell-label', style: 'display: inline; margin: 0 0 0 4px' }, 'Title')) : null) : null,
            h('div', { class: 'c-edit' }, h('button', { class: 'ghost more', id: id('more'), 'aria-expanded': String(open), 'aria-controls': id('extra'), 'aria-label': `${label}: ${open ? 'close' : 'swap or move'}`, onclick: () => { openBout = open ? null : id(''); render(); } }, ic(open ? 'back' : 'edit', 13), open ? 'Close' : 'Change')),
            h('p', { class: 'err error', id: id('minutes-error'), hidden: !badMinutes.has(id('minutes')) }, 'Whole minutes, 1 to 60.'),
            h('div', { class: 'warns', id: id('warn'), 'aria-live': 'polite' }, warnNodes(warns.get(i))),
            h('div', { class: 'extra', id: id('extra'), hidden: !open },
              boutJob(card, m, slot),
              level() === 'easy' && !blind() ? h('p', { class: 'note num', id: id('centre') }, centreLine(which, i)) : null,
              h('div', { class: 'swaps' }, ([0, 1] as const).map((k) => {
                // Only the replaced wrestler's division can come in, from the bench or by trade (D144): a trade then
                // keeps both bouts within their divisions.
                const opts = roster.filter((r) => r.id !== m.wrestlers[1 - k] && canMeet(r.id, m.wrestlers[k]));
                const free = opts.filter((r) => !boutOf.has(r.id) || r.id === m.wrestlers[k]), trade = opts.filter((r) => boutOf.has(r.id) && r.id !== m.wrestlers[k]);
                return h('label', { class: 'field' }, h('span', { class: 'label' }, `Replace ${nameOf(m.wrestlers[k])}`),
                  h('select', { id: id(`swap${k}`), 'aria-label': `${label}: replace ${nameOf(m.wrestlers[k])}`, onchange: (e: Event) => swapIn(which, m.id, k, (e.target as HTMLSelectElement).value) },
                    h('optgroup', { label: 'Available' }, free.map((r) => option(r, k))),
                    trade.length ? h('optgroup', { label: 'Trade with another bout' }, trade.map((r) => option(r, k))) : null),
                  mixedGame() ? h('span', { class: 'note', id: id(`swap${k}-division`) }, `From the ${DIVISION_WORDS[divOfId(m.wrestlers[k])]} only`) : null);
              })),
              h('div', { class: 'row' },
                h('button', { id: id('up'), disabled: i === ms.length - 1, 'aria-label': `${label}: move up the card`, onclick: () => edit(which, (list) => swap(list, i, i + 1)) }, '↑ Move up'),
                h('button', { id: id('down'), disabled: i === 0, 'aria-label': `${label}: move down the card`, onclick: () => edit(which, (list) => swap(list, i, i - 1)) }, '↓ Move down'),
                h('span', { class: 'note' }, 'A trade swaps the two wrestlers between bouts; a swap calls off any blowoff in both.'))));
        }).reverse(),
        loose.length ? h('p', { class: 'bout-promo loose', id: `${which}-promos-loose` }, loose.map(promoWords).join(' · ')) : null));
  };
  // ---- building a card bout by bout (D122, I120) ----
  const startBuild = (which: 'loop' | 'big') => {
    builds[which] = { slots: new Array<BoutPlan | null>(baseCardOf(d, which).matches.length).fill(null), active: 0, pick: 'feuds', problems: [], fixes: [] };
    clearBadMinutes(which);
    committed = null; // the Office's receipt has done its job once booking starts; the bar is the bout's now (D146)
    cardTab = which; focusAfter = 'bout-title'; save(); render();
  };
  const finishBuild = (which: 'loop' | 'big', slots: readonly BoutPlan[]) => {
    const mine = builds[which]?.slots.filter((x) => x?.locked).length ?? 0;
    const card = builtCardOf(d, which, slots);
    if (builds[which]) noteFilled(builds[which]!, card);
    delete builds[which];
    clearBadMinutes(which);
    const all = latest();
    setDraft('cards', which === 'loop' ? { ...all, loop: card } : { ...all, big: card }, false);
    // What the card is now, in a word (D191): "Six bouts set", and whose when it's shared.
    commitNote(`${Cap(countWord(slots.length))} bouts set${mine && mine < slots.length ? `: ${countWord(mine)} yours, ${countWord(slots.length - mine)} ${bookerName()}'s` : ''}.`, 'cards');
    focusAfter = `${which}-card-title`; save(); render();
  };
  /** The builder's bar (D146), set while the card on screen is being built. */
  let builderBar: Pick<BarSpec, 'status' | 'actions'> | null = null;
  const builderView = (which: 'loop' | 'big') => {
    const b = builds[which]!;
    const assist = assistOf(d, which);
    const size = b.slots.length;
    const cur: BoutPlan = b.slots[b.active] ?? {};
    const reservedBy = new Map<string, number>();
    b.slots.forEach((s, k) => { if (k !== b.active && s) for (const w of [...(s.wrestlers ?? []), ...(s.one ? [s.one] : [])]) reservedBy.set(w, k); });
    const validMin = (m: number | undefined) => m !== undefined && Number.isInteger(m) && m >= MATCH_MINUTES_MIN && m <= MATCH_MINUTES_MAX;
    /** Booked minutes: every other slot with a length (locked or draft), and this bout's, if valid. */
    const otherMin = b.slots.reduce((a, s, k) => a + (k !== b.active && s && validMin(s.minutes) ? s.minutes! : 0), 0);
    const open = b.slots.filter((s, k) => k !== b.active && !(s?.wrestlers && validMin(s.minutes))).length;
    const promos = promoCount(assist, b.slots), provisional = b.slots.some((s) => !s?.wrestlers);
    const room = ringMinutes(assist, C, promos);
    /** Lock is held only to the promos the booked wrestlers guarantee (I121); the rest of the allowance is a warning. */
    const sure = keptSegments(assist.segments, b.slots).length, hardRoom = ringMinutes(assist, C, sure);
    const minNow = () => { const m = b.slots[b.active]?.minutes; return validMin(m) ? m! : 0; };
    const timeLine = () => {
      const left = room - otherMin - minNow();
      const promoNote = promos ? ` (after ${promos} promo${promos === 1 ? '' : 's'}${provisional ? `, provisional${sure < promos ? `; ${hardRoom} min if ${sure ? `only the ${sure} already set stay${sure === 1 ? 's' : ''}` : 'they all drop'}` : ''}` : ''})` : '';
      return `${otherMin + minNow()} of ${room} min booked in the ring · ${left >= 0 ? `${left} left for ${open} open bout${open === 1 ? '' : 's'}` : `${-left} over`}${promoNote}`;
    };
    const tight = () => room - otherMin - minNow() < open * SQUEEZE_MINUTES;
    /** What Lock will mean, when it's allowed: past the provisional allowance, some promos will have to go. */
    const readyLine = () => otherMin + minNow() > room ? 'Locks in, but the card fits only if some promos drop. To make room, the booker will leave out promos no one has booked yet.' : tight() ? 'Locks in. The booker will have little time left for the open bouts.' : 'Ready to lock.';
    /** The slot as it stands now: a length typed since the last render lives here, not in `cur`. */
    const live = (): BoutPlan => b.slots[b.active] ?? cur;
    const set = (patch: BoutPlan | null, rerender = true) => { b.slots[b.active] = patch; if (b.suggested?.includes(b.active)) b.suggested = b.suggested.filter((k) => k !== b.active); b.problems = []; b.fixes = []; b.choose = false; cardsAlert = ''; save(); if (rerender) render(); };
    /** Picking a pairing fills the booker's details for it (his length, his blowoff call), which the owner then edits. */
    const pickPair = (a: string, bb: string) => {
      const with_ = [...b.slots];
      with_[b.active] = { wrestlers: [a, bb] };
      // The booker fills in his details, but the feud call is the owner's to make (D126 F5).
      // D129: the pairing only; winner, finish and length are the owner's to choose, step by step.
      // D133 L2: the list folds once a pair is picked, by tap, click or key, and focus goes to the next unanswered decision.
      b.listOpen = false;
      focusAfter = nextDecision({ wrestlers: [a, bb] }) ?? 'bout-details';
      boutIntoView = true;
      delete b.typed;
      set({ wrestlers: [a, bb] });
    };
    const feuds = feudOptions(assist, C);
    /** The next thing this bout needs from the owner (D133 L2): winner, finish, length, the feud call, then Lock. */
    const nextDecision = (sl: BoutPlan): string | null => {
      if (!sl.wrestlers) return null;
      if (!sl.plannedWinner) return 'step-winner';
      if (!sl.finish) return 'step-finish';
      if (!validMin(sl.minutes)) return 'step-minutes';
      const prog = feuds.find((f) => pairKeyOf(f.a, f.b) === pairKeyOf(sl.wrestlers![0], sl.wrestlers![1]));
      if (prog?.canBlowoff && sl.blowoffBy !== 'owner') return 'feud-call';
      return 'lock-bout';
    };
    const program = cur.wrestlers ? feuds.find((f) => (f.a === cur.wrestlers![0] && f.b === cur.wrestlers![1]) || (f.a === cur.wrestlers![1] && f.b === cur.wrestlers![0])) : undefined;
    const eligibleOf = (s: BoutPlan | null | undefined) => (s?.wrestlers ? feuds.find((f) => pairKeyOf(f.a, f.b) === pairKeyOf(s.wrestlers![0], s.wrestlers![1]))?.canBlowoff === true : false);
    /** The booker's advice on the feud call, and why (D126 F5). */
    const callAdvice = (): { end: boolean; why: string } | null => {
      if (!program?.canBlowoff || !cur.wrestlers) return null;
      const with_ = [...b.slots];
      with_[b.active] = { ...live(), blowoff: undefined, blowoffBy: undefined };
      // At the tentpole the season ends tonight: an eligible feud left running counts for nothing, so he'd end it.
      const end = assist.kind === 'tentpole' || suggestBout(assist, with_, b.active, C)?.blowoff === true;
      const fr = freshness(program.weeks, C);
      const why = end
        ? (assist.kind === 'tentpole' ? (b.slots.some((x2, k) => k !== b.active && x2?.blowoff) ? 'another feud already ends tonight; a second blowoff is a second shot at the goal' : 'the 4★ goal needs a blowoff tonight') : fr === 'stale' ? `it's going stale at ${program.weeks} weeks` : fr === 'peaking' ? `it's peaking at ${program.weeks} weeks` : `it has built ${program.weeks} weeks and is ready to pay off`)
        : (fr !== 'stale' ? 'it can keep building toward December' : 'he has others to end tonight');
      return { end, why };
    };
    /** Why the bout can't be locked yet, or null: the reason sits beside the disabled button. */
    const whyNot = (): string | null => {
      const s = b.slots[b.active];
      if (s?.one && !s.wrestlers) return 'Pick an opponent, or let the booker suggest one.';
      if (!s?.wrestlers?.[0] || !s.wrestlers[1]) return 'Pick a matchup or two wrestlers first.';
      if (!s.plannedWinner) return 'Choose the winner.';
      if (!s.finish) return 'Choose the finish.';
      if (s.minutes === undefined && b.typed?.slot !== b.active) return 'Choose the length.';
      if (!validMin(s.minutes)) return 'Book it in whole minutes, 1 to 60.';
      if (eligibleOf(s) && s.blowoffBy !== 'owner') return 'Choose whether the feud continues or ends tonight.';
      if (otherMin + s.minutes! > hardRoom) return `That puts ${otherMin + s.minutes!} minutes in the ring; the show has ${hardRoom}${sure ? ` after the ${sure} promo${sure === 1 ? '' : 's'} already set` : ''}. Shorten this bout or an earlier one.`;
      return null;
    };
    const why = whyNot();
    /**
     * The link to what Lock is waiting on, from the same reason Lock gives (Codex R8): a bad or too-long length goes
     * straight to the length field. Null when the steps themselves show it (no pairing yet).
     */
    const nextLink = (w: string | null): HTMLElement[] | null => {
      if (!w || !live().wrestlers) return null;
      const to = /^Choose the winner/.test(w) ? 'step-winner' : /^Choose the finish/.test(w) ? 'step-finish' : /^Choose whether the feud/.test(w) ? 'feud-call'
        : /^(Choose the length|Book it in whole minutes|That puts)/.test(w) ? 'length' : null;
      if (!to) return null;
      return [h('span', {}, ' · '), h('button', { class: 'link', id: 'goto-next', onclick: () => { focusAfter = to === 'length' ? (document.getElementById('bout-minutes') ? 'bout-minutes' : 'step-minutes') : to; render(); } }, `Next: ${w.replace(/\.$/, '')}`)];
    };
    const over = otherMin + minNow() > hardRoom;
    /** Typing a length updates the time and the lock button in place, so the field keeps what's typed. */
    const refreshBout = () => {
      const t = document.getElementById(`${which}-time`), w = whyNot(), y = document.getElementById('lock-why'), btn = document.getElementById('lock-bout') as HTMLButtonElement | null;
      if (t) { t.textContent = timeLine(); t.className = `runtime num${t.closest('.tray-line') ? ' sr' : ''} ${otherMin + minNow() > hardRoom ? 'error' : 'note'}`; }
      const ts = document.getElementById(`${which}-time-short`);
      if (ts) { ts.textContent = `${otherMin + minNow()}/${room} min`; ts.className = `runtime-short ${otherMin + minNow() > hardRoom ? 'error' : 'note'}`; }
      if (y) { y.textContent = ` · ${w ?? readyLine()}`; y.className = `${w ? 'note' : 'note good'}${w && /^(Choose the (winner|finish|length)|Pick a matchup)/.test(w) ? ' sr' : ''}`; }
      if (btn) btn.disabled = w !== null;
      document.getElementById('goto-next-wrap')?.replaceChildren(...(nextLink(w) ?? []));
      document.getElementById('bout-forecast')?.replaceChildren(...forecastNodes().filter((x): x is HTMLElement => x !== null));
      refreshDelegation();
      const fc = feudCost();
      if (fc) { const e = document.getElementById('feud-cost-end'), k = document.getElementById('feud-cost-continue'); if (e) e.textContent = fc.end; if (k) k.textContent = fc.cont; }
      const sum = document.getElementById('bout-summary');
      if (sum) sum.textContent = summaryText();
      const back = document.getElementById('minutes-booker');
      if (back) back.hidden = b.slots[b.active]?.minutesBy !== 'owner';
      const lbl = document.getElementById('bout-minutes-label');
      if (lbl) lbl.textContent = b.slots[b.active]?.minutesBy === 'owner' ? 'Minutes (yours)' : 'Minutes (booker\'s)';
      document.getElementById('bout-minutes')?.setAttribute('aria-invalid', String(w === 'Book it in whole minutes, 1 to 60.'));
      const me = document.getElementById('bout-minutes-error'); if (me) me.hidden = w !== 'Book it in whole minutes, 1 to 60.';
    };
    const base = baseCardOf(d, which);
    /** The booker's forecast for the active bout as it stands: at the owner's length, or at the booker's (D126 F4). */
    const activeForecast = (): { f: BoutForecast; minutes: number } | null => {
      const s = b.slots[b.active];
      if (!s?.wrestlers?.[0] || !s.wrestlers[1]) return null;
      const typed = validMin(s.minutes) ? s.minutes! : undefined;
      const f0 = forecastBout(d, base.kind, s.wrestlers, b.active, size, typed ?? 20, builtShares(base, b.active, size));
      if (!f0) return null;
      if (typed !== undefined) return { f: f0, minutes: typed };
      const f = forecastBout(d, base.kind, s.wrestlers, b.active, size, f0.recommended, builtShares(base, b.active, size));
      return f ? { f, minutes: f0.recommended } : null;
    };
    /**
     * The active pair's heat after the week if this bout ends the feud or not: one set of bookings (the other card's
     * bouts for the pair, this one at its forecast, and any promo they have), so the forecast and both calls agree (I126).
     */
    const pairHeat = (blowoff: boolean, finish?: FinishType): HeatForecast | null => {
      const x = activeForecast(), s = b.slots[b.active];
      if (!x || !s?.wrestlers) return null;
      const otherWhich = which === 'loop' ? 'big' : 'loop';
      const key = pairKeyOf(s.wrestlers[0], s.wrestlers[1]);
      const others: WeekBooking[] = [];
      const ob = builds[otherWhich];
      const otherBase = otherWhich === 'big' ? (latest().big ? baseCardOf(d, 'big') : null) : baseCardOf(d, 'loop');
      let otherSegments: readonly SegmentBooking[];
      if (ob && otherBase) {
        // The other card is being built: read its builder, not the booker's proposal.
        ob.slots.forEach((x, k) => {
          if (!x?.wrestlers || pairKeyOf(x.wrestlers[0], x.wrestlers[1]) !== key) return;
          const shares = builtShares(otherBase, k, ob.slots.length);
          const mins = validMin(x.minutes) ? x.minutes! : (forecastBout(d, otherBase.kind, x.wrestlers, k, ob.slots.length, 20, shares)?.recommended ?? 15);
          const g = forecastBout(d, otherBase.kind, x.wrestlers, k, ob.slots.length, mins, shares);
          if (g) others.push({ card: otherWhich, stars: g.stars.mid, finish: x.finish ?? 'clean', blowoff: x.blowoff === true });
        });
        otherSegments = keptSegments(otherBase.segments, ob.slots);
      } else {
        const other = otherWhich === 'big' ? latest().big : latest().loop;
        other?.matches.forEach((m, i) => {
          if (pairKeyOf(m.wrestlers[0], m.wrestlers[1]) !== key) return;
          const g = forecastBout(d, other.kind, m.wrestlers, other.matches.length - 1 - i, other.matches.length, m.minutes, other.allocation?.[i]);
          if (g) others.push({ card: otherWhich, stars: g.stars.mid, finish: m.finish, blowoff: m.blowoff === true });
        });
        otherSegments = other?.segments ?? [];
      }
      const speaker = promoSpeaker([...keptSegments(base.segments, b.slots), ...otherSegments], s.wrestlers[0], s.wrestlers[1]);
      return heatAfter(d, s.wrestlers, [...others, { card: which, stars: x.f.stars.mid, finish: finish ?? s.finish ?? 'clean', blowoff }], speaker);
    };
    /**
     * Every reasonable pairing for this bout (D128 H6): the free wrestlers two by two, the best MATCHUPS_SHOWN by the
     * booker's projected stars at his length, plus every running feud. Each with the heat it would build this week.
     */
    const matchupsTable = (): HTMLElement => {
      const free = roster.map((r) => r.id).filter((id) => !reservedBy.has(id));
      const sideOf = new Map(roster.map((r) => [r.id, r.alignment] as const));
      const shares = builtShares(base, b.active, size);
      const all: MatchupRow[] = [];
      for (let x = 0; x < free.length; x++) for (let y = x + 1; y < free.length; y++) {
        const pair = [free[x]!, free[y]!] as const;
        if (!canMeet(pair[0], pair[1])) continue; // within a division only (D144)
        const f0 = forecastBout(d, base.kind, pair, b.active, size, 20, shares);
        const f = f0 && forecastBout(d, base.kind, pair, b.active, size, f0.recommended, shares);
        if (!f || !f0) continue;
        const prog = feuds.find((q) => pairKeyOf(q.a, q.b) === pairKeyOf(pair[0], pair[1])) ?? null;
        const hf = heatAfter(d, pair, [{ card: which, stars: f.stars.mid, finish: 'clean', blowoff: false }], null);
        all.push({ a: pair[0], b: pair[1], f, minutes: f0.recommended, prog, hf, same: sideOf.get(pair[0]) === sideOf.get(pair[1]) });
      }
      all.sort((p, q) => q.f.stars.mid - p.f.stars.mid);
      // Hard (D128 H3): no ranking by projection, so every pairing, by name.
      const shown = blind() ? [...all].sort((p, q) => (name(p.a) + name(p.b) < name(q.a) + name(q.b) ? -1 : 1)) : [...all.slice(0, MATCHUPS_SHOWN), ...all.slice(MATCHUPS_SHOWN).filter((m) => m.prog)];
      const chosenKey = cur.wrestlers ? pairKeyOf(cur.wrestlers[0], cur.wrestlers[1]) : null;
      const heatCell = (m: MatchupRow) => {
        if (!m.hf) return h('span', { class: 'note' }, '—');
        if (blind()) return m.prog ? h('span', {}, feudGrade(m.hf.now)) : h('span', { class: 'note' }, 'new');
        const before = m.prog ? feudGrade(m.hf.now) : 'new', after = feudGrade(m.hf.after);
        return h('span', { class: 'num' }, `${before} → ${after}`, m.hf.after > m.hf.now + 0.005 ? h('span', { class: 'good' }, ' ▲') : null);
      };
      const hot = all.filter((m) => m.prog && m.hf).sort((p, q) => (q.hf!.now - p.hf!.now))[0];
      const top = blind() ? null : all[0];
      const canEnd = all.filter((m) => m.prog?.canBlowoff);
      const explain = hot || top ? h('p', { class: 'note three-questions', id: 'matchups-questions' },
        top ? [h('b', {}, 'Best match on paper: '), `${name(top.a)} vs ${name(top.b)} (${starRange(top.f)}). `] : null,
        hot ? [h('b', {}, 'Hottest feud: '), `${name(hot.a)} vs ${name(hot.b)}${blind() ? '' : ` (heat ${hot.hf!.now.toFixed(2)})`}. `] : null,
        base.kind !== 'loop' ? [h('b', {}, 'Eligible for a payoff tonight: '), canEnd.length ? canEnd.map((m) => `${name(m.a)} vs ${name(m.b)}`).join(', ') : 'none', '. '] : null,
        top && hot && pairKeyOf(top.a, top.b) !== pairKeyOf(hot.a, hot.b) ? 'Stars win the rating; heat fills the house and is what a blowoff pays off.' : null) : null;
      // With no running feud among them (a fresh save), the Feud and Fresh columns and their filters would be all dashes.
      const anyFeud = all.some((m) => m.prog);
      return h('div', { class: 'matchups' }, explain,
        simTable<MatchupRow>('matchups', shown, [
          { key: 'act', label: '', cls: 'mu-act', cell: (m) => {
            const on = chosenKey === pairKeyOf(m.a, m.b);
            return h('button', { class: on ? 'chip on' : 'chip', id: `match-${m.a}-${m.b}`, 'aria-pressed': String(on), 'aria-label': `Book ${name(m.a)} vs ${name(m.b)}`, onclick: () => pickPair(m.a, m.b) }, on ? 'Booked ✓' : 'Book');
          } },
          { key: 'pair', label: 'Matchup', cls: 'mu-pair', sort: (p, q) => (name(p.a) < name(q.a) ? 1 : -1), cell: (m) => h('span', { class: 'mu-who', title: `${name(m.a)} vs ${name(m.b)}` }, pairFaces(m.a, m.b, 22),
            h('span', { class: 'mu-names' }, h('b', {}, `${name(m.a)} vs ${name(m.b)}`), h('span', { class: 'note' }, [sideOf.get(m.a), sideOf.get(m.b)].join(' vs '), m.same ? ' · same side' : ''),
              ((tag) => tag ? h('span', { class: 'note mu-tv' }, ' · ', ic('tv', 12), tag) : null)(tvTag(m.a, m.b, d.view.calendar.week)))) },
          ...(blind() ? [] : [{ key: 'stars', label: 'Proj. stars', title: level() === 'easy' ? 'The booker\'s projection at his length: a central planning range (about the middle half of his forecast) and its centre' : 'The booker\'s projection at his length: the middle 80% range', cls: 'r num mu-stars', sort: (p: MatchupRow, q: MatchupRow) => p.f.stars.mid - q.f.stars.mid, cell: (m: MatchupRow) => h('span', { title: level() === 'easy' ? `Centre ${m.f.stars.mid.toFixed(2)}★` : undefined }, starRangeShort(m.f)) }]),
          { key: 'heat', label: 'Heat', title: blind() ? 'The feud\'s heat now, by the booker\'s estimate' : 'The feud\'s heat now, and after this week if booked here with a clean finish (this card only), by the booker\'s estimate', cls: 'r mu-heat', sort: (p, q) => (blind() ? (p.prog ? p.hf?.now ?? 0 : 0) - (q.prog ? q.hf?.now ?? 0 : 0) : (p.hf?.after ?? 0) - (q.hf?.after ?? 0)), cell: heatCell },
          ...(!anyFeud ? [] : [{ key: 'feud', label: 'Feud', cls: 'mu-feud', sort: (p, q) => (p.prog?.weeks ?? -1) - (q.prog?.weeks ?? -1), cell: (m) => (m.prog ? h('span', { class: 'mu-feudline' }, h('span', { class: 'num' }, `${m.prog.weeks} wk`), m.prog.canBlowoff ? h('span', { class: 'badge ok', title: 'Can end tonight' }, ic('bell', 12), 'Can end') : h('span', { class: 'note' }, base.kind === 'loop' ? 'builds' : `${Math.max(0, C.BLOWOFF_MIN_WEEKS - m.prog.weeks)} more wk`)) : h('span', { class: 'note' }, '—')) },
          { key: 'fresh', label: 'Fresh', cls: 'wide-only mu-fresh', cell: (m) => (m.prog ? h('span', { class: `fresh ${freshness(m.prog.weeks, C)}` }, FRESHNESS_WORDS[freshness(m.prog.weeks, C)]) : h('span', { class: 'note' }, '—')) }] as Array<SimCol<MatchupRow>>),
          { key: 'mins', label: 'Min', title: 'The length the booker would book', cls: 'r num wide-only mu-mins', sort: (p, q) => p.minutes - q.minutes, cell: (m) => String(m.minutes) },
        ], {
          sort: blind() ? (anyFeud ? 'feud' : 'pair') : 'stars', caption: `Matchups for the ${slotTitle(b.active, size).toLowerCase()}`, empty: 'No matchup fits these filters.',
          search: (m) => `${name(m.a)} ${name(m.b)}`,
          filters: [
            ...(!anyFeud ? [] : [{ key: 'feuds', label: 'Feuds', group: 'kind', test: (m: MatchupRow) => m.prog !== null },
              { key: 'new', label: 'New pairs', group: 'kind', test: (m: MatchupRow) => m.prog === null },
              { key: 'end', label: 'Eligible for a payoff tonight', test: (m: MatchupRow) => m.prog?.canBlowoff === true }]),
            { key: 'same', label: 'Same side', test: (m) => m.same },
          ],
        }),
        h('p', { class: 'note' }, blind() ? `All ${all.length} pairings of the free wrestlers. At this difficulty the booker doesn't project ratings: book on what you know of them.` : `The best ${Math.min(MATCHUPS_SHOWN, all.length)} of ${all.length} pairings of the free wrestlers by projected stars${shown.length > MATCHUPS_SHOWN ? ', and every running feud' : ''}. Stars and heat are the booker's estimates; the heat assumes this bout on this card only, with a clean finish. Pick wrestlers for anyone else.`));
    };
    /**
     * Choices first (D133 L2): before a pair is picked, the bout opens on a few cards instead of the full table: any plan
     * due tonight (the headliner first, or a headliner pairing due to start), the booker's own pairing for this slot,
     * and Choose another matchup, which opens the table.
     */
    const quickPicks = (): HTMLElement => {
      const wk = game!.world.week + 1;
      const free = new Set(roster.map((r) => r.id).filter((id) => !reservedBy.has(id)));
      const shares = builtShares(base, b.active, size);
      const cards: Array<{ a: string; b: string; label: string }> = [];
      const add = (x: string, y: string, label: string) => { if (free.has(x) && free.has(y) && canMeet(x, y) && !cards.some((c) => pairKeyOf(c.a, c.b) === pairKeyOf(x, y))) cards.push({ a: x, b: y, label }); };
      const plans = activePlans(game!.plans ?? [], wk).filter((p) => p.kind === 'end' || p.kind === 'keep').sort((p, q) => Number(!!q.headliner) - Number(!!p.headliner));
      for (const p of plans) {
        const [x, y] = p.who as [string, string];
        const running = feuds.some((f) => pairKeyOf(f.a, f.b) === pairKeyOf(x, y));
        const pv = plannerView(), tc = p.headliner && !running && pv ? toClassic(pv, x, y, wk, p.until) : null;
        if (p.kind === 'end' && p.until === wk) add(x, y, p.headliner ? 'Your headliner, due to end tonight' : 'Your plan: end it tonight');
        else if (p.headliner && !running && tc && tc.start <= wk) add(x, y, 'Your headliner: start it this week');
        else if (p.headliner && running) add(x, y, 'Your headliner: keep it on the card');
      }
      const mine = suggestBout(assist, b.slots, b.active, C);
      if (mine?.wrestlers) add(mine.wrestlers[0], mine.wrestlers[1], 'The booker\'s pairing');
      return h('div', { class: 'quick-picks', id: 'quick-picks' },
        cards.map((c) => {
          const prog = feuds.find((f) => pairKeyOf(f.a, f.b) === pairKeyOf(c.a, c.b));
          const f0 = forecastBout(d, base.kind, [c.a, c.b], b.active, size, 20, shares);
          const f = f0 && forecastBout(d, base.kind, [c.a, c.b], b.active, size, f0.recommended, shares);
          return h('div', { class: 'quick-pick', id: `quick-${c.a}-${c.b}` },
            h('span', { class: 'label' }, c.label),
            h('div', { class: 'row', style: 'gap: 6px; flex-wrap: nowrap' }, pairFaces(c.a, c.b, 24), h('b', {}, `${name(c.a)} vs ${name(c.b)}`)),
            h('p', { class: 'note num' }, prog ? `A feud, ${prog.weeks} wk built · heat ${prog.grade}${prog.canBlowoff ? ' · eligible for a payoff tonight' : ''}` : 'A new pairing', f && !blind() ? ` · ${starRange(f)} at ${f0!.recommended} min` : ''),
            ((tag) => tag ? h('p', { class: 'note mu-tv' }, ic('tv', 12), ` ${tag}`) : null)(tvTag(c.a, c.b, d.view.calendar.week)),
            h('button', { class: 'secondary', id: `quick-book-${c.a}-${c.b}`, onclick: () => pickPair(c.a, c.b) }, 'Book this pairing'));
        }),
        h('button', { class: 'link', id: 'choose-another', onclick: () => { b.listOpen = true; focusAfter = 'matchups-search'; render(); } }, 'Choose another matchup'));
    };
    /**
     * The bout's details as three steps (D129): Winner, Finish, Minutes, nothing prefilled, the booker's call marked on
     * each, and each option's outcome by difficulty: Easy the likeliest figure, Normal the fogged range, Hard none.
     */
    const boutSteps = (minutesBox: HTMLElement): Array<HTMLElement | null> => {
      const s = live(), pair = s.wrestlers!;
      const call = ((x) => x ?? null)(suggestBout(assist, b.slots.map((y, k) => (k === b.active ? { wrestlers: pair } : y)), b.active, C));
      const sp = new Map(d.view.roster.map((r) => [r.id, r.starPower] as const));
      const nights = weekNights(d.view.calendar).filter((n) => n.card === which).length || 1;
      const swing = (winner: string, finish: FinishType) => nights * starPowerTransfer(sp.get(winner) ?? 0, sp.get(pair[0] === winner ? pair[1] : pair[0]) ?? 0, finish, base.kind, C);
      const spText = (x: number) => (level() === 'easy' ? x.toFixed(1) : String(Math.round(x)));
      const opt = (id: string, on: boolean, booker: boolean, label: string, detail: string | null, pick: () => void, enabled = true, body?: HTMLElement) =>
        h('button', { class: `step-opt${on ? ' on' : ''}`, id, 'aria-pressed': String(on), disabled: !enabled, onclick: pick, title: detail ? `${label}: ${detail}` : undefined },
          h('span', { class: 'so-top' }, h('b', {}, label), booker ? h('span', { class: 'badge booker-call' }, 'booker\'s call') : null),
          body ?? h('span', { class: 'note so-detail' }, detail ?? ''));
      const step = (n: number, id: string, title: string, open: boolean, waiting: string, body: Array<HTMLElement | null>, why: string | null) =>
        h('fieldset', { class: `bout-step${open ? '' : ' waiting'}`, id }, h('legend', {}, h('span', { class: 'step-n' }, String(n)), title),
          open ? h('div', { class: 'step-options', style: `--cols: ${body.filter(Boolean).length}` }, body) : h('p', { class: 'note' }, waiting),
          open && blind() && why ? h('p', { class: 'note booker-why' }, why) : null);
      // A premise feud's bout (D178): each winner and finish marked on the premise's route or stalling it, by level
      // (Easy the heat effect, Normal in words); Hard gets the booker's line naming the route instead.
      const prem = game!.world.premises ? premiseFor(d.view, d.proposal, pair[0], pair[1]) : null;
      const premSeg = (base.segments ?? []).some((x) => x.targetId !== undefined && pairKeyOf(x.wrestlerId, x.targetId) === pairKeyOf(pair[0], pair[1]));
      const premMark = (winner: string | undefined, finish: FinishType | undefined): HTMLElement | null => {
        if (!prem || blind() || !winner || !finish) return null;
        const m = optionMark(prem.premise, winner, finish, s.blowoff === true, premSeg);
        return h('span', { class: `premise-mark ${m}` }, markWords(m, PREMISE_TITLE[prem.premise.kind], level() === 'easy'));
      };
      const premLine = prem ? `Sold as ${PREMISE_TITLE[prem.premise.kind]}: ${s.blowoff ? `the payoff is ${premiseGuide(prem.premise, pair[0], pair[1], name).payoff.replace(/\.$/, '')}` : premiseGuide(prem.premise, pair[0], pair[1], name).route.replace(/\.$/, '')}.` : null;
      // 1. Winner: the star power the win moves this week (at the finish chosen, or a clean one).
      const winnerOpts = pair.map((w) => {
        const loser = pair[0] === w ? pair[1] : pair[0];
        const t = swing(w, s.finish ?? 'clean');
        const risk = bookingWarnings(d.view, base.kind, b.slots.map((y, k) => (k === b.active ? { ...s, plannedWinner: w, finish: s.finish ?? 'clean' } : y ?? {})), C).find((x) => x.index === b.active && x.kind === 'refusal-risk');
        const detail = blind() ? (risk ? `${name(loser)} may refuse to lose` : null)
          : `${t >= 0.05 ? `takes about ${spText(t)} star power from ${name(loser)} this week${s.finish ? '' : ' (clean)'}` : 'moves little star power'}${risk ? `; ${name(loser)} may refuse to lose` : ''}`;
        const mark = premMark(w, s.finish ?? 'clean');
        return opt(`winner-${w}`, s.plannedWinner === w, call?.plannedWinner === w, name(w), detail, () => { focusAfter = s.finish ? `winner-${w}` : `finish-${call?.finish ?? 'clean'}`; set({ ...live(), plannedWinner: w }); }, true,
          mark ? h('span', { class: 'stack', style: 'gap: 2px' }, h('span', { class: 'note so-detail' }, detail ?? ''), mark) : undefined);
      });
      // The Hard level's reasons are the booker's judgment in words (D165).
      const [recIdea] = ideasOf(pair).ideas;
      const winWhy = `He'd put ${name(recIdea.winner)} over: ${ideaReason(recIdea.why, recIdea.finish, name, pro, 'hard')}${premLine ? ` ${premLine}` : ''}`;
      const rec0 = forecastBout(d, base.kind, pair, b.active, size, 20, builtShares(base, b.active, size))?.recommended ?? 12;
      // 2. Finish: the same labelled lines on every option, in the same places (D159): the heat it leaves, the star power
      // it moves, and the crowd's view; Hard in words. Options within 0.05 of each other's heat say so.
      const FINS = ['clean', 'dirty', 'dq'] as const;
      const heats = new Map(FINS.map((f) => [f, blind() ? null : pairHeat(s.blowoff === true, f)] as const));
      const CROWD: Record<(typeof FINS)[number], string> = { clean: 'doesn\'t mind', dirty: 'minds a little', dq: 'minds more' };
      const finishOpts = FINS.map((f) => {
        const hf = heats.get(f) ?? null;
        const share = f === 'clean' ? 'the full swing' : f === 'dirty' ? 'half the swing' : 'a fifth of the swing';
        const d0 = hf && !hf.ends ? hf.after - hf.now : 0;
        const heat = !hf ? '—' : hf.ends ? 'ends the feud' : `${hf.after.toFixed(2)} (${d0 >= 0 ? '+' : '−'}${Math.abs(d0).toFixed(2)})`;
        const rows: Array<[string, string]> = blind()
          ? [['Feud', f === 'clean' ? 'settles it' : 'leaves it unresolved'], ['Crowd', CROWD[f]]]
          : [['Heat', heat], ['Star Power', s.plannedWinner ? spText(swing(s.plannedWinner, f)) : share], ['Crowd', CROWD[f]]];
        const detail = rows.map(([k, v]) => `${k} ${v}`).join(' · ');
        // A row of the comparison table (the desk review): the finish, then one cell per column; each cell keeps its
        // label for a screen reader, and the table's head shows it once.
        return h('button', { class: `step-opt ft-row${s.finish === f ? ' on' : ''}`, id: `finish-${f}`, 'aria-pressed': String(s.finish === f), title: `${FINISH_WORDS[f]}: ${detail}`,
          onclick: () => { focusAfter = Number.isInteger(s.minutes) ? `finish-${f}` : `minutes-${call?.minutes ?? rec0}`; set({ ...live(), finish: f }); } },
          h('span', { class: 'so-top ft-name' }, h('b', {}, FINISH_WORDS[f]!), call?.finish === f ? h('span', { class: 'badge booker-call' }, 'booker\'s call') : null, premMark(s.plannedWinner, f)),
          rows.map(([k, v]) => h('span', { class: 'ft-cell' }, h('span', { class: 'so-k sr' }, `${k} `), h('span', { class: 'so-v num' }, v))));
      });
      // One line under the table when finishes leave about the same heat (within 0.05), instead of a note on each.
      const level0 = FINS.map((f) => heats.get(f)).filter((x): x is HeatForecast => !!x && !x.ends);
      const sameHeat = level0.length === FINS.length && Math.max(...level0.map((x) => x.after)) - Math.min(...level0.map((x) => x.after)) < 0.05;
      const pairs = sameHeat ? [] : FINS.flatMap((f, i) => FINS.slice(i + 1).filter((g) => { const p = heats.get(f), q = heats.get(g); return !!p && !!q && !p.ends && !q.ends && Math.abs(p.after - q.after) < 0.05; }).map((g) => [f, g] as const));
      const tieNote = sameHeat ? 'Similar heat across finishes: choose on star power and the crowd.' : pairs.length ? `${pairs.map(([f, g]) => `${FINISH_WORDS[f]} and ${FINISH_WORDS[g]}`).join('; ')} leave about the same heat.` : null;
      const finishTable = h('div', { class: 'finish-table', role: 'group', 'aria-label': 'Finishes compared', style: `--ft-cols: ${blind() ? 2 : 3}` },
        h('div', { class: 'ft-head', 'aria-hidden': 'true' }, h('span', {}, 'Finish'), (blind() ? ['Feud', 'Crowd'] : ['Heat', 'Star Power', 'Crowd']).map((k) => h('span', {}, k))),
        finishOpts,
        tieNote ? h('p', { class: 'note ft-tie', id: 'finish-tie' }, tieNote) : null);
      const finWhy = `He'd go ${FINISH_WORDS[recIdea.finish] === 'DQ' ? 'with a DQ' : FINISH_WORDS[recIdea.finish]}: ${jobTitle(recIdea.job, name(recIdea.winner)).toLowerCase()}.`;
      // 3. Minutes: lengths around the booker's, each with its projected rating.
      const f0 = forecastBout(d, base.kind, pair, b.active, size, 20, builtShares(base, b.active, size));
      const rec = f0?.recommended ?? 12, stamina = Math.floor(f0?.stamina ?? rec);
      // His own call has a tile of its own when it isn't one of the steps around the ideal (the desk review).
      const lengths = [...new Set([rec - 6, rec - 3, rec, rec + 3, stamina + 3, ...(call?.minutes ? [call.minutes] : [])].map((x) => Math.max(MATCH_MINUTES_MIN, Math.min(MATCH_MINUTES_MAX, x))))].sort((x, y) => x - y);
      const minOpts = lengths.map((m) => {
        const f = forecastBout(d, base.kind, pair, b.active, size, m, builtShares(base, b.active, size));
        const mark = m === rec ? 'ideal' : f?.length === 'long' ? 'tired' : f?.length === 'short' ? 'rushed' : null;
        const detail = [blind() || !f ? null : starRange(f), mark].filter(Boolean).join(' · ') || null;
        return opt(`minutes-${m}`, s.minutes === m, call?.minutes === m, `${m} min`, detail, () => { delete b.typed; set({ ...live(), minutes: m, minutesBy: 'owner' }); });
      });
      const minWhy = `This pair's ideal length is about ${rec} minutes; they tire after about ${stamina}.`;
      // 4. Signature moves (D196), on a feature bout under the move rules: each man's move, Stan's call or the owner's.
      const moveStep = ((): HTMLElement | null => {
        const g = game!, label = positionLabel(size - 1 - b.active, size);
        if (!g.world.moves || !(base.kind !== 'loop' || label === 'main' || label === 'semi')) return null;
        const towns = weekNights(d.view.calendar).filter((n) => n.card === which).map((n) => g.world.towns[n.townIndex]!).filter(Boolean);
        const rows = pair.flatMap((w) => { const m = moveOf(g.world, w); return m ? [{ w, m }] : []; });
        if (!rows.length || !towns.length) return null;
        const choose = (w: string, c: MoveChoice) => {
          const moves = { ...(live().moves ?? {}) };
          if (c === 'booker') delete moves[w]; else moves[w] = c;
          focusAfter = `move-${w}-${c}`;
          const { moves: _m, ...rest } = live();
          set(Object.keys(moves).length ? { ...rest, moves } : rest);
        };
        return h('fieldset', { class: 'bout-step', id: 'step-moves' }, h('legend', {}, h('span', { class: 'step-n' }, '4'), 'Signature moves ', h('span', { class: 'note' }, '(optional)')),
          rows.map(({ w, m }) => {
            const he = pro(w), wins = s.plannedWinner === w && s.finish === 'clean';
            const mine = s.moves?.[w];
            const calls = towns.map((t) => ({ t, c: bookerCall(m, t.id, wins) }));
            const tries = calls.filter((x) => x.c === 'try').map((x) => x.t.name), saves = calls.filter((x) => x.c === 'save').map((x) => x.t.name);
            const stan = !saves.length ? 'tries it' : !tries.length ? 'saves it' : `tries it in ${listNames(tries)} and saves it in ${listNames(saves)}`;
            const finishTowns = towns.filter((t) => finishIn(m, t.id)).map((t) => t.name);
            const read = finishTowns.length ? `a finish in ${finishTowns.length === towns.length ? (towns.length === 1 ? finishTowns[0] : 'every town tonight') : listNames(finishTowns)}` : towns.every((t) => townRead(m, t.id) === 'hasn\'t seen it') ? `new to ${towns.length === 1 ? towns[0]!.name : 'these towns'}` : 'still being learned here';
            const t0 = towns[0]!.id;
            const words = mine ? callWords(mine, m, t0, wins, he) : null;
            return h('div', { class: 'move-call', id: `move-call-${w}` },
              h('p', { class: 'move-who' }, h('b', {}, `${name(w)}: ${moveName(m.id)}`), h('span', { class: 'note' }, ` · ${read} · sure of it ${moveGrade(m.reliability, level())}`)),
              h('div', { class: 'step-options', style: '--cols: 3' },
                opt(`move-${w}-booker`, !mine, false, 'Stan\'s call', `he ${stan}`, () => choose(w, 'booker')),
                opt(`move-${w}-try`, mine === 'try', false, wins ? 'Win with it' : 'Try it', wins ? `if ${he.he} hits it, ${he.he} wins with it` : finishIn(m, t0) ? 'a known finish that won\'t win' : 'shows it to the crowd', () => choose(w, 'try')),
                opt(`move-${w}-save`, mine === 'save', false, 'Save it', 'for a night that matters', () => choose(w, 'save'))),
              words ? h('p', { class: 'note', id: `move-words-${w}` }, words) : null);
          }));
      })();
      return [
        // Direct controls (D146): all three always open, any order; the chosen option stays pressed in place.
        prem && !blind() ? h('p', { class: 'note premise-bout', id: 'premise-bout' }, h('b', {}, `Sold as ${PREMISE_TITLE[prem.premise.kind]}. `), premLine!.replace(/^Sold as [^:]+: /, '').replace(/^./, (c) => c.toUpperCase())) : null,
        guideCoach('bout'),
        step(1, 'step-winner', 'Winner', true, '', winnerOpts, winWhy),
        h('fieldset', { class: 'bout-step', id: 'step-finish' }, h('legend', {}, h('span', { class: 'step-n' }, '2'), 'Finish'),
          // The guide's finish lesson sits beside the comparison it's about (D180).
          guideStep() === 'details' && game?.guide ? h('p', { class: 'coach-note', id: 'guide-finish' }, h('b', {}, 'Finish: '), 'a dirty finish or a DQ protects the loser. Keep the booker\'s time, then press Lock & next in the bar below.') : null,
          finishTable, blind() ? h('p', { class: 'note booker-why' }, finWhy) : null,
          ((f) => (f ? h('p', { class: 'note', id: 'fit-finish' }, `${fitWords(f, name)}, whichever finish you choose, if they both work it together.`) : null))(pairFit(d.view, pair))),
        step(3, 'step-minutes', 'Time', true, '', [...minOpts, h('label', { class: 'step-other' }, h('span', { class: 'note' }, 'Other'), minutesBox)], minWhy),
        moveStep,
        which === 'loop' ? tvConsider(pair, s.finish, call?.finish ?? recIdea.finish, d.view.calendar.week) : null,
      ];
    };
    /**
     * The booker's two ideas for the bout (D165): his recommendation and the strongest alternative, each with its job, its
     * booking and a one-line reason; choosing one fills the winner, finish and time.
     */
    /** The booker's two ideas for the pairing in this slot, and how much his call is shortened to fit the card (D165). */
    const ideasOf = (pair: readonly [string, string]) => {
      const s = live();
      const call = suggestBout(assist, b.slots.map((y, k) => (k === b.active ? { wrestlers: pair } : y)), b.active, C);
      const blowoff = s.blowoffBy === 'owner' ? s.blowoff === true : call?.blowoff === true;
      const program = d.view.pairs.get(pairKey(pair[0], pair[1]))?.program != null;
      const ideas = boutIdeas(d.view, pair[0], pair[1], { label: positionLabel(size - 1 - b.active, size), kind: base.kind, program, blowoff }, C);
      // His recommendation runs as long as the card has room for (his call); the other idea is shortened by as much.
      return { ideas, squeeze: Math.max(0, ideas[0].minutes - (call?.minutes ?? ideas[0].minutes)) };
    };
    const ideasBlock = (): HTMLElement | null => {
      const s = live(), pair = s.wrestlers;
      if (!pair?.[0] || !pair[1]) return null;
      const { ideas, squeeze } = ideasOf(pair);
      const lvl = level() as IdeaLevel;
      return h('div', { class: 'booker-ideas', id: 'booker-ideas' },
        h('p', { class: 'label' }, 'The booker\'s ideas'),
        h('div', { class: 'idea-options' }, ideas.map((x, k) => {
          const other = ideas[k === 0 ? 1 : 0];
          const minutes = Math.max(MATCH_MINUTES_MIN, x.minutes - squeeze);
          const on = s.plannedWinner === x.winner && s.finish === x.finish && s.minutes === minutes;
          return h('button', { class: `step-opt idea${on ? ' on' : ''}`, id: `idea-${k}`, 'aria-pressed': String(on), onclick: () => { delete b.typed; focusAfter = `idea-${k}`; set({ ...live(), plannedWinner: x.winner, finish: x.finish, minutes, minutesBy: 'booker' }); } },
            h('span', { class: 'so-top' }, h('b', {}, pitchTitle(x, other, name)), k === 0 ? h('span', { class: 'badge booker-call' }, 'Booker\'s pick') : h('span', { class: 'note idea-alt' }, 'Alternative')),
            h('span', { class: 'idea-booking num' }, `${name(x.winner)} wins · ${FINISH_WORDS[x.finish]} · ${minutes} min`),
            h('span', { class: 'note idea-why' }, ideaReason(x.why, x.finish, name, pro, lvl)));
        })));
    };
    /** When the length booked is one of his pitches and not the pair's ideal, why it differs (the desk review): two facts, not one. */
    const pitchLength = (minutes: number, rec: number): string | null => {
      const s = live(), pair = s.wrestlers;
      if (!pair?.[0] || !pair[1] || minutes === rec) return null;
      const { ideas, squeeze } = ideasOf(pair);
      const k = ideas.findIndex((x) => Math.max(MATCH_MINUTES_MIN, x.minutes - squeeze) === minutes && x.winner === s.plannedWinner && x.finish === s.finish);
      if (k < 0) return null;
      const why = minutes > rec ? 'a big night gives its bouts more time' : squeeze > 0 ? 'cut to fit the time left on the card' : 'he plays this story shorter';
      return ` ${k === 0 ? 'His pick' : 'His alternative'} runs ${minutes}: ${why}.`;
    };
    const forecastNodes = (): Array<HTMLElement | null> => {
      const x = activeForecast(), s = b.slots[b.active];
      if (!x || !s?.wrestlers) return [];
      const { f, minutes } = x;
      const hf = pairHeat(s.blowoff === true);
      const advice = lengthAdvice(f, minutes);
      const ws = bookingWarnings(d.view, base.kind, b.slots.map((x) => x ?? {}), C).filter((w) => w.index === b.active || (w.kind === 'main-short' && b.active === 0));
      // The towns' memory (D182 release 2): a featured bout that shows its towns the beat they saw last time.
      const towns = ((): HTMLElement | null => {
        const g = game!;
        if (!g.world.townMemory || s.blowoff || !s.plannedWinner || !s.finish || s.finish === 'draw' || !(b.active === 0 || (b.active === 1 && size >= 3))) return null;
        const pair = s.wrestlers!;
        if ((base.segments ?? []).some((x) => x.targetId !== undefined && pairKeyOf(x.wrestlerId, x.targetId) === pairKeyOf(pair[0], pair[1]))) return null;
        const ids = weekNights(d.view.calendar).filter((n) => n.card === which).map((n) => g.world.towns[n.townIndex]!.id);
        const rel = g.world.relationships.find((r) => pairKey(r.a, r.b) === pairKey(pair[0], pair[1]));
        const r = boutRepeat(rel, ids, s.plannedWinner, s.finish, d.view.calendar.week);
        return r ? h('p', { class: 'warn-line', id: 'bout-towns' }, ic('alert', 12), ` ${repeatAdvice(r, townNameOf, ids.length, name(s.plannedWinner), s.finish, !blind())}`) : null;
      })();
      const fit = pairFit(d.view, s.wrestlers);
      const settled = settledWords(d.view, s.wrestlers[0], s.wrestlers[1], name);
      return [
        ...ws.map((w) => h('p', { class: 'warn-line booking-warn' }, ic('alert', 12), ` ${w.text}`)),
        towns,
        settled ? h('p', { class: 'warn-line', id: 'bout-settled' }, ic('alert', 12), ` ${settled}`) : null,
        fit ? h('p', { class: 'note', id: 'bout-fit' }, ic('spark', 12), ` ${fitLine(fit, minutes, name)}`) : null,
        blind() ? h('p', {}, h('b', {}, 'The booker\'s read: '), `${bookerWords(f)}${heatLine(hf) ? `; ${heatLine(hf)}` : ''}.`)
          : h('p', { class: 'num' }, h('b', {}, 'The booker\'s forecast: '), `${starRange(f)}${heatLine(hf) ? ` · ${heatLine(hf)}` : ''}`),
        // Said once, where a forecast is first used to book (the owner's review of the paper), not under every result.
        blind() || flag(RANGE_KEY) ? null : h('p', { class: 'note glossary', id: 'range-explain' }, h('b', {}, 'Ranges: '),
          'the booker gives a range, not a number, because a match can go better or worse than he reads it. The paper sets the critic\'s stars against it, a little wider, since one critic on one night can be off by half a star. ',
          h('button', { class: 'link', id: 'range-got-it', onclick: () => { setFlag(RANGE_KEY); refreshBout(); } }, 'Got it')),
        h('p', { class: 'note', id: 'forecast-length' }, `This pair's ideal length is about ${f.recommended} minutes; they tire after about ${Math.floor(f.stamina)}.`,
          pitchLength(minutes, f.recommended)),
        advice ? h('p', { class: 'warn-line', id: 'length-advice' }, advice) : null,
      ];
    };
    /** What each feud call means (D126 judgment pass): what ending it spends and gives up, and where continuing leads. */
    const feudCost = (): { end: string; cont: string } | null => {
      const x = activeForecast(), s = b.slots[b.active];
      if (!x || !s?.wrestlers || !program?.canBlowoff) return null;
      const stars = x.f.stars.mid;
      const tentpole = base.kind === 'tentpole';
      const target = ROAD_TO_DECEMBER.blowoffStars;
      // Ending sets a clean finish unless the owner has picked one; the heat shown is the heat he sees, before and after.
      const endHeat = pairHeat(true, s.finish ?? 'clean'), hf = pairHeat(false);
      const heatMove = (x2: HeatForecast | null) => (x2 && !blind() ? `Heat ${x2.now.toFixed(2)} → ${x2.after.toFixed(2)}` : '');
      const end = blind() ? (tentpole ? `Ends it tonight. Whether it reaches the ${target}★ goal is up to the match.` : 'Ends it tonight: it won\'t be there to pay off in December.') : tentpole
        ? `Ends it tonight. At about ${starText(q4(stars))} expected, it's ${((lo, hi) => (lo >= target ? `on course for the ${target}★ goal` : hi >= target ? `able to clear the ${target}★ goal: the range ${starText(lo).replace('★', '')}–${starText(hi)} crosses it` : `short of the ${target}★ goal`))(q4(x.f.stars.low), q4(x.f.stars.high))}. ${heatMove(endHeat)} as it's paid off.`
        : `Ends it tonight: it won't be there to pay off in December. ${heatMove(endHeat)} as it's paid off.`;
      const byDec = program.weeks + 1 + weeksToTentpole(d.view.calendar.week + 1);
      const cont = tentpole
        ? `Tonight is the tentpole, ${classicShort()}: a feud still running after it doesn't count toward December's goal.`
        : `${heatMove(hf) || 'Heat builds'}; by December it will be ${byDec} weeks old${byDec > C.MAX_RUN ? `, past the ${C.MAX_RUN} weeks a crowd stays hot for one feud` : ''}.`;
      return { end, cont };
    };
    const summaryText = (): string => {
      const s = b.slots[b.active];
      if (!s?.wrestlers?.[0] || !s.wrestlers[1]) return '';
      const minutes = validMin(s.minutes) ? `${s.minutes} min` : 'length to choose';
      const call = eligibleOf(s) ? (s.blowoffBy === 'owner' ? (s.blowoff ? 'ends the feud' : 'the feud continues') : 'feud call to make') : programOf(s.wrestlers[0], s.wrestlers[1]) ? 'the feud continues' : null;
      // D131 J2: only what's chosen; the steps above show what isn't.
      const parts = [s.plannedWinner ? `${name(s.plannedWinner)} wins` : null, s.finish ? FINISH_WORDS[s.finish] : null, validMin(s.minutes) ? minutes : null, call === 'feud call to make' ? null : call].filter(Boolean);
      return parts.length ? parts.join(' · ') : `${name(s.wrestlers[0])} vs ${name(s.wrestlers[1])}`;
    };
    const lockedCount = b.slots.filter((s) => s?.locked).length;
    /** What stays the owner's and what the booker fills (D166 polish 2): "Your main event is locked. The booker fills five bouts." */
    /** What Booker finishes card commits (D181), beside it: the bouts it keeps and the ones the booker fills. */
    const handoffLine = (): string => {
      const ks = b.slots.flatMap((x, k) => (x?.locked ? [k] : [])), rest = size - ks.length, bk = bookerName();
      return !ks.length ? `${bk} books all ${size}.` : `Keeps your ${ks.length} locked bout${ks.length === 1 ? '' : 's'}.${rest ? ` ${bk} fills the other ${rest}.` : ''}`;
    };
    /** The phone's one-line running order: the top locked slot and how many of the card are locked ("Main event locked · 1 of 6"). */
    const orderSummary = ((ks: number[]) => (ks.length ? `${slotTitle(ks[0]!, size)}${ks.length > 1 ? ` and ${ks.length - 1} more` : ''} locked · ${ks.length} of ${size}` : `Nothing locked yet · 0 of ${size}`))(b.slots.flatMap((x, k) => (x?.locked ? [k] : [])));
    const lock = () => {
      if (whyNot()) return;
      guideTo('details', 'finish');
      b.slots[b.active] = { ...b.slots[b.active]!, locked: true };
      b.problems = []; b.fixes = [];
      justLocked = { which, k: b.active };
      commitNote(`Locked the ${slotTitle(b.active, size).toLowerCase()}: ${((sl) => `${name(sl.wrestlers![0])} vs ${name(sl.wrestlers![1])}, ${name(sl.plannedWinner!)} wins, ${FINISH_WORDS[sl.finish!]}, ${sl.minutes} min`)(b.slots[b.active]!)}.`, 'cards');
      const next = b.slots.findIndex((s) => !s?.locked);
      if (next < 0) { const res = completeCard(assist, b.slots, C); if (res.problems.length) { b.problems = [...res.problems]; b.fixes = [...res.fixes]; focusAfter = 'build-problems'; save(); render(); return; } finishBuild(which, keepGoing(res.slots)); return; }
      b.active = next; b.listOpen = undefined; b.choose = !b.slots[next]; focusAfter = 'bout-title'; save(); render();
    };
    const complete = () => {
      const res = completeCard(assist, b.slots, C);
      if (res.problems.length) { b.problems = [...res.problems]; b.fixes = [...res.fixes]; focusAfter = 'build-problems'; save(); render(); return; }
      finishBuild(which, keepGoing(res.slots));
    };
    const doFix = (f: CardFix) => {
      b.slots = applyCardFix(b.slots, f);
      b.active = Math.min(b.active, b.slots.length - 1);
      // Focus goes to what changed (I121): the shortened bout's row, or the size menu.
      focusAfter = f.kind === 'shorten' ? `slot-${f.index}` : 'bout-count';
      b.problems = []; b.fixes = []; save(); render();
    };
    /** Bouts a new size would drop or move to another position: these must be unlocked or cleared first. */
    const movedBy = (n: number) => b.slots.map((s, k) => ({ s, k })).filter(({ s, k }) => s && (s.wrestlers || s.one) && (k >= n || slotTitle(k, n) !== slotTitle(k, size))).map(({ k }) => slotTitle(k, size).toLowerCase());
    const resize = (n: number) => {
      if (movedBy(n).length) return;
      if (n < b.slots.length) b.slots = b.slots.slice(0, n);
      else while (b.slots.length < n) b.slots.push(null);
      b.resized = n !== baseCardOf(d, which).matches.length;
      b.active = Math.min(b.active, n - 1); b.problems = []; b.fixes = []; save(); render();
    };
    // The engine's legal sizes for this card and roster (I121), and the size it has now.
    const sizes = [...new Set([...cardSizes(assist, C), size])].sort((p, q) => p - q);
    const blocked = sizes.filter((n) => n !== size && movedBy(n).length);
    const name = (id: string) => nameOf(id);
    const chosenAt = (k: 0 | 1) => cur.wrestlers?.[k] ?? (k === 0 ? cur.one : undefined);
    const option = (id: string, k: 0 | 1) => {
      const at = reservedBy.get(id);
      const other = chosenAt(k === 0 ? 1 : 0);
      // Bouts stay within a division (D144): someone from the other division is shown, greyed, with the reason.
      const apart = notOpponent(id, other);
      return h('option', { value: id, selected: chosenAt(k) === id, disabled: at !== undefined || id === other || apart !== null }, at !== undefined ? `${name(id)} (in the ${slotTitle(at, size).toLowerCase()})` : apart ? `${name(id)} (${apart})` : name(id));
    };
    const pickSelect = (k: 0 | 1) => h('select', { id: `bout-${k ? 'b' : 'a'}`, 'aria-label': k ? 'Opponent' : 'Wrestler', onchange: (e: Event) => {
      const v = (e.target as HTMLSelectElement).value;
      const first = k ? chosenAt(0) : v, second = k ? v : chosenAt(1);
      if (first && second) pickPair(first, second); else set(first || second ? { one: (first || second)! } : null);
    } }, h('option', { value: '', selected: !chosenAt(k) }, 'Choose…'), [...roster].sort((x, y) => x.name.localeCompare(y.name)).map((r) => option(r.id, k)));
    /** A slot in the running order (D146): the pairing, then what was booked in it, on its own line. */
    const slotLine = (s: BoutPlan) => s.wrestlers
      ? [h('b', { class: 'slot-pair' }, `${name(s.wrestlers[0])} vs ${name(s.wrestlers[1])}`), h('span', { class: 'slot-detail note' }, `${s.plannedWinner ? `${name(s.plannedWinner)} wins` : 'winner open'} · ${s.finish ? FINISH_WORDS[s.finish] : 'finish open'} · ${validMin(s.minutes) ? `${s.minutes} min` : 'no length'}`, s.blowoff ? [' ', h('span', { class: 'badge' }, ic('trophy', 12), 'Blowoff')] : null)]
      : s.one ? [h('b', { class: 'slot-pair' }, name(s.one)), h('span', { class: 'slot-detail note' }, 'opponent open')] : [h('span', { class: 'note' }, 'Open')];
    /** A running-order line is clipped to its row (D147); its full text is the tooltip. */
    const titled = (el: HTMLElement): HTMLElement => { const t = (el.textContent ?? '').replace(/\s+/g, ' ').trim(); if (t) el.title = t; return el; };
    const choosing = !!b.choose && !cur.wrestlers && !cur.one;
    const lastOpen = !b.slots.some((s, k) => k !== b.active && !s?.locked);
    // The bar (D146): Suggest this bout, Booker finishes card, and Lock & next, always in that order and place.
    builderBar = {
      status: h('p', { class: 'tray-line num' },
        cur.wrestlers ? [h('span', { id: 'bout-summary' }, summaryText()), ' · '] : null,
        h('span', { class: `runtime-short ${over ? 'error' : 'note'}`, id: `${which}-time-short`, 'aria-hidden': 'true' }, `${otherMin + minNow()}/${room} min`),
        h('span', { id: `${which}-time`, class: `runtime sr ${over ? 'error' : 'note'}`, 'aria-live': 'polite' }, timeLine()),
        // What's missing is shown by the controls themselves; a reason they don't show (time, the feud call) stays visible.
        h('span', { id: 'lock-why', class: `${why ? 'note' : 'note good'}${why && /^(Choose the (winner|finish|length)|Pick a matchup)/.test(why) ? ' sr' : ''}` }, ` · ${choosing ? `Book the ${slotTitle(b.active, size).toLowerCase()}, or let ${bookerName()} finish the card` : why ?? readyLine()}`),
        // While Lock is blocked, a link straight to what's missing (D133 L2), in the bar's line so it adds no row.
        choosing ? null : h('span', { id: 'goto-next-wrap' }, nextLink(why))),
      actions: [
        h('button', { class: 'ghost', id: 'suggest-bout', title: cur.wrestlers ? 'The booker fills in what you haven\'t chosen' : cur.one ? 'The booker finds an opponent' : 'The booker picks a pairing and its details', onclick: () => { const sg = suggestBout(assist, b.slots, b.active, C); if (sg) { b.listOpen = false; b.choose = false; focusAfter = nextDecision(sg) ?? 'bout-details'; set(sg, false); b.suggested = [...(b.suggested ?? []), b.active]; save(); render(); } } }, ic('wand', 14), 'Suggest this bout'),
        h('span', { class: 'ab-note', id: 'handoff-line' }, handoffLine()),
        h('button', { class: choosing ? 'primary' : '', id: 'complete-card', onclick: complete, 'aria-describedby': 'handoff-line' }, ic('list', 14), 'Booker finishes card'),
        h('button', { class: 'primary', id: 'lock-bout', hidden: choosing, disabled: choosing || why !== null, onclick: lock, 'aria-keyshortcuts': 'Control+Enter Meta+Enter', title: `${lastOpen ? 'Lock & finish card' : 'Lock & next'} (${LOCK_KEY_LONG})` },
          ic('lock', 14), lastOpen ? 'Lock & finish card' : 'Lock & next', h('kbd', { class: 'kbd-hint', 'aria-hidden': 'true' }, LOCK_KEY)),
      ],
    };
    const flash = justLocked?.which === which ? justLocked.k : -1;
    justLocked = null;
    return h('div', { class: 'stack builder', id: `${which}-card` },
      showArt(baseCardOf(d, which).kind, b.slots[0]?.wrestlers ?? null, 'builder'),
      h('div', { class: 'build-grid' },
      // The running order (D146), main event first, beside the bout: each locked slot says what was booked in it.
      h('aside', { class: `running-order${orderOpen ? ' open' : ''}`, id: `${which}-order`, 'aria-label': 'Running order' },
      // On a phone, one line says how far the card has come; the button opens the whole running order in place.
      h('button', { class: `order-toggle${flash >= 0 ? ' just-locked' : ''}`, id: 'order-toggle', 'aria-expanded': String(orderOpen), 'aria-controls': `${which}-order`, onclick: (e: Event) => {
        orderOpen = !orderOpen;
        const btn = e.currentTarget as HTMLElement;
        btn.closest('.running-order')?.classList.toggle('open', orderOpen);
        btn.setAttribute('aria-expanded', String(orderOpen));
        const act = btn.querySelector('.ot-act'); if (act) act.textContent = orderOpen ? 'Hide card' : 'Show card';
      } },
        ic('list', 14), h('span', { class: 'ot-text' }, orderSummary), h('span', { class: 'ot-act', 'aria-hidden': 'true' }, orderOpen ? 'Hide card' : 'Show card')),
      h('div', { class: 'card-head' },
        h('div', {}, baseCardOf(d, which).kind === 'loop' ? h('h3', {}, `Loop card · ${loopDays(game!.world.week + 1)}`) : h('h3', { class: 'bill' }, baseCardOf(d, which).kind === 'tentpole' ? `${classic()} · Saturday` : 'Big show · Saturday'),
          h('p', { class: 'card-note' }, `Running order, main event first · ${lockedCount} of ${size} locked`))),
      // The compact lineup: locked, draft (unlocked but holding wrestlers and time), open, and the one being booked now.
      h('ol', { class: 'slots', 'aria-label': 'The card so far' }, b.slots.map((s, k) => {
        const state = k === b.active ? 'active' : s?.locked ? 'locked' : s && (s.wrestlers || s.one) ? 'draft' : 'open';
        return h('li', { class: `slot-row ${state}${k === flash ? ' just-locked' : ''}`, id: `slot-${k}`, tabindex: -1, 'aria-current': state === 'active' ? 'step' : undefined },
          h('span', { class: 'slot-name' }, state === 'locked' ? ic('lock', 12) : null, slotTitle(k, size), state === 'draft' ? h('span', { class: 'badge warn' }, 'Draft') : null, state === 'active' ? h('span', { class: 'now-tag' }, 'Booking now') : null),
          titled(state === 'active' ? h('span', { class: 'now slot-what' }, s?.wrestlers ? h('b', { class: 'slot-pair' }, `${name(s.wrestlers[0])} vs ${name(s.wrestlers[1])}`) : s?.one ? h('b', { class: 'slot-pair' }, `${name(s.one)} vs …`) : h('span', { class: 'note' }, 'Pick a matchup')) : h('span', { class: 'slot-what' }, s ? slotLine(s) : h('span', { class: 'note' }, 'Open'))),
          state === 'locked' || state === 'draft' ? h('span', { class: 'row', style: 'gap: 4px' },
            h('button', { class: 'ghost', id: `slot-${k}-edit`, 'aria-label': `Change the ${slotTitle(k, size).toLowerCase()}`, onclick: () => { b.slots[k] = { ...s!, locked: false }; b.active = k; focusAfter = 'bout-title'; commitNote(`Reopened the ${slotTitle(k, size).toLowerCase()}: it's unlocked until you lock it again.`, 'cards'); save(); render(); } }, ic('edit', 13), 'Change'),
            state === 'draft' ? h('button', { class: 'ghost', id: `slot-${k}-clear`, 'aria-label': `Clear the ${slotTitle(k, size).toLowerCase()}`, onclick: () => { b.slots[k] = null; if (b.typed?.slot === k) delete b.typed; focusAfter = `slot-${k}`; save(); render(); } }, 'Clear') : null) : h('span', {}));
      })),
  h('div', { class: 'row card-settings' },
        h('div', { class: 'stack', style: 'gap: 2px' },
          h('label', { class: 'note' }, 'Bouts on this card ', h('select', { id: 'bout-count', ...(blocked.length ? { 'aria-describedby': 'bout-count-why' } : {}), onchange: (e: Event) => resize(Number((e.target as HTMLSelectElement).value)) },
            sizes.map((n) => h('option', { value: n, selected: n === size, disabled: blocked.includes(n) }, n)))),
          blocked.length ? h('p', { class: 'note', id: 'bout-count-why' }, `${blocked.join(', ')} bout${blocked.length === 1 ? '' : 's'} would drop or move the ${[...new Set(blocked.flatMap(movedBy))].join(', ')}: clear or change ${[...new Set(blocked.flatMap(movedBy))].length === 1 ? 'it' : 'them'} first.`) : null),
        confirmDiscard === which
          ? h('span', { class: 'row discard-confirm', id: 'discard-confirm', role: 'group', 'aria-label': 'Discard this build?' },
            h('span', { class: 'note' }, `Discard ${((n) => (n ? `${n} locked bout${n === 1 ? '' : 's'} and ` : ''))(b.slots.filter((x) => x?.locked).length)}your build for the booker's card?`),
            h('button', { class: 'ghost', id: 'discard-yes', onclick: () => { confirmDiscard = null; delete builds[which]; clearBadMinutes(which); save(); render(); } }, 'Discard'),
            h('button', { id: 'discard-no', onclick: () => { confirmDiscard = null; focusAfter = 'use-proposal'; render(); } }, 'Keep building'))
          : h('button', { class: 'link', id: 'use-proposal', onclick: () => { if (touched(b)) { confirmDiscard = which; focusAfter = 'discard-no'; render(); return; } delete builds[which]; clearBadMinutes(which); save(); render(); } }, 'Use the booker\'s proposal instead'))),
      // The active bout.
      h('section', { class: 'bout-editor', 'aria-labelledby': 'bout-title' },
        h('h3', { id: 'bout-title', tabindex: -1 }, `${slotTitle(b.active, size)}`),
        b.choose && !cur.wrestlers && !cur.one ? h('div', { class: 'next-step', id: 'next-step' },
          lockedCount ? [h('p', { id: 'handoff-body' }, h('b', {}, handoffLine())), h('p', { class: 'note' }, `Press Booker finishes card in the bar below, or book the ${slotTitle(b.active, size).toLowerCase()} yourself.`)]
            : h('p', {}, `The ${slotTitle(b.active, size).toLowerCase()} is next. Book it yourself, or let the booker finish the card from the bar below.`),
          h('div', { class: 'row' },
            h('button', { id: 'book-next', onclick: () => { b.choose = false; focusAfter = 'bout-title'; render(); } }, ic('edit', 14), `Book the ${slotTitle(b.active, size).toLowerCase()}`))) : null,
        (b.choose && !cur.wrestlers && !cur.one) || (b.pick === 'feuds' && b.listOpen === false && cur.wrestlers) ? null : h('div', { class: 'modes' },
          h('button', { id: 'pick-feuds', 'aria-pressed': String(b.pick === 'feuds'), onclick: () => { b.pick = 'feuds'; save(); render(); } }, 'Matchups'),
          h('button', { id: 'pick-wrestlers', 'aria-pressed': String(b.pick === 'wrestlers'), onclick: () => { b.pick = 'wrestlers'; save(); render(); } }, 'Pick wrestlers')),
        b.choose && !cur.wrestlers && !cur.one ? null : b.pick === 'feuds' && b.listOpen === false && cur.wrestlers
          ? null
          : b.pick === 'feuds' && !cur.wrestlers && b.listOpen !== true
          ? quickPicks()
          : b.pick === 'feuds'
          ? matchupsTable()
          : h('div', { class: 'fields' }, h('label', { class: 'field' }, h('span', { class: 'label' }, 'Wrestler'), pickSelect(0)), h('label', { class: 'field' }, h('span', { class: 'label' }, 'Opponent'), pickSelect(1)),
            mixedGame() && (chosenAt(0) ?? chosenAt(1)) ? h('p', { class: 'note', id: 'bout-division' }, `Bouts stay within a division: ${name((chosenAt(0) ?? chosenAt(1))!)} can face only the ${DIVISION_WORDS[divOfId((chosenAt(0) ?? chosenAt(1))!)]}.`) : null),
        cur.wrestlers && cur.wrestlers[0] && cur.wrestlers[1] ? h('div', { class: 'stack', style: 'gap: 8px', id: 'bout-details', tabindex: -1, 'aria-label': 'The bout' },
          // The bout's one header (the desk review): who's wrestling, and the feud between them on one line.
          h('header', { class: 'bout-head' },
            h('div', { class: 'versus face-off' }, h('span', { class: 'fo-side' }, face(cur.wrestlers[0], 60), who(cur.wrestlers[0])), h('em', {}, 'vs'), h('span', { class: 'fo-side' }, who(cur.wrestlers[1]), face(cur.wrestlers[1], 60))),
            h('p', { class: 'bout-feud num', id: 'bout-feud' }, program
              ? [`Feud ${program.grade} · week ${program.weeks} · `, h('span', { class: `fresh ${freshness(program.weeks, C)}` }, FRESHNESS_WORDS[freshness(program.weeks, C)]), program.canBlowoff ? ' · eligible for a payoff tonight' : '']
              : 'A new pairing',
              b.pick === 'feuds' && b.listOpen === false ? h('button', { class: 'link', id: 'change-feud', onclick: () => { b.listOpen = true; focusAfter = 'matchups-search'; render(); } }, 'Change matchup') : null)),
          ideasBlock(),
          ...boutSteps(h('input', { type: 'number', id: 'bout-minutes', min: 1, max: 60, step: 1, inputmode: 'numeric', value: cur.minutes !== undefined && Number.isFinite(cur.minutes) ? cur.minutes : (cur.minutes !== undefined && b.typed?.slot === b.active ? b.typed.text : ''), 'aria-invalid': String(why === 'Book it in whole minutes, 1 to 60.'), 'aria-describedby': 'bout-minutes-error lock-why',
              oninput: (e: Event) => {
                const el = e.target as HTMLInputElement, raw = el.value.trim();
                // The browser reports text it can't read as a number ("1e") as an empty value with badInput (I121).
                const unreadable = el.validity.badInput;
                b.typed = { slot: b.active, text: raw };
                const base = b.slots[b.active] ?? cur;
                // A truly empty field hands the length back to the booker; anything typed is the owner's (and checked).
                b.slots[b.active] = raw === '' && !unreadable ? { ...base, minutes: undefined, minutesBy: undefined } : { ...base, minutes: /^\d+$/.test(raw) ? Number(raw) : Number.NaN, minutesBy: 'owner' };
                document.querySelectorAll<HTMLButtonElement>('#step-minutes .step-opt').forEach((x) => { const on = x.id === `minutes-${b.slots[b.active]?.minutes}`; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
                save(); refreshBout();
              } })),
          h('p', { class: 'err error', id: 'bout-minutes-error', hidden: why !== 'Book it in whole minutes, 1 to 60.' }, 'Whole minutes, 1 to 60.'),
          cur.wrestlers ? h('button', { class: 'link', id: 'minutes-booker', hidden: cur.minutesBy !== 'owner', onclick: () => {
            const mine = { ...live(), minutes: undefined, minutesBy: undefined }, with_ = [...b.slots];
            with_[b.active] = mine;
            delete b.typed;
            focusAfter = 'bout-minutes';
            set(suggestBout(assist, with_, b.active, C) ?? mine);
          } }, 'Use the booker\'s length') : null,
          program?.canBlowoff ? ((adv) => h('fieldset', { class: 'feud-call', id: 'feud-call' }, h('legend', {}, 'This feud'),
            flag(BLOWOFF_KEY) ? null : h('p', { class: 'note glossary', id: 'blowoff-explain' }, h('b', {}, 'Blowoff: '), 'the match that ends a feud. The heat the two have built pays off in the crowd and the rating, and the feud is over. Continue it, and the heat keeps building toward a bigger night. ',
              h('button', { class: 'link', id: 'blowoff-got-it', onclick: () => { setFlag(BLOWOFF_KEY); render(); } }, 'Got it')),
            h('label', {}, h('input', { type: 'radio', name: 'feud-call', id: 'feud-continue', checked: cur.blowoffBy === 'owner' && cur.blowoff !== true, onchange: () => set({ ...live(), blowoff: false, blowoffBy: 'owner' }) }), ' Continue the feud',
              adv && !adv.end ? h('span', { class: 'badge' }, `Booker's advice: ${adv.why}`) : null,
              h('span', { class: 'note call-cost', id: 'feud-cost-continue' }, feudCost()?.cont ?? '')),
            h('label', {}, h('input', { type: 'radio', name: 'feud-call', id: 'feud-end', checked: cur.blowoffBy === 'owner' && cur.blowoff === true, onchange: () => set({ ...live(), blowoff: true, blowoffBy: 'owner' }) }), ' End it tonight',
              adv && adv.end ? h('span', { class: 'badge' }, `Booker's advice: ${adv.why}`) : null,
              h('span', { class: 'note call-cost', id: 'feud-cost-end' }, feudCost()?.end ?? ''))))(callAdvice()) : null,
          h('div', { class: 'forecast', id: 'bout-forecast', 'aria-live': 'polite' }, forecastNodes())) : null,
        b.problems.length ? h('div', { class: 'msg bad', id: 'build-problems', tabindex: -1, role: 'alert' }, b.problems.map((p) => h('p', {}, p)),
          b.fixes.length ? h('div', { class: 'row', style: 'margin-top: 6px' }, b.fixes.map((f, k) => h('button', { id: `fix-${k}`, onclick: () => doFix(f) },
            f.kind === 'shorten' ? `Shorten the ${slotTitle(f.index, size).toLowerCase()} to ${f.to} min` : `Book ${f.size} bouts instead`))) : null) : null)),
  );
  };
  const building = () => (['loop', 'big'] as const).filter((x) => touched(builds[x]) && (x === 'loop' || latest().big));
  /** One approval rule (Codex, I126): no card over its time or with a flagged length, and no card still being built. Used at render, after inline edits, and again inside both handlers. */
  const approvalBlocked = () => anyOver() || building().length > 0;
  const approve = (run: boolean) => () => { if (approvalBlocked()) return; approvingCards = true; try { (run ? answerAndRun : answer)((a) => ({ ...a, cards: latest() })); } finally { approvingCards = false; } };
  const tabs = latest().big ? h('div', { class: 'tabs card-tabs' }, (['loop', 'big'] as const).map((which) => {
    const cd = cardOf(which), over = timeOf(cd).over;
    return h('button', { id: `card-tab-${which}`, class: 'tab', 'aria-pressed': String(active === which), 'aria-controls': `${which}-card`, onclick: () => { cardTab = which; render(); } },
      `${cardName(which)} `, builds[which] ? h('span', { id: `${which}-tab-time`, class: 'num' }, 'building') : h('span', { id: `${which}-tab-time`, class: `num${over ? ' bad' : ''}` }, `${cardMinutes(cd, C)}/${showMinutes(cd.kind, C)}`));
  })) : null;
  /**
   * The feuds this week's cards will end (D131 J1): the booker's, which the owner can keep going from here, and his own.
   * While a card is being built it's the hand-off plan (what he'd finish it with), otherwise the cards as they stand.
   */
  const plannedEnds = (): HTMLElement | null => {
    const anyBuild = building().length > 0;
    const plan = anyBuild ? planHandoff(d, handoffBase(d)) : null;
    const cards = plan ? (plan.ok ? plan.cards : null) : latest();
    if (!cards) return null;
    const ends: Array<{ key: string; a: string; b: string; where: string; mine: boolean }> = [];
    for (const which of ['big', 'loop'] as const) {
      const cd = which === 'loop' ? cards.loop : cards.big;
      cd?.matches.forEach((mm, i) => {
        if (!mm.blowoff) return;
        const k = cd.matches.length - 1 - i, slot = builds[which]?.slots[k];
        ends.push({ key: pairKeyOf(mm.wrestlers[0], mm.wrestlers[1]), a: mm.wrestlers[0], b: mm.wrestlers[1], where: `${cardName(which)} ${slotTitle(k, cd.matches.length).toLowerCase()}`, mine: slot?.blowoffBy === 'owner' });
      });
    }
    const theirs = ends.filter((x) => !x.mine), yours = ends.filter((x) => x.mine);
    const keepIt = (x: (typeof ends)[number]) => () => {
      if (anyBuild) { builds.keep = [...new Set([...(builds.keep ?? []), x.key])]; save(); render(); return; }
      const all = latest();
      const off = (cd: Card | undefined) => cd && { ...cd, matches: cd.matches.map((mm) => (pairKeyOf(mm.wrestlers[0], mm.wrestlers[1]) === x.key ? { ...mm, blowoff: false } : mm)) };
      setDraft('cards', { ...all, loop: off(all.loop)!, ...(all.big ? { big: off(all.big)! } : {}) });
    };
    const kept = (builds.keep ?? []).filter((k) => !ends.some((x) => x.key === k));
    // Payoff news gets a line when a feud is ending or kept going; a week that ends none says nothing (D183).
    if (!ends.length && !kept.length) return null;
    return h('div', { class: 'planned-ends', id: 'planned-ends' },
      theirs.length ? [h('p', {}, h('b', {}, `The booker plans to end ${theirs.length === 1 ? 'a feud' : `${theirs.length} feuds`} this week: `)),
        h('ul', { class: 'plain' }, theirs.map((x) => h('li', {}, `${nameOf(x.a)} vs ${nameOf(x.b)} `, h('span', { class: 'note' }, `(${x.where}) `),
          h('button', { class: 'link', id: `keep-${x.a}-${x.b}`, onclick: keepIt(x) }, 'Keep it going'))))]
        : null,
      yours.length ? h('p', { class: 'note' }, `You end: ${yours.map((x) => `${nameOf(x.a)} vs ${nameOf(x.b)}`).join(', ')}.`) : null,
      kept.length ? h('p', { class: 'note' }, `Kept going at your word: ${kept.map((k) => k.split('|').map((id) => nameOf(id)).join(' vs ')).join(', ')}.`) : null);
  };
  /** The week's two choices (D131 J1): run the booker's card, or book the main event; the primary depends on the night. */
  /** The week's art and the feuds the booker plans to end (D131 J1); its two choices are the bar's (D146). */
  /**
   * The booker's call (D158, the style plan's step 3): his one line for each card his style changed, with what it did to
   * the draw against his usual card by level (Easy the office's figure, Normal a word, Hard his line alone).
   */
  const styleCall = (): HTMLElement | null => {
    const notes = d.notes;
    if (!notes) return null;
    const which = (['big', 'loop'] as const).filter((x) => notes[x] && (x === 'loop' || d.proposal.big));
    if (!which.length) return null;
    return h('div', { class: 'style-call', id: 'style-call' },
      h('p', { class: 'label' }, `Why ${bookerName()} proposed this${runStyle() ? ` · ${styleLabel(runStyle()!)}` : ''}`),
      which.map((x) => {
        const usual = x === 'loop' ? d.usual?.loop : d.usual?.big;
        const k = usual ? drawFactor(d.view, baseCardOf(d, x), usual, C) : null;
        return h('p', { id: `${x}-style-call` }, which.length > 1 ? h('b', {}, `${cardName(x)}: `) : null, notes[x]!, k === null ? '' : styleDrawText(k, level()));
      }));
  };
  /**
   * The crowds (D158, the style plan's step 4): a line for each town whose crowd has a taste and gets a screwy finish from
   * the cards as they stand, by level (Easy the cost against an ordinary town, Normal a letter band once read, Hard the
   * booker's words). Only under the style rules.
   */
  const crowdCall = (): HTMLElement | null => {
    const g = game!;
    if (!g.world.style) return null;
    const cards = latest(), dc = g.world.promotion?.staff.announcer.grades.damageControl ?? 50, lv = level();
    // One note from the booker (D183: judgment in his voice), a town a phrase; the figures behind it, on demand.
    const says = new Map<string, string>(), figs = new Map<string, HTMLElement>();
    for (const n of weekNights(d.view.calendar)) {
      const t = g.world.towns[n.townIndex], card = n.card === 'loop' ? cards.loop : cards.big;
      if (!t || !card || t.smart === undefined || says.has(t.id)) continue;
      const finishes = card.matches.map((m) => m.finish).filter((f) => f !== 'clean'), nights = townNights(t.id).length;
      const say = crowdHeard(lv, nights) ? crowdSay(t.name, t.smart, finishes) : null;
      if (!say) continue;
      says.set(t.id, say);
      const line = crowdLine({ town: t.name, smart: t.smart, card: cardName(n.card === 'loop' ? 'loop' : 'big'), finishes, cost: -townFinishCost(finishes, dc, t.smart, C), plain: -townFinishCost(finishes, dc, undefined, C) }, lv, nights);
      if (line) figs.set(t.id, h('p', { id: `crowd-${t.id}` }, line));
    }
    if (!says.size) return null;
    return h('div', { class: 'style-call crowd-call', id: 'crowd-call' },
      h('p', { id: 'booker-crowds' }, h('b', {}, `${Cap(bookerName())}: `), `"${[...says.values()].join(' ')}"`),
      figs.size ? detailsBox('crowd-details', 'Crowd forecast', [...figs.values(),
        lv === 'easy' ? h('p', { class: 'note' }, 'Effects on each town\'s demand, before the card\'s draw, the town\'s popularity and a sellout: not changes to the final attendance.') : null]) : null);
  };
  /**
   * One card's crowds (D191): the booker's note on the towns its nights play, for the bout it's about (the highest DQ when
   * he names one, else the highest screwy finish), and the figures behind it for the card's Forecast details.
   */
  const cardCrowds = (which: 'loop' | 'big'): { say: string; at: string | null; figs: HTMLElement[] } | null => {
    const g = game!;
    if (!g.world.style) return null;
    const card = cardOf(which), dc = g.world.promotion?.staff.announcer.grades.damageControl ?? 50, lv = level();
    const says = new Map<string, string>(), figs: HTMLElement[] = [];
    for (const n of weekNights(d.view.calendar)) {
      const t = g.world.towns[n.townIndex];
      if ((n.card === 'loop') !== (which === 'loop') || !t || t.smart === undefined || says.has(t.id)) continue;
      const finishes = card.matches.map((m) => m.finish).filter((f) => f !== 'clean'), nights = townNights(t.id).length;
      const say = crowdHeard(lv, nights) ? crowdSay(t.name, t.smart, finishes) : null;
      if (!say) continue;
      says.set(t.id, say);
      const line = crowdLine({ town: t.name, smart: t.smart, card: cardName(which), finishes, cost: -townFinishCost(finishes, dc, t.smart, C), plain: -townFinishCost(finishes, dc, undefined, C) }, lv, nights);
      if (line) figs.push(h('p', { id: `crowd-${t.id}` }, line));
    }
    if (!says.size) return null;
    const say = [...says.values()].join(' ');
    const top = [...card.matches].reverse();
    const at = (/DQ/.test(say) ? top.find((m) => m.finish === 'dq') : undefined) ?? top.find((m) => m.finish !== 'clean');
    return { say, at: at?.id ?? null, figs };
  };
  const weekChoice = (): HTMLElement | null => {
    if (builds.loop || builds.big) return null;
    const big = latest().big;
    // The bar's two buttons say the week's two ways (D166 polish 2); the first-week guide explains the hand-off (D183).
    // The booker's reasons and the crowds' figures sit in the card's Forecast details, his note on a town by the bout it's about (D191).
    const art = big ? showArt(big.kind, big.matches.at(-1)!.wrestlers, 'week') : null, ends = plannedEnds();
    return art || ends ? h('section', { class: 'week-choice', id: 'week-choice', 'aria-label': 'This week\'s cards' }, art, ends) : null;
  };
  // The card on screen, built first: a card being built sets the builder's bar.
  const shown = builds[active] ? builderView(active) : cardEditor(active);
  const unchanged = JSON.stringify(latest()) === JSON.stringify(d.proposal) && !badMinutes.size;
  const anyBuild = building().length > 0;
  const resetCards = () => h('button', { class: 'ghost', id: 'reset-cards', disabled: unchanged, onclick: () => { game!.draft = null; badMinutes.clear(); cardsNotice = ''; commitNote('Back to the booker\'s cards.', 'cards'); save(); render(); } }, `Restore ${bookerName()}'s card${latest().big ? 's' : ''}`);
  const approveRun = (primary: boolean, hide: boolean) => h('button', { class: primary ? 'primary' : '', id: 'approve-run', disabled: approvalBlocked(), hidden: hide, onclick: approve(true) }, ic('play', 15), 'Run week');
  /** The bar's secondary actions in one menu (D191): review the changes, or put his cards back. */
  const moreMenu = (review: HTMLElement) => h('details', { class: 'bar-more', id: 'cards-more' }, h('summary', {}, 'More…'), h('div', { class: 'bm-panel' }, review, resetCards()));
  if (builderBar) {
    const bb = builderBar as Pick<BarSpec, 'status' | 'actions'>;
    deskBar = { where: 'cards', status: cardsNotice ? [h('p', { class: 'ab-next', id: 'cards-notice' }, cardsNotice), bb.status] : bb.status, actions: [...bb.actions, approveRun(false, true)] };
  } else if (anyBuild) {
    deskBar = { where: 'cards', status: h('p', { class: 'ab-next', id: 'card-status' }, `Finish building the ${building().map((x) => cardName(x).toLowerCase()).join(' and ')} card, or let the booker complete it, to approve.`), actions: [
      moreMenu(h('button', { id: 'approve-cards', disabled: true, onclick: approve(false) }, 'Review changes')), approveRun(true, false)] };
  } else {
    // The week's choices (D131 J1, D146): run the cards, or book the main event; on a big night booking it is the primary.
    const big = latest().big, bigNight = !!big;
    const focusCard: 'loop' | 'big' = bigNight ? 'big' : 'loop';
    const bookLabel = bigNight ? (big!.kind === 'tentpole' ? `Book ${classicShort().replace(/^the /, 'the ')}'s main event` : 'Book Saturday\'s main event') : 'Book the main event';
    const rule = weekBarRule(unchanged, bigNight);
    deskBar = { where: 'cards', status: [cardStatus(), cardsNotice ? h('p', { class: 'ab-next', id: 'cards-notice' }, cardsNotice) : null], actions: [
      moreMenu(h('button', { id: 'approve-cards', disabled: approvalBlocked(), onclick: approve(false) }, 'Review changes')),
      // A big night's main event is the week's own decision, so it stays in the bar; a loop week's is on its row (D191).
      bigNight ? h('button', { class: rule.book, id: 'book-main', onclick: () => startBuild(focusCard) }, ic('edit', 14), bookLabel) : null,
      rule.runBooker !== null ? runBookerButton(bigNight, rule.runBooker) : null,
      approveRun(true, rule.approve === null)] };
  }
  return h('div', { class: 'stack' },
    weekChoice(),
    premiseDeskBox(d),
    ((r) => r ? h('div', { class: `msg ${r.agreed ? 'ok' : 'warn'}`, id: 'manager-reply' }, r.text) : null)(managerReply()),
    builds.loop || builds.big ? h('p', { class: 'note' }, 'Build from the main event down, or let the booker finish the card.') : null,
    // His proposal breaks a rule (I245): the week stays open, so the owner builds or changes the cards.
    d.fault ? h('div', { class: 'msg bad', id: 'cards-fault', role: 'alert' }, `${Cap(bookerName())} couldn't book cards the rules allow this week, so his proposal can't run as it stands. Change the cards until they can: build the card yourself, or add a bout.`, h('span', { class: 'note num' }, ` (${d.fault})`)) : null,
    tabs,
    cardsAlert ? h('div', { class: 'msg bad', id: 'cards-alert', tabindex: -1, role: 'alert' }, cardsAlert) : null,
    // The crowds stay in view while the owner builds (I245): the finishes he picks are what they react to.
    builds.loop || builds.big ? crowdCall() : null,
    shown,
    builds.loop || builds.big ? plannedEnds() : null);
}

/** A wrestler's name that opens his file (D119 item 11). */
function who(id: string): HTMLElement {
  return h('button', { class: 'name', 'data-wrestler': id, onclick: (e: Event) => {
    // Closing the file goes back to this same name (its place among the names for him on the page).
    const at = [...document.querySelectorAll(`button.name[data-wrestler="${id}"]`)].indexOf(e.currentTarget as Element);
    dialogFor = { kind: 'wrestler', id, ...(at >= 0 ? { at } : {}) }; render();
  } }, nameOf(id));
}
/** A billed name from a report, opening his file when the office knows who it is. */
function whoByName(name: string): Child {
  const id = idByName(name);
  return id ? who(id) : name;
}
function idByName(name: string): string | null {
  for (const [id, n] of viewNames) if (n === name) return id;
  for (const x of Object.values(game!.world.wrestlers)) if ((x.ringName ?? x.name) === name) return x.id;
  return null;
}

/** A critic's score as the programs printed it: 2¼★, ½★. */
const quarterStars = (x: number): string => { const q = Math.round(x * 4), w = Math.floor(q / 4), f = q % 4; return `${w || !f ? w : ''}${['', '¼', '½', '¾'][f]}`; };
const ledgerStars = (xs: Array<number | null>): string => {
  const v = xs.filter((x): x is number => x !== null);
  if (!v.length) return 'unrated';
  const lo = Math.min(...v), hi = Math.max(...v);
  return `${quarterStars(lo)}${hi > lo ? `–${quarterStars(hi)}` : ''}★ critic`;
};
const counted = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const LETTER_RANK = (l: string) => 'FEDCBA'.indexOf(l[0]!) * 3 + (l[1] === '+' ? 1 : l[1] === '-' || l[1] === '−' ? -1 : 0);

/** One row of a wrestler's results ledger: a week's loop bouts with one opponent, or one bout on a big night. */
interface LedgerRow { key: string; week: number; kind: string; opp: string; bouts: Array<{ day: string; town: string; result: 'won' | 'lost' | 'none'; finish: string; minutes: number; critic: number | null; blowoff: boolean; title: boolean }> }
/**
 * The results ledger on a wrestler's file (newest first): a week's loop nights against the same opponent fold into one
 * row; a big night's bout keeps its own. Each night's show type is read from that night, not the week's label.
 */
function ledgerOf(id: string): LedgerRow[] {
  const g = game!, name = nameOf(id), rows: LedgerRow[] = [], byKey = new Map<string, LedgerRow>();
  for (const rep of g.reports.slice().reverse()) {
    for (const n of rep.nights.slice().reverse()) {
      for (const m of n.matches) {
        const k = m.ids ? m.ids.indexOf(id) : m.a === name ? 0 : m.b === name ? 1 : -1;
        if (k < 0) continue;
        const me = k === 0 ? m.a : m.b, opp = k === 0 ? m.b : m.a;
        const title = n.kind !== 'loop' && !!rep.title?.some((t) => t.includes(me) && t.includes(opp) && t.includes(n.town));
        const bout = { day: n.day, town: n.town, result: m.winner === null ? 'none' as const : m.winner === me ? 'won' as const : 'lost' as const, finish: m.finish, minutes: m.minutes, critic: m.critic, blowoff: m.blowoff, title };
        const key = n.kind === 'loop' ? `${rep.week}|loop|${opp}` : `${rep.week}|${n.day}|${opp}`;
        const row = byKey.get(key);
        if (row) row.bouts.push(bout);
        else { const r: LedgerRow = { key, week: rep.week, kind: n.kind, opp, bouts: [bout] }; byKey.set(key, r); rows.push(r); }
      }
    }
  }
  for (const r of rows) r.bouts.reverse();
  return rows;
}
const showWord = (kind: string) => (kind === 'loop' ? 'Loop' : kind === 'tentpole' ? classic() : 'Big show');
function ledgerRow(r: LedgerRow, k: number): HTMLElement {
  const g = game!, cal = calendarWeek(r.week), nowYear = calendarWeek(Math.max(1, g.world.week)).year;
  const b = r.bouts, one = b.length === 1 ? b[0]! : null;
  const when = one ? `${nightLabel(r.week, one.day as Weekday)}${cal.year !== nowYear ? `, ${yearName(cal.year)}` : ''}` : `Week ${cal.weekOfYear}${cal.year !== nowYear ? `, ${yearName(cal.year)}` : ''}`;
  const won = b.filter((x) => x.result === 'won').length, lost = b.filter((x) => x.result === 'lost').length, none = b.length - won - lost;
  const record = one ? (one.result === 'won' ? 'Won' : one.result === 'lost' ? 'Lost' : 'No result')
    : [won ? counted(won, 'win', 'wins') : '', lost ? counted(lost, 'loss', 'losses') : '', none ? counted(none, 'no result', 'no results') : ''].filter(Boolean).join(', ');
  const fins = [...new Set(b.map((x) => x.finish))];
  const finish = one ? FINISH_WORDS[one.finish] ?? one.finish : fins.length === 1 ? `all ${FINISH_WORDS[fins[0]!] ?? fins[0]}` : fins.map((f) => `${b.filter((x) => x.finish === f).length} ${FINISH_WORDS[f] ?? f}`).join(', ');
  const where = one ? `${showWord(r.kind)} · ${one.town}` : `${showWord(r.kind)} · ${b.length} nights, ${weekSpan(r.week).replace(/, \d{4}$/, '')}`;
  const marks = [b.some((x) => x.title) ? h('span', { class: 'tf-mark' }, 'Title') : null, b.some((x) => x.blowoff) ? h('span', { class: 'tf-mark' }, 'Blowoff') : null].filter(Boolean);
  const line = [
    h('span', { class: 'tf-when' }, when, h('small', {}, where)),
    h('span', { class: 'tf-opp' }, 'vs. ', whoByName(r.opp), ...marks),
    h('span', { class: 'tf-rec' }, record, h('small', {}, `${finish}${one ? ` · ${one.minutes} min` : ''}`)),
    h('span', { class: 'tf-stars num' }, ledgerStars(b.map((x) => x.critic))),
  ];
  const cls = `tf-row${r.kind !== 'loop' ? ' big' : ''}`;
  if (one) return h('li', { class: cls, id: `card-res-${k}` }, h('div', { class: 'tf-line' }, line));
  return h('li', { class: cls, id: `card-res-${k}` }, h('details', {}, h('summary', { class: 'tf-line' }, line),
    h('ol', { class: 'tf-nights' }, b.map((x) => h('li', {}, h('span', {}, `${nightLabel(r.week, x.day as Weekday)}, ${x.town}`),
      h('span', {}, `${x.result === 'won' ? 'won' : x.result === 'lost' ? 'lost' : 'no result'} · ${FINISH_WORDS[x.finish] ?? x.finish} · ${x.minutes} min`),
      h('span', { class: 'num' }, x.critic === null ? 'unrated' : `${quarterStars(x.critic)}★`))))));
}

/**
 * One wrestler's talent file (D161, D164 step 4; I201): a printed sheet in the promotion's folder. The billing first,
 * as the poster has it (portrait, ring name, style, billed from, height, weight), then the office's record, its scouting
 * estimates, his program, a passage from the program and his results. What the office knows, never the truth.
 */
/** The office's words for why it reads a wrestler's TV Presence as it does (D178 slice 2). */
function presenceWhy(read: PresenceRead, he: ReturnType<typeof pro>): string {
  return { mask: 'the mask reads on a small screen', look: `${he.his} look carries on camera`, camera: `the camera likes ${he.him}`, flat: `a talker the camera flattens`, plain: 'nothing that stands out on a small screen' }[read.reason];
}
/** His Presence as the office reads it: a letter range until he's been on the air three times, then his letter (D178 slice 2). */
function presenceLine(read: PresenceRead, he: ReturnType<typeof pro>): { grade: string; note: string } {
  const lo = grade(read.low), hi = grade(read.high), left = 3 - read.appearances;
  const on = read.exact ? `seen on the air ${counted(read.appearances, 'time', 'times')}` : read.appearances ? `a closer read after ${counted(left, 'more appearance', 'more appearances')}` : 'a guess until the camera has seen it';
  return { grade: lo === hi ? lo : `${lo}–${hi}`, note: `TV Presence ${lo === hi ? lo : `${lo} to ${hi}`} · ${presenceWhy(read, he)} · ${on}` };
}

/**
 * Channel 6's letter under the Presence rules (D178 slice 2b): the two men the scenario authored, named. The proven
 * draw and the one nobody books on top, and where to look: the Talent File's read, the desk, the Books.
 */
function presenceIntro(): HTMLElement | null {
  const g = game!, { draw, breakout } = g.scenario;
  if (!g.world.presence || !draw || !breakout || !g.world.wrestlers[draw] || !g.world.wrestlers[breakout]) return null;
  const d = pro(draw), b = pro(breakout);
  return h('p', { id: 'intro-presence' }, `${nameOf(draw)} is your draw: Star Power ${spOf(draw)}, the best on the roster, and the halls know what ${d.he} brings. Whether the camera does is another matter. ${nameOf(breakout)}, Star Power ${spOf(breakout)}, is the one nobody books on top; on a small screen ${b.he} might be someone else. The Talent File gives the office's read of each one's TV Presence, the broadcast desk puts them on, and the Books show who each town comes to know and who draws where.`);
}

function wrestlerFile(id: string): HTMLElement {
  const g = game!, name = nameOf(id), pf = profileOf(id), he = pro(id);
  const r = deskRoster()?.entries.find((x) => x.id === id) ?? lastOwnerView?.roster.find((x) => x.id === id) ?? lastOwnerView?.pool.find((x) => x.id === id);
  const feud = g.world.relationships.find((x) => x.program && (x.a === id || x.b === id));
  const ledger = ledgerOf(id), SHOWN = 4;
  const field = (label: string, value: Child, fid?: string) => h('div', { class: 'tf-field' }, h('dt', {}, label), h('dd', fid ? { id: fid } : {}, value));
  const sec = (sid: string, title: string, ...body: Child[]) => h('section', { class: 'tf-sec', id: sid, 'aria-labelledby': `${sid}-h` }, h('h4', { class: 'tf-h', id: `${sid}-h` }, title), ...body);
  const att = attractionOf(id);
  const pot = potentialFor(id), potT = pot ? potentialText(pot, level(), divOfId(id)) : null;
  // TV Presence (D178 slice 2): the office's read, only under the Presence rules and only for his own wrestlers.
  const presR = r && g.world.presence ? presenceRead(g.world, id) : null, presT = presR ? presenceLine(presR, he) : null;
  // Who draws where (D178 slice 2b): the towns where he's the roster's best main event this week.
  const drawsIn = presT && g.world.promotion?.roster.includes(id) ? drawsBestIn(drawsNow(), id).map((t) => g.world.towns.find((x) => x.id === t)?.name ?? t) : [];
  const drawsT = drawsIn.length ? `The best main event on the roster in ${listNames(drawsIn)} this week.` : null;
  const grades = r ? [['Ring', grade(r.est.physicality)], ['Talk', grade(r.est.storytelling)], ['Look', grade(r.est.persona)]] as Array<[string, string]> : [];
  const top = grades.length ? Math.max(...grades.map(([, v]) => LETTER_RANK(v))) : -1;
  const best = grades.filter(([, v]) => LETTER_RANK(v) === top).length === 1 ? grades.find(([, v]) => LETTER_RANK(v) === top)![0] : null;
  const scout = (label: string, value: string, sid: string, isBest = false) => h('div', { class: `tf-grade${isBest ? ' best' : ''}`, id: sid }, h('span', { class: 'tf-k' }, label), h('b', { class: 'tf-v' }, value), isBest ? h('span', { class: 'tf-best' }, 'his best') : null);
  return h('div', { class: 'tf-sheet' },
    h('header', { class: 'tf-id' },
      h('figure', { class: 'tf-photo' }, face(id, 128)),
      h('div', { class: 'tf-billing' },
        h('h3', { id: 'dialog-title', class: 'tf-name', tabindex: -1 }, name),
        pf ? h('p', { class: 'tf-style', id: 'card-style' }, styleLine(pf), pf.role ? h('span', { class: 'tf-role', id: 'card-role' }, pf.role) : null) : null,
        pf ? h('dl', { class: 'tf-fields', id: 'card-billing' },
          field('Billed from', pf.billedFrom, 'card-from'), field('Height', heightText(pf.heightIn), 'card-height'), field('Weight', `${pf.weightLb} lb`, 'card-weight')) : null,
        att ? h('p', { class: 'tf-att', id: 'card-attraction' }, `${Cap(att.hook)} · ${g.world.wrestlers[id]!.status === 'departed' ? `${he.his} tour is over (weeks ${att.from}–${att.to})` : attractionDates(att, Math.max(g.world.week + 1, att.from))}`) : null)),
    r ? sec('card-file', 'Office record', h('dl', { class: 'tf-fields tf-record' },
      field('Legal name', r.legalName ?? name, 'card-legal'), field('Age', r.age !== undefined ? String(r.age) : '—', 'card-age'),
      field('Alignment', r.alignment ? Cap(r.alignment) : 'Unsigned', 'card-alignment'), field('Record', r.record ? Cap(r.record === 'doubts' ? 'mixed' : r.record) : '—', 'card-record'),
      r.status !== 'active' ? field('Status', Cap(r.status), 'card-status') : null))
      : sec('card-file', 'Office record', h('p', { class: 'tf-note' }, `${he.He} isn't on your books.`)),
    r ? sec('card-scouting', 'Scouting estimates',
      h('div', { class: 'tf-scout' },
        grades.map(([k, v]) => scout(k, v, `card-${k.toLowerCase()}`, best === k)),
        scout('Star Power', String(Math.round(r.starPower)), 'card-sp'),
        potT ? scout('Potential', potT.grade, 'card-potential') : null,
        presT ? scout('Presence', presT.grade, 'card-presence') : null),
      presT ? h('p', { class: 'tf-note', id: 'file-presence' }, presT.note) : null,
      drawsT ? h('p', { class: 'tf-note', id: 'file-draws' }, drawsT) : null,
      potT ? h('p', { class: 'tf-note', id: 'file-potential' }, `Potential ${potT.grade} · ${/^\d/.test(potT.progress) ? `progress ${potT.progress}` : potT.progress} · ${pot!.pace}`) : null,
      h('p', { class: 'tf-note' }, `Ring, talk, look${presT ? ', TV Presence' : ''} and potential are your office's estimates, not the truth. Star Power is the crowd's regard for him today.`)) : null,
    ((m) => (m ? moveSection(id, m, sec) : null))(r && g.world.promotion?.roster.includes(id) ? moveOf(g.world, id) : null),
    sec('card-feud', 'Current program', feud
      ? h('div', { class: 'tf-program' }, h('p', {}, h('b', {}, nameOf(feud.a === id ? feud.b : feud.a)), ` · ${counted(feud.program!.weeks, 'week', 'weeks')} completed`),
        h('button', { class: 'tf-btn', id: 'card-view-feud', onclick: () => { view = 'feuds'; dialogFor = null; focusAfter = `feud-item-${pairKey(feud.a, feud.b)}`; render(); } }, 'View feud'))
      : h('p', { class: 'tf-note' }, 'No running feud.')),
    pf ? sec('card-program', 'From the program', h('p', { class: 'tf-blurb' }, pf.blurb.join(' '))) : null,
    ((x) => (x ? sec('card-cards', 'Picture cards', x) : null))(cardPrintings(id)),
    sec('card-results', 'Recent results',
      ledger.length ? [
        h('ol', { class: 'tf-ledger' }, ledger.slice(0, SHOWN).map((x, k) => ledgerRow(x, k))),
        ledger.length > SHOWN ? h('details', { class: 'tf-all', id: 'card-all-results' }, h('summary', {}, `All results (${ledger.length - SHOWN} more)`),
          h('ol', { class: 'tf-ledger' }, ledger.slice(SHOWN).map((x, k) => ledgerRow(x, k + SHOWN)))) : null,
        h('p', { class: 'tf-note' }, 'Stars are the ringside critic\'s. A row with several nights opens to each.')]
        : h('p', { class: 'tf-note' }, 'No matches on your cards yet.')),
    // His pay on paper (D179 slice 1): the latest check, and the ones the file keeps.
    ((last, kept) => (last || kept.length ? sec('card-pay', 'Pay',
      last ? payItem(last, `Latest check · week ending ${weekEnding(last.week)} · No. ${last.no}`, 'card-pay-last') : null,
      kept.length ? h('div', { class: 'pp-kept', id: 'card-keepsakes' }, h('p', { class: 'tf-note' }, 'Kept in the file'),
        kept.map((k, i) => payItem(k.check, `${k.why.map((x) => KEEP_WORDS[x]).join(' · ')} · week ending ${weekEnding(k.check.week)}`, `card-keep-${i}`))) : null) : null))(latestCheck(g.pay, id), g.pay?.keep[id] ?? []),
    g.world.promotion?.roster.includes(id) && g.world.week + 1 <= horizon()
      ? h('footer', { class: 'tf-foot' }, h('button', { class: 'tf-btn', id: `pin-${id}`, onclick: () => { planForm = null; dialogFor = { kind: 'plan', who: [id] }; dialogFocus = 'plan-pin'; render(); } }, ic('flag', 13), 'Pin a plan')) : null);
}

/**
 * His signature move in the talent file (D196): the move and its kind, how surely he hits it and how well each town
 * knows it as grades (D195; on Hard the office's range), his record with it as numbers, and, at the Office, the switch
 * to Stan's other suggestion.
 */
function moveSection(id: string, m: NonNullable<ReturnType<typeof moveOf>>, sec: (sid: string, title: string, ...body: Child[]) => HTMLElement): HTMLElement {
  const g = game!, he = pro(id), other = otherChoice(m);
  const d = officeStep(), o = d ? draftFor<OwnerDraft>('owner', () => ownerInit(d.proposal)) : null;
  const pending = o?.moves?.[id] === other;
  const grade = (label: string, value: string, sid: string) => h('div', { class: 'tf-grade', id: sid }, h('span', { class: 'tf-k' }, label), h('b', { class: 'tf-v' }, value));
  return sec('card-move', 'Signature move',
    h('p', { class: 'tf-move', id: 'move-name' }, h('b', {}, Cap(moveName(m.id))), ` · ${moveKindWords(m.id)}`),
    h('div', { class: 'tf-scout', id: 'move-grades' },
      grade('Sure of it', moveGrade(m.reliability, level()), 'move-reliability'),
      g.world.towns.map((t) => grade(t.name, (m.towns[t.id] ?? 0) > 0 ? moveGrade(m.towns[t.id]!, level()) : '—', `move-town-${t.id}`))),
    h('p', { class: 'tf-note', id: 'move-towns' }, moveTownsLine(m, g.world.towns, he)),
    h('p', { class: 'tf-note num', id: 'move-record' }, moveRecord(m, m.since ? `week ${wkNo(m.since)}` : 'the start')),
    d && g.world.week + 1 <= horizon()
      ? h('div', { class: 'tf-program', id: 'move-switch-row' },
        h('p', { class: 'tf-note' }, pending ? `${he.He} switches to the ${moveName(other)} this week.` : `Stan's other idea for ${he.him}: the ${moveName(other)}, ${moveKindWords(other)}. A switch starts it over: no town knows it, and ${he.he} keeps half ${he.his} experience.`),
        h('button', { class: 'tf-btn', id: `move-switch-${id}`, 'aria-pressed': String(pending), onclick: () => { talentMoveSwitch(id, other); focusAfter = `move-switch-${id}`; render(); } }, pending ? `Switching to the ${moveName(other)} ✓` : `Try the ${moveName(other)} instead`))
      : h('p', { class: 'tf-note', id: 'move-other' }, `Stan's other idea for ${he.him} is the ${moveName(other)}; the Office can switch ${he.him} to it.`),
    h('p', { class: 'tf-note' }, `How sure ${he.he} is of it and how well a town knows it are the office's reads. A town learns it only where it sees ${he.him} hit it; a move it knows lifts the bout, and wins a blowoff a bigger payoff.`));
}

// ---- the world cards (D161 second slice) ---------------------------------------------

const WORLD_TABS: Record<WorldCard['kind'], string> = { promotion: 'Letterhead', circuit: 'Itinerary', venue: 'Booking Sheet' };
function isWorldCard(x: typeof dialogFor): x is WorldCard { return !!x && (x.kind === 'promotion' || x.kind === 'circuit' || x.kind === 'venue'); }
/**
 * Open a world card. One opened from inside another file (the circuit from the letterhead, a building from the itinerary
 * or a week's report) keeps that file's way back, so closing the last card returns to whatever opened the first.
 */
function openWorldCard(c: WorldCard): void {
  const inherited = dialogFor && 'back' in dialogFor ? dialogFor.back : undefined;
  dialogFor = dialogFor ? { ...c, ...(inherited ? { back: inherited } : {}) } : c;
  render();
}
/** A town's building by its ID, or by its name in an older report that kept no ID. */
function townOf(townId: string | undefined, town: string) { const ts = game!.world.towns; return (townId ? ts.find((t) => t.id === townId) : undefined) ?? ts.find((t) => t.name === town) ?? null; }
/** A building's name, opening its booking sheet (`small`: a quiet link beside a night's heading). */
function venueLink(townId: string | undefined, town: string, bid: string, small = false): Child {
  const t = townOf(townId, town), name = venueOf(t?.id ?? townId ?? '', town).name;
  if (!t) return small ? null : name;
  return h('button', { class: `link venue-link${small ? ' small' : ''}`, id: bid, onclick: (e: Event) => { e.preventDefault(); e.stopPropagation(); openWorldCard({ kind: 'venue', townId: t.id, back: bid }); } }, name);
}
/** Every recorded night in a town, newest first (by its ID, or its name in a report that kept none). */
function townNights(townId: string) {
  const g = game!, t = g.world.towns.find((x) => x.id === townId);
  return g.reports.slice().reverse().flatMap((r) => r.nights.filter((n) => (n.townId ?? (t && n.town === t.name ? townId : null)) === townId).map((n) => ({ week: r.week, n })));
}
/** The next night the promotion runs in a town, from the week being played, within a year. */
function nextNightIn(townId: string): { week: number; day: string; card: string } | null {
  const g = game!, k = g.world.towns.findIndex((t) => t.id === townId);
  if (k < 0 || g.world.status === 'folded') return null;
  for (let wk = g.world.week + 1; wk <= g.world.week + 52 && wk <= horizon(); wk++) {
    const n = weekNights(calendarWeek(wk)).find((x) => x.townIndex === k);
    if (n) return { week: wk, day: n.day, card: n.card === 'big' ? (calendarWeek(wk).isTentpole ? classic() : 'Big show') : 'Loop card' };
  }
  return null;
}
const NIGHTS_OF: Record<string, string> = { Mon: 'Mondays', Tue: 'Tuesdays', Wed: 'Wednesdays', Thu: 'Thursdays', Fri: 'Fridays', Sat: 'Saturdays' };
/** The sheet's frame: a title block with the picture beside it, then the sections (as the talent file's). */
const wcSec = (sid: string, title: string, ...body: Child[]) => h('section', { class: 'tf-sec', id: sid, 'aria-labelledby': `${sid}-h` }, h('h4', { class: 'tf-h', id: `${sid}-h` }, title), ...body);
const wcField = (label: string, value: Child, fid?: string) => h('div', { class: 'tf-field' }, h('dt', {}, label), h('dd', fid ? { id: fid } : {}, value));
function worldCard(c: WorldCard): HTMLElement {
  return c.kind === 'promotion' ? promotionCard() : c.kind === 'circuit' ? circuitCard() : venueCard(c.townId);
}
/**
 * The promotion's card (D161): its letterhead, what it's known for, its signature event, then the office today.
 * A from-scratch sandbox is a company opened that run: founded that year, with no past.
 */
function promotionCard(): HTMLElement {
  const g = game!, w = g.world, p = profile(), promo = w.promotion, name = promo?.name ?? 'Harbor City Wrestling';
  const openedWeek = g.run?.first ?? g.reports[0]?.week ?? w.week + 1;
  const co = companyOf(p, scorecard() ? { year: civilYear(calendarWeek(Math.max(1, openedWeek)).year), name } : null);
  const home = w.towns.find((t) => t.id === p.homeTownId) ?? w.towns[0];
  const t = titleOf(w), allBest = bestMatches(g.reports, 'all', 1)[0], allCrowd = biggestCrowds(g.reports, 'all', 1)[0];
  const weeks = g.reports.length, seasons = recordSeasons(g.reports, g.stars).length;
  return h('div', { class: 'tf-sheet wc-sheet', id: 'promotion-card' },
    h('header', { class: 'wc-letterhead', style: `--brand-a: ${p.brand.primary}; --brand-b: ${p.brand.secondary}` },
      h('span', { class: 'crest big', 'aria-hidden': 'true' }, p.shortName),
      h('div', {}, h('h3', { id: 'dialog-title', class: 'tf-name', tabindex: -1 }, name), h('p', { class: 'wc-tagline', id: 'promo-tagline' }, co.newCompany ? `Promoting wrestling on ${p.circuitName} since ${co.founded}.` : p.tagline),
        h('dl', { class: 'tf-fields', id: 'promo-fields' }, wcField('Founded', String(co.founded), 'promo-founded'), wcField('Home base', home?.name ?? '—', 'promo-home'), wcField('Colours', Cap(p.brand.label))))),
    wcSec('promo-history', co.newCompany ? 'The company' : 'The history', h('p', { class: 'tf-blurb' }, co.history)),
    wcSec('promo-known', 'Known for', h('p', { class: 'wc-known', id: 'promo-known-1' }, co.knownFor[0]), h('p', { class: 'tf-note', id: 'promo-known-2' }, co.knownFor[1])),
    wcSec('promo-event', 'Signature event', h('p', {}, h('b', {}, p.tentpoleName), noClassic() ? ' · each December, past this run\'s end' : ' · each December, in Harbor City')),
    wcSec('promo-today', 'The office today', h('dl', { class: 'tf-fields tf-record' },
      wcField('Roster', promo ? `${promo.roster.length} under contract` : 'Out of business', 'promo-roster'),
      t ? wcField(t.name, t.holder ? nameOf(t.holder) : 'Vacant', 'promo-champion') : null,
      wcField('On the books', weeks ? `${counted(weeks, 'week', 'weeks')}${seasons > 1 ? ` over ${counted(seasons, 'season', 'seasons')}` : ''}` : 'Nothing run yet', 'promo-weeks'),
      allBest ? wcField('Best match', `${allBest.a} vs ${allBest.b}, ${starText(allBest.official)}`, 'promo-best') : null,
      allCrowd ? wcField('Biggest crowd', `${allCrowd.attendance.toLocaleString('en-US')} in ${allCrowd.town}`, 'promo-crowd') : null),
      weeks ? h('button', { class: 'tf-btn', id: 'promo-records', onclick: () => { dialogFor = null; openRecords('all'); } }, ic('books', 13), 'The Records') : null),
    h('footer', { class: 'tf-foot' }, h('button', { class: 'tf-btn', id: 'promo-circuit', onclick: () => openWorldCard({ kind: 'circuit', back: 'mast-crest' }) }, ic('pin', 13), Cap(p.circuitName))));
}
/** The circuit's card (D161): the route in show order, each stop's night, building and last house, and Saturday's town. */
function circuitCard(): HTMLElement {
  const g = game!, w = g.world, p = profile(), ordinary = weekNights({ ...calendarWeek(1), isBigShowWeek: false, isTentpole: false });
  const big = w.towns[0];
  return h('div', { class: 'tf-sheet wc-sheet', id: 'circuit-card' },
    h('header', { class: 'wc-itinerary' },
      h('div', {}, h('h3', { id: 'dialog-title', class: 'tf-name', tabindex: -1 }, Cap(p.circuitName)),
        h('p', { class: 'wc-tagline', id: 'circuit-route' }, `${Cap(countWord(w.towns.length))} towns, a night each, Monday to Friday; ${big?.name ?? 'the home town'} moves to Saturday for the big show each fourth week.`))),
    wcSec('circuit-stops', 'The route', h('ol', { class: 'wc-route' }, ordinary.map((n) => {
      const t = w.towns[n.townIndex];
      if (!t) return null;
      const last = townNights(t.id)[0], b = buildingOf(t.id, t.name, t.capacity);
      return h('li', { class: 'wc-stop', id: `circuit-${t.id}` },
        h('span', { class: 'wc-day' }, NIGHTS_OF[n.day] ?? n.day, n.townIndex === 0 ? h('small', {}, 'and big Saturdays') : null),
        h('span', { class: 'wc-town' }, h('b', {}, t.name), ' · ', venueLink(t.id, t.name, `circuit-${t.id}-venue`), h('small', {}, b.stop)),
        h('span', { class: 'wc-seats num' }, `${t.capacity.toLocaleString('en-US')} seats`,
          h('small', {}, last ? `last: ${last.n.attendance.toLocaleString('en-US')}, ${nightLabel(last.week, last.n.day as Weekday)}` : 'no shows yet')));
    }))),
    h('p', { class: 'tf-note' }, `Home base: ${big?.name ?? '—'}. Crowds are the record's; open a building for its sheet.`));
}
/** A building's card (D161): the room in pixels, its capacity, nights and next show, then its houses from the record. */
function venueCard(townId: string): HTMLElement {
  const g = game!, t = g.world.towns.find((x) => x.id === townId);
  if (!t) return h('p', { id: 'dialog-title' }, 'That building isn\'t on the circuit.');
  const v = venueOf(t.id, t.name), b = buildingOf(t.id, t.name, t.capacity), k = g.world.towns.indexOf(t);
  const nights = townNights(t.id), sold = nights.filter((x) => x.n.capacity > 0 && x.n.attendance >= x.n.capacity).length;
  const fill = nights.length ? Math.round((100 * nights.reduce((a, x) => a + x.n.attendance / Math.max(1, x.n.capacity), 0)) / nights.length) : null;
  const best = biggestCrowds(g.reports.map((r) => ({ ...r, nights: r.nights.filter((n) => (n.townId ?? (n.town === t.name ? t.id : null)) === t.id) })), 'all', 1)[0];
  const next = nextNightIn(t.id), usual = weekNights({ ...calendarWeek(1), isBigShowWeek: false, isTentpole: false }).find((n) => n.townIndex === k);
  const art = t.id === 'T-A' || k === 0
    ? harborVenueSvg({ key: `card:${t.id}`, state: 'before', fill: 0, top: `${profile().shortName} PRESENTS`, bill: 'WRESTLING', width: 280, label: `${v.name}, ${t.name}, at dusk` })
    : buildingSvg(t.id, `${v.name}, ${t.name}, at dusk`, 280);
  const SHOWN = 4;
  return h('div', { class: 'tf-sheet wc-sheet', id: 'venue-card' },
    h('figure', { class: 'wc-building', id: 'venue-art' }, raw(art, 'wc-pic'), h('figcaption', { class: 'tf-note' }, b.detail)),
    h('header', { class: 'wc-booking' },
      h('div', {}, h('h3', { id: 'dialog-title', class: 'tf-name', tabindex: -1 }, v.name), h('p', { class: 'wc-tagline', id: 'venue-where' }, `${t.name} · ${v.street}`),
        h('dl', { class: 'tf-fields', id: 'venue-fields' },
          wcField('Capacity', t.capacity.toLocaleString('en-US'), 'venue-capacity'),
          wcField('Nights', `${usual ? NIGHTS_OF[usual.day] : '—'}${k === 0 ? ', and Saturday for the big shows' : ''}`, 'venue-nights'),
          // The crowd's taste under the style rules (D158 step 4), by level.
          g.world.style ? wcField('Crowd', crowdField(t.smart, level(), nights.length), 'venue-crowd') : null,
          wcField('Doors', `${v.doors} · bell ${v.bell}`, 'venue-doors')))),
    wcSec('venue-room', 'The room', h('p', { class: 'tf-blurb' }, b.passage)),
    wcSec('venue-next', 'Next show here', h('p', { id: 'venue-next-show' }, next ? `${nightLabel(next.week, next.day as Weekday)}: ${next.card}` : 'Nothing booked here before the run ends.')),
    wcSec('venue-record', 'Houses', nights.length
      ? [h('dl', { class: 'tf-fields tf-record' },
          wcField('Shows', String(nights.length), 'venue-shows'), wcField('Sold out', String(sold), 'venue-sold'), wcField('Average house', `${fill}% full`, 'venue-fill'),
          best ? wcField('Biggest', h('button', { class: 'link', id: 'venue-best', onclick: () => { dialogFor = { kind: 'week', week: best.week, night: best.day }; render(); } }, `${best.attendance.toLocaleString('en-US')}, ${nightLabel(best.week, best.day as Weekday)}`), 'venue-best-row') : null),
        h('ol', { class: 'wc-houses', id: 'venue-houses' }, nights.slice(0, SHOWN).map((x) => h('li', {},
          h('span', {}, `${nightLabel(x.week, x.n.day as Weekday)}${x.n.kind !== 'loop' ? ` · ${x.n.kind === 'tentpole' ? classic() : 'Big show'}` : ''}`),
          h('span', { class: 'num' }, `${x.n.attendance.toLocaleString('en-US')} of ${x.n.capacity.toLocaleString('en-US')}`, x.n.attendance >= x.n.capacity ? h('b', { class: 'good sold' }, ' sold out') : null))))]
      : h('p', { class: 'tf-note' }, 'No shows here yet.')),
    h('footer', { class: 'tf-foot' }, h('button', { class: 'tf-btn', id: 'venue-circuit', onclick: () => openWorldCard({ kind: 'circuit' }) }, ic('pin', 13), Cap(profile().circuitName))));
}

/** A past week's report, opened from the Books (D119 item 11). */
function weekFile(week: number): HTMLElement {
  const r = game!.reports.find((x) => x.week === week);
  if (!r) return h('p', { id: 'dialog-title' }, 'That week isn\'t in your books.');
  return r.archived ? h('div', { class: 'stack' }, weekReportPanel(r, false, 'past'), h('p', { class: 'note', id: 'archived-note' }, 'An older week: its results and money are kept; its inbox and forecasts aren\'t.'), weekPay(week)) : ((pay) => (pay ? h('div', { class: 'stack' }, weekReportPanel(r, false, 'past'), pay) : weekReportPanel(r, false, 'past')))(weekPay(week));
}

// ---- the office's paper (D179 slice 1): the payoff check and the pay envelope -------------------------------

/** Dollars and cents, as a check and a slip write them. */
const cents2 = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
/** The office's bank: the home town's trust company. */
const payBank = () => `${homeTown()} Trust Company`;
/** The circuit as the envelope writes it: "Harbor Circuit". */
const circuitWord = () => Cap(profile().circuitName.replace(/^the /i, ''));
const weekEnding = (week: number) => dateShort(saturdayOf(week));
/** What a payoff line says about its night: the main event, the Classic. */
function nightWords(n: PayNight): string {
  const town = game!.world.towns.find((t) => t.id === n.townId)?.name ?? n.townId;
  const what = n.kind === 'tentpole' ? (n.main ? `${classic()}, main event` : classic()) : n.main ? 'main event' : null;
  return [`${n.day}. ${town}`, what].filter(Boolean).join(' · ');
}
/** The signature on the check: a hand's scrawl over the promotion's name, the same on every check. */
const signature = () => raw('<svg viewBox="0 0 120 30" width="130" height="30" aria-hidden="true"><path d="M4 22c6-14 10-17 12-12s-4 14 2 9 8-15 12-13-3 13 3 10 6-9 9-8 1 7 5 6 5-6 8-6 0 6 4 5 7-8 11-7-1 8 5 6c5-2 9-7 14-8 4 0 2 5 8 3s9-5 14-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>', 'pp-sig');
/**
 * A wrestler's check and his pay envelope for one week (D179 slice 1): the check on a local bank to his legal name,
 * numbered, in words and figures, signed for the promotion; the envelope in his billed name, and the slip inside with
 * the guarantee (or the retainer), a payoff line for each night he worked and the total.
 */
function payPaper(c: PayCheck): HTMLElement {
  const g = game!, w = g.world.wrestlers[c.id], promo = g.world.promotion?.name ?? 'Harbor City Wrestling';
  const legal = w?.name ?? nameIn(g.world, c.id), billed = nameIn(g.world, c.id);
  const check = h('div', { class: 'pp-check', id: `check-${c.no}` },
    h('div', { class: 'pp-top' },
      h('div', { class: 'pp-maker' }, h('b', {}, promo), h('span', {}, homeTown())),
      h('div', { class: 'pp-no' }, h('span', { class: 'pp-lbl' }, 'No.'), h('b', { class: 'num' }, String(c.no)), h('span', { class: 'pp-date' }, dateFull(saturdayOf(c.week))))),
    h('div', { class: 'pp-payee' }, h('span', { class: 'pp-lbl' }, 'Pay to the order of'), h('span', { class: 'pp-hand pp-name' }, legal),
      h('span', { class: 'pp-fig num', id: `check-${c.no}-amount` }, cents2(c.total))),
    h('div', { class: 'pp-words' }, h('span', { class: 'pp-hand' }, amountWords(c.total)), h('span', { class: 'pp-lbl' }, 'Dollars')),
    h('div', { class: 'pp-foot' },
      h('div', { class: 'pp-bank' }, h('b', {}, payBank()), h('span', {}, `Memo: week ending ${weekEnding(c.week)}`)),
      h('div', { class: 'pp-sign' }, signature(), h('span', { class: 'pp-lbl' }, promo))));
  const row = (label: Child, amount: number, cls?: string) => h('tr', cls ? { class: cls } : {}, h('th', { scope: 'row' }, label), h('td', { class: 'num' }, cents2(amount)));
  const slip = h('table', { class: 'pp-slip', id: `slip-${c.no}` },
    h('caption', {}, 'Pay slip'),
    c.retainer ? row('RETAINER', c.retainer) : row('GUARANTEE', c.guarantee),
    c.nights.map((n) => row(['PAYOFF ', h('span', { class: 'pp-night' }, nightWords(n))], n.amount)),
    row('TOTAL', c.total, 'pp-total'));
  const envelope = h('div', { class: 'pp-env' },
    h('div', { class: 'pp-env-face' }, h('span', { class: 'pp-env-from' }, `${profile().shortName} · ${homeTown()}`), h('span', { class: 'pp-hand pp-env-name' }, billed),
      h('span', { class: 'pp-env-week' }, `${circuitWord()}, week ending ${weekEnding(c.week)}`)),
    slip);
  return h('div', { class: 'pay-paper' }, check, envelope);
}
/** The check and envelope a wrestler's pay figure opens (D179 slice 1). */
function payFile(id: string, week: number): HTMLElement {
  const g = game!, c = checkFor(g.pay, id, week);
  if (!c) return h('p', { id: 'dialog-title' }, 'That week\'s check isn\'t in your books.');
  const he = pronounsOf(g.world.characters[id]), kept = g.pay?.keep[id]?.find((k) => k.check.no === c.no);
  return h('div', { class: 'sf pay-sheet' },
    h('header', { class: 'sf-head' }, h('h2', { id: 'dialog-title', tabindex: '-1' }, `${nameIn(g.world, id)}'s pay`),
      h('p', { class: 'note' }, `Week ending ${dateFull(saturdayOf(week))} · check No. ${c.no}`)),
    payPaper(c),
    kept ? h('p', { class: 'note', id: 'pay-kept' }, `Kept in ${he.his} file: ${kept.why.map((x) => KEEP_WORDS[x]).join('; ')}.`) : null,
    h('p', { class: 'note' }, `${c.retainer ? 'The retainer is' : 'The guarantee is'} paid every week ${he.he} works, booked or not; a payoff is ${he.his} share of a night's gate.`));
}
function openPay(id: string, week: number, back: string): void {
  dialogFor = { kind: 'pay', id, week, back };
  render();
}
/** A check in a list: its line, and the paper when opened. */
const payItem = (c: PayCheck, label: Child, sid: string) =>
  h('details', { class: 'pp-item', id: sid }, h('summary', {}, h('span', {}, label), h('span', { class: 'num' }, cents2(c.total))), payPaper(c));
/** The week's pay envelopes in its file in the Books (D179 slice 1). */
function weekPay(week: number): HTMLElement | null {
  const checks = game!.pay?.weeks.find((w) => w.week === week)?.checks ?? [];
  if (!checks.length) return null;
  const sum = checks.reduce((a, c) => a + c.total, 0);
  return h('section', { class: 'pay-week', id: 'pay-week' }, h('h3', {}, 'Pay envelopes'),
    h('p', { class: 'note' }, `${checks.length} check${checks.length === 1 ? '' : 's'}, No. ${checks[0]!.no}${checks.length > 1 ? `–${checks.at(-1)!.no}` : ''}, ${cents2(sum)} in all.`),
    checks.map((c) => payItem(c, `${nameIn(game!.world, c.id)} · No. ${c.no}`, `pay-week-${c.id}`)));
}

// ---- the Show File (I202) ------------------------------------------------------------

/** The poster's two inks on its warm paper: navy for the card, red for the headlines. */
const SF_INK = '#1f3a5f', SF_PAPER = '#efe6d2';
/** What a week's bill is set from: the Saturday's town and hall, the office's names for things, the week's price. */
function billSource(week: number, kind: 'big' | 'tentpole', price: number, premise?: (a: string, b: string) => Pick<ProgramPremise, 'kind' | 'favoured'> | undefined): BillSource {
  const g = game!, c = calendarWeek(week);
  const town = g.world.towns[weekNights(c).find((x) => x.card === 'big')?.townIndex ?? 0]!;
  const belt = titleOf(g.world);
  return {
    week, kind, townId: town.id, town: town.name, capacity: town.capacity, price,
    promotion: g.world.promotion?.name ?? 'Harbor City Wrestling', short: profile().shortName, ...(kind === 'tentpole' ? { event: classic() } : {}),
    ...((sl) => (sl ? { slogan: sl } : {}))(runStyle() ? posterSlogan(runStyle()!) : null),
    name: (id) => nameIn(g.world, id),
    // A belt that has never had a champion bills its crowning (D168).
    title: (m) => (belt && carriesTitle(m, belt) ? (belt.holder === null && !belt.lineage.length ? `${belt.name}: First Champion to Be Crowned` : `For the ${belt.holder === null ? 'vacant ' : ''}${belt.name}`) : undefined),
    attraction: (id) => { const a = g.world.wrestlers[id]?.attraction; return !!a && attractionOpen(a, week); },
    ...(premise ? { premise: (a: string, b: string) => { const p = premise(a, b); return p ? premiseTagline(p, a, b, (id) => nameIn(g.world, id)) : undefined; } } : {}),
    ...(g.world.moves ? { move: (id: string) => { const m = g.world.wrestlers[id]?.move; return m && townRead(m, town.id) === 'knows it' ? m.id : undefined; } } : {}),
  };
}
/**
 * This week's bill as the card stands (I202): a proof before the week commits. The bout builder's booked slots while
 * the Saturday is being built bout by bout (with the booker's title match), else the card as drafted or proposed.
 */
function proofBill(): ShowBill | null {
  const g = game!, wk = g.world.week + 1, c = calendarWeek(wk);
  if (!c.isBigShowWeek) return null;
  const kind = c.isTentpole ? 'tentpole' : 'big';
  const price = g.answers.owner?.ticketPrice ?? g.world.promotion?.ticketPrice ?? 0;
  const b = builds.week === wk ? builds.big : undefined;
  const ms: readonly MatchBooking[] = b
    ? withTitleMatch({ id: 'proof', kind, matches: b.slots.flatMap((x, i) => (x?.wrestlers ? [{ id: `proof-${i}`, wrestlers: x.wrestlers, plannedWinner: x.wrestlers[0], finish: 'clean' as const, minutes: 10 }] : [])).reverse() }, bookingBelt(titleOf(g.world), null)).matches
    : weekCardsNow()?.big?.matches ?? [];
  const pv = g.world.premises ? plannerView() : null, cards = weekCardsNow();
  return billOf(ms, billSource(wk, kind, price, pv ? (a, b) => premiseFor(pv, cards ?? undefined, a, b)?.premise : undefined));
}
// ---- picture cards (D194) ----------------------------------------------------------

/** A wrestler as the printer bills him this week: the name, the line under it, the billing and the pitch, frozen. */
function cardSubject(id: string): CardSubject | null {
  const pf = profileOf(id);
  if (!pf) return null;
  const o = portraitOpts(id);
  return {
    id, name: nameOf(id), line: pf.role ?? RING_STYLE_WORDS[pf.style].label, from: pf.billedFrom, height: heightText(pf.heightIn), weight: `${pf.weightLb} lb`,
    pitch: pf.blurb, portrait: { alignment: o.alignment ?? 'face', masked: o.masked ?? false, ...(o.age !== undefined ? { age: o.age } : {}) },
  };
}
/**
 * What the printer issues as a Saturday's week commits (D194): the opening series at the first Saturday (its card's
 * names in billing order, topped up to six by Star Power), and a champion's card at the first Saturday of a new reign.
 */
function issueCards(g: NonNullable<typeof game>, result: TickResult, rep: WeekReport): void {
  const week = rep.week;
  const bill = g.bills?.find((b) => b.week === week);
  if (!bill) return;
  const night: CardNight = { week, series: calendarWeek(week).year, date: bill.date, venue: bill.venue.name, town: bill.town };
  // A visiting star (D192) isn't one of the promotion's own: he gets a guest card, never a place in the series.
  const guest = (id: string) => !!result.world.wrestlers[id]?.attraction?.deal;
  const subjects = (ids: readonly string[]) => ids.filter((id) => !guest(id)).map(cardSubject).filter((x): x is CardSubject => x !== null);
  const onBill = bill.bouts.flatMap((b) => b.ids).filter((id): id is string => !!id);
  const billed = subjects(onBill);
  const roster = (result.world.promotion?.roster ?? []).filter((id) => result.world.wrestlers[id]?.status === 'active');
  const others = subjects(roster.slice().sort((a, b) => (result.world.wrestlers[b]?.starPower ?? 0) - (result.world.wrestlers[a]?.starPower ?? 0)));
  let cards = [...(g.cards ?? []), ...openingSeries(g.cards ?? [], night, billed, others)];
  const t = result.world.promotion?.title, reign = t?.lineage.at(-1);
  // A reign that began once the series was running, while the belt is still his.
  if (t && reign && t.holder === reign.holder && cards.length && reign.won >= Math.min(...cards.map((c) => c.week)) && reign.won <= week) {
    const holder = cardSubject(reign.holder);
    const c = holder ? championCard(cards, night, holder, reign.won, t.name) : null;
    if (c) cards = [...cards, c];
  }
  // The visiting star's guest card at his first Saturday, and the local who faced him and headlines the first
  // Saturday after he left gets his next card.
  for (const id of Object.keys(result.world.wrestlers)) {
    const a = result.world.wrestlers[id]?.attraction;
    if (!a?.deal || !(a.worked ?? []).length) continue;
    const s = (a.worked ?? []).includes(week) ? cardSubject(id) : null;
    const gc = s ? guestCard(cards, night, s) : null;
    if (gc) cards = [...cards, gc];
    const last = Math.max(...(a.worked ?? []));
    const between = (g.bills ?? []).some((b) => b.week > last && b.week < week);
    const top = bill.bouts[0]?.ids ?? [];
    const local = week > last && !between ? top.find((x) => x && (a.met ?? []).some((m) => m.id === x)) : undefined;
    const ls = local ? cardSubject(local) : null;
    if (ls) {
      const times = (a.met ?? []).filter((m) => m.id === local).length;
      const nc = nextCard(cards, night, ls, `Stood in with ${nameOf(id)} ${times > 1 ? `${countWord(times)} times` : 'once'} this summer.`);
      if (nc) cards = [...cards, nc];
    }
  }
  // A master's card (D196 step 4): a man who ended a feud with his signature move on the owner's call (the feature
  // bout's Win with it) gets the next printing billed with it, once a move: that Saturday's, or the next one's when he
  // already has a card that night (a new champion's). Once the series is running, so the opening six show the men before. The booker's routine finishes earn no card: a veteran's known
  // finish wins his blowoffs every spring, and the card marks the payoff the owner set up.
  if (cards.length && result.world.moves) {
    const reports = [...g.reports, rep];
    const called = (wk: number, matchId: string | undefined, id: string) => !!matchId
      && ((c) => [c?.loop, c?.big].some((k) => k?.matches.some((m) => m.id === matchId && m.moves?.[id] === 'try')))(g.log?.find((e) => e.week === wk)?.answers.cards);
    for (const id of result.world.promotion?.roster ?? []) {
      const mv = result.world.wrestlers[id]?.move;
      if (!mv || guest(id) || cards.some((c) => c.id === id && c.move === mv.id)) continue;
      const won = reports.filter((x) => x.week >= mv.since).flatMap((x) => x.nights.flatMap((n) => n.matches)
        .filter((m) => m.blowoff && m.fall === mv.id && winnerIdOf(m) === id && called(x.week, m.id, id))).at(-1);
      const s = won ? cardSubject(id) : null;
      const mc = s && won ? masterCard(cards, night, s, mv.id, masterLine(mv.id), masterPitch(mv.id, won.winner === won.a ? won.b : won.a)) : null;
      if (mc) cards = [...cards, mc];
    }
  }
  if (cards.length) g.cards = cards;
}
const cardsOfWeek = (week: number): PictureCard[] => (game?.cards ?? []).filter((c) => c.week === week);
const cardsOf = (id: string): PictureCard[] => (game?.cards ?? []).filter((c) => c.id === id);
const cardLabel = (c: PictureCard): string => `Picture card No. ${c.no}: ${c.name}, ${c.kind === 'champion' ? `champion, ${c.line}` : c.kind === 'guest' ? 'guest star' : c.line}`;
/** A card's front, drawn from what was printed: the portrait as it was then, in its series' ink. */
const cardFront = (c: PictureCard, cls = 'pc-card'): HTMLElement =>
  raw(cardFrontSvg(c, inkPortraitSvg(c.id, 112, c.portrait, seriesInk(c.series), CARD_CREAM), cardLabel(c)), cls);
/** A card's back, in the promotion's public voice: the billing, the pitch, the issue and the sponsor. */
function cardBack(c: PictureCard): HTMLElement {
  const g = game!;
  return h('span', { class: 'pc-back', id: `pc-back-${c.no}`, style: `--pc-ink:${seriesInk(c.series)}` },
    h('span', { class: 'pc-b-mast' }, `${g.world.promotion?.name ?? 'Harbor City Wrestling'} · Picture Card No. ${c.no}`),
    h('span', { class: 'pc-b-name' }, c.name),
    h('span', { class: 'pc-b-line' }, c.kind === 'champion' ? `${c.line} Champion` : c.line),
    h('span', { class: 'pc-b-bill' }, `${c.from} · ${c.height} · ${c.weight}`),
    h('span', { class: 'pc-b-pitch' }, c.pitch.join(' ')),
    h('span', { class: 'pc-b-issue' }, `Issued ${dateLong(fromIsoDay(c.date))}, ${c.venue}. Series ${c.series}.`),
    h('span', { class: 'pc-b-sponsor' }, sponsorLine(g.world.identity.seed, c.town)));
}
let pcTurned: number | null = null;
/** The way from a printing to the Saturday's Show File, open on its picture cards. */
const cardsLink = (c: PictureCard, bid: string, text: string): HTMLElement =>
  h('button', { class: 'link', id: bid, onclick: () => { showSheet = 'cards'; pcTurned = null; dialogFor = { kind: 'show', week: c.week, back: bid }; render(); } }, text);
/** The Show File's picture cards (D194): the week's issue, each front with its back on request. */
function cardsSheet(week: number): HTMLElement {
  const list = cardsOfWeek(week);
  const champ = list.find((c) => c.kind === 'champion'), guest = list.find((c) => c.kind === 'guest'), masters = list.filter((c) => c.move);
  const specials = [champ ? `a champion's card for ${champ.name}` : null, guest ? `a guest card for ${guest.name}` : null,
    ...masters.map((c) => `${c.name} as the ${c.line}`)].filter((x): x is string => !!x);
  const special = specials.length ? listNames(specials) : null;
  return h('div', { class: 'pc-sheet', id: 'sf-cards' },
    h('p', { class: 'note pc-lede' }, special && list.length === 1 ? `Handed out at the door: ${special}.`
      : `Handed out at the door: ${list.length} picture card${list.length === 1 ? '' : 's'}${special ? `, with ${special}` : ''}.`),
    h('ul', { class: 'pc-grid plain' }, list.map((c) => h('li', { class: 'pc-item' },
      h('button', { class: 'pc-turn', id: `pc-${c.no}`, 'aria-pressed': String(pcTurned === c.no), 'aria-label': `${cardLabel(c)}. ${pcTurned === c.no ? 'Show the front' : 'Turn it over'}`,
        onclick: () => { pcTurned = pcTurned === c.no ? null : c.no; dialogFocus = `pc-${c.no}`; render(); } },
        pcTurned === c.no ? cardBack(c) : cardFront(c)),
      h('span', { class: 'pc-cap note' }, `No. ${c.no} · ${pcTurned === c.no ? 'the back' : 'Turn over'}`)))));
}
/** A wrestler's printings (D194), oldest first: each exactly as it was issued. */
function cardPrintings(id: string): HTMLElement | null {
  const list = cardsOf(id);
  if (!list.length) return null;
  return h('ul', { class: 'pc-prints plain', id: 'card-printings' }, list.map((c) => h('li', { class: 'pc-print' },
    cardFront(c, 'pc-card pc-small'),
    h('span', { class: 'pc-cap' }, h('b', {}, `No. ${c.no}${c.kind === 'champion' ? ' · Champion' : c.kind === 'guest' ? ' · Guest' : ''}`), h('small', { class: 'note' }, cardsLink(c, `card-print-${c.no}`, `${dateShort(fromIsoDay(c.date))}, ${c.town}`))))));
}

/** A week's bill: as advertised when its week committed, set from the night for an older save, or this week's proof. */
function billOfWeek(week: number): ShowBill | null {
  const g = game!, r = g.reports.find((x) => x.week === week);
  if (!r) return week === g.world.week + 1 ? proofBill() : null;
  const kept = g.bills?.find((b) => b.week === week);
  if (kept) return kept;
  const night = r.nights.find((n) => n.kind !== 'loop');
  // An older save kept no price with the week: the night's gate over its house, to the nickel.
  const price = night && night.attendance > 0 ? Math.round(night.gate / night.attendance / 5) * 5 : g.world.promotion?.ticketPrice ?? 0;
  return billFromReport(r, { date: isoDay(saturdayOf(week)), price, promotion: g.world.promotion?.name ?? 'Harbor City Wrestling', short: profile().shortName, ...(night?.kind === 'tentpole' ? { event: classic() } : {}) });
}
function openShow(week: number, back: string): void {
  dialogFor = { kind: 'show', week, back };
  render();
}
/** The way to the week's Show File beside its bill on the desk. */
const viewBillLink = () => h('button', { class: 'link sb-view', id: 'view-bill', onclick: () => openShow(game!.world.week + 1, 'view-bill') }, ic('ticket', 13), 'View Show Bill');

/** A bout's billing above its names: the title, then the stipulation. */
const billingOf = (x: BillBout) => [x.title, x.stip].filter(Boolean).join(' · ');
/** A feud's premise as the poster sells it, under the names (D178). */
const taglineOf = (x: BillBout | undefined, k: number) => (x?.premise ? h('p', { class: 'sf-premise', id: `sf-premise-${k}` }, x.premise) : null);
/** The night's date as the poster prints it: "Saturday night · November 22". */
const posterDate = (b: ShowBill) => ((d) => `${dayName(d)} night · ${dateFull(d).replace(/, \d{4}$/, '')}`)(fromIsoDay(b.date));
const slotName = (k: number, n: number) => (k === 0 ? 'Main event' : k === 1 ? 'Semi-main event' : k === n - 1 ? 'Opener' : 'Preliminary');

/**
 * The wall poster (I202): two inks on warm paper. WRESTLING, the night and the hall lead; the card runs by size from
 * the main event (its two faces beside the names) to the preliminaries; admission, doors and bell at the foot.
 */
function posterSheet(b: ShowBill): HTMLElement {
  const [main, semi, ...rest] = b.bouts;
  const billing = (x: BillBout) => (billingOf(x) ? h('p', { class: 'sf-billing' }, billingOf(x)) : null);
  const attraction = (x: BillBout) => (x.attraction ? h('p', { class: 'sf-attraction' }, 'Special attraction') : null);
  const portrait = (id: string) => (id ? raw(inkPortraitSvg(id, 88, portraitOpts(id), SF_INK, SF_PAPER), 'sf-face') : null);
  return h('article', { class: 'sf-sheet sf-poster', id: 'sf-poster', 'aria-label': 'Wall poster' },
    h('p', { class: 'sf-presents' }, `${b.promotion} presents`),
    b.slogan ? h('p', { class: 'sf-slogan', id: 'sf-slogan' }, b.slogan) : null,
    b.event ? h('p', { class: 'sf-event' }, b.event) : null,
    h('p', { class: 'sf-word' }, 'Wrestling'),
    h('p', { class: 'sf-when' }, posterDate(b)),
    h('p', { class: 'sf-where' }, h('b', {}, b.venue.name), h('span', {}, b.venue.street)),
    main
      ? h('section', { class: 'sf-main', id: 'sf-main' }, h('p', { class: 'sf-slot' }, 'Main event'), attraction(main), billing(main),
        h('div', { class: 'sf-pair' }, portrait(main.ids[0]), h('p', { class: 'sf-names' }, h('span', {}, main.a), h('em', {}, 'vs'), h('span', {}, main.b)), portrait(main.ids[1])), taglineOf(main, 0))
      : h('section', { class: 'sf-main', id: 'sf-main' }, h('p', { class: 'sf-names' }, 'Main event to be announced')),
    semi ? h('section', { class: 'sf-semi' }, h('p', { class: 'sf-slot' }, 'Semi-main event'), attraction(semi), billing(semi), h('p', { class: 'sf-names' }, semi.a, h('em', {}, ' vs '), semi.b), taglineOf(semi, 1)) : null,
    rest.length ? h('section', { class: 'sf-prelims' }, h('p', { class: 'sf-slot' }, 'Preliminaries'),
      h('ul', { class: 'plain' }, rest.map((x) => h('li', {}, x.attraction ? h('span', { class: 'sf-attraction' }, 'Special attraction ') : null, x.a, h('em', {}, ' vs '), x.b, billingOf(x) ? h('span', { class: 'sf-billing' }, ` · ${billingOf(x)}`) : null, x.premise ? h('span', { class: 'sf-premise' }, ` · ${x.premise}`) : null)))) : null,
    main && b.bouts.length === 1 ? h('p', { class: 'sf-tba', id: 'sf-tba' }, 'Supporting bouts to be announced') : null,
    h('footer', { class: 'sf-foot' },
      h('p', {}, h('b', { class: 'sf-price' }, `Admission ${admission(b.price)}`), ` · Doors open ${b.venue.doors} · First bout ${b.venue.bell}`),
      h('p', { class: 'sf-change' }, 'Card subject to change')));
}
/**
 * The Classic's deluxe bill (Show File slice 3): the wall poster's card, from the same bill, in the Classic's livery
 * (D151): cream type and aged gold on oxblood newsprint, the promotion on a gold band, the event's name in two lines,
 * then the night, the hall and the card by size, admission at the foot over Harbor City's skyline. No faces: the
 * Classic's paper is set in type.
 */
function deluxeSheet(b: ShowBill): HTMLElement {
  const [main, semi, ...rest] = b.bouts;
  const billing = (x: BillBout) => (billingOf(x) ? h('p', { class: 'sf-billing' }, billingOf(x)) : null);
  const attraction = (x: BillBout) => (x.attraction ? h('p', { class: 'sf-attraction' }, 'Special attraction') : null);
  const event = b.event ?? classic();
  const own = event.startsWith(`${b.town} `) ? event.slice(b.town.length + 1) : event;
  const [first, ...more] = own.split(' ');
  return h('article', { class: 'sf-sheet sf-poster sf-deluxe', id: 'sf-poster', 'aria-label': `${event} bill` },
    h('p', { class: 'sf-d-band' }, `${b.promotion} presents`),
    b.slogan ? h('p', { class: 'sf-slogan', id: 'sf-slogan' }, b.slogan) : null,
    own !== event ? h('p', { class: 'sf-d-town' }, b.town) : null,
    h('p', { class: 'sf-d-event', id: 'sf-event' }, h('span', {}, first), more.length ? h('span', {}, more.join(' ')) : null),
    h('p', { class: 'sf-when' }, posterDate(b)),
    h('p', { class: 'sf-where' }, h('b', {}, b.venue.name), h('span', {}, b.venue.street)),
    main
      ? h('section', { class: 'sf-main', id: 'sf-main' }, h('p', { class: 'sf-slot' }, 'Main event'), attraction(main), billing(main),
        h('p', { class: 'sf-names' }, h('span', {}, main.a), h('em', {}, '— vs —'), h('span', {}, main.b)), taglineOf(main, 0))
      : h('section', { class: 'sf-main', id: 'sf-main' }, h('p', { class: 'sf-names' }, 'Main event to be announced')),
    semi ? h('section', { class: 'sf-semi' }, h('p', { class: 'sf-slot' }, 'Semi-main event'), attraction(semi), billing(semi), h('p', { class: 'sf-names' }, semi.a, h('em', {}, ' vs '), semi.b), taglineOf(semi, 1)) : null,
    rest.length ? h('section', { class: 'sf-prelims' }, h('p', { class: 'sf-slot' }, 'Also on the card'),
      h('ul', { class: 'plain' }, rest.map((x) => h('li', {}, x.attraction ? h('span', { class: 'sf-attraction' }, 'Special attraction ') : null, x.a, h('em', {}, ' vs '), x.b, billingOf(x) ? h('span', { class: 'sf-billing' }, ` · ${billingOf(x)}`) : null, x.premise ? h('span', { class: 'sf-premise' }, ` · ${x.premise}`) : null)))) : null,
    main && b.bouts.length === 1 ? h('p', { class: 'sf-tba', id: 'sf-tba' }, 'Supporting bouts to be announced') : null,
    h('footer', { class: 'sf-foot' },
      h('p', {}, h('b', { class: 'sf-price' }, `Admission ${admission(b.price)}`), ` · Doors open ${b.venue.doors} · First bout ${b.venue.bell}`),
      h('p', { class: 'sf-change' }, 'Card subject to change')),
    raw(classicSkylineSvg(), 'sf-d-skyline'));
}
/** The handbill (I202): the same bill reflowed for a hand, in one ink: the date and hall, the card in order, the foot. */
function handbillSheet(b: ShowBill): HTMLElement {
  const d = fromIsoDay(b.date);
  return h('article', { class: 'sf-sheet sf-handbill', id: 'sf-handbill', 'aria-label': 'Handbill' },
    h('p', { class: 'sf-h-top' }, b.promotion, b.event ? ` · ${b.event}` : ''),
    b.slogan ? h('p', { class: 'sf-slogan', id: 'sf-h-slogan' }, b.slogan) : null,
    h('p', { class: 'sf-h-word' }, 'Wrestling'),
    h('p', { class: 'sf-h-when' }, `${dayName(d)}, ${dateFull(d)} · ${b.venue.bell}`),
    h('p', { class: 'sf-h-where' }, `${b.venue.name}, ${b.venue.street}, ${b.town}`),
    b.bouts.length
      ? h('ol', { class: 'plain sf-h-card' }, b.bouts.map((x, k) => h('li', {},
        h('span', { class: 'sf-slot' }, x.attraction ? `${slotName(k, b.bouts.length)} · special attraction` : slotName(k, b.bouts.length)),
        h('b', {}, `${x.a} vs ${x.b}`), billingOf(x) ? h('span', { class: 'sf-billing' }, billingOf(x)) : null, x.premise ? h('span', { class: 'sf-premise', id: `sf-h-premise-${k}` }, x.premise) : null)))
      : h('p', { class: 'sf-h-card' }, 'Main event to be announced'),
    b.bouts.length === 1 ? h('p', { class: 'sf-tba' }, 'Supporting bouts to be announced') : null,
    h('p', { class: 'sf-h-foot' }, `Admission ${admission(b.price)} · Doors ${b.venue.doors} · Card subject to change`));
}
/** The Classic's livery for the faces in its program (D151): cream on oxblood. */
const CLASSIC_INK = '#f1e6cf', CLASSIC_PAPER = '#582a33';
/**
 * The ticket (Show File slice 2): general admission at the bill's price, with its date, hall and bell. Before the night
 * it's unsold and its stub unnumbered; after it, it's torn at the perforation and the stub carries the last ticket sold
 * that night, the paid house. The Classic's is in its livery.
 */
function ticketSheet(b: ShowBill, night: Night | undefined): HTMLElement {
  const d = fromIsoDay(b.date), sold = night && night.attendance > 0 ? night.attendance : null;
  const no = sold !== null ? sold.toLocaleString('en-US') : null;
  return h('article', { class: `sf-ticket${b.kind === 'tentpole' ? ' sf-livery' : ''}${no ? ' torn' : ''}`, id: 'sf-ticket',
    'aria-label': no ? `Ticket, torn at the door: No. ${no}, the last ticket sold that night` : 'Ticket, unsold: the stub is numbered at the door' },
    h('div', { class: 'sf-t-main' },
      h('p', { class: 'sf-t-top' }, `${b.promotion} presents`),
      h('p', { class: 'sf-t-word' }, b.event ?? 'Wrestling'),
      h('p', { class: 'sf-t-when' }, `${dayName(d)}, ${dateFull(d)} · ${b.venue.bell}`),
      h('p', { class: 'sf-t-where' }, `${b.venue.name}, ${b.town}`),
      h('p', { class: 'sf-t-adm' }, h('b', {}, `Admission ${admission(b.price)}`), ' · General admission'),
      h('p', { class: 'sf-t-fine' }, 'Good this date only')),
    h('div', { class: 'sf-t-stub' },
      h('p', { class: 'sf-t-short' }, b.short),
      h('p', { class: 'sf-t-no', id: 'sf-ticket-no' }, h('span', {}, 'No.'), h('b', {}, no ?? '______')),
      h('p', { class: 'sf-t-sd' }, dateFull(d).replace(/, \d{4}$/, '')),
      h('p', { class: 'sf-t-sd' }, admission(b.price))));
}
/** What the ticket's number means, under it. */
const ticketNote = (b: ShowBill, night: Night | undefined): string => (night && night.attendance > 0
  ? `Torn at the door. The last ticket sold that night was No. ${night.attendance.toLocaleString('en-US')}: ${night.attendance.toLocaleString('en-US')} paid of ${night.capacity.toLocaleString('en-US')} seats.`
  : `Unsold. The box office numbers each ticket as it goes out; ${b.capacity.toLocaleString('en-US')} seats.`);

const BOUT_WORDS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
/** One wrestler's tale of the tape in the program, from his profile: where he's billed from, height and weight. */
function tapeLine(id: string): string | null {
  const pf = id ? profileOf(id) : null;
  return pf ? `${pf.billedFrom} · ${heightText(pf.heightIn)} · ${pf.weightLb} lb` : null;
}
/** His record on this promotion's cards before the night, as the program prints it. */
function cardsLine(id: string, week: number): string {
  const x = cardRecord(id, week);
  return x.bouts === 0 ? 'First appearance on our cards' : `${x.wins} ${x.wins === 1 ? 'win' : 'wins'} in ${x.bouts} ${x.bouts === 1 ? 'bout' : 'bouts'} on our cards`;
}
/** The champion as the program went to press: the reign won before the night's week and not ended before it. */
function reignAt(week: number): Reign | null {
  return titleOf(game?.world)?.lineage.findLast((x) => x.won < week && (x.ended === undefined || x.ended >= week)) ?? null;
}
/** The next big show after the night, within the run: its week, date and town. */
function nextShowAfter(week: number): { week: number; town: string } | null {
  const g = game!, end = scorecard() ? Infinity : horizon();
  for (let wk = week + 1; wk <= Math.min(end, week + 8); wk++) {
    const c = calendarWeek(wk);
    if (!c.isBigShowWeek) continue;
    const t = g.world.towns[weekNights(c).find((x) => x.card === 'big')?.townIndex ?? 0];
    return { week: wk, town: t?.name ?? homeTown() };
  }
  return null;
}
/**
 * The folded program (Show File slice 2), as it went to press: the cover (the promotion, the night, the hall and its
 * price); inside, the evening in running order from the first bout, each wrestler with his tale of the tape, and the main
 * event across the facing page with both faces, the tape and each man's record on the promotion's cards before the
 * night; on the back, the champion as the program went to press and the next big show's date. No results: those are in
 * the clipping. The Classic's is a souvenir program in its livery.
 */
function programSheet(b: ShowBill): HTMLElement {
  const classicNight = b.kind === 'tentpole', d = fromIsoDay(b.date);
  const run = b.bouts.slice().reverse(), main = b.bouts[0];
  const [ink, paper] = classicNight ? [CLASSIC_INK, CLASSIC_PAPER] : [SF_INK, SF_PAPER];
  const portrait = (id: string) => (id ? raw(inkPortraitSvg(id, 96, portraitOpts(id), ink, paper), 'sf-face') : null);
  const billing = (x: BillBout) => [x.attraction ? 'Special attraction' : '', billingOf(x)].filter(Boolean).join(' · ');
  const tape = (id: string, name: string) => ((t) => h('p', { class: 'sf-p-tape' }, h('b', {}, name), t ? ` · ${t}` : ''))(tapeLine(id));
  const reign = reignAt(b.week), belt = titleOf(game?.world), next = nextShowAfter(b.week);
  const corner = (id: string, name: string, k: number) => h('div', { class: 'sf-p-corner', id: `sf-p-corner-${k}` }, portrait(id), h('p', { class: 'sf-p-name' }, name),
    ((pf) => (pf ? h('dl', { class: 'sf-p-dl' }, h('dt', {}, 'Billed from'), h('dd', {}, pf.billedFrom), h('dt', {}, 'Height'), h('dd', {}, heightText(pf.heightIn)), h('dt', {}, 'Weight'), h('dd', {}, `${pf.weightLb} lb`), h('dt', {}, 'Style'), h('dd', {}, styleLine(pf))) : null))(id ? profileOf(id) : null),
    id ? h('p', { class: 'sf-p-rec' }, cardsLine(id, b.week)) : null,
    id && main?.moves?.[id] ? h('p', { class: 'sf-p-move', id: `sf-p-move-${k}` }, programMoveLine(main.moves[id]!, pro(id))) : null);
  return h('article', { class: `sf-program${classicNight ? ' sf-livery' : ''}`, id: 'sf-program', 'aria-label': classicNight ? 'Souvenir program' : 'Program' },
    h('section', { class: 'sf-p-page sf-p-cover', id: 'sf-p-cover', 'aria-label': 'Cover' },
      h('p', { class: 'sf-p-promo' }, b.promotion),
      h('p', { class: 'sf-p-title' }, classicNight ? 'Souvenir program' : 'Official program'),
      b.event ? h('p', { class: 'sf-p-event' }, b.event) : h('p', { class: 'sf-p-word' }, 'Wrestling'),
      h('p', { class: 'sf-p-when' }, `${dayName(d)}, ${dateFull(d)}`),
      h('p', { class: 'sf-p-where' }, `${b.venue.name} · ${b.town}`),
      h('p', { class: 'sf-p-price', id: 'sf-p-price' }, classicNight ? '25¢' : '10¢'),
      classicNight ? raw(classicSkylineSvg(), 'sf-d-skyline') : null),
    h('div', { class: 'sf-p-spread' },
      h('section', { class: 'sf-p-page sf-p-card', id: 'sf-p-card', 'aria-labelledby': 'sf-p-card-h' },
        h('h3', { class: 'sf-p-h', id: 'sf-p-card-h' }, 'Tonight\'s card'),
        run.length ? h('ol', { class: 'plain sf-p-bouts' }, run.map((x, i) => {
          const k = b.bouts.length - 1 - i;
          if (k === 0) return h('li', { class: 'sf-p-mainref' }, h('span', { class: 'sf-slot' }, 'Main event'), h('b', {}, `${x.a} vs ${x.b}`), h('span', { class: 'sf-p-see' }, h('span', { class: 'sf-wide' }, 'See opposite'), h('span', { class: 'sf-narrow' }, 'See below')));
          return h('li', {}, h('span', { class: 'sf-slot' }, k === 1 ? 'Semi-main event' : `${BOUT_WORDS[i] ?? `Bout ${i + 1}`} bout`),
            billing(x) ? h('span', { class: 'sf-billing' }, billing(x)) : null, tape(x.ids[0], x.a), h('span', { class: 'sf-p-vs' }, 'vs'), tape(x.ids[1], x.b));
        })) : h('p', { class: 'sf-tba' }, 'Card to be announced'),
        b.bouts.length === 1 ? h('p', { class: 'sf-tba' }, 'Supporting bouts to be announced') : null),
      h('section', { class: 'sf-p-page sf-p-main', id: 'sf-p-main', 'aria-labelledby': 'sf-p-main-h' },
        h('h3', { class: 'sf-p-h', id: 'sf-p-main-h' }, 'Main event'),
        main && billing(main) ? h('p', { class: 'sf-billing' }, billing(main)) : null,
        main ? h('div', { class: 'sf-p-pair' }, corner(main.ids[0], main.a, 0), h('p', { class: 'sf-p-vs big' }, 'vs'), corner(main.ids[1], main.b, 1))
          : h('p', { class: 'sf-tba' }, 'Main event to be announced'))),
    h('section', { class: 'sf-p-page sf-p-back', id: 'sf-p-back', 'aria-label': 'Back cover' },
      reign && belt ? h('figure', { class: 'sf-p-champ', id: 'sf-p-champ' }, h('p', { class: 'sf-slot' }, `Your ${belt.name}`), championPhoto(reign, false, 'sf-p-pic'),
        h('figcaption', {}, h('b', {}, nameOf(reign.holder)), h('span', { class: 'sf-p-tape' }, `Champion since ${nightLabel(reign.won, reign.day)}`))) : null,
      next ? h('p', { class: 'sf-p-next', id: 'sf-p-next' }, h('span', { class: 'sf-slot' }, 'Next big show'), h('b', {}, `${dayName(saturdayOf(next.week))}, ${dateFull(saturdayOf(next.week)).replace(/, \d{4}$/, '')}`), h('span', {}, next.town)) : null,
      h('p', { class: 'sf-p-thanks' }, `${b.promotion} thanks its patrons`)));
}
/**
 * The Courier ad (Show File's newspaper ad): the display ad as it ran in the paper on the Thursday of the show's week,
 * after the bill went to the printer, so it carries the bill as advertised. Black ink on newsprint: WRESTLING, the night,
 * the hall, the main event with its billing, the semi-main and how many other bouts, admission and where to buy. The
 * Classic's runs two columns wide, its name reverse-printed on a band, the skyline in halftone at the foot.
 */
function adSheet(b: ShowBill): HTMLElement {
  const sat = fromIsoDay(b.date), thu = new Date(sat.getTime() - 2 * 86_400_000), classicNight = b.kind === 'tentpole';
  const [main, semi] = b.bouts, others = Math.max(0, b.bouts.length - 2);
  const night = [h('p', { class: 'sf-ad-when' }, `${dayName(sat)} night · ${b.venue.bell}`), h('p', { class: 'sf-ad-date' }, dateFull(sat).replace(/, \d{4}$/, '')),
    h('p', { class: 'sf-ad-where' }, b.venue.name, h('span', {}, b.venue.street))];
  const card = [main ? h('div', { class: 'sf-ad-main', id: 'sf-ad-main' }, billingOf(main) ? h('p', { class: 'sf-ad-billing' }, billingOf(main)) : null,
      h('p', { class: 'sf-ad-names' }, h('span', {}, main.a), h('em', {}, 'vs'), h('span', {}, main.b))) : h('p', { class: 'sf-ad-names' }, 'Main event to be announced'),
    semi ? h('p', { class: 'sf-ad-semi', id: 'sf-ad-semi' }, semi.a, h('em', {}, ' vs '), semi.b) : null,
    others ? h('p', { class: 'sf-ad-others', id: 'sf-ad-others' }, `and ${countWord(others)} other ${others === 1 ? 'bout' : 'bouts'}`) : null,
    main && b.bouts.length === 1 ? h('p', { class: 'sf-ad-others' }, 'Supporting bouts to be announced') : null];
  const foot = h('p', { class: 'sf-ad-foot' }, h('b', {}, `Admission ${admission(b.price)}`), h('span', {}, `Tickets at the box office, ${b.venue.street}`));
  return h('figure', { class: `sf-ad-clip${classicNight ? ' classic' : ''}`, id: 'sf-ad', 'aria-label': `${paperName(game!.world.towns[0]?.name ?? 'Harbor City')} ad, ${dayName(thu)}, ${dateFull(thu)}` },
    h('p', { class: 'sf-clip-mast' }, paperName(game!.world.towns[0]?.name ?? 'Harbor City'), h('span', { id: 'sf-ad-date' }, `${dayName(thu)}, ${dateFull(thu)}`)),
    h('div', { class: 'sf-ad' },
      classicNight
        ? [h('p', { class: 'sf-ad-presents' }, `${b.promotion} presents`), h('p', { class: 'sf-ad-band' }, b.event ?? classic()),
          h('div', { class: 'sf-ad-cols' }, h('div', { class: 'sf-ad-col' }, ...night, foot), h('div', { class: 'sf-ad-col' }, ...card)),
          raw(classicSkylineSvg(), 'sf-ad-skyline')]
        : [h('p', { class: 'sf-ad-word' }, 'Wrestling'), ...night, h('hr'), ...card, h('hr'), foot, h('p', { class: 'sf-ad-sign' }, b.promotion)]));
}
/** One change of bill on the night (I202): who came in for whom, by slot. */
function changeLine(b: ShowBill, x: BillChange): string {
  const slot = slotName(b.bouts.findIndex((y) => y.id === x.id), b.bouts.length).toLowerCase();
  if (!x.now) return `${x.was[0]} vs ${x.was[1]}, the ${slot}, did not take place.`;
  const gone = x.was.filter((n) => !x.now!.includes(n)), came = x.now.filter((n) => !x.was.includes(n));
  return gone.length === 1 && came.length === 1 ? `${came[0]} replaced ${gone[0]} in the ${slot}, against ${x.now.find((n) => n !== came[0])}.` : `${x.now[0]} vs ${x.now[1]} in place of ${x.was[0]} vs ${x.was[1]}, the ${slot}.`;
}
const changeLines = (b: ShowBill, r: WeekReport): string[] => billChanges(b, r).map((x) => changeLine(b, x));
/**
 * A substitute in the main event at the home arena (D167 slice 3): the bill as advertised, the change, and each side of
 * the marquee's VS as billed and as it went up. Only the main event is on the marquee, so only its change is drawn there;
 * any other change of bill is on the Show File's slip alone.
 */
function mainSwap(r: WeekReport): { bill: ShowBill; change: BillChange; left: MarqueeSide; right: MarqueeSide; big: Night } | null {
  const big = r.nights.find((n) => n.kind !== 'loop');
  if (!big || big.town !== homeTown() || big.capacity <= 0) return null;
  const bill = billOfWeek(r.week), main = bill?.bouts[0];
  if (!bill?.advertised || !main) return null;
  const change = billChanges(bill, r).find((x) => x.id === main.id && x.now);
  if (!change?.now) return null;
  const came = change.now.filter((n) => !change.was.includes(n));
  let k = 0;
  const side = (was: string): MarqueeSide => (change.now!.includes(was) || !came[k] ? { was: marqueeName(was) } : { was: marqueeName(was), now: marqueeName(came[k++]!) });
  const left = side(change.was[0]), right = side(change.was[1]);
  return left.now !== undefined || right.now !== undefined ? { bill, change, left, right, big } : null;
}
/** The marquee after the change, as a picture: revealed once on the results (`still` false), the still everywhere else. */
function marqueeSwapArt(r: WeekReport, still: boolean, cls = ''): HTMLElement | null {
  const x = mainSwap(r);
  if (!x) return null;
  const anim = !still && firstReveal(`marquee:${r.week}`);
  const svg = marqueeSwapSvg({ key: `w${r.week}`, top: marqueeLines().top, left: x.left, right: x.right,
    label: `The ${x.big.town} marquee after a change of bill: ${changeLine(x.bill, x.change)}` });
  return raw(svg, `venue-pic${cls ? ` ${cls}` : ''}${anim ? ' pv-anim' : ''}`);
}
/** On the results of a home Saturday with a substitute in the main event: the name changed on the marquee, once. */
function marqueeChange(r: WeekReport): HTMLElement | null {
  const x = mainSwap(r), art = x ? marqueeSwapArt(r, false) : null;
  if (!x || !art) return null;
  const title = x.big.kind === 'tentpole' ? classic() : `Saturday in ${x.big.town}`;
  return h('figure', { class: 'marquee-change', id: 'marquee-change', onclick: (e: Event) => skipReveal(e.currentTarget as HTMLElement) },
    art,
    h('figcaption', { class: 'mc-copy' },
      h('span', { class: 'label' }, `Change of bill · ${title}`),
      h('b', { id: 'mc-line' }, changeLine(x.bill, x.change)),
      h('button', { class: 'link', id: 'mc-file', onclick: () => openShow(r.week, 'mc-file') }, ic('ticket', 13), 'Show File: the change of bill')));
}
/**
 * The box office's tally for the night (I202): the paid house against the seats, the price and the gate, set against
 * the last show in the same hall and its best house before tonight.
 */
function boxOffice(r: WeekReport, night: Night, b: ShowBill): HTMLElement {
  const here = (n: Night) => (night.townId && n.townId ? n.townId === night.townId : n.town === night.town);
  const earlier = game!.reports.filter((x) => x.week < r.week).flatMap((x) => x.nights.filter(here).map((n) => ({ week: x.week, n })));
  const last = earlier.at(-1);
  const best = earlier.reduce<(typeof earlier)[number] | null>((b, x) => (!b || x.n.attendance > b.n.attendance ? x : b), null);
  const record = best !== null && night.attendance > best.n.attendance;
  const when = (x: { week: number; n: Night }) => nightLabel(x.week, x.n.day as Weekday);
  const pct = night.capacity > 0 ? Math.round((100 * night.attendance) / night.capacity) : 0;
  const diff = last ? night.attendance - last.n.attendance : 0;
  const row = (k: string, v: HTMLElement | string, id?: string) => h('tr', id ? { id } : {}, h('th', { scope: 'row' }, k), h('td', { class: 'num' }, v));
  return h('section', { class: 'sf-tally', id: 'sf-tally', 'aria-labelledby': 'sf-tally-title' },
    h('h3', { id: 'sf-tally-title' }, ic('ticket', 14), 'Box office'),
    h('table', {},
      row('Paid attendance', `${night.attendance.toLocaleString('en-US')} of ${night.capacity.toLocaleString('en-US')} · ${pct}%`, 'sf-house'),
      row('Admission', admission(b.price), 'sf-admission'),
      row('Gate', dollars(night.gate), 'sf-gate'),
      last ? row('Last visit', `${when(last)}: ${last.n.attendance.toLocaleString('en-US')} (${diff === 0 ? 'even' : `${diff > 0 ? '+' : '−'}${Math.abs(diff).toLocaleString('en-US')}`})`, 'sf-last') : null,
      record ? row('House record', h('b', { class: 'good' }, ic('star', 12), 'A new house record'), 'sf-record')
        : best ? row('House record', `${best.n.attendance.toLocaleString('en-US')}, ${when(best)}`, 'sf-record') : null));
}
/**
 * The visiting star's part in a week (D192 paper): which of his dates it was (k, from 0) with the night's books, or
 * the first Saturday after he left (k = -1, `after`). Null for any other week or scenario.
 */
function visitorWeek(week: number): { id: string; a: Attraction; k: number; after: boolean; show: World['history'][number]['shows'][number] | undefined } | null {
  const g = game!, id = g.scenario.visitor, a = id ? g.world.wrestlers[id]?.attraction : undefined;
  const worked = a?.worked ?? [];
  if (!id || !a?.deal || !worked.length) return null;
  const show = g.world.history.find((x) => x.week === week)?.shows.find((sh) => sh.kind !== 'loop');
  const k = worked.indexOf(week), last = Math.max(...worked);
  const after = k < 0 && week > last && !g.reports.some((x) => x.week > last && x.week < week && x.nights.some((n) => n.kind !== 'loop' && n.capacity > 0));
  return k >= 0 || after ? { id, a, k, after, show } : null;
}
/** The Courier's line on him that week: the house he drew, or the first house without him. */
function visitorCourier(week: number, town: string, attendance: number): string | null {
  const v = visitorWeek(week);
  if (!v) return null;
  if (v.k >= 0) return courierVisitorLine(nameOf(v.id), v.k, v.a.dates ?? (v.a.worked ?? []).length, town, attendance);
  const ds = visitorDates(game!.world, v.id);
  return ds.length ? courierAfterLine(nameOf(v.id), town, attendance, Math.round(ds.reduce((s, d) => s + d.attendance, 0) / ds.length)) : null;
}
/** The accountant's settlement of his date (D192 paper): what came in, what went out, and what the office kept. */
function settlementSlip(week: number): HTMLElement | null {
  const v = visitorWeek(week);
  if (!v || v.k < 0 || !v.show) return null;
  const rows = settlementRows(v.show, v.a.deal!, v.a.lossAgreed?.week === week ? v.a.lossAgreed.fee : 0, nameOf(v.id));
  const money = (c: number) => `${c < 0 ? '−' : ''}${dollars(Math.abs(c))}`;
  return h('section', { class: 'sf-tally sf-settle', id: 'sf-settlement', 'aria-labelledby': 'sf-settle-title' },
    h('h3', { id: 'sf-settle-title' }, ic('books', 14), 'The accountant\'s settlement'),
    h('table', {}, rows.map((x) => h('tr', { id: `sf-settle-${x.key}`, ...(x.key === 'net' ? { class: 'total' } : {}) },
      h('th', { scope: 'row' }, x.label), h('td', { class: `num${x.key === 'net' && x.cents < 0 ? ' bad' : ''}` }, money(x.cents))))));
}
/** The Courier's clipping of the night (I202): the morning's headline and lead, with its photograph. */
function clipping(r: WeekReport, night: Night): HTMLElement {
  const f = featuredBout(night);
  const ids = f ? f.m.ids ?? [idByName(f.m.a), idByName(f.m.b)] : null;
  const sun = morningAfter(r.week);
  return h('figure', { class: 'sf-clip', id: 'sf-clip' },
    h('p', { class: 'sf-clip-mast' }, paperName(game!.world.towns[0]?.name ?? 'Harbor City'), h('span', {}, `${dayName(sun)}, ${dateFull(sun)}`)),
    h('p', { class: 'sf-clip-head' }, frontHeadline(r)),
    ((x) => (x ? h('p', { class: 'sf-clip-kick', id: 'sf-clip-visitor' }, x) : null))(visitorCourier(r.week, night.town, night.attendance)),
    ids?.[0] && ids[1] ? raw(courierPhotoSvg([{ id: ids[0], ...portraitOpts(ids[0]) }, { id: ids[1], ...portraitOpts(ids[1]) }], `Photograph: ${f!.m.a} and ${f!.m.b}`), 'sf-clip-pic') : null,
    h('figcaption', {}, weekHeadline(r, forecastMisses(r))),
    // How he won (D196): the main event's deciding fall first, then the photographed bout's when it stole the show.
    ...[...new Set([night.matches.at(-1), f?.m])].flatMap((m, k) => { const w = m ? winnerIdOf(m) : null; return m?.fall && w ? [h('p', { class: 'sf-clip-fall', id: `sf-clip-fall-${k}` }, fallLine(m.winner!, m.fall, m.minutes, pro(w)))] : []; }));
}
/**
 * A big night's Show File (I202): its bill as a wall poster or a handbill, from the same booking; after the night, any
 * change of bill, the box office's tally and the Courier's clipping. Before the week runs, the bill is a proof.
 */
function showFile(week: number): HTMLElement {
  const r = game!.reports.find((x) => x.week === week), bill = billOfWeek(week);
  if (!bill) return h('p', { id: 'dialog-title', tabindex: -1 }, 'There\'s no big show that week.');
  const night = r?.nights.find((n) => n.kind !== 'loop');
  const changes = r ? changeLines(bill, r) : [];
  const status = !r ? 'Proof: the card as it stands. It goes to the printer when you run the week.'
    : !bill.advertised ? 'Set from the night\'s card: this week ran before bills were kept.' : changes.length ? 'As advertised, with a change of bill on the night.' : 'As advertised.';
  const sheetBtn = (k: typeof showSheet, label: string) => h('button', { class: 'tab', id: `sf-${k}-tab`, 'aria-pressed': String(showSheet === k), onclick: () => { showSheet = k; pcTurned = null; dialogFocus = `sf-${k}-tab`; render(); } }, label);
  const issued = r ? cardsOfWeek(week).length > 0 : false;
  if (showSheet === 'cards' && !issued) showSheet = 'poster';
  return h('div', { class: 'sf' },
    h('header', { class: 'sf-head' },
      h('h2', { id: 'dialog-title', tabindex: -1 }, `${bill.event ?? (bill.kind === 'tentpole' ? 'The Classic' : 'Saturday night')} · ${dateLong(fromIsoDay(bill.date))}`),
      h('p', { class: 'note', id: 'sf-status' }, `${bill.venue.name}, ${bill.town} · ${status}`)),
    h('div', { class: 'tabs sf-tabs', role: 'group', 'aria-label': 'Printed piece' }, sheetBtn('poster', bill.kind === 'tentpole' ? 'Deluxe bill' : 'Wall poster'), sheetBtn('handbill', 'Handbill'), sheetBtn('ticket', 'Ticket'), sheetBtn('program', 'Program'), sheetBtn('ad', 'Courier ad'), issued ? sheetBtn('cards', 'Picture cards') : null),
    // A ticket and the Thursday ad carry no change of bill: the other pieces are snipe'd across a corner.
    showSheet === 'cards' ? cardsSheet(week) : h('div', { class: `sf-sheet sf-frame-${showSheet}${changes.length && showSheet !== 'ticket' && showSheet !== 'ad' ? ' sf-sniped' : ''}` },
      showSheet === 'poster' ? (bill.kind === 'tentpole' ? deluxeSheet(bill) : posterSheet(bill)) : showSheet === 'handbill' ? handbillSheet(bill) : showSheet === 'ticket' ? ticketSheet(bill, night) : showSheet === 'program' ? programSheet(bill) : adSheet(bill),
      changes.length && showSheet !== 'ticket' && showSheet !== 'ad' ? h('span', { class: 'sf-snipe', 'aria-hidden': 'true' }, 'Change of bill') : null),
    showSheet === 'ticket' ? h('p', { class: 'note sf-t-note', id: 'sf-ticket-note' }, ticketNote(bill, night)) : null,
    changes.length ? h('section', { class: 'sf-changes sf-slip', id: 'sf-changes', 'aria-labelledby': 'sf-changes-title' },
      h('h3', { id: 'sf-changes-title' }, 'Change of bill'),
      h('p', { class: 'sf-slip-lede' }, 'The management announces these changes to the card as advertised.'),
      h('ul', { class: 'plain' }, changes.map((x) => h('li', {}, x))),
      r ? marqueeSwapArt(r, true, 'sf-marquee') : null) : null,
    r && night ? h('div', { class: 'sf-after' }, boxOffice(r, night, bill), settlementSlip(week), clipping(r, night)) : null,
    r ? ((x) => (x ? h('figure', { class: 'sf-champ', id: 'sf-champ' }, championPhoto(x, false, 'sf-champ-pic'),
      h('figcaption', {}, h('span', { class: 'label' }, 'On the office wall'), h('b', {}, `${nameOf(x.holder)}, ${titleOf(game!.world)!.name}`), h('span', { class: 'note' }, wonLine(x)))) : null))(reignOf(r)) : null,
    // After a big show (I225): the way on to the results, and whether the file opens by itself next time.
    r ? h('div', { class: 'row sf-onward', id: 'sf-onward' },
      showFileFirst ? h('button', { class: 'primary', id: 'sf-continue', onclick: () => (document.getElementById('file-dialog') as HTMLDialogElement).close() }, 'On to the results') : null,
      h('label', { class: 'check-row', for: 'sf-auto' }, h('input', { type: 'checkbox', id: 'sf-auto', checked: showAutoOff(), onchange: (e: Event) => setShowAutoOff((e.target as HTMLInputElement).checked) }),
        h('span', {}, 'Don\'t open the Show File after big shows'))) : null);
}

/** A small count in words, as the desk says it: "five bouts". */
const countWord = (n: number): string => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
const listNames = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

function withBlowoff(m: MatchBooking, on: boolean): MatchBooking {
  const { blowoff: _b, ...rest } = m;
  return on ? { ...rest, blowoff: true } : rest;
}
function swap<T>(list: T[], i: number, j: number): T[] {
  const out = [...list]; [out[i], out[j]] = [out[j]!, out[i]!]; return out;
}

// ---- trouble ---------------------------------------------------------------------

const RECORD_WORDS = (x: Pronouns): Record<string, string> => ({ reliable: `${x.he} has always done business`, doubts: 'a mixed record', trouble: 'a record of trouble' });

/** The owner's own file on a wrestler: his office's grade estimates, Star Power, and his public record (never the truth). */
function fileOn(view: OwnerView, id: string, band?: string): HTMLElement | null {
  const r = view.roster.find((x) => x.id === id);
  if (!r) return null;
  return h('p', { class: 'file' }, h('b', {}, who(id), ': '),
    `ring ${grade(r.est.physicality)}, talk ${grade(r.est.storytelling)}, look ${grade(r.est.persona)} · star power ${Math.round(r.starPower)}`,
    (band ?? r.record) ? ` · ${RECORD_WORDS(pro(id))[band ?? r.record!] ?? band ?? r.record}` : '');
}

/** A refusal (D119 item 7): what he won't do, on which card, then four short answers, each with its consequence. */
/** Points, his share weight in each night's payoff (D156), to two places. */
const pointsText = (p: number) => offerablePoints(p).toFixed(2);
const MOOD_WORDS: Record<Mood, string> = { content: 'content here', steady: 'steady, neither happy nor sour', sour: 'sour on the promotion' };
const signed = (cents: number) => `${cents >= 0 ? '+' : '−'}${dollars(Math.abs(cents))}`;
type DealView = NonNullable<OwnerRosterEntry['deal']>;
/** His worth, by level (D157): Easy a figure, Normal a range to the nearest $5, Hard the booker's word. */
function worthText(dl: DealView, id: string): string {
  const x = pro(id), r = dl.worth / dl.guarantee;
  if (level() === 'easy') return `worth about ${dollars(dl.worth)} a week`;
  if (level() === 'standard') return `worth ${dollars(Math.max(100, Math.round((dl.worth * 0.85) / 500) * 500))}–${dollars(Math.round((dl.worth * 1.15) / 500) * 500)} a week`;
  return r > Math.exp(PAYROLL[1].UNDERPAY_U0) ? `the booker says ${x.he}'s underpaid` : r < 0.9 ? `the booker says ${x.he}'s well paid` : `the booker says ${x.his} pay is about right`;
}
/** Whether he's materially short, and whether it has started to tell on him (past the grace period). */
const shortOf = (dl: DealView): 'no' | 'short' | 'sore' => (dl.weeksShort > PAYROLL[1].UNDERPAY_GRACE ? 'sore' : dl.weeksShort > 0 ? 'short' : 'no');
/** The Roster's deal cell (D157): guarantee and points, the week it ends, and a mark when he's short. */
function dealCell(r: OwnerRosterEntry): HTMLElement | string {
  const dl = r.deal;
  if (!dl) return '—';
  const sh = shortOf(dl), x = pro(r.id);
  // A fold, not hover text, so a tap opens the why on a phone (Codex P3).
  const fix = r.status === 'active' && !r.leaving && dl.endsWeek > (game?.world.week ?? 0) + 1 + RAISE_CLEAR_WEEKS ? ` Raise ${x.him} at the Office to settle it.` : ' His deal comes up for renewal soon.';
  const why = `Paid well under ${x.his} worth for ${dl.weeksShort} week${dl.weeksShort === 1 ? '' : 's'}${sh === 'sore' ? `: it's telling on ${x.his} loyalty to the promotion` : `; after ${PAYROLL[1].UNDERPAY_GRACE} weeks it starts to tell on ${x.his} loyalty`}. ${Cap(worthText(dl, r.id))}.${fix}`;
  const mark = sh === 'no' ? null : h('details', { class: 'short-mark', id: `short-${r.id}` },
    h('summary', { class: `badge ${sh === 'sore' ? 'bad' : 'warn'}` }, sh === 'sore' ? 'Underpaid, sore' : 'Underpaid'), h('p', { class: 'note' }, why));
  // The mark on its own line, so it never runs into the next column (salary step 4's screenshots).
  return h('span', { class: 'stack deal-cell', style: 'gap: 0' }, h('span', { class: 'num' }, `${dollars(dl.guarantee)} · ${pointsText(dl.points)} pts`), h('span', { class: 'note', title: Cap(worthText(dl, r.id)) }, `to week ${wkNo(dl.endsWeek)}`), mark);
}

/**
 * A deal that ends this week (D156, D157; salary step 2): his deal now, his ask, what accepting does to the weekly payroll,
 * and what happens if he isn't renewed. The terms show on every level; the read on a counter follows the level: Easy an
 * estimate, Normal a range, Hard the booker's word.
 */
function renewalPanel(d: Extract<Decision, { kind: 'renewal' }>): HTMLElement {
  const s = d.situation, id = s.wrestlerId, x = pro(id), t = PAYROLL[1];
  const p0 = d.proposal;
  type Counter = { guarantee: number; points: number };
  const current = () => draftFor<Counter>(d.key, () => p0.kind === 'counter'
    ? { guarantee: p0.guarantee / 100, points: p0.points }
    : { guarantee: Math.max(t.FLOOR, Math.round((s.ask.guarantee * 0.9) / 100)), points: Math.round(s.ask.points * 0.95 * 100) / 100 });
  const draft = current();
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  // The offer, its problem and the office's read, for whatever is in the fields now.
  const assess = (c: Counter) => {
    const offer = { guarantee: Math.round(c.guarantee * 100), points: c.points };
    const problem = counterProblem(s.ask, offer);
    const est = problem ? null : counterEstimate(s.ask, { guarantee: offer.guarantee, points: counterPoints(s.ask, offer.points) } as never, s.mood, t);
    const read = !est ? null
      : level() === 'easy' ? `The office reckons ${x.he}'d take it about ${pct(est.mid)} of the time.`
      : level() === 'standard' ? `The office reckons ${x.he}'d take it somewhere between ${pct(est.low)} and ${pct(est.high)} of the time.`
      : `${bookerName()}: “${est.mid >= 0.7 ? `${x.He}'ll take that.` : est.mid >= 0.4 ? `${x.He} might take that. ${x.He} might not.` : `${x.He} won't take that.`}”`;
    return { offer, problem, read };
  };
  const now = assess(draft);
  const lineOf = (a: ReturnType<typeof assess>) => a.problem ? h('p', { class: 'error', id: 'counter-problem' }, `${Cap(a.problem)}.`) : h('p', { class: 'note', id: 'counter-read' }, a.read);
  const offerLabel = (a: ReturnType<typeof assess>) => `Offer ${dollars(a.offer.guarantee)} a week and ${pointsText(a.offer.points)} points`;
  const title = game!.world.promotion?.title?.name ?? 'championship';
  const gone = `${x.He} works this week as advertised, on ${x.his} old deal, and leaves at the end of it.${s.holdsTitle ? ` The ${title} is vacated when ${x.he} goes.` : ''}`;
  const change = s.ask.guarantee - s.deal.guarantee;
  const advice = p0.kind === 'accept' ? `Sign ${x.him}. We can carry it.` : p0.kind === 'let_go' ? `Let ${x.him} go. We can't carry what ${x.he}'s asking, and the card can spare ${x.him}.` : `Offer ${x.him} less: ${dollars(p0.guarantee)} a week and ${pointsText(p0.points)} points.`;
  // Typing keeps the draft and patches the read and the offer button in place, with no re-render: the next tap lands
  // on the same button, so one tap sends the offer (salary review P2; a re-render on blur used to eat the first tap).
  const set = (patch: Partial<Counter>) => {
    const next = { ...current(), ...patch };
    setDraft(d.key, next, false);
    const a = assess(next);
    document.getElementById('counter-line')?.replaceChildren(lineOf(a));
    const btn = document.getElementById('renewal-counter') as HTMLButtonElement | null;
    if (btn) { btn.textContent = offerLabel(a); btn.disabled = a.problem !== null; }
  };
  const sendCounter = () => { const a = assess(current()); if (!a.problem) choose({ kind: 'counter', guarantee: a.offer.guarantee as never, points: a.offer.points })(); };
  const choose = (r: RenewalAnswer) => () => answer((a) => ({ ...a, renewals: { ...a.renewals, [d.key]: r } }));
  return h('div', { class: 'stack', id: 'renewal' },
    h('p', { class: 'versus face-off' }, h('span', { class: 'fo-side' }, face(id, 48), who(id))),
    h('p', { class: 'lead' }, `${nameOf(id)}'s deal ends this week. ${x.He} seems ${MOOD_WORDS[s.mood]}.`),
    h('table', { class: 'deal-terms', id: 'deal-terms' },
      h('tr', {}, h('th', {}, ''), h('th', { class: 'r' }, 'A week'), h('th', { class: 'r' }, 'Points')),
      h('tr', {}, h('td', {}, `${x.His} deal now`), h('td', { class: 'r num' }, dollars(s.deal.guarantee)), h('td', { class: 'r num' }, pointsText(s.deal.points))),
      h('tr', {}, h('td', {}, h('b', {}, `${x.His} ask, for ${t.TERM} weeks`)), h('td', { class: 'r num' }, h('b', {}, dollars(s.ask.guarantee))), h('td', { class: 'r num' }, h('b', {}, pointsText(s.ask.points))))),
    h('p', { class: 'note', id: 'deal-change' }, `Signing ${x.him} at ${x.his} ask changes the weekly payroll by ${signed(change)}${s.committed ? ` (${signed(s.committed)} already from this week's other renewals)` : ''}. Points are ${x.his} share of each night's payoff, beside ${x.his} place on the card.`),
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice}”`), h('p', { class: 'note' }, `${bookerName()}, your booker`)),
    h('div', { class: 'choices' },
      h('button', { id: 'renewal-accept', class: `choice${p0.kind === 'accept' ? ' suggested' : ''}`, onclick: choose({ kind: 'accept' }) },
        h('b', {}, `Sign ${x.him} at ${x.his} ask`), p0.kind === 'accept' ? h('span', { class: 'badge' }, 'Booker\'s advice') : h('span', {}), h('span', { class: 'note' }, `${dollars(s.ask.guarantee)} a week and ${pointsText(s.ask.points)} points, for a year.`)),
      h('button', { id: 'renewal-let-go', class: `choice${p0.kind === 'let_go' ? ' suggested' : ''}`, onclick: choose({ kind: 'let_go' }) },
        h('b', {}, `Let ${x.him} go`), p0.kind === 'let_go' ? h('span', { class: 'badge' }, 'Booker\'s advice') : h('span', {}), h('span', { class: 'note' }, gone))),
    h('fieldset', { class: `stack counter${p0.kind === 'counter' ? ' suggested' : ''}`, id: 'renewal-counter-box' }, h('legend', { class: 'label' }, `Or offer ${x.him} less${p0.kind === 'counter' ? ' · the booker\'s advice' : ''}`),
      h('div', { class: 'row' },
        h('label', { for: 'counter-guarantee' }, 'A week $', h('input', { type: 'number', id: 'counter-guarantee', min: 1, step: 1, max: s.ask.guarantee / 100, value: String(draft.guarantee), 'aria-describedby': 'counter-line', oninput: (e: Event) => set({ guarantee: Number((e.target as HTMLInputElement).value) }) })),
        h('label', { for: 'counter-points' }, 'Points ', h('input', { type: 'number', id: 'counter-points', min: 0.01, step: 0.01, max: offerablePoints(s.ask.points), value: String(draft.points), 'aria-describedby': 'counter-line', oninput: (e: Event) => set({ points: Number((e.target as HTMLInputElement).value) }) }))),
      h('div', { id: 'counter-line', 'aria-live': 'polite' }, lineOf(now)),
      h('p', { class: 'note' }, `If ${x.he} turns it down: ${gone.charAt(0).toLowerCase()}${gone.slice(1)}`),
      h('button', { class: 'primary', id: 'renewal-counter', disabled: now.problem !== null, onclick: sendCounter }, offerLabel(now))),
    h('details', { class: 'files' }, h('summary', {}, `Your file on ${x.him}`), fileOn(d.view, id)));
}

/** How a wrestler talks on the air, in words (D166): from the 0–1 figure the station's audience reads. */
const talkWords = (t: number) => t >= 0.7 ? 'a natural on the microphone' : t >= 0.55 ? 'good on the microphone' : t >= 0.4 ? 'gets by on the microphone' : 'stiff on the microphone';
/** What airing a bout with this finish does in the towns the station reaches (D166). */
const airedFinish = (f: FinishType) => f === 'clean' ? 'Settles it on the air. Towns that see it won\'t pay as much to see them again for two weeks.'
  : f === 'dirty' ? 'Settles it on the air, with an argument left over: it costs the rematch about half what a clean finish does.'
  : 'Builds it: towns that see it want the rematch.';
/** The station's run so far: episodes aired, the latest audience, and the figure it judges by (D166). */
function stationLine(tv: Television): string {
  const eps = tv.episodes, last = eps.at(-1), season = tv.rolling && tv.status === 'renewed';
  const s = stationScore(season ? seasonEpisodes(tv) : eps), by = tv.status === 'pilot' ? tv.decide : season ? tv.until : null;
  if (!last) return `No episodes yet. ${tv.station.name} judges the pilot's last ${JUDGED_EPISODES} episodes at the end of ${wkDated(tv.decide)}: an average audience of ${score2(RENEW_BAR)} or better renews it.`;
  // The same count as the Office, the Books and the desk (D184).
  const now = game!.world.week + 1, r = renewalCount(tv, now);
  if (r) return `${eps.length} episode${eps.length === 1 ? '' : 's'} aired; last week's audience ${last.audience.toFixed(1)}. ${Cap(renewalStatus(r, now))}${now < r.first ? '' : `, decided at the end of ${wkDated(r.by)}`}.`;
  if (season && !s.episodes) return `${eps.length} episode${eps.length === 1 ? '' : 's'} aired; last week's audience ${last.audience.toFixed(1)}. This season is judged on its last ${JUDGED_EPISODES} episodes at the end of ${wkDated(tv.until)}: ${score2(RENEW_BAR)} or better renews it.`;
  return `${eps.length} episode${eps.length === 1 ? '' : 's'} aired; last week's audience ${last.audience.toFixed(1)}. The last ${Math.min(JUDGED_EPISODES, season ? s.episodes : eps.length)}${season ? ' this season' : ''} average ${score2(s.score)}${by !== null ? `, against the ${score2(RENEW_BAR)} the station wants by the end of ${wkDated(by)}` : ''}.`;
}
/** Where the sandbox's station stands (D174), for the Books: the deal, or when it might write again. */
function stationStatus(tv: Television): string {
  const g = game!, now = g.world.week + 1, m = g.world.tvMarket, home = g.world.towns.find((t) => t.id === Object.entries(tv.station.reach).sort((a, b) => b[1] - a[1])[0]?.[0])?.name ?? 'the home town';
  const again = m && !tvActive(tv, now) ? ` It may write again from ${wkDated(Math.max(m.next, now))} if ${home} keeps drawing.` : '';
  switch (tv.status) {
    case 'offered': return `Its offer is waiting for your answer at the Office in ${wkDated(tv.offered)}: a pilot from ${wkDated(tv.from)}.`;
    case 'pilot': return now < tv.from ? `The pilot starts in ${wkDated(tv.from)}; the station decides at the end of ${wkDated(tv.decide)}.` : `The pilot: the station decides at the end of ${wkDated(tv.decide)}. You can take it off the air at the Office.`;
    case 'renewed': return `Renewed to the end of ${wkDated(tv.until)}, when it judges the season's last ${JUDGED_EPISODES} episodes and renews for another ${SEASON_WEEKS} weeks or passes.`;
    case 'passed': return `It passed on the show.${again}`;
    case 'declined': return `You declined its offer.${again}`;
    case 'cancelled': return `You took the show off the air.${again}`;
  }
}

type BroadcastDecision = Extract<Decision, { kind: 'broadcast' }>;
/** The loop bout the owner marked Consider for TV this week, on the card the station tapes (the Channel 6 review). */
function tvFlagged(d: BroadcastDecision): MatchBooking | undefined {
  const f = game!.tvFlag;
  return f && f.week === game!.world.week + 1 ? d.card.matches.find((m) => samePairs(m.wrestlers, f.pair)) : undefined;
}
/** Where the desk starts: the owner's flagged bout with the booker's speaker, or the booker's pick. */
function deskStart(d: BroadcastDecision): BroadcastPick {
  const f = tvFlagged(d);
  return f ? { matchId: f.id, interview: d.proposal.interview } : d.proposal;
}
/**
 * The builder's Consider for TV (the Channel 6 review): mark a loop bout for the broadcast desk, where it starts as the
 * owner's pick beside the booker's; marked, it says what airing its finish does. Play ahead and the booker's hand-off
 * keep the booker's pick.
 */
function tvConsider(pair: readonly [string, string], finish: FinishType | undefined, bookers: FinishType | undefined, wk: number): HTMLElement | null {
  const g = game!, tv = g.world.tv;
  if (!tv || !onAir(tv, wk)) return null;
  const on = !!g.tvFlag && g.tvFlag.week === wk && samePairs(g.tvFlag.pair, pair);
  return h('div', { class: 'tv-consider', id: 'tv-consider-box' },
    h('button', { class: 'ghost', id: 'tv-consider', 'aria-pressed': String(on), onclick: () => {
      if (on) delete g.tvFlag; else g.tvFlag = { week: wk, pair: [pair[0], pair[1]] };
      save();
      const next = tvConsider(pair, finish, bookers, wk);
      if (next) { document.getElementById('tv-consider-box')?.replaceWith(next); document.getElementById('tv-consider')?.focus(); }
    } },
      ic('tv', 14), on ? `Considered for ${tv.station.name}` : `Consider for ${tv.station.name}`),
    h('p', { class: 'note', id: 'tv-consider-effect' }, on
      ? `${finish ? `If it airs: ${airedFinish(finish)}` : bookers ? `If it airs with the booker's finish: ${airedFinish(bookers)}` : 'Choose a finish to see what airing it does.'} After the cards it starts on the broadcast desk as your pick, beside the booker's.`
      : `Mark it to start the broadcast desk on this bout after the cards.`));
}
/** The week whose broadcast fold the owner opened: it stays open while he picks in it. */
let broadcastMoreWeek = 0;
/** The booker's star range for a bout on the week's loop card, as forecast when the cards were approved (null: none). */
function loopBoutStars(m: MatchBooking): { low: number; high: number } | null {
  const g = game!, f = g.forecast?.week === g.world.week + 1 ? g.forecast.value.bouts?.[m.id] : undefined;
  return f ? { low: f.low, high: f.high } : null;
}
/** A booked result on the air: a winner, clean or dirty (D166). */
const settlesOnAir = (m: MatchBooking) => m.finish === 'clean' || m.finish === 'dirty';
/**
 * The audience a pick could draw (the Channel 6 review), counted the way the station counts it (D166): the bout's stars
 * from the booker's forecast and a booked result, the talk, faces known in its home town, and last week's repeats.
 * A bout without a forecast gives none.
 */
/** The office's read of TV Presence for everyone on the desk's loop card (D178 slice 2b); empty without the rules. */
function deskReads(d: BroadcastDecision): Map<string, PresenceRead> {
  return game!.world.presence ? readsFor(game!.world, [...new Set(d.card.matches.flatMap((m) => m.wrestlers))]) : new Map();
}
function audienceOutlook(d: BroadcastDecision, pick: BroadcastPick): { low: number; high: number } | null {
  const tv = d.tv, wk = game!.world.week + 1;
  const m = pick.matchId === null ? undefined : d.card.matches.find((x) => x.id === pick.matchId);
  const home = stationHome(tv.station);
  const faces = [...(m ? m.wrestlers : []), ...(pick.interview ? [pick.interview] : [])];
  const familiar = faces.length && home ? faces.reduce((a, id) => a + (tv.recognition[id]?.[home] ?? 0), 0) / faces.length : 0;
  const last = tv.episodes.at(-1), lastWeek = last?.week === wk - 1;
  const rerunPair = !!(m && lastWeek && last!.bout && samePairs(m.wrestlers, last!.bout.wrestlers));
  const rerunVoice = !!(pick.interview && lastWeek && last!.interview?.wrestlerId === pick.interview);
  // Under the Presence rules the faces' Presence moves the audience: forecast from the office's read, not the truth.
  const reads = deskReads(d), mids = faces.map((id) => reads.get(id)).filter((r): r is PresenceRead => !!r).map((r) => 0.5 + readMid(r) / 100);
  const presence = game!.world.presence && mids.length ? AUDIENCE.presence * (mids.reduce((a, v) => a + v, 0) / mids.length - 1) : 0;
  const fixed = AUDIENCE.base + presence + (pick.interview ? AUDIENCE.talk * (d.talk[pick.interview] ?? 0) : 0) + AUDIENCE.familiar * familiar
    - (rerunPair ? AUDIENCE.rerunPair : 0) - (rerunVoice ? AUDIENCE.rerunVoice : 0);
  if (!m) return { low: fixed, high: fixed };
  const st = loopBoutStars(m);
  if (!st) return null;
  const won = settlesOnAir(m) ? AUDIENCE.decisive : 0;
  return { low: fixed + AUDIENCE.perStar * st.low + won, high: fixed + AUDIENCE.perStar * st.high + won };
}
/** The outlook in words (Hard) or as a range (Easy, Normal), against the station's bar. */
function outlookText(o: { low: number; high: number } | null): string | null {
  if (!o) return null;
  if (blind()) {
    const mid = (o.low + o.high) / 2;
    return mid >= RENEW_BAR + 1.5 ? 'Likely a strong audience' : mid >= RENEW_BAR - 1.5 ? 'Likely about what the station wants' : mid >= RENEW_BAR - 5 ? 'Likely under what the station wants' : 'Likely a small audience';
  }
  const a = o.low.toFixed(1), b = o.high.toFixed(1);
  return a === b ? `Audience about ${a}` : `Audience about ${a}–${b}`;
}
/** Where the broadcast stands in the station's calendar (the Channel 6 review): the pilot's auditions, then its judged six. */
function tvPhase(tv: Television, wk: number): { label: string; note: string | null; judged: boolean } {
  const range = (a: number, b: number) => `weeks ${wkNo(a)}–${wkNo(b)}`;
  if (tv.status === 'pilot') {
    const first = tv.decide - JUDGED_EPISODES + 1;
    if (wk < first) return { label: 'Early pilot · Pilot auditions', judged: false, note: `Renewal is decided by ${range(first, tv.decide)}: the station judges those ${countWord(JUDGED_EPISODES)} episodes' average audience. These try out who draws and make your wrestlers known before then.` };
    return { label: `Renewal window · Episode ${wk - first + 1} of ${JUDGED_EPISODES}`, judged: true, note: null };
  }
  if (tv.status === 'renewed' && tv.rolling) {
    const first = tv.until - JUDGED_EPISODES + 1;
    if (wk >= first) return { label: `Renewal window · Episode ${wk - first + 1} of ${JUDGED_EPISODES}`, judged: true, note: null };
    return { label: 'Renewed season', judged: false, note: `The next season is decided by ${range(first, tv.until)}.` };
  }
  return { label: `Renewed · on the air to week ${wkNo(tv.until)}`, judged: false, note: null };
}
/** What tonight's episode needs, in the judged six (the Channel 6 review): the same count as every screen (D184). */
function tonightNeeds(tv: Television, wk: number): string | null {
  const r = renewalCount(tv, wk);
  return r && wk >= r.first ? `${Cap(renewalLine(r))}.` : null;
}
/**
 * The September big show from the desk (the Channel 6 review), in the two weeks before it and its own: when it is, who
 * likely headlines, and which broadcasts reach its gate (a gate counts the two weeks of television before it).
 */
function septemberShow(tv: Television, wk: number): { gap: number; when: string; feuds: Array<{ a: string; b: string }> } | null {
  const B = CHANNEL_SIX.endWeek, gap = B - wk;
  if (!tvRun() || tv.status !== 'renewed' || gap < 0 || gap > AFTERGLOW.length) return null;
  const night = weekNights(calendarWeek(B)).find((x) => x.card === 'big');
  if (!night) return null;
  const when = `${nightLabel(B, night.day)} in ${game!.world.towns[night.townIndex]?.name ?? ''}`;
  // The likely headliners: the two hottest running feuds by the booker's heat estimate, the pairs he keeps off a result
  // on the air (the engine's own rule, I234).
  const view = bookerOf(game!.world);
  const feuds = view ? likelyHeadliners(view.pairs).map(([a, b]) => ({ a, b })) : [];
  return { gap, when, feuds };
}
function septemberLeadUp(tv: Television, wk: number): HTMLElement | null {
  const sh = septemberShow(tv, wk);
  if (!sh) return null;
  const { gap, when, feuds } = sh;
  const reach = gap === 0 ? `Its gate counts the last two weeks' broadcasts, not tonight's: tonight's episode reaches no paid date before the season ends.`
    : `Its gate counts the two weeks of broadcasts before it: tonight's reaches it ${gap === 1 ? 'at full strength' : `at ${Math.round(AFTERGLOW[1]! * 100)}% (next week's at full)`}.`;
  return h('div', { class: 'bc-stakes', id: 'broadcast-september' },
    h('p', {}, h('b', {}, `September's big show: ${when}. `), reach),
    gap > 0 && feuds.length ? h('p', {}, `Likely headliners: ${feuds.map((f) => `${nameOf(f.a)} vs ${nameOf(f.b)}`).join(' or ')}. To sell them on the air, let one of them talk or air them without a result; a clean result between them now settles it in the station's towns before the show, so the booker won't air one.`) : null);
}

/**
 * The week's broadcast (D166, D172; the Channel 6 review): where the pilot stands and what tonight needs, then a
 * shortlist (the booker's pick, an alternative for a different reason, and an interview only), each with its finish,
 * the audience it could draw and what it helps; every bout and speaker stay a fold away.
 */
function broadcastPanel(d: BroadcastDecision): HTMLElement {
  const tv = d.tv, wk = game!.world.week + 1, ms = d.card.matches, n = ms.length;
  const pick = draftFor<BroadcastPick>(d.key, () => deskStart(d));
  const night = weekNights(calendarWeek(wk)).find((x) => x.card === 'loop');
  const town = night ? game!.world.towns[night.townIndex]?.name : undefined;
  const reached = Object.entries(tv.station.reach).filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).map(([id]) => game!.world.towns.find((t) => t.id === id)?.name ?? id);
  const set = (patch: Partial<BroadcastPick>) => setDraft(d.key, { ...pick, ...patch });
  const ep = tv.episodes.length + 1;
  const what = tv.status === 'renewed' ? `episode ${ep}, on the renewed deal` : `pilot episode ${ep}`;
  const pm = ms.find((m) => m.id === d.proposal.matchId);
  const advice = [pm ? `Put ${nameOf(pm.wrestlers[0])} and ${nameOf(pm.wrestlers[1])} on: keep the main event for the house.` : 'Keep the bouts off the air this week.', d.proposal.interview ? `Let ${nameOf(d.proposal.interview)} talk.` : ''].filter(Boolean).join(' ');
  const voices = Object.keys(d.talk).sort((a, b) => d.talk[b]! - d.talk[a]! || (nameOf(a) < nameOf(b) ? -1 : 1));
  const mineNow = pick.matchId !== d.proposal.matchId || pick.interview !== d.proposal.interview;
  const air = () => answer((a) => ({ ...a, broadcast: pick }));
  const easy = level() === 'easy';
  const phase = tvPhase(tv, wk), needs = phase.judged ? tonightNeeds(tv, wk) : null;
  const slotWord = (m: MatchBooking) => { const sl = positionLabel(ms.indexOf(m), n); return sl === 'main' ? 'main event' : sl === 'semi' ? 'semi-main' : sl === 'opener' ? 'opener' : `${sl} bout`; };
  const net = tv.production - tv.pilotFee;
  const offAir = tv.status === 'pilot' ? `Keeps every finish off TV · ${dollars(net)} net pilot cost` : 'Keeps every finish off TV';
  // The next big show the station's towns can see in the next two weeks: a paid date a tease builds toward.
  const ahead = [1, 2].map((k) => wk + k).find((w) => calendarWeek(w).isBigShowWeek);
  const bigNight = ahead ? weekNights(calendarWeek(ahead)).find((x) => x.card === 'big') : undefined;
  const bigTown = bigNight ? game!.world.towns[bigNight.townIndex] : undefined;
  const paidAhead = ahead && bigNight && bigTown && (tv.station.reach[bigTown.id] ?? 0) > 0 ? `${nightLabel(ahead, bigNight.day)} in ${bigTown.name}` : null;
  const sept = septemberShow(tv, wk);
  const headliner = (m: MatchBooking) => !!sept && sept.gap > 0 && sept.feuds.some((f) => samePairs([f.a, f.b], m.wrestlers));
  const helps = (p: BroadcastPick): string => {
    const m = p.matchId === null ? undefined : ms.find((x) => x.id === p.matchId);
    const parts: string[] = [];
    if (!m) parts.push(offAir);
    else if (settlesOnAir(m) && headliner(m)) parts.push(`Settles a likely headliner of September's big show before it: the station's towns pay less to see ${nameOf(m.wrestlers[0])} and ${nameOf(m.wrestlers[1])} again`);
    else if (settlesOnAir(m)) parts.push(`Makes ${nameOf(m.plannedWinner)} known; settles ${nameOf(m.wrestlers[0])} and ${nameOf(m.wrestlers[1])} in the station's towns for two weeks`);
    else parts.push(`Builds ${nameOf(m.wrestlers[0])} and ${nameOf(m.wrestlers[1])} toward ${paidAhead ? `${paidAhead}, if they meet there` : 'their rematch in the station\'s towns'}`);
    if (p.interview) parts.push(`sells ${nameOf(p.interview)}'s bouts there`);
    return parts.join(' · ');
  };
  // The shortlist: his pick, one bout for the other reason (a result where his builds, a tease where his settles), and an
  // interview only. A bout keeps his speaker.
  const mid = (m: MatchBooking) => { const st = loopBoutStars(m); return st ? st.low + st.high : 0; };
  const others = ms.filter((m) => m.id !== d.proposal.matchId);
  const best = (xs: MatchBooking[]) => [...xs].sort((x, y) => mid(y) - mid(x) || ms.indexOf(y) - ms.indexOf(x))[0];
  const result = best(others.filter(settlesOnAir)), tease = best(others.filter((m) => !settlesOnAir(m)));
  const alt = pm && settlesOnAir(pm) ? tease ?? result : result ?? tease;
  const titleOf = (m: MatchBooking | undefined, same: boolean) => !m ? 'Interview only' : settlesOnAir(m) ? (same ? `Air the ${slotWord(m)} instead` : 'Give the station a result') : `Tease ${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`;
  // The owner's flagged bout leads, marked his, with the booker's pick beside it (answered: preselect it on the desk).
  const flagged = tvFlagged(d), yours = flagged && flagged.id !== d.proposal.matchId ? flagged : undefined;
  const options: Array<{ key: string; matchId: string | null; title: string; mark: string | null }> = [];
  if (yours) options.push({ key: 'yours', matchId: yours.id, title: titleOf(yours, !!pm && settlesOnAir(pm) === settlesOnAir(yours)), mark: 'Your pick' });
  options.push({ key: 'booker', matchId: d.proposal.matchId, title: titleOf(pm, false), mark: 'Booker\'s pick' });
  if (alt && !yours) options.push({ key: 'alt', matchId: alt.id, title: titleOf(alt, !!pm && settlesOnAir(pm) === settlesOnAir(alt)), mark: null });
  if (d.proposal.matchId !== null) options.push({ key: 'talk', matchId: null, title: 'Interview only', mark: null });
  const inList = options.some((o) => o.matchId === pick.matchId);
  // Who talks (the Channel 6 review): each likely speaker's talk, what he's selling, whether the station's towns know him
  // and whether he spoke last week. The booker's speaker, the best talkers and the chosen bout's two; the rest in the fold.
  const home = stationHome(tv.station), homeName = game!.world.towns.find((t) => t.id === home)?.name ?? 'the home town';
  const lastEp = tv.episodes.at(-1), spokeLast = (id: string) => lastEp?.week === wk - 1 && lastEp.interview?.wrestlerId === id;
  const knownIn = (id: string) => { const v = home ? tv.recognition[id]?.[home] ?? 0 : 0; return v >= 0.5 ? `well known in ${homeName}` : v >= 0.25 ? `known in ${homeName}` : v >= 0.05 ? `a familiar face in ${homeName}` : 'not yet known on television'; };
  const pickBout = pick.matchId === null ? undefined : ms.find((m) => m.id === pick.matchId);
  // TV Presence (D178 slice 2b): the office's read of each wrestler on the card, and the one it reads best on camera
  // among the speakers, so the owner can try him.
  const reads = deskReads(d);
  const camera = [...reads.entries()].sort((a, b) => readMid(b[1]) - readMid(a[1]) || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  const cands = [...new Set([d.proposal.interview, ...voices.slice(0, 3), ...(camera ? [camera] : []), ...(pickBout ? pickBout.wrestlers : [])].filter((x): x is string => !!x))].slice(0, 6);
  const presFact = (id: string) => { const r = reads.get(id); return r ? `TV Presence ${presenceLine(r, pro(id)).grade}${id === camera ? ', the best read on the card' : ''}` : null; };
  const speakers = () => h('fieldset', { class: 'stack', id: 'broadcast-speakers' }, h('legend', { class: 'label' }, 'Who talks'),
    cands.map((id) => {
      const bout = ms.find((m) => m.wrestlers.includes(id)), opp = bout ? (bout.wrestlers[0] === id ? bout.wrestlers[1] : bout.wrestlers[0]) : null;
      const facts = [blind() ? null : `+${(AUDIENCE.talk * (d.talk[id] ?? 0)).toFixed(1)} audience`, presFact(id), bout && opp ? `sells the ${slotWord(bout)} with ${nameOf(opp)}` : null, knownIn(id), spokeLast(id) ? `spoke last week (−${AUDIENCE.rerunVoice} for the repeat)` : null].filter(Boolean).join(' · ');
      return h('label', { class: 'bc-row', for: `bc-speaker-${id}` },
        h('input', { type: 'radio', name: 'bc-speaker', id: `bc-speaker-${id}`, checked: pick.interview === id, onchange: () => set({ interview: id }) }),
        h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, nameOf(id)), h('span', { class: 'bc-meta' }, ` · ${talkWords(d.talk[id] ?? 0)}`), id === d.proposal.interview ? [' ', h('span', { class: 'badge' }, 'Booker\'s pick')] : null),
          h('span', { class: 'bc-effect' }, facts)));
    }),
    h('label', { class: 'bc-row', for: 'bc-speaker-none' },
      h('input', { type: 'radio', name: 'bc-speaker', id: 'bc-speaker-none', checked: pick.interview === null, onchange: () => set({ interview: null }) }),
      h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, 'No interview')), h('span', { class: 'bc-effect' }, `Gives up to ${AUDIENCE.talk} points of audience.`))));
  const boutPresence = (m: MatchBooking) => { const a = reads.get(m.wrestlers[0]), b = reads.get(m.wrestlers[1]); return a && b ? ` · TV Presence ${presenceLine(a, pro(m.wrestlers[0])).grade} and ${presenceLine(b, pro(m.wrestlers[1])).grade}` : ''; };
  const line = (p: BroadcastPick) => {
    const m = p.matchId === null ? undefined : ms.find((x) => x.id === p.matchId);
    return [m ? `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])} · ${slotWord(m)} · ${nameOf(m.plannedWinner)} wins ${FINISH_WORDS[m.finish] ?? m.finish}` : 'No bout', p.interview ? `${nameOf(p.interview)} talks` : 'no interview'].join(' · ');
  };
  return h('div', { class: 'stack', id: 'broadcast' },
    h('p', { class: 'lead' }, `${tv.station.name} tapes ${night ? dayName(nightDate(wk, night.day)) : 'the loop card\'s first night'}${town ? ` in ${town}` : ''} for ${what}: one bout and one interview from the loop card.`),
    h('div', { class: 'bc-phase', id: 'broadcast-phase' }, h('b', { class: 'label' }, phase.label), phase.note ? h('p', { class: 'note' }, phase.note) : null,
      needs ? h('p', { id: 'broadcast-need' }, needs) : null),
    septemberLeadUp(tv, wk),
    tv.episodes.length ? h('p', { class: 'note', id: 'station-line' }, needs ? `Last week's audience ${tv.episodes.at(-1)!.audience.toFixed(1)}.` : stationLine(tv)) : null,
    h('div', { class: easy ? 'bc-stakes' : 'note', id: 'broadcast-stakes' },
      h('p', {}, `The station reaches ${reached.join(', ')}. A good episode draws a bigger audience and makes the wrestlers on it known there, which sells tickets.`),
      easy && game!.world.presence ? h('p', { id: 'broadcast-presence' }, 'TV Presence is how a wrestler comes across on a small screen, and it isn\'t talk: the better it is, the faster the towns get to know him, the more his interview sells and the more an appearance does for the pairing. The office reads it from his look and a little of his talk until he\'s been on, and better each time he is.') : null,
      easy ? h('p', {}, 'But what airs free is seen for free. A clean win on television settles a pairing in those towns, so they pay less to see it again for about two weeks; a dirty finish costs about half that. A DQ or a draw keeps them wanting the rematch, and an interview only builds. The booker airs the semi-main to keep the main event for the house.') : null),
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice}”`), h('p', { class: 'note' }, `${bookerName()}, your booker`)),
    h('div', { class: 'choices bc-options', id: 'broadcast-options', role: 'group', 'aria-label': 'What to air' },
      options.map((o) => {
        // A bout keeps the speaker chosen below (the Channel 6 review: the interview is a choice of its own).
        const op: BroadcastPick = { matchId: o.matchId, interview: pick.interview };
        const on = pick.matchId === o.matchId, out = outlookText(audienceOutlook(d, op));
        return h('button', { class: `choice bc-option${o.key === 'booker' ? ' suggested' : ''}`, id: `bc-option-${o.key}`, 'aria-pressed': String(on), onclick: () => set({ matchId: o.matchId }) },
          h('b', {}, o.title), o.mark ? h('span', { class: `badge${o.key === 'yours' ? ' mine' : ''}` }, o.mark) : h('span', {}),
          h('span', { class: 'note bc-o-what' }, line(op)),
          out ? h('span', { class: 'bc-o-outlook num' }, out) : null,
          h('span', { class: `note bc-o-helps${((m) => m && settlesOnAir(m) && headliner(m))(ms.find((x) => x.id === o.matchId)) ? ' bc-o-warn' : ''}` }, helps(op)));
      })),
    speakers(),
    h('details', { class: 'bc-more', id: 'broadcast-more', open: !inList || broadcastMoreWeek === wk, ontoggle: (e: Event) => { broadcastMoreWeek = (e.target as HTMLDetailsElement).open ? wk : 0; } },
      h('summary', {}, 'Every bout and speaker on the card'),
      h('fieldset', { class: 'stack', id: 'broadcast-bout' }, h('legend', { class: 'label' }, 'The bout'),
        ms.map((m) => {
          const on = pick.matchId === m.id;
          return h('label', { class: 'bc-row', for: `bc-bout-${m.id}` },
            h('input', { type: 'radio', name: 'bc-bout', id: `bc-bout-${m.id}`, checked: on, onchange: () => set({ matchId: m.id }) }),
            h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`),
              h('span', { class: 'bc-meta' }, ` · ${slotWord(m)} · ${nameOf(m.plannedWinner)} wins ${FINISH_WORDS[m.finish] ?? m.finish}${boutPresence(m)}`),
              m.id === d.proposal.matchId ? [' ', h('span', { class: 'badge' }, 'Booker\'s pick')] : null),
              h('span', { class: 'bc-effect' }, airedFinish(m.finish))));
        }),
        h('label', { class: 'bc-row', for: 'bc-bout-none' },
          h('input', { type: 'radio', name: 'bc-bout', id: 'bc-bout-none', checked: pick.matchId === null, onchange: () => set({ matchId: null }) }),
          h('span', {}, h('span', { class: 'bc-what' }, h('b', {}, 'Interview only')), h('span', { class: 'bc-effect' }, `${offAir}, but draws a smaller audience.`)))),
      h('fieldset', { class: 'stack bc-voice', id: 'broadcast-voice' }, h('legend', { class: 'label' }, 'The interview'),
        h('label', { for: 'bc-voice' }, 'Who talks ',
          h('select', { id: 'bc-voice', onchange: (e: Event) => { const v = (e.target as HTMLSelectElement).value; set({ interview: v || null }); } },
            voices.map((id) => h('option', { value: id, selected: pick.interview === id }, `${nameOf(id)}, ${talkWords(d.talk[id]!)}${id === d.proposal.interview ? ' (the booker\'s pick)' : ''}`)),
            h('option', { value: '', selected: pick.interview === null }, 'No interview'))),
        h('p', { class: 'note' }, 'A good talker draws an audience and makes the feud known; the same voice week after week draws less.')),
      !inList ? h('p', { class: 'bc-o-outlook num', id: 'broadcast-outlook' }, outlookText(audienceOutlook(d, pick)) ?? '') : null),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'broadcast-air', onclick: air }, ic('tv', 15), mineNow ? 'Air your pick' : 'Air the booker\'s pick'),
      mineNow ? h('button', { class: 'ghost', id: 'broadcast-reset', onclick: () => setDraft(d.key, d.proposal) }, 'Back to the booker\'s pick') : null));
}

function refusalPanel(d: Extract<Decision, { kind: 'refusal' }>): HTMLElement {
  const s = d.situation;
  const advice = bookerRefusalAdvice(s, C, divOfId(s.wrestlerId)); // reads the public band (s.reliability), not the number
  const card = s.cardKind === 'loop' ? game!.answers.cards?.loop : game!.answers.cards?.big;
  const at = card?.matches.findIndex((m) => m.id === s.matchId) ?? -1;
  const blowoff = at >= 0 && card!.matches[at]!.blowoff === true;
  const n = card?.matches.length ?? 0;
  // The card it hits, with its running order and the bout marked (D131 J4): the world pushing back gets room.
  const cal = calendarWeek(game!.world.week + 1);
  const bigTown = game!.world.towns[weekNights(cal).find((x) => x.card === 'big')?.townIndex ?? 0]?.name ?? '';
  const cardTitle = s.cardKind === 'loop' ? `The loop card · ${loopDays(game!.world.week + 1)}, every loop town` : s.cardKind === 'tentpole' ? `${classic()} · Saturday in ${bigTown}` : `Saturday's big show in ${bigTown}`;
  const affected = card ? h('div', { class: 'refusal-card', id: 'refusal-card' }, h('b', {}, cardTitle),
    h('ol', { class: 'mini-order' }, [...card.matches].reverse().map((m, k) => h('li', { class: m.id === s.matchId ? 'hit' : '' },
      h('span', { class: 'note' }, `${slotTitle(k, n)} · `), `${nameOf(m.wrestlers[0])} vs ${nameOf(m.wrestlers[1])}`, m.id === s.matchId ? h('span', { class: 'badge warn' }, 'refused') : null)))) : null;
  const where = `${s.cardKind === 'loop' ? 'Loop card' : s.cardKind === 'tentpole' ? classic() : 'Saturday big show'}${at >= 0 ? ` · ${slotTitle(n - 1 - at, n).toLowerCase()}` : ''} · planned ${s.finish === 'clean' ? 'clean' : FINISH_WORDS[s.finish]} loss for ${nameOf(s.wrestlerId)}`;
  const share = s.expectedGate > 0 ? Math.round((100 * s.payoffCost) / s.expectedGate) : null;
  const x = pro(s.wrestlerId);
  const options: Array<[RefusalResponse, string, string]> = [
    // Paying settles it most of the time, not always (PAYOFF_RESOLVES; D159): Easy gives the figure, Normal and Hard the word.
    ['pay', `Pay ${x.him} ${dollars(s.payoffCost)}`, `${level() === 'easy' ? `${x.He} does the job about ${Math.round(PAYOFF_RESOLVES * 100)}% of the time. Otherwise it comes down to one night.` : `Usually keeps the booked finish. ${x.He} can still go off-script.`}${share !== null && !blind() ? ` That's ${share}% of the ${dollars(s.expectedGate)} the card should draw.` : ''}`],
    ['change_finish', 'Change the finish', `${x.He} won't take this loss; the result changes.${blowoff ? ' This calls off the blowoff, and the feud goes on.' : ''}`],
    ['threaten', `Lean on ${x.him}`, `Whether ${x.he} folds depends on your standing in the dressing room and ${x.his} pride.`],
    ['call_bluff', `Call ${x.his} bluff`, `Keep the finish. ${x.He} may double-cross you in the ring.`],
  ];
  return h('div', { class: 'stack' },
    h('div', {}, h('p', { class: 'versus face-off' }, h('span', { class: 'fo-side' }, face(s.wrestlerId, 48), who(s.wrestlerId)), h('em', {}, 'vs'), h('span', { class: 'fo-side' }, who(s.opponentId), face(s.opponentId, 48))), h('p', { class: 'note', id: 'refusal-where' }, where)),
    h('p', { class: 'lead' }, `${nameOf(s.wrestlerId)} won't do it${blowoff ? ', in a feud\'s blowoff' : ''}.`),
    affected,
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice.reason}”`), h('p', { class: 'note' }, `${bookerName()}, your booker`)),
    h('div', { class: 'choices' }, options.map(([r, label, consequence]) => h('button', { id: `refusal-${r}`, class: `choice${advice.suggests === r ? ' suggested' : ''}`, onclick: () => answer((a) => ({ ...a, refusals: { ...a.refusals, [d.key]: r } })) },
      h('b', {}, label), advice.suggests === r ? h('span', { class: 'badge' }, 'Booker\'s advice') : h('span', {}), h('span', { class: 'note' }, consequence)))),
    h('details', { class: 'files' }, h('summary', {}, 'Your files on both wrestlers'), fileOn(d.view, s.wrestlerId, s.reliability), fileOn(d.view, s.opponentId)));
}

/**
 * A broken finish (D119 item 8): a one-line summary, the evidence as attributed rows that open to their full text, the
 * booker's advice, and two modes, deciding now or looking into it until next week. The draft keeps both modes' choices.
 */
function recoveryPanel(d: Extract<Decision, { kind: 'recovery' }>): HTMLElement {
  const inc = d.incident;
  const advice = bookerRecoveryAdvice(inc, C, nameOf, divOfId);
  const plan = draftFor<RecoveryPlan>(d.key, () => ({ ...NO_PLAN }));
  const set = (patch: Partial<RecoveryPlan>) => setDraft(d.key, { ...plan, ...patch });
  const legal = inc.legal;
  const sent = effectivePlan(plan);
  const problem = checkRecoveryPlan(legal, sent);
  const w = game!.world;
  const items = d.items.filter((it) => it.incident === inc.id).map((it) => ({ id: it.id, channel: it.channel, subjects: it.subjects, ...renderItem(it, directory(w)) }));
  const record = (id: string) => ({ reliable: 'a reliable record', doubts: 'a mixed record', trouble: 'a record of trouble' })[inc.reliability[id] ?? 'doubts'];
  const day = /^W\d+-(\w+)\//.exec(inc.id)?.[1];
  // Discipline falls on every offender (I116): name them all wherever it's offered or confirmed.
  const names = inc.offenders.length ? listNames(inc.offenders.map(nameOf)) : 'him';
  const describe = (p: RecoveryPlan) => p.verify ? 'look into it first' : [p.storyAngle && 'make it a story angle', p.suspendWeeks > 0 && `suspend ${names} for ${p.suspendWeeks} weeks`, p.makeItRight && 'make it right with the town', p.fire && `fire ${names}`].filter(Boolean).join(', ') || 'do nothing';
  const row = (title: Child, body: Child, extra?: Child) => h('details', { class: 'evidence' }, h('summary', {}, title), h('div', { class: 'stack', style: 'gap: 6px' }, body, extra));
  return h('div', { class: 'stack' },
    h('p', { class: 'lead' }, inc.offenders.length
      ? [`${day ? `${day} in ` : 'In '}${townIn(w, inc.townId)}, last week: `, ...inc.offenders.flatMap((id, k) => [k ? (k === inc.offenders.length - 1 ? ' and ' : ', ') : '', who(id)]), ` broke the finish${inc.victim ? '' : '.'}`, inc.victim ? [', at the cost of ', who(inc.victim), '.'] : null]
      : `The finish ${day ? `on ${day} ` : ''}in ${townIn(w, inc.townId)} went wrong, and everyone involved has left. Only the town is left to answer to.`),
    h('div', { class: 'stack evidence-list', style: 'gap: 4px' }, h('span', { class: 'label' }, 'The evidence'),
      inc.offenders.map((id) => row([h('b', {}, 'Record'), ` · ${nameOf(id)}: ${record(id)}`], fileOn(d.view, id, inc.reliability[id]))),
      Object.entries(inc.accounts).map(([id, v]) => row([h('b', {}, 'Outside office'), ` · ${nameOf(id)} is ${v}`], h('p', { class: 'note' }, `What another promotion's office said about ${pro(id).him} when asked.`))),
      Object.entries(inc.findings).map(([id, v]) => row([h('b', {}, 'Your booker found'), ` · ${nameOf(id)} is ${v}`], h('p', { class: 'note' }, `As for his judgment, ${bookerTrustLabel(inc.bookerAccuracy)}.`))),
      items.map((it) => row([h('b', {}, it.masthead), ` · ${it.headline}`], h('div', { class: `item clip ${it.channel}` }, h('div', { class: 'mast' }, ic(CHANNEL_ICONS[it.channel] ?? 'memo', 13), it.masthead), clipPhoto({ ...it, subjects: [...it.subjects] }), h('b', {}, it.headline), h('p', { class: 'note' }, it.body)), h('button', { class: 'link', onclick: () => showInboxItem(it.id) }, 'In your inbox'))),
      inc.victim ? row([h('b', {}, 'Who it cost'), ` · ${nameOf(inc.victim)}`], fileOn(d.view, inc.victim)) : null),
    h('blockquote', { class: 'advice' }, h('p', {}, `“${advice.reason}”`), h('p', { class: 'note' }, `${bookerName()}, your booker · he'd ${describe(advice.plan)}`),
      h('button', { class: 'ghost', id: 'take-advice', onclick: () => setDraft(d.key, { ...plan, ...advice.plan, verify: advice.plan.verify === true }) }, 'Fill in his plan')),
    legal.verify ? h('div', { class: 'tabs modes' },
      h('button', { id: 'mode-decide', class: 'tab', 'aria-pressed': String(!plan.verify), onclick: () => set({ verify: false }) }, 'Decide now'),
      h('button', { id: 'mode-verify', class: 'tab', 'aria-pressed': String(plan.verify === true), onclick: () => set({ verify: true }) }, 'Look into it until next week')) : null,
    plan.verify
      ? h('p', { class: 'note' }, `${bookerName()} looks into it and reports next week, when you decide. Your choices under "Decide now" are kept if you switch back.`)
      : h('fieldset', { class: 'stack' }, h('legend', { class: 'label' }, 'Your answer'),
        legal.storyAngle ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-angle', checked: plan.storyAngle, onchange: (e: Event) => set({ storyAngle: (e.target as HTMLInputElement).checked }) }), ' Turn it into a story angle (it can happen again)') : null,
        legal.suspendWeeks ? h('label', { for: 'rec-suspend' }, `Suspend ${names} for `, h('select', { id: 'rec-suspend', onchange: (e: Event) => set({ suspendWeeks: Number((e.target as HTMLSelectElement).value) }) },
          [0, ...Array.from({ length: legal.suspendWeeks[1] - legal.suspendWeeks[0] + 1 }, (_, k) => legal.suspendWeeks![0] + k)].map((n) => h('option', { value: n, selected: plan.suspendWeeks === n }, n === 0 ? 'no suspension' : `${n} weeks`)))) : null,
        h('label', {}, h('input', { type: 'checkbox', id: 'rec-right', checked: plan.makeItRight, onchange: (e: Event) => set({ makeItRight: (e.target as HTMLInputElement).checked }) }), ' Make it right with the town (refunds and a free show)'),
        legal.fire ? h('label', {}, h('input', { type: 'checkbox', id: 'rec-fire', checked: plan.fire, onchange: (e: Event) => set({ fire: (e.target as HTMLInputElement).checked }) }), ` Fire ${names}`) : null,
        inc.offenders.length > 1 && (legal.suspendWeeks || legal.fire) ? h('p', { class: 'note' }, 'A suspension or a firing falls on everyone who broke the finish.') : null),
    problem ? h('p', { class: 'error' }, problem) : null,
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'decide-recovery', disabled: problem !== null, onclick: () => answer((a) => ({ ...a, recoveries: { ...a.recoveries, [d.key]: sent } })) }, `Decide: ${describe(sent)}`)));
}

// ---- reports ----------------------------------------------------------------------------

const nightId = (r: WeekReport, day: string, prefix = 'night') => `${prefix}-${r.week}-${day}`;
/** Open a night in the report and bring it into view (from the summary's incident links). */
function showNight(id: string): void {
  if (view !== 'week') { view = 'week'; render(); }
  const el = document.getElementById(id) as HTMLDetailsElement | null;
  if (!el) return;
  el.open = true;
  el.scrollIntoView({ block: 'start' });
  el.querySelector('summary')?.focus({ preventScroll: true });
}

/** A pairing's results over the week (I126): by the wrestlers who actually worked it, with the critic's stars each night. */
interface BoutWeek { id: string; a: string; b: string; slot: string; card: string; critic: number[]; days: string[]; broken: string[]; long: string[]; blowoff: boolean }
function boutWeeks(r: WeekReport): BoutWeek[] {
  const out = new Map<string, BoutWeek>();
  for (const n of r.nights) for (const m of n.matches) {
    const key = `${m.id ?? n.kind}|${m.a}|${m.b}`;
    const b = out.get(key) ?? { id: m.id ?? '', a: m.a, b: m.b, slot: m.slot, card: n.kind, critic: [], days: [], broken: [], long: [], blowoff: m.blowoff };
    if (m.critic !== null) b.critic.push(m.critic);
    b.days.push(n.day);
    if (m.broken) b.broken.push(n.day);
    if (m.tiredAfter !== undefined) b.long.push(n.day);
    out.set(key, b);
  }
  return [...out.values()];
}
/** The loop's days in week `wk`: Saturday's show in the home town takes Monday's place on a big-show week (Codex, I141). */
const loopDays = (wk: number) => (calendarWeek(wk).isBigShowWeek ? 'Tuesday to Friday' : 'Monday to Friday');
const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const daysText = (days: readonly string[], all: number) => (days.length === all && all > 1 ? 'every night' : days.map((d) => DAY_NAMES[d] ?? d).join(' and '));
/**
 * The booker's range on the critic's scale (D99: the official grade is for the final verdict): his 80% range widened
 * by the critic's error (±0.35★, averaged over the nights), at the quarter-star precision the review shows.
 */
function criticRange(f: { low: number; high: number }, nights: number): { low: number; high: number } {
  const w = (1.2816 * 0.35) / Math.sqrt(Math.max(1, nights));
  return { low: q4(Math.max(0, f.low - w)), high: q4(Math.min(5, f.high + w)) };
}
/**
 * In the bout record the owner's calls open (Open bout): the booker's estimate for one night on the
 * critic's scale, beside the critic's own stars in the next column, with his best guess on Easy.
 */
function estimateLine(r: WeekReport, m: WeekReport['nights'][number]['matches'][number]): HTMLElement | null {
  if (!m.id || blind() || m.critic === null || !r.decisions?.some((x) => x.bout === m.id)) return null;
  const fc = r.forecast?.bouts?.[m.id];
  if (!fc || (fc.pair && [nameOf(fc.pair[0]), nameOf(fc.pair[1])].sort().join('|') !== [m.a, m.b].sort().join('|'))) return null;
  const cr = criticRange(fc, 1);
  const est = cr.low === cr.high ? `about ${starText(cr.low)}` : `${starText(cr.low).replace('★', '')}–${starText(cr.high)}`;
  return h('div', { class: 'note bout-estimate num' }, `Critic ${starText(m.critic)} · booker's estimate ${est}${r.nights.filter((n) => n.matches.some((x) => x.id === m.id)).length > 1 ? ' for one night' : ''}${level() === 'easy' ? ` · best guess ${starText(q4(fc.mid))}` : ''}`);
}
/** The main reason a pairing landed where it did against the booker's read, as far as the owner can tell (D125 E5, I126). */
function boutReason(b: BoutWeek, f: { low: number; high: number; recommended: number } | undefined, avg: number): string | null {
  if (b.broken.length) return `${b.broken.length === 1 ? `${DAY_NAMES[b.broken[0]!] ?? b.broken[0]}'s finish` : `The finish on ${daysText(b.broken, b.days.length)}`} broke down, which caps a match at 2★.`;
  if (b.long.length) return `It ran long for this pair${b.long.length < b.days.length ? ` on ${daysText(b.long, b.days.length)}` : ''}${f ? `; the booker would have booked ${f.recommended} minutes` : ''}.`;
  if (!f) return null;
  const r = criticRange(f, b.critic.length), once = b.critic.length <= 1;
  if (q4(avg) < r.low) return once ? 'Under the booker\'s read this once: worth watching before you judge the pairing.' : 'Under the booker\'s read all week, with no finish or length to blame: he may be overrating the pair.';
  if (q4(avg) > r.high) return once ? 'Better than the booker\'s read this once: worth watching for a bigger spot.' : 'Better than the booker\'s read all week: they work well together, worth a bigger spot.';
  return null;
}
/** What a ticket cost on a night: the gate over the crowd, or the week's price on an empty night. */
const visitPrice = (r: WeekReport, n: WeekReport['nights'][number]): number => (n.attendance > 0 ? Math.round(n.gate / n.attendance) : r.forecast?.price ?? 0);
/** A loop town's visit before week `week`, the latest first, if the run has one on file. */
function lastVisit(town: string, week: number): { r: WeekReport; n: WeekReport['nights'][number] } | null {
  for (const r of [...game!.reports].reverse()) {
    if (r.week >= week) continue;
    const n = r.nights.find((x) => x.kind === 'loop' && x.town === town && x.capacity > 0);
    if (n) return { r, n };
  }
  return null;
}
/** A takeaway's links, each a button; `key` keeps the ids apart where the lead repeats the first takeaway. */
const takeLinks = (links: ReadonlyArray<{ label: string; id: string; run: () => void }> | undefined, key: string) =>
  links?.length ? links.map((l) => [' ', h('button', { class: 'link', id: `${l.id}-${key}`, onclick: l.run }, l.label)]) : null;
/**
 * The week in review (D125 E5, I126), at the top of the Office step: the week's numbers, each town's crowd against the
 * office's forecast and its last visit, the pairings that told the owner something against the booker's forecast (on
 * the critic's scale, with the main reason), and two or three takeaways that point at this week's decisions.
 */
function weekReview(r: WeekReport, recapNow: Recap | null = null, opts: { headline?: boolean } = {}): HTMLElement {
  const g = game!;
  const net = r.cashAfter - r.cashBefore;
  const prev = g.reports.length >= 2 ? g.reports[g.reports.length - 2] : undefined;
  const loop = r.nights.filter((n) => n.kind === 'loop');
  const fcTowns = r.forecast?.towns;
  const townRows = loop.map((n) => {
    const f = fcTowns?.[n.town];
    const before = prev?.nights.find((x) => x.kind === 'loop' && x.town === n.town);
    const sold = n.attendance >= n.capacity;
    // A full house above a bounded forecast is above it; a floor-only forecast is met by any crowd at or over its floor.
    const verdict = !f ? null : n.attendance < f.low ? 'below' : f.floorOnly ? 'as expected' : n.attendance > f.high ? 'above' : 'as expected';
    const change = before && before.attendance > 0 ? Math.round((100 * (n.attendance - before.attendance)) / before.attendance) : null;
    return { n, f, sold, verdict, change };
  });
  const rows = boutWeeks(r).map((b) => {
    const fc = r.forecast?.bouts?.[b.id];
    // A forecast belongs to the pairing that was booked: a substitute's results aren't set against it.
    // On Hard (D128 H3, Codex I138) nothing is set against a forecast: only results pick and explain the rows.
    const f = !blind() && fc && (!fc.pair || (fc.pair[0] === b.a && fc.pair[1] === b.b) || (fc.pair[0] === b.b && fc.pair[1] === b.a)) ? fc : undefined;
    const avg = b.critic.length ? b.critic.reduce((x, y) => x + y, 0) / b.critic.length : 0;
    return { b, f, avg, reason: boutReason(b, f, avg) };
  });
  const shown = rows.filter((x) => x.reason || x.b.slot === 'main').slice(0, 6);
  // On the results screen the control is on the next week's desk: continue there and land on it (Codex R12).
  const go = (to: string) => () => {
    if (!document.getElementById(to) && document.getElementById('results-screen') && game) { delete game.resultsDue; resultsOpen = false; focusAfter = to; save(); render(); }
    const el = document.getElementById(to); el?.scrollIntoView({ block: 'center' }); el?.focus();
  };
  // Takeaways, most useful first, each pointing at a decision, with the explanation the game can stand behind (I207).
  const takeaways: Array<{ text: string; links?: Array<{ label: string; id: string; run: () => void }> }> = [];
  // The link goes to the price only when the Office is next (Codex R13): not after the last week, before a year's
  // review, a recovery or refusal call, or once the Office is done.
  const officeNext = screen !== 'end' && !(g.resultsDue === r.week && scorecard() && closesYear(r.week)) && step?.kind === 'decision' && step.decision.kind === 'owner';
  const priceLink = officeNext ? [{ label: 'Ticket price', id: 'take-price', run: go('price') }] : [];
  const soldOut = loop.filter((n) => n.attendance >= n.capacity);
  const thin = townRows.filter((x) => x.n.capacity > 0 && x.n.attendance * 3 < x.n.capacity);
  if (thin.length) {
    const names = listNames([...new Set(thin.map((x) => x.n.town))]);
    const at = visitPrice(r, thin[0]!.n);
    // Against the office's forecast: a crowd it saw coming is what the price and the card draw there; one under it is a
    // worse night than they called for, which one visit can't tell from a trend. Hard has no forecast to set it against.
    const under = thin.filter((x) => x.verdict === 'below').length, foreseen = thin.filter((x) => x.verdict === 'as expected' || x.verdict === 'above').length;
    // Under the forecast on the visit before as well: the miss repeats, so it's the forecast, not the night.
    const again = thin.some((x) => { const v = lastVisit(x.n.town, r.week), f = v?.r.forecast?.towns?.[x.n.town]; return x.verdict === 'below' && !!v && !!f && v.n.attendance < f.low; });
    const why = blind() || !fcTowns || (!under && !foreseen) ? 'Compare the town\'s recent visits, at their prices and with their cards, before you move the price.'
      : !under ? `The office forecast about that crowd, so it isn't bad luck: at this price and with this card, that's what ${thin.length === 1 ? 'the town draws' : 'those towns draw'}. The price is the lever, or a stronger card there.`
        : !foreseen ? (again ? `That's under the office's forecast, and ${thin.length === 1 ? 'the town' : 'some of them'} came in under it on the last visit too: the office may be reading ${thin.length === 1 ? 'it' : 'them'} high at this price. Compare the visits before you trust the forecast there.`
          : `That's under the office's forecast: a worse night than the price and the card called for. One visit isn't a trend; compare ${thin.length === 1 ? 'the town\'s' : 'their'} recent visits before you move the price.`)
          : 'Some of that the office foresaw and some it didn\'t: compare their recent visits before you move the price.';
    // The visit before, if the price has moved since: the one change the owner made that the town felt.
    const before = thin.map((x) => ({ x, v: lastVisit(x.n.town, r.week) })).find((y) => y.v && visitPrice(y.v.r, y.v.n) !== visitPrice(r, y.x.n));
    const was = before ? ` On ${before.x.n.town}'s visit before, at ${price(visitPrice(before.v!.r, before.v!.n))}, it was ${Math.round(Math.min(1, before.v!.n.attendance / before.v!.n.capacity) * 100)}% full.` : '';
    takeaways.push({ text: `${names} ran under a third full at ${price(at)}. ${why}${was}`,
      links: [...priceLink, { label: thin.length === 1 ? `Compare ${thin[0]!.n.town}'s visits` : 'Compare their visits', id: 'take-visits', run: () => openFile('books', thin.map((x) => x.n.town)) }] });
  }
  if (soldOut.length) takeaways.push({ text: `${listNames(soldOut.map((n) => n.town))} sold out at ${price(visitPrice(r, soldOut[0]!))}, so demand there ran above the hall. The price is yours to weigh against the crowd.`, links: priceLink });
  const long = rows.find((x) => x.b.long.length);
  if (long) takeaways.push({ text: `${long.b.a} vs ${long.b.b} ran long. Book them nearer the booker's ${long.f?.recommended ?? 'recommended'} minutes; the builder flags a length past their stamina.` });
  const over = rows.find((x) => x.f && x.b.critic.length > 1 && q4(x.avg) > criticRange(x.f, x.b.critic.length).high && !x.b.broken.length);
  if (over) takeaways.push({ text: `${over.b.a} vs ${over.b.b} beat the booker's read all week: worth a bigger spot on the card.` });
  const under = rows.find((x) => x.f && x.b.critic.length > 1 && q4(x.avg) < criticRange(x.f, x.b.critic.length).low && !x.b.broken.length && !x.b.long.length);
  if (under) takeaways.push({ text: `${under.b.a} vs ${under.b.b} fell short of the booker's read all week: a different pairing may serve better.` });
  const apart = r.feudsEnded.filter((f) => f.how === 'apart');
  if (apart.length) takeaways.push({ text: `${apart.map((f) => `${f.a} vs ${f.b}`).join(' and ')} ended because the pair wasn't booked: a feud keeps only while it's on the card each week.` });
  const verdictCell = (v2: string | null) => (v2 === null ? h('span', { class: 'note' }, '—') : h('span', { class: v2 === 'below' ? 'bad' : 'good' }, v2 === 'as expected' ? '✓ as forecast' : v2 === 'above' ? '▲ above' : '▼ below'));
  const misses = townRows.filter((x) => x.verdict === 'below' || x.verdict === 'above').length;
  const headline = weekHeadline(r, blind() || !fcTowns ? null : misses);
  return h('section', { class: 'summary review week-head', id: 'week-review', 'aria-labelledby': 'review-title' },
    opts.headline === false ? null : h('p', { class: 'headline', id: 'week-headline' }, headline),
    opts.headline === false ? null : callLines(r),
    opts.headline === false ? null : titleLines(r, 'title-lines'),
    opts.headline === false ? null : visitorLines(r, 'visitor-lines'),
    opts.headline === false ? null : moveLines(r, 'move-lines'),
    Array.isArray(r.plans) && r.plans.length ? h('p', { class: 'plan-results', id: 'plan-results' }, h('b', {}, 'Your plans: '), r.plans.map((p, k) => [k ? ' ' : '', h('span', { class: p.met ? 'good' : 'bad' }, p.met ? '✓ ' : '✗ '), `${p.text}. ${p.why}`])) : null,
    takeaways[0] ? h('p', { class: 'note lead-take', id: 'lead-take' }, h('b', {}, 'Try this week: '), takeaways[0].text, takeLinks(takeaways[0].links, 'lead')) : null,
    recapNow ? h('div', { class: 'recap-line', id: 'recap' }, h('span', {}, `Played ${recapNow.rows.length} week${recapNow.rows.length === 1 ? '' : 's'} ahead. `, h('span', { class: 'note' }, recapNow.stop)), ' ',
      h('button', { class: 'link', id: 'recap-close', onclick: () => { recap = null; render(); } }, 'Dismiss'), recapOffer(recapNow)) : null,
    h('details', { class: 'week-details', id: 'week-details' }, h('summary', {}, 'The week\'s numbers'),
    recapNow && recapNow.rows.length ? h('div', { class: 'scroll' }, h('table', {}, h('tr', {}, h('th', {}, 'Week'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'Net'), h('th', {}, 'What happened')),
      recapNow.rows.map((x) => h('tr', {}, h('td', {}, x.label), h('td', { class: 'r num' }, dollars(x.gate)), h('td', { class: 'r num' }, `${x.net >= 0 ? '+' : '−'}${dollars(Math.abs(x.net))}`), h('td', { class: 'note' }, x.notes.join('; ') || '—'))))) : null,
    h('div', { class: 'strip' },
      h('div', { class: 'stat' }, h('span', { class: 'label', id: 'review-title' }, 'Week in review'), h('b', {}, weekLabel(r.week, false))),
      h('div', { class: 'stat' }, h('span', { class: 'label' }, ic('trend'), 'Net'), h('b', { class: net >= 0 ? 'good' : 'bad' }, `${net >= 0 ? '+' : '−'}${dollars(Math.abs(net))}`)),
      h('div', { class: 'stat' }, h('span', { class: 'label' }, ic('ticket'), 'Gate'), h('b', {}, dollars(r.nights.reduce((x, n) => x + n.gate, 0))))),
    h('div', { class: 'review-grid' },
      h('div', { class: 'stack', style: 'gap: 4px' }, h('h3', {}, blind() || !fcTowns ? 'Crowds' : 'Crowds against the forecast'),
        h('div', { class: 'scroll' }, h('table', { class: 'forecast-table' },
          h('tr', {}, h('th', {}, 'Town'), h('th', { class: 'r' }, 'Crowd'), blind() || !fcTowns ? null : h('th', { class: 'r' }, 'Forecast'), blind() || !fcTowns ? null : h('th', {}, 'Result'), prev ? h('th', { class: 'r' }, 'vs last visit') : null),
          townRows.map((x) => h('tr', {},
            h('td', {}, x.n.town),
            h('td', { class: 'r num' }, `${x.n.attendance.toLocaleString('en-US')}${x.sold ? ' · full' : ''}`),
            blind() || !fcTowns ? null : h('td', { class: 'r num note' }, x.f ? (x.f.floorOnly ? `${x.f.low.toLocaleString('en-US')}+` : countRange(x.f.low, x.f.high)) : '—'),
            blind() || !fcTowns ? null : h('td', {}, verdictCell(x.verdict)),
            prev ? h('td', { class: 'r num note' }, x.change === null ? '—' : `${x.change > 0 ? '+' : ''}${x.change}%`) : null))))),
      h('div', { class: 'stack', style: 'gap: 4px' }, h('h3', {}, blind() ? 'Bouts that stood out' : 'Bouts against the booker\'s forecast'),
        // What each rating is, and the basis they're set against each other on (I207).
        h('p', { class: 'note', id: 'review-stars-key' }, blind() ? 'Stars are the critic\'s, averaged over the nights a bout ran.'
          : 'Stars are the critic\'s, averaged over the nights a bout ran. The booker\'s range is his forecast before the week, widened for how a critic\'s stars vary over that many nights; a result inside it is what he expected.'),
        shown.length ? h('ul', { class: 'review-bouts' }, shown.map((x) => h('li', {},
          h('span', {}, h('b', {}, `${x.b.a} vs ${x.b.b}`), h('span', { class: 'note' }, ` · ${x.b.card === 'loop' ? 'loop' : x.b.card === 'tentpole' ? 'tentpole' : 'Saturday'} ${(SLOT_TITLES[x.b.slot] ?? x.b.slot).toLowerCase()}`)),
          h('span', { class: 'num' }, h('span', { class: 'stars' }, starText(q4(x.avg))), h('span', { class: 'note' }, ` critic${x.b.critic.length > 1 ? `, average of ${x.b.critic.length}` : ''}`),
            x.f && !blind() ? ((cr) => h('span', { class: 'note' }, ` · booker's range ${starText(cr.low).replace('★', '')}–${starText(cr.high)}: `,
              h('span', { class: q4(x.avg) < cr.low ? 'bad' : q4(x.avg) > cr.high ? 'good' : '' }, q4(x.avg) < cr.low ? 'under' : q4(x.avg) > cr.high ? 'over' : 'within')))(criticRange(x.f, x.b.critic.length)) : null),
          x.reason ? h('span', { class: 'note warn' }, x.reason) : null))) : h('p', { class: 'note' }, 'Nothing stood out.'))),
    takeaways.length ? h('div', { class: 'stack takeaways', style: 'gap: 4px' }, h('h3', {}, 'What to try this week'),
      h('ul', {}, takeaways.slice(0, 3).map((t, k) => h('li', {}, t.text, takeLinks(t.links, `t${k}`))))) : null,
    r.feudsEnded.some((f) => f.how === 'blowoff') ? h('p', { class: 'note' }, `Blown off: ${r.feudsEnded.filter((f) => f.how === 'blowoff').map((f) => `${f.a} vs ${f.b}`).join('; ')}.`) : null));
}

/**
 * The week in one or two sentences, in the game's voice (D131 J4). A big night leads with what happened in the ring;
 * an ordinary week with its crowds, then how the office's estimates fared (null: none to judge, or Hard).
 */
function weekHeadline(r: WeekReport, misses: number | null): string {
  const big = r.nights.find((n) => n.kind !== 'loop');
  const loop = r.nights.filter((n) => n.kind === 'loop');
  const say: string[] = [];
  const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
  const countWord = (n: number) => words[n] ?? String(n);
  if (big) {
    const main = big.matches.at(-1);
    const house = big.attendance >= big.capacity ? 'a sold-out house' : `${big.attendance.toLocaleString('en-US')} (${Math.round((100 * big.attendance) / Math.max(1, big.capacity))}% full)`;
    const title = big.kind === 'tentpole' ? classic() : `Saturday in ${big.town}`;
    if (main) {
      const loser = main.winner === main.a ? main.b : main.a;
      const how = main.winner === null ? `${main.a} and ${main.b} went to no contest` : `${main.winner} beat ${loser}${main.finish === 'clean' ? '' : main.finish === 'dq' ? ' by DQ' : ', dirty'}`;
      say.push(`${title}: ${how} in the main event${main.critic !== null ? ` (${starText(main.critic)} critic)` : ''}${main.blowoff ? ', ending their feud' : ''}, before ${house}.`);
    }
  }
  const sold = loop.filter((n) => n.attendance >= n.capacity).map((n) => n.town);
  const thin = loop.filter((n) => n.capacity > 0 && n.attendance / n.capacity < 1 / 3).map((n) => n.town);
  const list = (xs: string[]) => (xs.length <= 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  if (sold.length) say.push(`${list(sold)} sold out${big ? ' on the loop' : ''}.`);
  else if (thin.length) say.push(`${list(thin)} ran under a third full.`);
  else if (!big) say.push(`${loop.reduce((x, n) => x + n.attendance, 0).toLocaleString('en-US')} came through the loop.`);
  if (misses !== null) say.push(misses ? `${countWord(misses)} town${misses === 1 ? '' : 's'} missed the office's estimate.` : 'Every town came in as the office expected.');
  const ended = r.feudsEnded.filter((f) => f.how === 'blowoff' && !(big?.matches.at(-1)?.blowoff && [big.matches.at(-1)!.a, big.matches.at(-1)!.b].every((x) => x === f.a || x === f.b)));
  if (ended.length) say.push(`${list(ended.map((f) => `${f.a} vs ${f.b}`))} ${ended.length === 1 ? 'was' : 'were'} blown off.`);
  if (r.nights.some((n) => n.matches.some((m) => m.broken))) say.push('A finish broke down: it\'s on your desk.');
  return say.join(' ');
}

// ---- the week's results screen (D140) -------------------------------------------------------------------------------

/**
 * The front page's banner headline (D140; Codex R12), from the week's facts: a new champion or a vacancy, then a
 * cancelled Saturday, then the big show's main event, else who carried the loop.
 */
function frontHeadline(r: WeekReport): string {
  if (r.champ) return r.champ.kind === 'new' ? `${r.champ.name} is champion` : `${r.champ.title} vacant`;
  // A report from before the championship's facts were kept (0.19.0–0.19.1) has only its lines.
  const crowned = (r.title ?? []).map((t) => /^(.+?) (?:won the vacant|beat .+ and won)/.exec(t)?.[1]).find((x) => x);
  if (crowned) return `${crowned} is champion`;
  const satOff = r.cancelled.find((c) => c.startsWith('Sat'));
  if (satOff) return `Saturday show off in ${satOff.replace(/^Sat · /, '')}`;
  const big = r.nights.find((n) => n.kind !== 'loop'), main = big?.matches.at(-1);
  if (main) return main.winner === null ? `No decision at ${big!.town}` : bigLead(r, big!, main);
  const mains = r.nights.filter((n) => n.kind === 'loop').map((n) => n.matches.at(-1)).filter((m): m is NonNullable<typeof m> => !!m);
  const wins = new Map<string, number>();
  for (const m of mains) if (m.winner) wins.set(m.winner, (wins.get(m.winner) ?? 0) + 1);
  const top = [...wins].sort((a, b) => b[1] - a[1])[0];
  return top ? `${top[0]} tops the loop` : 'Wrestling on the loop';
}
/**
 * The paper's lead on a big night's main event (D182): by how the feud got here, from the pair's earlier results the
 * office's reports printed (one a week, the last they had), worded by the event's key so a reload reads the same.
 */
function bigLead(r: WeekReport, big: Night, main: Night['matches'][number]): string {
  const pair = (m: Night['matches'][number]) => (main.ids && m.ids ? pairKeyOf(m.ids[0], m.ids[1]) === pairKeyOf(main.ids[0], main.ids[1]) : [m.a, m.b].sort().join('|') === [main.a, main.b].sort().join('|'));
  const past = game!.reports.filter((x) => x.week < r.week).flatMap((x) => {
    const m = x.nights.flatMap((n) => n.matches.filter(pair)).at(-1);
    return m ? [{ winner: m.winner, finish: m.finish }] : [];
  });
  return paperLead({ key: `${r.week}/${big.day}/${main.id ?? main.slot}`, winner: main.winner!, loser: main.winner === main.a ? main.b : main.a, finish: main.finish, blowoff: main.blowoff, upset: main.upset === true }, past).headline;
}
/** How many loop towns missed the office's crowd estimate, as the week's review counts them (null: none to judge, or Hard). */
function forecastMisses(r: WeekReport): number | null {
  const fc = r.forecast?.towns;
  if (blind() || !fc) return null;
  return r.nights.filter((n) => n.kind === 'loop').filter((n) => { const f = fc[n.town]; return !!f && (n.attendance < f.low || (!f.floorOnly && n.attendance > f.high)); }).length;
}
type Night = WeekReport['nights'][number];
/** A bout's winner by ID, from the names the report printed (null: no winner, or a report too old to have IDs). */
const winnerIdOf = (m: Night['matches'][number]): string | null => (m.winner === null || !m.ids ? null : m.winner === m.a ? m.ids[0] : m.winner === m.b ? m.ids[1] : null);
/**
 * Each night's main event, in a line (D140): loop nights with the same main event and result fold into one line (Codex
 * R12), with any sold-out town called out; a big show stands alone.
 */
function nightLines(r: WeekReport): string[] {
  const house = (att: number, cap: number) => (att >= cap ? 'a full house' : `${att.toLocaleString('en-US')} of ${cap.toLocaleString('en-US')}`);
  const how = (m: NonNullable<Night['matches'][number]>) => (m.winner === null ? `${m.a} and ${m.b} went to no contest`
    : `${m.winner} beat ${m.winner === m.a ? m.b : m.a}${((w) => (m.fall && w ? ` with ${pro(w).his} ${moveName(m.fall)}` : `, ${FINISH_WORDS[m.finish] ?? m.finish}`))(winnerIdOf(m))}`);
  const key = (n: Night) => { const m = n.matches.at(-1); return n.kind === 'loop' && m ? [m.a, m.b, m.winner, m.finish, m.fall ?? ''].join('|') : null; };
  const groups: Night[][] = [];
  for (const n of r.nights) {
    const g = groups.at(-1);
    if (g && key(n) !== null && key(g[0]!) === key(n)) g.push(n); else groups.push([n]);
  }
  return groups.map((g) => {
    const n = g[0]!, m = n.matches.at(-1);
    if (!m) return `${n.day} · ${n.town}: no matches.`;
    const where = g.length === 1 ? `${nightLabel(r.week, n.day as Weekday)} · ${n.town}${n.kind === 'tentpole' ? ` · ${classic()}` : n.kind !== 'loop' ? ' · big show' : ''}` : `${n.day}–${g.at(-1)!.day} · the loop`;
    const att = g.reduce((x, y) => x + y.attendance, 0), cap = g.reduce((x, y) => x + y.capacity, 0);
    const full = g.length > 1 ? g.filter((y) => y.attendance >= y.capacity).map((y) => y.town) : [];
    return `${where}: ${how(m)}${g.length > 1 ? ` all ${g.length} nights` : ''}${m.blowoff ? ', ending their feud' : ''}, before ${house(att, cap)}${full.length ? `; sold out in ${listNames(full)}` : ''}.`;
  });
}
/** The morning-after front page (D140): the banner, the week in a paragraph, the money and the way on, the title news, the nights, and the papers that came in. */
/**
 * The owner's decision lines (D133 L3): a refusal first, then the bouts he booked, then pointers to the Books or the
 * Inbox. On the paper they're "Your calls" (D159), and a line about a bout opens it in the night-by-night report.
 */
function callLines(r: WeekReport, paper = false): HTMLElement | null {
  if (!Array.isArray(r.decisions) || !r.decisions.length) return null;
  const list = h('ul', { class: 'plain decision-lines', id: 'decision-lines' }, r.decisions.map((x, k) => h('li', {}, x.text,
    typeof x.bout === 'string' && nightOfBout(r, x.bout) ? [' ', boutLink(r.week, x.bout, `open-bout-${paper ? 'p' : 'h'}${k}`, 'Open bout')] : null,
    x.go ? [' ', h('button', { class: 'link', onclick: () => (x.go === 'books' ? openFile('books', thinTowns(r)) : openFile('inbox')) }, x.go === 'books' ? 'Open the Books' : 'Open the Inbox')] : null)));
  return paper ? h('section', { class: 'fp-calls', id: 'fp-calls', 'aria-label': 'Your calls' }, h('h3', { class: 'fp-kicker' }, 'Your calls'), list) : list;
}
/** The first night a bout was on, in the week's report. */
const nightOfBout = (r: WeekReport, id: string) => r.nights.find((n) => n.matches.some((m) => m.id === id));
/** A link that opens a bout's record (D181), handing focus back to itself when the record closes. */
function boutLink(week: number, id: string, linkId: string, label = 'Open bout'): HTMLElement {
  return h('button', { class: 'link open-bout', id: linkId, onclick: () => { dialogFor = { kind: 'bout', week, id, back: linkId }; dialogFocus = 'dialog-title'; render(); } }, label);
}
const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'] as const;
/**
 * A bout's record (D181): the pairing, the owner's call at the top, then every night it ran, grouped, with the town,
 * the house and the stars. Opened from the results' Open bout, and from a feud's last result; it closes back to the link.
 */
function boutFile(week: number, id: string): HTMLElement {
  const r = game!.reports.find((x) => x.week === week);
  const runs = r ? r.nights.flatMap((n) => n.matches.filter((m) => m.id === id).map((m) => ({ n, m }))) : [];
  if (!r || !runs.length) return h('p', { id: 'dialog-title', tabindex: -1 }, 'That bout isn\'t in your books.');
  const first = runs[0]!.m;
  const final = !!game!.verdict && r === game!.reports.at(-1) && !r.folded;
  const call = r.decisions?.find((x) => x.bout === id)?.text ?? null;
  const same = new Set(runs.map((x) => `${x.m.winner}|${x.m.finish}`)).size === 1;
  const fin = (f: string) => FINISH_WORDS[f] ?? f;
  const nights = runs.length === 1 ? '' : runs.length < COUNT_WORDS.length ? ` on all ${COUNT_WORDS[runs.length]} nights` : ` on all ${runs.length} nights`;
  const summary = same ? (first.winner ? `${first.winner} won ${fin(first.finish)}${nights}.` : `No winner: ${fin(first.finish)}${nights}.`)
    : `${runs.length} nights: ${runs.map((x) => (x.m.winner ? `${x.m.winner} ${fin(x.m.finish)}` : fin(x.m.finish))).join(', ')}.`;
  const crit = runs.map((x) => x.m.critic).filter((v): v is number => typeof v === 'number');
  const paid = runs.reduce((s, x) => s + x.n.attendance, 0);
  return h('div', { class: 'stack bout-file', id: 'bout-file' },
    h('div', { class: 'fp-head' }, first.ids ? pairFaces(first.ids[0], first.ids[1], 28) : null, h('h3', { id: 'dialog-title', tabindex: -1 }, `${first.a} vs ${first.b}`)),
    h('p', { class: 'note' }, `${weekLabel(week, false)} · ${runs.length === 1 ? `${nightLabel(week, runs[0]!.n.day as Weekday)} · ${runs[0]!.n.town}` : `${runs.length} nights`}`),
    // Your call, as the recap put it: what you booked and what came of it, its lead ("Your loop main event:") in bold.
    // A bout you made no call on (opened from a feud's last result) gets the result alone.
    call ? ((k) => h('p', { class: 'bout-call', id: 'bout-call' }, h('b', {}, call.slice(0, k + 1)), call.slice(k + 1)))(call.indexOf(':'))
      : h('p', { class: 'bout-summary', id: 'bout-summary' }, h('b', {}, 'Result: '), summary,
        crit.length ? ` Critic ${starText(q4(crit.reduce((s, v) => s + v, 0) / crit.length))}${crit.length > 1 ? ' on average' : ''}.` : ''),
    estimateLine(r, first),
    h('div', { class: 'scroll' }, h('table', { class: 'bout-nights', id: 'bout-nights' },
      h('tr', {}, h('th', {}, 'Night'), h('th', { class: 'r' }, 'Paid'), h('th', {}, 'Result'), h('th', {}, 'Finish'), h('th', { class: 'r' }, 'Min'), final ? h('th', { class: 'r' }, 'Official') : null, h('th', { class: 'r' }, 'Critic')),
      runs.map(({ n, m }) => h('tr', {},
        h('td', {}, `${nightLabel(week, n.day as Weekday)} · ${n.town}`),
        h('td', { class: 'r num' }, `${n.attendance.toLocaleString('en-US')} / ${n.capacity.toLocaleString('en-US')}`),
        h('td', {}, m.winner ? `${m.winner} over ${m.winner === m.a ? m.b : m.a}` : `${m.a} vs ${m.b}`, m.broken ? [' ', h('span', { class: 'badge bad' }, 'Broken finish')] : null),
        h('td', {}, fin(m.finish)),
        h('td', { class: 'r num' }, String(m.minutes)),
        final ? h('td', { class: 'r stars' }, starText(m.official)) : null,
        h('td', { class: 'r stars' }, starText(m.critic)))),
      runs.length > 1 ? h('tr', { class: 'bg-total' }, h('td', {}, 'All nights'), h('td', { class: 'r num' }, paid.toLocaleString('en-US')), h('td', { colspan: final ? 5 : 4 })) : null)));
}
function frontPage(r: WeekReport, next: HTMLElement | null): HTMLElement {
  const home = game!.world.towns[0]?.name ?? 'Harbor City';
  const big = r.nights.find((n) => n.kind !== 'loop');
  const papers = mailOf(r).filter((it) => it.channel === 'sports_page');
  const net = r.cashAfter - r.cashBefore;
  return h('article', { class: 'front-page', id: 'front-page', 'aria-labelledby': 'results-title' },
    h('div', { class: 'fp-mast' }, h('span', { class: 'fp-paper' }, paperName(home)), h('span', { class: 'fp-date' }, `${dayName(morningAfter(r.week))}, ${dateFull(morningAfter(r.week))} · ${big ? (big.kind === 'tentpole' ? 'the Classic edition' : 'the big-show edition') : 'weekend edition'}`)),
    h('h2', { class: 'fp-banner', id: 'results-title', tabindex: -1 }, frontHeadline(r)),
    ((photo) => h('div', { class: `fp-lede${photo ? ' with-photo' : ''}` }, h('p', { class: 'fp-lead headline', id: 'week-headline' }, weekHeadline(r, forecastMisses(r))), photo))(big ? courierPhoto(r) : null),
    // The owner's calls on the first screen of the paper (D159): what he decided, and what came of it.
    callLines(r, true),
    recordLine(r),
    big ? h('p', { class: 'fp-bill' }, h('button', { class: 'link', id: 'results-bill', onclick: () => openShow(r.week, 'results-bill') }, ic('ticket', 13), ((bl) => (bl && billChanges(bl, r).length ? 'Show File: the change of bill, the house and the clipping' : 'Show File: the bill, the house and the clipping'))(billOfWeek(r.week)))) : null,
    // The money and the way on sit with the headline, so an ordinary week is read at a glance (Codex R12).
    h('div', { class: 'row fp-money' },
      h('p', { class: 'num results-money', id: 'results-money' }, h('b', { class: net >= 0 ? 'good' : 'bad' }, `${net >= 0 ? '+' : '−'}${dollars(Math.abs(net))}`), ` this week · cash ${dollars(r.cashAfter)} · gate ${dollars(r.nights.reduce((x, n) => x + n.gate, 0))}`),
      next),
    titleLines(r, 'title-lines'),
    visitorLines(r, 'visitor-lines'),
    moveLines(r, 'move-lines'),
    h('div', { class: `fp-cols${papers.length ? ' two' : ''}` },
      h('section', { class: 'fp-col', 'aria-label': 'Around the territory' }, h('h3', { class: 'fp-kicker' }, 'Around the territory'),
        h('ul', { class: 'plain fp-nights', id: 'fp-nights' }, nightLines(r).map((x) => h('li', {}, x))),
        r.feudsEnded.length ? h('p', { class: 'note' }, r.feudsEnded.map((f) => `${f.a} vs ${f.b} ${f.how === 'blowoff' ? 'was blown off' : 'is over: they stopped working together'}`).join('; '), '.') : null,
        r.cancelled.length ? h('p', { class: 'msg warn' }, h('b', {}, 'Cancelled: '), `${r.cancelled.join(', ')}, for want of wrestlers.`) : null),
      papers.length ? h('section', { class: 'fp-col', 'aria-label': 'From the papers' }, h('h3', { class: 'fp-kicker' }, 'From the papers'),
        papers.slice(0, 4).map((it) => h('div', { class: 'item clip sports_page' }, h('div', { class: 'mast' }, ic('newspaper', 13), it.masthead), h('b', {}, it.headline), h('p', { class: 'note' }, it.body)))) : null));
}
/** The run's last week is still to be read (D140; Codex R12): its paper comes before the finale. */
const lastPaperDue = () => !!game && game.resultsDue !== undefined && game.reports.at(-1)?.week === game.resultsDue;
/** Where Continue on a paper leads, in words: the finale, the year's review, or the next week. */
function continueLabel(r: WeekReport): string {
  if (screen === 'end') return game!.world.status === 'folded' || !game!.world.promotion ? 'See how it ended' : 'See the season\'s verdict';
  if (game!.resultsDue === r.week && scorecard() && closesYear(r.week)) return `Review ${yearName(calendarWeek(r.week).year)}`;
  if (resultsOpen && game!.resultsDue !== r.week) return 'Back to this week';
  return `Continue to ${weekLabel(game!.world.week + 1).replace(/^Year \d+ · /, '')}`;
}
/** Leave the results for the week ahead. */
function continueFromResults(): void {
  if (!game) return;
  const wasOpen = resultsOpen && game.resultsDue === undefined;
  delete game.resultsDue;
  resultsOpen = false;
  if (!wasOpen) commitNote(`Results filed. ${weekLabel(game.world.week + 1).replace(/^Year \d+ · /, '')} opens on the office.`, 'owner');
  if (!wasOpen && !dueReview() && screen !== 'end') pickTurn();
  focusDesk = true;
  save();
  render();
  window.scrollTo({ top: 0 });
}
/** The week's results screen (D140): the front page, then the office's review, the night-by-night report and the money. */
function resultsScreen(r: WeekReport): HTMLElement {
  const memos = mailOf(r).filter((it) => it.channel !== 'sports_page').length;
  // One way on (D146): Continue in the bar, with the Books and the Inbox beside it; the paper keeps its own look.
  return h('section', { class: 'results-screen stack', id: 'results-screen' },
    marqueeChange(r),
    nightScene(r),
    titleWall(r),
    frontPage(r, null),
    weekReview(r, null, { headline: false }),
    weekReportPanel(r, false),
    actionBar({ where: 'results', status: h('p', { class: 'ab-next' }, 'Open a town below for its card. ', h('b', {}, continueLabel(r)), ' when you\'re done.'), actions: [
      h('button', { class: 'ghost', id: 'results-books', onclick: () => openFile('books', thinTowns(r)) }, ic('books', 14), 'Open the Books'),
      memos ? h('button', { class: 'ghost', id: 'results-inbox', onclick: () => openFile('inbox') }, ic('memo', 14), `Inbox (${memos})`) : null,
      h('button', { class: 'primary', id: 'results-continue', onclick: continueFromResults }, continueLabel(r), ic('forward'))] }, 'results-bar'));
}
/** The results line's headline (D180): the week's news when it's a title or a lost Saturday, else a sold-out house. */
function resultsHeadline(r: WeekReport): string {
  const news = frontHeadline(r);
  if (r.champ || /is champion$|vacant$|^Saturday show off/.test(news)) return news;
  const full = [...new Set(r.nights.filter((n) => n.capacity > 0 && n.attendance >= n.capacity).map((n) => n.town))];
  return full.length ? `${listNames(full)} sold out` : news;
}
/**
 * Last week in one results line above the desk (D140, D180): the headline, then the house and the money on one line,
 * then a row for each town that needs a look, with its gate a click away; a broken finish still says so.
 */
function lastWeekLine(r: WeekReport): HTMLElement {
  const broken = r.nights.flatMap((n) => n.matches.filter((m) => m.broken).map((m) => ({ n, m })));
  const net = r.cashAfter - r.cashBefore, paid = r.nights.reduce((a, n) => a + n.attendance, 0);
  const thin = r.nights.filter((n) => n.kind === 'loop' && n.capacity > 0 && n.attendance * 3 < n.capacity);
  const open = (n: Night) => () => { resultsOpen = true; render(); showNight(nightId(r, n.day)); };
  return h('section', { class: 'last-week-line', id: 'last-week-line', 'aria-label': 'Last week' },
    h('p', { class: 'lw-head' }, h('span', { class: 'label' }, weekLabel(r.week, false)), ' ', h('b', { id: 'lw-headline' }, resultsHeadline(r)), ' ',
      h('button', { class: 'link', id: 'see-results', onclick: () => { resultsOpen = true; render(); window.scrollTo({ top: 0 }); } }, 'See the results')),
    h('p', { class: 'lw-figures num', id: 'lw-figures' }, `${paid.toLocaleString('en-US')} paid · `, h('b', { class: net >= 0 ? '' : 'bad' }, `${net >= 0 ? '+' : '−'}${dollars(Math.abs(net))} net`)),
    thin.length ? h('ul', { class: 'lw-towns', id: 'lw-towns' }, thin.map((n) => h('li', {},
      h('span', { class: 'num' }, `${n.town} · ${n.attendance.toLocaleString('en-US')} paid · ${Math.round((100 * n.attendance) / n.capacity)}% full`), ' ',
      h('button', { class: 'link', id: `lw-gate-${n.day}`, onclick: open(n) }, 'View gate')))) : null,
    broken.map((x) => h('p', { class: 'msg bad' }, ic('alert'), h('b', {}, 'Broken finish: '), h('button', { class: 'link', onclick: open(x.n) }, `${x.n.day} in ${x.n.town}, ${x.m.a} vs ${x.m.b}`), '. You decide what to do about it this week.')));
}

/** The week's championship news (D138), a line each. */
function titleLines(r: WeekReport, id: string): HTMLElement | null {
  return Array.isArray(r.title) && r.title.length ? h('p', { class: 'title-line', id }, ic('trophy', 14), ' ', r.title.map((t) => legacyDqLine(r, t)).join(' ')) : null;
}
/** Three Saturdays' lines in the week's results (D192): the owner's word on the visitor, and his date's gate and cut. */
function visitorLines(r: WeekReport, id: string): HTMLElement | null {
  return Array.isArray(r.visitor) && r.visitor.length ? h('p', { class: 'title-line', id }, ic('ticket', 14), ' ', r.visitor.join(' ')) : null;
}
/** The road's word on signature moves (D196): a town catching on or knowing a move, and the office's switches. */
function moveLines(r: WeekReport, id: string): HTMLElement | null {
  return Array.isArray(r.moves) && r.moves.length ? h('ul', { class: 'move-lines', id }, r.moves.map((x) => h('li', { class: 'title-line' }, ic('spark', 14), ' ', x))) : null;
}
function weekReportPanel(r: WeekReport, final: boolean, prefix = 'night'): HTMLElement {
  const heading = final ? (r.folded ? 'The week it ended' : noClassic() ? 'The last week, with the official ratings' : `${Cap(classicShort())} week, with the official ratings`) : prefix === 'night' ? 'Last week, night by night' : 'Night by night';
  const net = r.cashAfter - r.cashBefore;
  const SLOTS: Record<string, string> = { main: 'Main', semi: 'Semi', opener: 'Opener', third: 'Third', fourth: 'Fourth', fifth: 'Fifth', sixth: 'Sixth' };
  return h('section', { class: 'panel report' },
    h('div', { class: 'section-head row', style: 'justify-content: space-between; align-items: baseline' },
      h('div', {}, h('span', { class: 'label' }, heading), h('h3', prefix === 'night' ? {} : { id: 'dialog-title' }, weekLabel(r.week, false))),
      h('span', { class: 'num' }, `Cash ${dollars(r.cashBefore)} → ${dollars(r.cashAfter)} `, h('b', { class: net >= 0 ? 'good' : 'bad' }, `${net >= 0 ? '+' : '−'}${dollars(Math.abs(net))}`))),
    r.budget ? h('p', { class: 'note' }, `December budget ${r.budget.adjusted ? 'adjusted: now' : 'committed:'} ${dollars(r.budget.production)} production, ${dollars(r.budget.promotion)} promotion.`) : null,
    // The week's championship news, in an older week's report too (Codex R11).
    titleLines(r, `${prefix}-title-lines`),
    visitorLines(r, `${prefix}-visitor-lines`),
    moveLines(r, `${prefix}-move-lines`),
    tvRundown(r.tv, `${prefix}-tv-line`),
    r.cancelled.length ? h('p', { class: 'msg warn' }, h('b', {}, 'Cancelled: '), `${r.cancelled.join(', ')}, for want of wrestlers.`) : null,
    h('div', {}, (final ? [...r.nights].sort((x, y) => Number(x.kind === 'loop') - Number(y.kind === 'loop')) : r.nights).map((n) => {
      const broken = n.matches.some((m) => m.broken);
      const sold = n.capacity > 0 && n.attendance >= n.capacity;
      return h('details', { class: 'night', id: nightId(r, n.day, prefix), open: n.kind !== 'loop' || broken },
        h('summary', {}, h('span', { class: 'with-venue' }, raw(venueSvg(n.capacity), 'venue'), h('b', {}, `${nightLabel(r.week, n.day as Weekday)} · ${n.town}`), ' ', venueLink(n.townId, n.town, `${nightId(r, n.day, prefix)}-venue`, true), n.kind !== 'loop' ? h('span', { class: 'event-title', style: 'font-size: 17px; margin-left: 8px' }, n.kind === 'tentpole' ? classic() : 'Big show') : null,
          broken ? [' ', h('span', { class: 'badge bad' }, ic('alert', 12), 'Broken finish')] : null),
          h('span', { class: 'num' }, `${n.attendance.toLocaleString('en-US')} / ${n.capacity.toLocaleString('en-US')}`, sold ? h('b', { class: 'good sold' }, ic('check', 13), 'sold out') : null),
          h('span', { class: 'num' }, dollars(n.gate))),
        h('div', { class: 'scroll' }, h('table', {},
          h('tr', {}, h('th', {}, 'Slot'), h('th', {}, 'Result'), h('th', {}, 'Finish'), h('th', { class: 'r' }, 'Min'), final && !r.folded ? h('th', { class: 'r' }, 'Official') : null, h('th', { class: 'r' }, 'Critic')),
          n.matches.slice().reverse().map((m) => h('tr', m.id ? { 'data-bout': m.id } : {},
            h('td', { class: 'note' }, SLOTS[m.slot] ?? m.slot),
            h('td', { class: 'res' }, m.winner ? [whoByName(m.winner), h('span', { class: 'note' }, ' over '), whoByName(m.winner === m.a ? m.b : m.a)] : [whoByName(m.a), h('span', { class: 'note' }, ' vs '), whoByName(m.b)],
              m.blowoff ? [' ', h('span', { class: 'badge' }, ic('trophy', 12), 'Blowoff')] : null, m.broken ? [' ', h('span', { class: 'badge bad' }, ic('alert', 12), 'Broken finish')] : null,
              m.tiredAfter !== undefined ? h('div', { class: 'note warn ran-long' }, 'Ran long: this pair tired before the end, and the match paid for the extra minutes.') : null,
              estimateLine(r, m)),
            h('td', { class: 'note' }, FINISH_WORDS[m.finish] ?? m.finish),
            h('td', { class: 'r' }, m.minutes),
            final && !r.folded ? h('td', { class: 'r stars' }, starText(m.official)) : null,
            h('td', { class: 'r stars' }, starText(m.critic)))))));
    })),
    final ? null : h('p', { class: 'note' }, 'Open a night for its card.'));
}

/** The end (D119 item 14): the deciding match, the house and the money first, then the goals and the tentpole week. */
function endScreen(): HTMLElement[] {
  if (scorecard()) return sandboxEnd();
  if (champRun()) return championEnd();
  if (beltRun()) return beltEnd();
  if (satRun()) return satEnd();
  if (tvRun()) return tvEnd();
  const g = game!, v = g.verdict!;
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const last = g.reports.at(-1);
  const big = last?.nights.find((n) => n.kind !== 'loop');
  // The match the scenario judged (D126 F3): the tentpole's best blowoff by the official grade, as the goal reads it;
  // with no blowoff booked, the main event.
  const target = ROAD_TO_DECEMBER.blowoffStars;
  const blowoffs = big ? big.matches.filter((m) => m.blowoff) : [];
  const judged = blowoffs.reduce<(typeof blowoffs)[number] | undefined>((best, m) => (best === undefined || (m.official ?? -1) > (best.official ?? -1) ? m : best), undefined);
  const deciding = judged ?? big?.matches.at(-1);
  const billed = big?.matches.at(-1);
  const seasonPlans = (g.plans ?? []).filter((p) => p.made <= g.world.week);
  const howClose = !judged ? `No blowoff was booked on ${classicShort()}, so the goal had nothing to judge.`
    : judged.official === null ? 'The match went unrated.'
    : judged.official >= target ? `${judged.official > target ? `${starText(judged.official - target)} over` : 'Right on'} the ${target}★ target.`
    : `${starText(target - judged.official)} short of the ${target}★ target.`;
  const cash = g.world.promotion?.cash ?? last?.cashAfter ?? 0, gained = cash - g.scenario.startCash;
  const seed = g.world.identity.seed;
  return [masthead(),
    // The finale says when it isn't saved, with Export right there (Codex R8).
    storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    storageWarning && !finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
    h('h2', { id: 'desk-title', tabindex: -1, class: `verdict ${v.won ? 'won' : 'lost'}` }, v.won ? 'You made it to December' : folded ? 'The promotion went out of business' : 'December got away from you'),
    !folded && big ? h('p', { class: 'event-title', id: 'end-event' }, `${classic()}${big.town && !classic().startsWith(big.town) ? ` · ${big.town}` : ''} · ${g.world.promotion?.name ?? ''}`) : null,
    folded ? h('p', {}, `It ran out of money in ${last ? weekLabel(last.week, false) : 'the autumn'}, before the tentpole. None of December's goals could be reached.`) : null,
    // The poster bills the night's actual main event and its real result (D133 L3); the judged blowoff stands beside the goals.
    !folded && billed && big?.kind === 'tentpole' ? raw(classicPosterSvg(posterInfo([billed.a, billed.b], { line: billed.winner === null ? `${billed.a} and ${billed.b}: no contest` : `${billed.winner} beat ${billed.winner === billed.a ? billed.b : billed.a}${billed.finish === 'clean' ? '' : billed.finish === 'dq' ? ' by DQ' : ', dirty'}`, stars: `${starText(billed.official)} official` }, billOfWeek(last!.week)), 'tall'), 'event-poster tall') : null,
    !folded && big ? h('div', { class: 'headline-stats' },
      deciding ? h('div', { id: 'judged-match' }, h('span', { class: 'label' }, judged ? (blowoffs.length > 1 ? 'The best blowoff, as judged' : 'The blowoff, as judged') : 'The main event'), h('b', {}, `${deciding.a} vs ${deciding.b}`),
        h('span', {}, h('span', { class: 'stars' }, `${starText(deciding.official)} official`), h('span', { class: 'note' }, ` · ${starText(deciding.critic)} critic`)),
        h('span', { class: `note ${judged && judged.official !== null && judged.official >= target ? 'good' : 'bad'}` }, howClose)) : null,
      h('div', {}, h('span', { class: 'label' }, 'The house'), h('b', { class: 'num' }, `${Math.round((100 * big.attendance) / Math.max(1, big.capacity))}%`), h('span', { class: 'note num' }, `${big.attendance.toLocaleString('en-US')} of ${big.capacity.toLocaleString('en-US')}`)),
      h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', { class: `num ${gained >= 0 ? 'good' : 'bad'}` }, `${gained >= 0 ? '+' : '−'}${dollars(Math.abs(gained))}`), h('span', { class: 'note num' }, `${dollars(cash)} from ${dollars(g.scenario.startCash)}`))) : null,
    seasonPlans.length ? h('div', { class: 'season-plans', id: 'season-plans' }, h('span', { class: 'label' }, 'Your plans this season'),
      h('ul', { class: 'plain' }, seasonPlans.map((p) => h('li', { class: p.result?.met ? 'met' : p.result ? 'miss' : '' },
        h('i', {}, p.result ? (p.result.met ? '✓' : '✗') : '·'), ' ', planText(p, { name: nameOf }, showName), p.result ? h('span', { class: 'note' }, ` · ${p.result.why}`) : h('span', { class: 'note' }, ' · not settled'))))) : null,
    h('div', { class: 'goals' }, v.goals.map((x) => h('div', { class: `goal ${x.met ? 'met' : 'miss'}` }, h('i', {}, x.met ? '✓' : '✗'), h('span', {}, `${tentpoleWords(x.label)}: ${folded && x.id !== 'cash' ? 'never reached' : x.detail}`)))),
    // Leaving tries the save again; if it still can't be kept, the campaign stays up with Export or an explicit leave (Codex R8).
    unsavedPanel(),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'replay', 'aria-describedby': 'replay-detail', onclick: () => leaveFinale(() => { setup.difficulty = level(); setup.scenarioId = g.scenario.id; newGame(seed, undefined, rulesOf(g.world)); }) }, 'Replay this scenario'),
      h('button', { id: 'end-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this campaign'),
      // The finished campaign stays as the autosave, listed in Load Game (Codex, I141).
      h('button', { class: 'ghost', id: 'main-menu', onclick: () => leaveFinale(() => { game = null; goTitle('new-game'); }) }, 'Main menu')),
    h('p', { class: 'note', id: 'replay-detail' }, `Same settings: ${scenarioTitle(g.scenario.id) ?? 'this scenario'}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title ?? 'Normal'} difficulty.`),
    // The best moment to ask (I148): the run just ended. The subject carries the run's settings, nothing else.
    h('p', { class: 'note', id: 'end-feedback' }, 'How did that feel? Send what worked, what confused you, and whether you\'d play again: ',
      feedbackLink('feedback-end', `Payoff feedback: territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title.split(' · ')[0] ?? 'Normal'}, ${v.won ? 'won' : folded ? 'folded' : 'lost'}`), '.')),
  last ? weekReportPanel(last, true) : null].filter((x): x is HTMLElement => x !== null);
}

/**
 * The First Champion's finale (D168): the verdict, the first champion's photograph from the office wall, the crowning's
 * house and the defense's, the money, the goals; then the last week night by night.
 */
function championEnd(): HTMLElement[] {
  const g = game!, v = g.verdict!, seed = g.world.identity.seed;
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const t = titleOf(g.world), first = t?.lineage[0], last = g.reports.at(-1);
  const house = (wk: number | undefined) => { const n = wk === undefined ? undefined : g.reports.find((r) => r.week === wk)?.nights.find((x) => x.kind !== 'loop'); return n && n.capacity > 0 ? n : undefined; };
  const crownHouse = house(first?.won), defenseHouse = house(FIRST_CHAMPION.defenseWeek);
  const cash = g.world.promotion?.cash ?? last?.cashAfter ?? 0, gained = cash - g.scenario.startCash;
  const pct = (n: { attendance: number; capacity: number }) => `${Math.round((100 * n.attendance) / Math.max(1, n.capacity))}%`;
  const heading = v.won ? 'The territory has its champion' : folded ? 'The promotion went out of business'
    : !t ? 'The territory never had a champion' : !first ? 'The belt never found its champion' : 'The first defense fell short';
  return [masthead(),
    storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    storageWarning && !finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
      h('h2', { id: 'desk-title', tabindex: -1, class: `verdict ${v.won ? 'won' : 'lost'}` }, heading),
      t ? h('p', { class: 'event-title', id: 'end-event' }, `${t.name} · ${g.world.promotion?.name ?? ''}`) : null,
      folded ? h('p', {}, `It ran out of money in ${last ? weekLabel(last.week, false) : 'the spring'}.`) : null,
      first ? h('figure', { class: 'title-wall', id: 'end-champion' }, h('div', { class: 'tw-wall' }, championPhoto(first, false, 'tw-new')),
        h('figcaption', { class: 'tw-copy' }, h('span', { class: 'label' }, 'The first photograph on the office wall'), h('b', {}, `${nameOf(first.holder)}, the first champion`), h('span', {}, wonLine(first)),
          t!.holder && t!.holder !== first.holder ? h('span', { class: 'note' }, `${nameOf(t!.holder)} holds it now.`) : !t!.holder ? h('span', { class: 'note' }, 'It\'s vacant now.') : null)) : null,
      !folded ? h('div', { class: 'headline-stats' },
        h('div', { id: 'end-crowning' }, h('span', { class: 'label' }, 'The crowning'), crownHouse ? [h('b', { class: 'num' }, pct(crownHouse)), h('span', { class: 'note num' }, `${crownHouse.attendance.toLocaleString('en-US')} of ${crownHouse.capacity.toLocaleString('en-US')}`)] : h('span', { class: 'note' }, 'no champion crowned')),
        h('div', { id: 'end-defense' }, h('span', { class: 'label' }, 'The third Saturday'), defenseHouse ? [h('b', { class: 'num' }, pct(defenseHouse)), h('span', { class: 'note num' }, `${defenseHouse.attendance.toLocaleString('en-US')} of ${defenseHouse.capacity.toLocaleString('en-US')}`)] : h('span', { class: 'note' }, 'the show didn\'t run')),
        h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', { class: `num ${gained >= 0 ? 'good' : 'bad'}` }, `${gained >= 0 ? '+' : '−'}${dollars(Math.abs(gained))}`), h('span', { class: 'note num' }, `${dollars(cash)} from ${dollars(g.scenario.startCash)}`))) : null,
      h('div', { class: 'goals', id: 'end-goals' }, v.goals.map((x) => h('div', { class: `goal ${x.met ? 'met' : 'miss'}` }, h('i', {}, x.met ? '✓' : '✗'), h('span', {}, `${x.label}: ${folded && x.id !== 'cash' ? 'never reached' : x.detail}`)))),
      unsavedPanel(),
      h('div', { class: 'row' },
        h('button', { class: 'primary', id: 'replay', 'aria-describedby': 'replay-detail', onclick: () => leaveFinale(() => { setup.difficulty = level(); setup.scenarioId = g.scenario.id; newGame(seed, undefined, rulesOf(g.world)); }) }, 'Replay this scenario'),
        h('button', { id: 'end-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this campaign'),
        h('button', { class: 'ghost', id: 'main-menu', onclick: () => leaveFinale(() => { game = null; goTitle('new-game'); }) }, 'Main menu')),
      h('p', { class: 'note', id: 'replay-detail' }, `Same settings: ${scenarioTitle(g.scenario.id) ?? 'this scenario'}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title ?? 'Normal'} difficulty.`),
      h('p', { class: 'note', id: 'end-feedback' }, 'How did that feel? Send what worked, what confused you, and whether you\'d play again: ',
        feedbackLink('feedback-end', `Payoff feedback: ${FIRST_CHAMPION.title}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title.split(' · ')[0] ?? 'Normal'}, ${v.won ? 'won' : folded ? 'folded' : 'lost'}`), '.')),
    last ? weekReportPanel(last, true) : null].filter((x): x is HTMLElement => x !== null);
}

/**
 * The Vacant Belt's finale (D177): the verdict, the new champion's photograph, May's Saturday's house and gate against
 * the slip the run started with, the champion's Star Power, the money and the goals; then the last week.
 */
function beltEnd(): HTMLElement[] {
  const g = game!, v = g.verdict!, seed = g.world.identity.seed, sc = g.scenario;
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const t = titleOf(g.world), holder = t?.holder ?? null, reign = holder ? t!.lineage.at(-1) : undefined, last = g.reports.at(-1);
  const may = last?.week === VACANT_BELT.endWeek ? last.nights.find((n) => n.kind !== 'loop' && n.capacity > 0) : undefined;
  const before = sc.slip?.at(-1);
  const spRaw = holder ? g.world.wrestlers[holder]?.starPower ?? 0 : null;
  // Rounded, unless rounding would show a miss as the number it needed (I245).
  const sp = spRaw === null ? null : belowLine(spRaw, VACANT_BELT.starPower, (x) => String(Math.round(x)), (x) => (Math.round(x * 10) / 10).toFixed(1));
  const gateText = (v: number) => belowLine(v, VACANT_BELT.houseGate, dollars, (x) => `$${(x / 100).toFixed(2)}`);
  // May against March (the slip's last show): a gate that came back but missed is a recovery, not a slide.
  const recovered = !!may && !!before && may.gate > before.gate && may.gate < VACANT_BELT.houseGate;
  const cash = g.world.promotion?.cash ?? last?.cashAfter ?? 0, gained = cash - sc.startCash;
  const met = (id: string) => v.goals.find((x) => x.id === id)?.met ?? false;
  const heading = v.won ? 'A champion the crowd paid to see' : folded ? 'The promotion went out of business'
    : !holder ? 'The belt is still vacant' : !met('gate') ? (recovered ? `The gate recovered to ${dollars(may!.gate)}, ${dollars(VACANT_BELT.houseGate - may!.gate)} short` : met('star') ? 'A champion, but the slide went on' : 'The slide went on') : 'A champion, not yet a star';
  const who = holder === sc.veteran ? 'the veteran' : holder === sc.prospect ? 'the prospect' : null;
  return [masthead(),
    storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    storageWarning && !finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
      h('h2', { id: 'desk-title', tabindex: -1, class: `verdict ${v.won ? 'won' : 'lost'}` }, heading),
      h('p', { class: 'event-title', id: 'end-event' }, `${t?.name ?? VACANT_BELT.title} · ${g.world.promotion?.name ?? ''}`),
      folded ? h('p', {}, `It ran out of money in ${last ? weekLabel(last.week, false) : 'the spring'}.`) : null,
      reign && !folded ? h('figure', { class: 'title-wall', id: 'end-champion' }, h('div', { class: 'tw-wall' }, championPhoto(reign, false, 'tw-new')),
        h('figcaption', { class: 'tw-copy' }, h('span', { class: 'label' }, 'The newest photograph on the office wall'), h('b', {}, `${nameOf(reign.holder)}, champion${who ? `: ${who}` : ''}`), h('span', {}, wonLine(reign)))) : null,
      !folded ? h('div', { class: 'headline-stats' },
        h('div', { id: 'end-house' }, h('span', { class: 'label' }, 'May\'s Saturday'), may ? [h('b', { class: `num ${met('gate') ? 'good' : 'bad'}` }, gateText(may.gate)), h('span', { class: 'note num' }, `${may.attendance.toLocaleString('en-US')} of ${may.capacity.toLocaleString('en-US')}${before ? ` · March's: ${dollars(before.gate)}` : ''}`)] : h('span', { class: 'note' }, 'the show didn\'t run')),
        h('div', { id: 'end-star' }, h('span', { class: 'label' }, 'The champion\'s Star Power'), sp !== null ? [h('b', { class: `num ${met('star') ? 'good' : 'bad'}` }, String(sp)), h('span', { class: 'note num' }, `against ${VACANT_BELT.starPower}`)] : h('span', { class: 'note' }, 'no champion')),
        h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', { class: `num ${gained >= 0 ? 'good' : 'bad'}` }, `${gained >= 0 ? '+' : '−'}${dollars(Math.abs(gained))}`), h('span', { class: 'note num' }, `${dollars(cash)} from ${dollars(sc.startCash)}`))) : null,
      h('div', { class: 'goals', id: 'end-goals' }, v.goals.map((x) => h('div', { class: `goal ${x.met ? 'met' : 'miss'}` }, h('i', {}, x.met ? '✓' : '✗'), h('span', {}, `${x.label}: ${folded ? 'never reached' : x.detail}`)))),
      unsavedPanel(),
      h('div', { class: 'row' },
        h('button', { class: 'primary', id: 'replay', 'aria-describedby': 'replay-detail', onclick: () => leaveFinale(() => { setup.difficulty = level(); setup.scenarioId = g.scenario.id; newGame(seed, undefined, rulesOf(g.world)); }) }, 'Replay this scenario'),
        h('button', { id: 'end-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this campaign'),
        h('button', { class: 'ghost', id: 'main-menu', onclick: () => leaveFinale(() => { game = null; goTitle('new-game'); }) }, 'Main menu')),
      h('p', { class: 'note', id: 'replay-detail' }, `Same settings: ${scenarioTitle(g.scenario.id) ?? 'this scenario'}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title ?? 'Normal'} difficulty.`),
      h('p', { class: 'note', id: 'end-feedback' }, 'How did that feel? Send what worked, what confused you, and whether you\'d play again: ',
        feedbackLink('feedback-end', `Payoff feedback: ${VACANT_BELT.title}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title.split(' · ')[0] ?? 'Normal'}, ${v.won ? 'won' : folded ? 'folded' : 'lost'}`), '.')),
    last ? weekReportPanel(last, true) : null].filter((x): x is HTMLElement => x !== null);
}

/** Three Saturdays' finale (D192): what he left behind, his three dates by the books, the Saturday after; then the last week. */
function satEnd(): HTMLElement[] {
  const g = game!, v = g.verdict!, seed = g.world.identity.seed, sc = g.scenario, x = THREE_SATURDAYS;
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const last = g.reports.at(-1);
  const final = last?.week === x.endWeek ? last.nights.find((n) => n.kind !== 'loop' && n.capacity > 0) : undefined;
  const dates = sc.visitor ? visitorDates(g.world, sc.visitor) : [];
  const m = satMoney(), over = m.net - m.without;
  const met = (id: string) => v.goals.find((y) => y.id === id)?.met ?? false;
  const left = [met('money') ? 'money' : null, met('star') ? 'a local star' : null, met('town') ? `a ${g.world.towns[x.townIndex]?.name ?? 'second'} crowd` : null].filter((y): y is string => !!y);
  const heading = folded ? 'The promotion went out of business' : v.won ? `He left ${listNames(left)} behind` : 'He came, drew and went';
  const cash = g.world.promotion?.cash ?? last?.cashAfter ?? 0, gained = cash - sc.startCash;
  return [masthead(),
    storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    storageWarning && !finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
      h('h2', { id: 'desk-title', tabindex: -1, class: `verdict ${v.won ? 'won' : 'lost'}` }, heading),
      h('p', { class: 'event-title', id: 'end-event' }, `${x.title} · ${nameOf(sc.visitor)} · ${g.world.promotion?.name ?? ''}`),
      folded ? h('p', {}, `It ran out of money in ${last ? weekLabel(last.week, false) : 'the summer'}.`) : null,
      !folded ? h('div', { class: 'headline-stats' },
        h('div', { id: 'end-money' }, h('span', { class: 'label' }, 'His dates, after his cut'), h('b', { class: `num ${met('money') ? 'good' : 'bad'}` }, `${over >= 0 ? '+' : '−'}${dollars(Math.abs(over))}`), h('span', { class: 'note num' }, `over full houses without him; ${dollars(x.money)} wanted`)),
        h('div', { id: 'end-final' }, h('span', { class: 'label' }, 'The Saturday after'), final ? [h('b', { class: 'num' }, final.attendance.toLocaleString('en-US')), h('span', { class: 'note num' }, `in ${final.town}, ${dollars(final.gate)}`)] : h('span', { class: 'note' }, 'not run')),
        h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', { class: `num ${gained >= 0 ? 'good' : 'bad'}` }, `${gained >= 0 ? '+' : '−'}${dollars(Math.abs(gained))}`), h('span', { class: 'note num' }, `${dollars(cash)} from ${dollars(sc.startCash)}`))) : null,
      final ? ((x) => (x ? h('p', { class: 'sf-clip-kick', id: 'end-courier' }, h('b', {}, `${paperName(g.world.towns[0]?.name ?? 'Harbor City')}: `), x) : null))(visitorCourier(x.endWeek, final.town, final.attendance)) : null,
      dates.length ? h('h3', { id: 'end-dates-title' }, 'The accountant\'s settlement of his dates') : null,
      dates.length ? h('div', { class: 'scroll' }, h('table', { class: 'visitor-books', id: 'end-dates', 'aria-labelledby': 'end-dates-title' },
        h('tr', {}, h('th', {}, 'His date'), h('th', {}, 'Town'), h('th', { class: 'r' }, 'House'), h('th', { class: 'r' }, 'Gate'), h('th', { class: 'r' }, 'His cut'), h('th', { class: 'r' }, 'Office net')),
        dates.map((d) => h('tr', {}, h('th', { scope: 'row' }, `${nightLabel(d.week, 'Sat')} · week ${wkNo(d.week)}`), h('td', {}, townIn(g.world, d.townId)), h('td', { class: 'r num' }, d.attendance.toLocaleString('en-US')),
          h('td', { class: 'r num' }, dollars(d.gate)), h('td', { class: 'r num' }, dollars(d.fee)), h('td', { class: `r num ${d.net >= 0 ? '' : 'bad'}` }, `${d.net < 0 ? '−' : ''}${dollars(Math.abs(d.net))}`))),
        ((t) => h('tr', { class: 'total', id: 'end-dates-total' }, h('th', { scope: 'row' }, 'His run'), h('td', {}, ''), h('td', { class: 'r num' }, t.attendance.toLocaleString('en-US')), h('td', { class: 'r num' }, dollars(t.gate)), h('td', { class: 'r num' }, dollars(t.fee)),
          h('td', { class: `r num ${t.net >= 0 ? '' : 'bad'}` }, `${t.net < 0 ? '−' : ''}${dollars(Math.abs(t.net))}`)))(dates.reduce((a, d) => ({ attendance: a.attendance + d.attendance, gate: a.gate + d.gate, fee: a.fee + d.fee, net: a.net + d.net }), { attendance: 0, gate: 0, fee: 0, net: 0 })))) : null,
      h('div', { class: 'goals', id: 'end-goals' }, v.goals.map((y) => h('div', { class: `goal ${y.met ? 'met' : 'miss'}` }, h('i', {}, y.met ? '✓' : '✗'), h('span', {}, `${y.label}: ${folded ? 'never reached' : y.detail}`)))),
      unsavedPanel(),
      h('div', { class: 'row' },
        h('button', { class: 'primary', id: 'replay', 'aria-describedby': 'replay-detail', onclick: () => leaveFinale(() => { setup.difficulty = level(); setup.scenarioId = g.scenario.id; newGame(seed, undefined, rulesOf(g.world)); }) }, 'Replay this scenario'),
        h('button', { id: 'end-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this campaign'),
        h('button', { class: 'ghost', id: 'main-menu', onclick: () => leaveFinale(() => { game = null; goTitle('new-game'); }) }, 'Main menu')),
      h('p', { class: 'note', id: 'replay-detail' }, `Same settings: ${scenarioTitle(g.scenario.id) ?? 'this scenario'}, territory ${seed}, ${DIFFICULTIES.find((y) => y.id === level())?.title ?? 'Normal'} difficulty.`),
      h('p', { class: 'note', id: 'end-feedback' }, 'How did that feel? Send what worked, what confused you, and whether you\'d play again: ',
        feedbackLink('feedback-end', `Payoff feedback: ${x.title}, territory ${seed}, ${DIFFICULTIES.find((y) => y.id === level())?.title.split(' · ')[0] ?? 'Normal'}, ${v.won ? 'won' : folded ? 'folded' : 'lost'}`), '.')),
    last ? weekReportPanel(last, true) : null].filter((y): y is HTMLElement => y !== null);
}

/** Channel 6's finale (D172): the verdict, the station's decision, September's house and the money; then the last week. */
function tvEnd(): HTMLElement[] {
  const g = game!, v = g.verdict!, seed = g.world.identity.seed, tv = g.world.tv;
  const folded = g.world.status === 'folded' || !g.world.promotion;
  const last = g.reports.at(-1);
  const show = last?.week === CHANNEL_SIX.endWeek ? last.nights.find((n) => n.kind !== 'loop' && n.capacity > 0) : undefined;
  const cash = g.world.promotion?.cash ?? last?.cashAfter ?? 0, gained = cash - g.scenario.startCash;
  const renewal = tv?.reviews.find((r) => r.kind === 'renewal');
  const heading = v.won ? 'Wrestling stays on Channel 6' : folded ? 'The promotion went out of business'
    : tv?.status === 'renewed' ? (v.goals.find((x) => x.id === 'house')?.met ? 'On the air, but short of money' : 'On the air, and the house paid for it') : 'Channel 6 passed';
  return [masthead(),
    storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    storageWarning && !finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
      h('h2', { id: 'desk-title', tabindex: -1, class: `verdict ${v.won ? 'won' : 'lost'}` }, heading),
      h('p', { class: 'event-title', id: 'end-event' }, `${CHANNEL_SIX.title} · ${g.world.promotion?.name ?? ''}`),
      folded ? h('p', {}, `It ran out of money in ${last ? weekLabel(last.week, false) : 'the year'}.`) : null,
      !folded ? h('div', { class: 'headline-stats' },
        h('div', { id: 'end-station' }, h('span', { class: 'label' }, 'The station'), h('b', {}, tv?.status === 'renewed' ? 'Renewed' : 'Passed'), h('span', { class: 'note num' }, renewal ? `${score2(renewal.score)} against ${score2(renewal.bar)}` : '—')),
        h('div', { id: 'end-house' }, h('span', { class: 'label' }, 'September\'s big show'), show ? [h('b', { class: 'num' }, dollars(show.gate)), h('span', { class: 'note num' }, `${show.attendance.toLocaleString('en-US')} of ${show.capacity.toLocaleString('en-US')}`)] : h('span', { class: 'note' }, 'the show didn\'t run')),
        h('div', {}, h('span', { class: 'label' }, 'Cash'), h('b', { class: `num ${gained >= 0 ? 'good' : 'bad'}` }, `${gained >= 0 ? '+' : '−'}${dollars(Math.abs(gained))}`), h('span', { class: 'note num' }, `${dollars(cash)} from ${dollars(g.scenario.startCash)}`))) : null,
      h('div', { class: 'goals', id: 'end-goals' }, v.goals.map((x) => h('div', { class: `goal ${x.met ? 'met' : 'miss'}` }, h('i', {}, x.met ? '✓' : '✗'), h('span', {}, `${x.label}: ${folded && x.id !== 'cash' ? 'never reached' : x.detail}`)))),
      tv && tv.episodes.length ? h('p', { class: 'note', id: 'end-episodes' }, `${tv.episodes.length} episodes aired; the best drew ${Math.max(...tv.episodes.map((e) => e.audience)).toFixed(1)}.`) : null,
      unsavedPanel(),
      h('div', { class: 'row' },
        h('button', { class: 'primary', id: 'replay', 'aria-describedby': 'replay-detail', onclick: () => leaveFinale(() => { setup.difficulty = level(); setup.scenarioId = g.scenario.id; newGame(seed, undefined, rulesOf(g.world)); }) }, 'Replay this scenario'),
        h('button', { id: 'end-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this campaign'),
        h('button', { class: 'ghost', id: 'main-menu', onclick: () => leaveFinale(() => { game = null; goTitle('new-game'); }) }, 'Main menu')),
      h('p', { class: 'note', id: 'replay-detail' }, `Same settings: ${scenarioTitle(g.scenario.id) ?? 'this scenario'}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title ?? 'Normal'} difficulty.`),
      h('p', { class: 'note', id: 'end-feedback' }, 'How did that feel? Send what worked, what confused you, and whether you\'d play again: ',
        feedbackLink('feedback-end', `Payoff feedback: ${CHANNEL_SIX.title}, territory ${seed}, ${DIFFICULTIES.find((x) => x.id === level())?.title.split(' · ')[0] ?? 'Normal'}, ${v.won ? 'won' : folded ? 'folded' : 'lost'}`), '.')),
    last ? weekReportPanel(last, true) : null].filter((x): x is HTMLElement => x !== null);
}

/** A sandbox run ends only by folding (D135): when, the year so far, the years before, and a new run. */
function sandboxEnd(): HTMLElement[] {
  const g = game!, last = g.reports.at(-1), seed = g.world.identity.seed;
  // A fold in week 52 closed its year as it ended: that year's facts are its review, not history before it (Codex R9).
  const foldYear = calendarWeek(Math.max(1, g.world.week)).year;
  const f = g.year ?? g.reviews?.find((r) => r.year === foldYear);
  const before = (g.reviews ?? []).filter((r) => r.year < foldYear);
  const at = last ? weekLabel(last.week) : 'its first week';
  return [masthead(),
    storageWarning ? h('div', { class: 'msg bad row', role: 'alert', id: 'finale-warning' }, h('span', {}, storageWarning),
      h('button', { id: 'finale-warning-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it')) : null,
    storageWarning && !finaleLeave ? h('p', { class: 'note', id: 'finale-export-status', role: 'status' }) : null,
    h('section', { class: 'panel desk', 'aria-labelledby': 'desk-title' },
      h('h2', { id: 'desk-title', tabindex: -1, class: 'verdict lost' }, 'The promotion went out of business'),
      h('p', {}, `It ran out of money in ${at}. That ends the run.`),
      f ? h('div', { class: 'goals', id: 'fold-year' }, h('p', { class: 'label' }, `${yearName(f.year)}, to the end`),
        ...[['Best match', factMatch(f.best)], ['Biggest crowd', factCrowd(f.crowd)], ['Feuds blown off', String(f.blowoffs)], ['Your plans', factPlans(f)]].map(([k, v]) => h('div', { class: 'goal' }, h('i', {}, '·'), h('span', {}, h('b', {}, `${k}: `), v!)))) : null,
      before.length ? h('p', { class: 'note' }, `Before it: ${before.map((r) => `${yearName(r.year)}, ${r.blowoffs} blown off and ${dollars(r.cashEnd)} at its end`).join('; ')}.`) : null,
      unsavedPanel(),
      h('div', { class: 'row' },
        h('button', { class: 'primary', id: 'replay', onclick: () => leaveFinale(() => { setup.difficulty = level(); setup.scenarioId = g.scenario.id; const rules = rulesOf(g.world); game = null; begin(seed, rules); }) }, 'Draft this territory again'),
        h('button', { id: 'end-save-as', onclick: () => { save(); dialogFor = { kind: 'save' }; dialogFocus = 'save-name'; render(); } }, 'Save or export this run'),
        h('button', { class: 'ghost', id: 'main-menu', onclick: () => leaveFinale(() => { game = null; goTitle('new-game'); }) }, 'Main menu')),
      h('p', { class: 'note', id: 'end-feedback' }, 'How did that feel? Send what worked, what confused you, and whether you\'d play again: ',
        feedbackLink('feedback-end', `Payoff feedback: sandbox, territory ${seed}, folded`), '.')),
    last ? weekReportPanel(last, true) : null].filter((x): x is HTMLElement => x !== null);
}

/**
 * Leaving when the game can't be saved (Codex R8, R9): every exit (the masthead's Main menu, the finale's buttons) tries
 * the save first; if it fails, the screen stays with Retry, Export and an explicit Leave without saving.
 */
function unsavedPanel(): HTMLElement | null {
  if (!finaleLeave) return null;
  return h('div', { class: 'msg bad stack', id: 'finale-unsaved', role: 'alert', tabindex: -1 },
    h('p', {}, game?.verdict ? 'This finished run still isn\'t saved in this browser (its storage is full or blocked). Export it to keep it, or leave without saving and it\'s gone.'
      : 'This game isn\'t saved in this browser (its storage is full or blocked): leaving now loses what you\'ve played since the last save. Try again, export it, or leave without saving.'),
    h('div', { class: 'row' },
      h('button', { class: 'primary', id: 'finale-retry', onclick: () => { const go = finaleLeave!; leaveFinale(go); } }, 'Try saving again'),
      h('button', { id: 'finale-export', onclick: (e: Event) => exportFinale(e.currentTarget as HTMLButtonElement) }, 'Export it'),
      h('button', { class: 'danger', id: 'finale-leave', onclick: () => { const go = finaleLeave!; finaleLeave = null; go(); } }, 'Leave without saving'),
      h('button', { class: 'ghost', id: 'finale-stay', onclick: () => { finaleLeave = null; focusAfter = 'desk-title'; render(); } }, 'Stay')),
    h('p', { class: 'note', id: 'finale-export-status', role: 'status' }));
}

/** Where the finale was going when its save failed; the choice to export or leave is shown. */
let finaleLeave: (() => void) | null = null;
/** Leave the finale: save first; if that fails, stay and offer Export or Leave without saving (Codex R8). */
function leaveFinale(go: () => void): void {
  if (save()) { finaleLeave = null; go(); return; }
  if (otherTab) { render(); return; }
  finaleLeave = go;
  focusAfter = 'finale-unsaved';
  render();
}
function exportFinale(btn: HTMLButtonElement): void {
  if (!game) return;
  const i = infoOf(JSON.parse(saveText(game!)));
  runExport(btn, saveText(game!), safeFileName(`payoff-${i.promotion ?? 'save'}-${i.difficulty}-${whenFile(i)}-final`), (m) => { const el = document.getElementById('finale-export-status'); if (el) el.textContent = m; });
}

/**
 * Lock & next from the keyboard (D149): Ctrl+Enter (⌘+Return on a Mac) presses it from anywhere in the builder, the
 * minutes field included, but only when it's shown and enabled and no dialog is open; otherwise the key does nothing.
 */
try {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.repeat) return;
    const b = document.getElementById('lock-bout') as HTMLButtonElement | null;
    if (!b || b.hidden || b.disabled || !b.offsetParent || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    b.click();
  });
} catch { /* no document */ }

/**
 * A field that's wrong keeps its error in view when it takes focus (Codex review of D146): the browser scrolls the field
 * itself clear of the bar, then this brings the visible error it names into view too, nearest first.
 */
try {
  document.addEventListener('focusin', (e) => {
    const t = e.target as HTMLElement | null;
    if (!t || t.getAttribute('aria-invalid') !== 'true') return;
    const err = (t.getAttribute('aria-describedby') ?? '').split(/\s+/).map((id) => document.getElementById(id)).find((x) => x && !x.hidden && x.offsetParent);
    if (err) window.requestAnimationFrame(() => err.scrollIntoView({ block: 'nearest' }));
  });
} catch { /* no document */ }

/** Delegate… is an overlay: Escape or a click outside it closes it, Escape returning focus to its summary. */
try {
  const openMenu = (): HTMLDetailsElement | null => { const m = document.getElementById('delegate-menu') as HTMLDetailsElement | null; return m?.open ? m : null; };
  document.addEventListener('keydown', (e) => {
    const m = e.key === 'Escape' && !dialogFor ? openMenu() : null;
    if (!m) return;
    e.preventDefault();
    m.open = false;
    m.querySelector('summary')?.focus();
  });
  document.addEventListener('click', (e) => {
    const m = openMenu();
    if (m && e.target instanceof Node && e.target.isConnected && !m.contains(e.target)) m.open = false;
  });
} catch { /* no document */ }

/** Escape on another view goes back to This week (D134 M1), unless a dialog is open or a field has focus. */
try {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || screen !== 'play' || view === 'week' || dialogFor) return;
    const t = e.target as HTMLElement | null;
    if (t && t.closest('input, select, textarea, dialog')) return;
    openFile('week');
  });
} catch { /* no keyboard */ }

// ---- boot -----------------------------------------------------------------------------------


render();
void loadMe();
