/**
 * The saved game and its checks (D114, I111). A save is the world as JSON plus the scenario, this week's answers, the
 * weekly reports, the verdict and the decision draft. Everything a screen reads is checked here, so a damaged save is
 * turned away with a reason instead of breaking the page. Pure: no DOM or storage, tested directly.
 */
import { constantsHash, sha256Hex } from '@payoff/constants';
import { homeNames, promotionName } from './port-quinlan';
import { isTold, readEditions, type Editions } from './paper-choice';
import { isPaper } from '@payoff/media';
import { validRosterEvents } from './career-file';
import { readBookerMail, type Issue } from './booker-reports';
import { readIntroductions, type Introductions } from './booking-intros';
import { readOpenings, type Openings } from './then-now';
import { readRosterHistory, type RosterHistory } from './roster-history';
import { yearName } from './civil';
import { validShowBill, type ShowBill } from './bill';
import { validCard, type PictureCard } from './cards';
import { CLIPPINGS, NOTES } from './last-line-list';
import { FEUD_END_HOWS, validPlans, validScripts, type FeudScript, type Plan } from './plans';
import { validDesk, type PremiseDesk } from './premise';
import { validFeudDesk, type FeudDesk } from './feud-table';
import { validPayBook, type PayBook } from './paper';
import type { BoutPlan, WeekCards } from '@payoff/engine';
import { undoFinish, type FinishEdit } from './finish-change';
import type { WeekForecast } from './report';
import type { PromoDraft } from './promos';
import type { CareerFeature, CareerOpening, ScenarioVerdict, ScenarioState, WeekAnswers, World } from '@payoff/engine';
import { STANDARD_LOOP, MARKET_TOWN, TRAIT_NAMES, TASTE_OF, readMarketSave, writeMarketSave, ECONOMY_VERSIONS, PREMISE_KINDS, isFallScore, isStipulation, isValidPrice, type Cents, type HallRate, type SettledTune } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { ratingKeys, readRating, recoverTv, type WeekReport } from './report';
import { airOk, packReports, payrollOk, reviewDue, tvOk, unpackReports, validFacts, validReviews, type YearFacts, type YearReview } from './year';
import { CHANNEL6, BIDS, MISSING_DRAFT, PROMOTION, ROAD, scenarioDef, type Drafted } from './scenarios';
import { closeDate } from './career-close';
import type { LaunchStamp } from './wins';
import type { CallRecord } from './call-lead';
import { validRunRecord, validStarBook, type RunRecord, type StarBook } from './records';
import { fitHeldPromos } from './held-cards';
import { townBooksOf, type TownBooks } from './town-years';
import { readKept, type KeptAsk } from './office-picture';

/** An unsubmitted edit of one decision, bound to the week it belongs to (I114). */
export interface Draft { key: string; week: number; value: unknown; finishEdit?: FinishEdit }
/** `answersWeek`: the absolute week this week's answers (and draft) belong to; they apply only to that week (I114). */
/** A card being built bout by bout, saved for its week (I120): the slots, the slot being booked, how he's picking. */
export interface SavedBuildCard { slots: Array<BoutPlan | null>; active: number; pick: 'feuds' | 'wrestlers'; /** The length text typed for a slot, kept when it isn't a valid length (I121). */ typed?: { slot: number; text: string }; /** The next-step choice was showing (I126). */ choose?: boolean; /** A size chosen by the owner (I138). */ resized?: boolean; /** Slots holding the booker's suggestion as he made it (D166 polish 2): his, not the owner's, unless locked. */ suggested?: number[]; /** The call of the main event (BACKLOG 78): the builder in its compact mode on the main event. */ call?: true }
export interface SavedBuild { week: number; /** The week's promos as the owner is booking them (D211), by card, steps open or not. */ promos?: { loop?: PromoDraft[]; big?: PromoDraft[] }; /** The card open when it was saved (D126 F2). */ tab?: 'loop' | 'big'; /** The big Saturday's builder was opened this week (D126 F1). */ started?: boolean; /** Feuds the owner told the booker to keep going (D131 J1). */ keep?: string[]; loop?: SavedBuildCard; big?: SavedBuildCard }
/** The Cards as they stood when the owner reopened the Office. */
export interface SavedHeldCards extends SavedBuild { proposal: WeekCards; draft?: WeekCards; finishEdit?: FinishEdit }
/** What the page shows (D128 H3): the simulation is the same at every level. */
export type Difficulty = 'easy' | 'standard' | 'hard';
/** The first-week guide's steps (D132 K2). */
export type GuideStep = 'price' | 'book' | 'details' | 'finish' | 'result';
/** One played week's decisions (D132 K1): enough to rebuild the run on a later version by replaying it. */
export interface WeekLog {
  week: number; answers: WeekAnswers;
  /** The unsettled plans in force that week, logged when they changed (Codex R9), so a replay rebuilds what was pinned. */
  plans?: Plan[];
  /** The running scripts in force that week, logged when they changed (Codex R9). */
  scripts?: FeudScript[];
  /** The Office's plan the owner chose that week, logged so a rebuild restores it (the 0.58.0 review); `set` when it was set into the Office's draft. */
  pick?: { plan: PlanId; set?: true };
  /** The town the booker was winning over that week (I418), and the wrestlers he left alone, logged when they changed. */
  winOver?: WinOverRecord;
  /** The owner's own cap on points that week (I525), or null for none, logged when it changed. */
  pointsCap?: number | null;
}
/** The town the booker is winning over, or null for nobody, and the wrestlers in the owner's own plans, whom he leaves alone (I418). */
export interface WinOverRecord { town: string | null; keep?: string[] }
/** That record as it was written, if it names one of these towns or nobody. A damaged list of wrestlers is left out. */
export function winOverOf(x: unknown, towns: readonly { readonly id: string }[]): WinOverRecord | null {
  if (!isObj(x) || !(x.town === null || towns.some((t) => t.id === x.town))) return null;
  return { town: x.town as string | null, ...(isArr(x.keep) && x.keep.length && x.keep.every(isStr) ? { keep: x.keep as string[] } : {}) };
}
/** The Office's plans in Three Saturdays (D202) and the Television Bids (D201). */
export type PlanId = 'money' | 'face' | 'market' | 'star' | 'town';
const PLAN_IDS: readonly string[] = ['money', 'face', 'market', 'star', 'town'];
export interface Save { v: 2; engine: string; /** Fixed for the run; absent on older saves (standard). */ difficulty?: Difficulty; /** Each played week's decisions, oldest first (D132 K1); absent on saves made before it. */ log?: WeekLog[]; /** The first-week guide's place, while it runs (D132 K2). */ guide?: { step: GuideStep }; /** The owner's pinned plans (D132 K3). */ plans?: Plan[]; /** Feuds laid out week by week (D134 M2). */ scripts?: FeudScript[]; /** This week's bouts that are the owner's, not the booker's (D133 L3); `approved` when he approved the cards himself (D166 polish 2). */ mine?: { week: number; ids: string[]; approved?: boolean; /** The main event the owner called this week (BACKLOG 78), as it was going to run, with its forecast. */ call?: CallRecord }; /** The loop bout the owner marked Consider for TV this week (the Channel 6 review): the desk preselects it as his. */ tvFlag?: { week: number; pair: [string, string] }; /** Easy's advice in the Television Bids (D201): the plan the owner chose to follow (before 0.58.0, the plan the advice recommended) and its face, as it stood when the last week was played. */ bidsAdvice?: { plan: 'money' | 'face' | 'market'; face?: string }; /** Easy's advice in Three Saturdays (D202): the plan the owner chose to follow, as it stood when the last week was played (before 0.58.0, the plan the advice recommended). */ satAdvice?: { plan: 'money' | 'star' | 'town' }; /** A plan of the Office's the owner chose at this week's Office, kept with the save until the week runs (the 0.57.0 review); `set` once it was set into the Office's draft (the 0.58.0 review). */ planPick?: { week: number; plan: PlanId; set?: true }; /** The owner's premise choices this week (D178): merged into the cards. */ premiseDesk?: PremiseDesk; /** The owner's feud calls this week (D209): declarations and drops, merged into the cards. */ feudDesk?: FeudDesk; /** This week's bouts the booker filled in a build, as he booked them (D166 polish 2): his, though they differ from his proposal. */ filled?: { week: number; bouts: Record<string, string>; /** The bouts he locked in a build, as booked: his though they match the proposal. */ owned?: Record<string, string> }; /** Set when the run was rebuilt by replaying its log on a newer version (D132 K1); `seen` once the player was told. */ rebuilt?: { from: string; fallbacks: number; seen?: boolean; /** This week's decisions kept through the upgrade (Codex R13). */ kept?: number; /** Keys of this week's decisions the player must make again. */ reentry?: string[] }; world: World; scenario: ScenarioState; answers: WeekAnswers; answersWeek: number; reports: WeekReport[]; verdict: ScenarioVerdict | null; draft: Draft | null; build?: SavedBuild ; /** The forecasts the player saw for this week, kept as decisions are made (I126). */ forecast?: { week: number; value: WeekForecast };
  rosterHistory?: RosterHistory;
  openings?: Openings;
  /** The town the owner named with a card already in hand (I418): the booker starts on it next week. */
  winOverNext?: { town: string | null };
  /** What the office remembers about each town (I418). */
  townBooks?: TownBooks;
  /** Last booking introduction or update shown for each wrestler in this career. */
  introductions?: Introductions;
  bookerMail?: Issue[];
  /** This year's facts so far (D135 S1), recorded as each week commits. */
  year?: YearFacts;
  /** Closed years, oldest first (D135 S1): the year-end checkpoints. */
  reviews?: YearReview[];
  /** The latest year whose review the player has seen. */
  lastReviewedYear?: number;
  /** The page of a closed promotion's farewell. Earlier saves start at the paper. */
  farewell?: number;
  /** A sandbox run's draft (D135 S2): the picks, and the pool they were drawn from. */
  drafted?: Drafted;
  /** Each wrestler's bouts on this run's cards, by ID, counted as weeks commit (D137; Codex R11): what the office has seen of him. */
  seen?: Record<string, number>;
  /** The office's checks and pay slips (D179 slice 1): the last eight weeks, the next check's number, each wrestler's keepsakes. */
  pay?: PayBook;
  /** The week whose results screen is still to be read (D140): set when a week is run by hand, cleared by Continue. */
  resultsDue?: number;
  /** The week the player reopened the Office with its Change (BACKLOG 78): that week the Office waits for an answer. */
  officeOpen?: number;
  /** Only a fresh start from Play Road to December carries its opening week. */
  demoOpening?: number;
  /** Apply can leave both an Office draft and the work it has to restore on Confirm. */
  heldCards?: SavedHeldCards;
  /** The week the Office was taken as it stood (BACKLOG 78), so the Cards show its one line with Change. */
  officeAuto?: number;
  /** The road price the player set (I517), in cents: it stands until they change it or take the office's. */
  roadMine?: number;
  /** The player's no to the booker, by wrestler (I519): he doesn't ask for the same thing again for a month, unless something changes. */
  officeKept?: Record<string, KeptAsk>;
  /** The main event the player called this week (BACKLOG 78): its card and match. */
  called?: { week: number; which: 'loop' | 'big'; id: string };
  /** Each wrestler's Star Power peak per season (D162), sampled at the takeover and after each committed week. */
  stars?: StarBook;
  /** The run record (D162): its ID, what it started from, its rules and the weeks it covers. */
  run?: RunRecord;
  /** A promotion's own record (Promotion Mode): its ID (the key it is saved under), when it began, the belt letter's state and Stan's proposal. */
  promo?: PromoRecord;
  /** The launch stamp (Promotion Mode): set at a standalone story's start from a promotion, read when it is won. */
  stamp?: LaunchStamp;
  /** A win this save has earned: `pending` until the wins record has it, then `granted`. */
  award?: 'pending' | 'granted';
  /** Each big night's bill as it was advertised (I202), kept as its week commits, oldest first. */
  bills?: ShowBill[];
  /** The picture cards issued so far (D194), by number: each kept exactly as it was printed. */
  cards?: PictureCard[];
  /** The scenes already revealed (D167), by event key (`inside:47`): a reload shows them as stills. The latest few only. */
  revealed?: string[];
  /** The week turns shown (D167 slice 2), the latest twelve: the program's rotation reads it. */
  turns?: Array<{ week: number; kind: 'road' | 'program'; who?: string }> }

/** A promotion's own record on its save. */
export interface PromoRecord { id: string; begun: number; letter?: 'new' | 'seen' | 'filed'; proposal?: 'later' }
const validPromo = (x: unknown): x is PromoRecord => isObj(x) && isStr(x.id) && x.id.length > 0 && x.id.length <= 64 && /^[A-Za-z0-9_-]+$/.test(x.id) && isNum(x.begun);
const validStamp = (x: unknown): x is LaunchStamp => isObj(x) && x.release === 'pm1' && isNum(x.at);
/** The promotion record a save carries, its optional fields kept only when well-formed. */
const promoOf = (x: PromoRecord): PromoRecord => ({ id: x.id, begun: x.begun, ...(x.letter === 'new' || x.letter === 'seen' || x.letter === 'filed' ? { letter: x.letter } : {}), ...(x.proposal === 'later' ? { proposal: 'later' as const } : {}) });

/** The promotion record, launch stamp and award a save carries, each kept only when well-formed (a rebuild carries them too). */
export function careerFields(raw: Record<string, unknown>): Pick<Save, 'promo' | 'stamp' | 'award'> {
  return {
    ...(validPromo(raw.promo) ? { promo: promoOf(raw.promo) } : {}),
    ...(validStamp(raw.stamp) ? { stamp: { release: 'pm1' as const, at: raw.stamp.at } } : {}),
    ...(raw.award === 'pending' || raw.award === 'granted' ? { award: raw.award } : {}),
  };
}

/** A save as text, as it's stored and exported: a long run's archived weeks packed (D135 S3). */
export function saveText(g: Save): string {
  const reports = g.reports.some(r => r.archived) ? packReports(g.reports) : g.reports;
  // The records archive also uses this to pack just its reports.
  const world = g.world && writeMarketSave(g.world, currentRules);
  return JSON.stringify({ ...g, world, reports });
}

/** What `checkSave` dropped because it belonged to another week (I114, I116), for the notice on load. */
export interface Dropped { answers: boolean; draft: boolean; keptAnswers: boolean; /** A card being built that was damaged and dropped (I121). */ build?: boolean; /** An unsaved edit whose contents were damaged, dropped on its own (Codex R15). */ edit?: boolean }

/** The notice for a load that dropped something, saying what was dropped and what was kept (I116). */
export function droppedNotice(d: Dropped): string {
  const build = [d.build ? 'A card you were building couldn\'t be restored, so that card starts again from the booker\'s proposal.' : '',
    d.edit ? 'An unsaved edit in the save was damaged, so that decision starts again from the office\'s proposal.' : ''].filter(Boolean).join(' ');
  if (d.answers) return `Your unsubmitted decisions${d.draft ? ' and an unsaved edit' : ''} in the save belonged to another week, so this week starts from the office's proposals.`;
  if (d.draft) return `An unsaved edit in the save belonged to another week, so it was dropped${d.keptAnswers ? '; the decisions you made this week are kept' : ''}.${build ? ` ${build}` : ''}`;
  return build;
}

/**
 * What a save must match to load as it is: this engine version (or one declared compatible), these rules, and a
 * scenario this build knows (D135 S1).
 */
export interface SaveIdentity {
  readonly engine: string; readonly compatible: readonly string[]; readonly constantsHash: string; readonly rulesetVersion: string; readonly scenarioIds: readonly string[];
  /** The page runs the development setup for mixed divisions (D143, D144): only then does a mixed save play. */
  readonly mixed?: boolean;
  /**
   * Why a save with a complete log still can't be rebuilt on this version, when that's known without replaying it (a
   * sandbox draft from a pool this version no longer generates; pay rules it doesn't know), or null to offer the rebuild.
   */
  readonly rebuildProblem?: (raw: Record<string, unknown>) => string | null;
}
/**
 * Older engine versions whose saves load unchanged on this build (D135 S1): a version that adds an API without changing
 * what the simulation does keeps them off the rebuild path.
 */
export const COMPATIBLE_ENGINES: readonly string[] = ['0.29.0', '0.30.0', '0.31.0', '0.32.0', '0.32.1', '0.32.2', '0.33.0', '0.34.0', '0.35.0', '0.36.0', '0.37.0', '0.38.0', '0.39.0', '0.40.0', '0.41.0', '0.42.0', '0.43.0', '0.44.0', '0.45.0', '0.46.0', '0.47.0', '0.48.0', '0.49.0', '0.50.0', '0.51.0', '0.52.0', '0.53.0', '0.54.0', '0.55.0', '0.56.0', '0.57.0', '0.58.0', '0.59.0', '0.60.0', '0.61.0', '0.62.0', '0.62.1', '0.63.0', '0.64.0', '0.65.0', '0.66.0', '0.66.1', '0.67.0', '0.68.0', '0.69.0', '0.69.1', '0.69.2', '0.69.3', '0.70.0', '0.71.0', '0.72.0', '0.73.0', '0.74.0', '0.75.0', '0.76.0', '0.77.0', '0.78.0', '0.79.0']; // 0.79.0's careers have no `talks` in their economy, so 0.80.0 plays them on as they were (I523). Only new promotion drafts take the market and draw rules (I428). 0.71.0's saves load as they are: 0.72.0 changes only careers that start with the rotate loop. 0.70.0 saves keep their own walk and opening pay flags, including pre-walk trade drafts. 0.69.3 and earlier have no Star Power walk and retain their own rules. 0.69.2's saves load as they are: 0.69.3 changes only the promo forecasts and the booker's opening-spot worth on a drawn bout, and a replayed log is identical because every played week's cards are logged. 0.69.1's saves load as they are: 0.69.2 changes only the booking warnings on a drawn bout, which read a world and change none. 0.69.0: same rules, earlier home names (I383). 0.68.0's saves retain the prior economy. 0.67.0's saves load as they are: 0.68.0 changes only worlds with a career record, which no 0.67.0 save has. 0.66.1's saves load as they are: 0.67.0 changes only Three Saturdays' advice on Easy (I330), which reads a world and changes none. 0.66.0's saves load as they are: 0.66.1 changes only the booker's recommended winner of a bout with a visiting star on terms whose manager agreed a loss, and which of that bout's two sides he offers first when exactly one side is a visitor on terms (`boutIdeas`); a saved run's past weeks keep both. 0.65.0's saves load as they are: 0.66.0 adds the promo ends (D218), which only a new game takes; a saved run's opening and closing promos keep only a promo's own effects. 0.64.0's saves load as they are: 0.65.0 adds the promo rules (D211), which only a new game takes; a saved run keeps the booker's promos as they were. 0.63.0's saves load as they are: 0.64.0 adds the feud rules (D209), which only a new game takes; a saved run keeps its programs and its bars. 0.62.1's saves load as they are: 0.63.0 adds the finishes rules (D207), which only a new game takes; a saved run keeps its finishes and its bars. 0.62.1 changes only the page's television words. 0.61.0's saves load as they are: 0.62.0 changes only what the mail discloses (a man's age, a deal's signing week), who delivers a jump to a named office (its promoter, by wire) and a new game's call letters (D205); a saved run keeps its stations' letters and its past memos. 0.60.0's saves load as they are: 0.61.0 returns a charge to the opening allowance (Parking lot 70), which a saved run's allowance has no record of, so it returns nothing; a signing from then on is recorded. 0.59.0's saves load as they are: 0.60.0 parks the move rules (D203), which only a new game leaves off; a saved run keeps the rules and the bars it started with. 0.58.0's saves load as they are: 0.59.0 changes only the advice (I299), which reads a world and changes none, and a 0.58.0 save's plan is the owner's choice. 0.57.0's saves load as they are (the 0.58.0 review's P1): 0.58.0 changes the advice and the page (I297), which read a world and change none; the advice a 0.56.0 or 0.57.0 save kept was the Office's recommendation, not the owner's choice, so it is dropped on load (`LEGACY_ADVICE`). 0.56.0's saves load as they are: 0.57.0 adds Three Saturdays' advice (D202), which reads a world and changes none, and records Saturday's price at the takeover on a new run (an older run's advice reads it from Harbor City's last Saturday before the takeover). 0.55.0's saves load as they are: 0.56.0 adds the Television Bids' advice (D201), which reads a world and changes none, and answers a broken finish at the new market's Saturday, which stopped any run that met it. 0.54.0 adds the admission rules (D199: Saturday's own price, Port Adair's demand at a price, the AI owner's town-by-town climb), which only a new game takes; 0.53.0's saves load as they are and keep one price. 0.53.0 adds the hall rules (D198), which only a new game takes; 0.52.0's saves load as they are and keep the flat rent. 0.52.0 sets the Television Bids' terms and bars (I278), which no saved run has; 0.51.0's saves load as they are. 0.51.0 adds the Television Bids' rules (D197): network deals, the hour's second bout, the offers and the counter, a town outside the circuit; only the new scenario starts with them, and no existing run changes, so 0.50.0's saves load as they are. 0.50.0 starts every new game of an authored scenario under the move rules and judges such a run on its retuned bars (I276); a saved run has no move rules (only the sandbox started with them) and keeps the bars it started with, so 0.49.0's saves load as they are. 0.49.0 adds signature moves (D196) under their own rules, which only a new sandbox run starts with, and changes no existing run, so 0.48.0's saves load as they are. 0.48.0 changes only a visiting star with terms (D192 step 2: the towns he works keep the talk, his terms and lift, the scenario's endings), which no page could start yet, so 0.47.0's saves load as they are. 0.47.0 adds Three Saturdays' rules (added Saturdays, a visiting star's terms and his manager, D192), which only the new scenario starts with, and changes no existing run, so 0.46.0's saves load as they are. 0.46.0 adds the settled rules (D187), which only a new sandbox run starts with, and changes no existing run, so 0.45.0's saves load as they are. 0.45.0 adds the style rules for the ring (D182 release 3), which only a new run under the style rules starts with, and changes no existing run, so 0.44.0's saves load as they are. 0.44.0 adds the town rules (D182 release 2), which only a new run under the style rules starts with, and changes no existing run, so 0.43.0's saves load as they are. 0.42.0 adds TV Presence (D178 slice 2a); 0.43.0 the booker's premise tiebreak (D182), which changes only programs he starts from the next week, so saves load as they are under its own rules, which only a new run under the style rules starts with, and changes no existing run, so 0.41.0's saves load as they are. 0.41.0 fixes the 0.38.0 review's findings (I245): the booker's held attraction, a faulted proposal offered with its fault, the Vacant Belt's scouted prospect and its verdict's figures, a 0.35.0 styled run's crowds on a rebuild; a saved run carries on under them from its next week (a Vacant Belt save keeps its own start), so 0.40.0's saves load as they are. 0.40.0 books premise feuds to their route in the booking assistant (D178 slice 1b) and changes only runs with premises, which play on under it from their next week, so 0.39.0's saves load as they are. 0.39.0 adds feud premises (D178) under their own rules, which only a new run under the style rules starts with, and changes no existing run, so 0.38.0's saves load as they are. 0.38.0 adds the Vacant Belt (D177), a scenario only a new game starts, and changes no existing run, so 0.37.0's saves load as they are. 0.37.0 keeps Develop prospects' newcomer a regular undercard bout (I240) and changes only Develop runs with a newcomer, which only the development page could start; a saved one carries on under the rule from its next week, so 0.36.0's saves load as they are. 0.36.0 adds the Smart grade (D158 step 4): the style rules now bring the circuit's crowds to a new run (behind ?style); a 0.35.0 run under the rules has no grades on its towns, so it plays on as it was, and every other run is unchanged, so 0.35.0's saves load as they are. 0.35.0 lets a new run start under the style rules (D158 step 3, behind ?style) and changes no existing run, so 0.34.0's saves load as they are. 0.34.0 adds the roster philosophy (D158 step 2), which no world started on the page carries, and changes no existing run, so 0.33.0's saves load as they are. 0.33.0 adds the booking philosophy (D158), which no world started on the page carries, and changes no existing run, so 0.32.2's saves load as they are. 0.32.2 keeps a renewed station's likely headliners off a result in the booker's broadcast pick (I234) and changes only renewed Channel 6 runs; a saved run carries on under the rule from its next week, so 0.32.1's saves load as they are. 0.32.1 fits the booker's cards to their show (I233) and changes only cards 0.32.0 rejected, which no saved run could have played, so 0.32.0's saves load as they are. 0.32.0 adds the sandbox's station (D174), which only sandbox runs started on it carry, and changes no existing run, so 0.31.0's saves load as they are. 0.31.0 adds local television (D166), which no existing world carries, and changes no existing run, so 0.30.0's saves load as they are. 0.30.0 adds the owner's commission of a first championship (D168) and changes no existing run, so 0.29.0's saves load as they are. 0.29.0 gives each bout a job from the pair's last meetings and changes how the booker finishes and times it (D165), so every older save rebuilds on this version by replaying its decision log. Before it: 0.27.0 adds Road's opening 2 and the sandbox's recipe 4 (D164 step 3) and changes no run already started: a saved Road run keeps opening 1 and a saved draft its recipe, so 0.26.0's saves load as they are. 0.26.0 scales every promo by its speaker's Talk and changes who the booker hands the microphone (D164), so every older save rebuilds on this version by replaying its decision log. Before it: 0.25.1 changes only economy-1 runs (Road's contracts squared at the sale, the Money Man's renewals, raises mid-term), so 0.25.0's saves load as they are; 0.25.0 adds pay pressure under economy 1 and changes no legacy run, so 0.24.0's saves load as they are; economy-1 games before it were development-only (behind ?pay) and load with no weeks short; 0.24.0 decides renewals under economy 1 and changes no legacy run, and the page made no economy-1 game before it, so 0.23.0's saves load as they are; 0.23.0 adds personal deals (D156), which only a world started with economy 1 has, and changes no legacy run, so 0.22.0's saves load as they are; 0.21.0 keeps bouts within a division and changes no one-division run, so 0.20.1's saves load as they are; a mixed save from before it is restarted from its draft instead (D144); 0.18.0 adds the sandbox draft and changes no existing run (D135 S2); 0.19.0 adds the championship, which only new sandbox runs open with (D138); 0.19.1 names the belt by ID and the night's winner in its events, and still reads 0.19.0's belts and bookings (I162); 0.20.0 adds the mixed draft (recipe 3) and changes no existing run, so 0.19.2's saves load as they are (D143); 0.20.1 bills mixed pools' women differently and changes nothing else, and a mixed save is development-only either way (I168)
/** Engines whose saves kept the Office's recommendation as `bidsAdvice`/`satAdvice` (before 0.58.0, I297): on load it is unconfirmed, and dropped. */
const LEGACY_ADVICE: readonly string[] = ['0.56.0', '0.57.0'];
const sameEngine = (engine: unknown, id: SaveIdentity) => engine === id.engine || (typeof engine === 'string' && id.compatible.includes(engine));

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isArr = Array.isArray;

/**
 * The current deal's broadcasts an older save lost when it archived their weeks, filled back in from the station's own
 * record (Codex, channel-6 review). A world whose television can't be read leaves the reports as they are.
 */
function withTv(reports: WeekReport[], world: World): WeekReport[] {
  try { if (isObj(world.tv) && isArr((world.tv as { episodes?: unknown }).episodes)) recoverTv(reports, world); } catch { /* left as saved */ }
  return reports;
}
/** A night's promo line as a report keeps it (D211): the week's effect and the names. */
const promoNightOk = (p: unknown): boolean => isObj(p) && isStr(p.segmentId) && isStr(p.wrestlerId) && isStr(p.who) && (p.targetId === null || isStr(p.targetId)) && (p.target === null || isStr(p.target))
  && (p.focus === 'self' || p.focus === 'match') && (p.tone === 'over' || p.tone === 'heat') && (p.at === null || p.at === 'before' || p.at === 'after') && (p.anchorId === null || isStr(p.anchorId))
  && typeof p.ran === 'boolean' && ['nights', 'starPower', 'targetStarPower', 'face', 'heel'].every((k) => isNum(p[k])) && (p.feud === 'built' || p.feud === 'cooled' || p.feud === 'none')
  // The promo ends (D218), optional: the first bout's lift, a closer's lift and towns, and their names.
  && (p.opened === undefined || isNum(p.opened)) && (p.closed === undefined || (isObj(p.closed) && isNum(p.closed.lift) && isArr(p.closed.towns) && p.closed.towns.every(isStr)))
  && (p.closedTowns === undefined || (isArr(p.closedTowns) && p.closedTowns.every(isStr)));
// The paper's choice of wording belongs to the page. Leave only the bad issues out
// of the rotation. An earlier edition can still carry the former name of Port Quinlan.
export function savedEditions(raw: unknown, world: World): Editions {
  if (!isObj(raw)) return {};
  const towns = new Set(world.towns.map(t => t.name));
  towns.add('Harbor City');
  return Object.fromEntries(Object.entries(readEditions(raw)).filter(([key, issue]) => {
    const week = Number(key);
    if (!Number.isSafeInteger(week) || String(week) !== key || week < 1 || week > world.week) return false;
    // Before I522 a paper could also have run one of the older stories, which now prints as a plain account.
    return isTold(issue) || (towns.has(issue.town) && /^(?:(clean|dirty|dq|draw)\/[0-3]|first-full|down|story\/[1-9]\d*)$/.test(issue.form));
  }));
}

const houseKeys = new Set(['heat', 'sides', 'settled', 'returns', 'special', 'closer', 'price', 'gate']);
function validCauses(value: unknown, nights: readonly unknown[]): boolean {
  if (!isObj(value) || Object.keys(value).length !== 2 + Number(value.rest !== undefined) + Number(value.by !== undefined) || !isObj(value.power) || !isArr(value.nights) || value.nights.length !== nights.length) return false;
  if (value.rest !== undefined) {
    const rest = value.rest;
    if (!isArr(rest) || rest.length !== 2 || !rest.every(row => isArr(row) && row.length <= 2)) return false;
    const keys = rest.flat();
    if (new Set(keys).size !== keys.length || keys.some(key => key === 'gate' || (!houseKeys.has(key) && !ratingKeys.includes(key)))) return false;
  }
  // I491: for each night, the matches behind a reason its hall kept, by their place in the night's list.
  const { by } = value, rows = value.nights;
  if (by !== undefined && (!isArr(by) || by.length !== rows.length || !by.every((night, i) => {
    const row = rows[i], house = isArr(row) ? row[0] : null;
    return isObj(night) && isObj(house) && isArr(row) && Object.entries(night).every(([key, list]) => key !== 'gate' && key !== 'price' && key !== 'closer' && house[key] !== undefined
      && isArr(list) && list.length > 0 && new Set(list).size === list.length && list.every((k) => typeof k === 'number' && Number.isInteger(k) && k >= 0 && k < row.length - 1));
  }))) return false;
  for (const [id, pair] of Object.entries(value.power)) {
    if (!text(id) || !isArr(pair) || pair.length !== 2 || pair[0] === pair[1] || !pair.every(x => Number.isSafeInteger(x) && x >= 0)) return false;
  }
  return value.nights.every((row, i) => {
    const night = nights[i];
    if (!isObj(night) || !isNum(night.attendance) || !isNum(night.capacity) || !isArr(night.matches)
      || !isArr(row) || row.length !== night.matches.length + 1) return false;
    const [house, ...ratings] = row;
    if (!isObj(house) || (house.price === undefined) !== (house.gate === undefined)) return false;
    for (const [key, delta] of Object.entries(house)) {
      if (!houseKeys.has(key) || !isNum(delta) || !Number.isSafeInteger(delta)) return false;
      if (key !== 'gate' && (!delta || Math.abs(delta) * 20 < night.attendance
        || night.attendance - delta < 0 || night.attendance - delta > night.capacity)) return false;
    }
    return ratings.every(r => isArr(r) && readRating(r) !== null);
  });
}

const numbers = (x: unknown): boolean => x === undefined || (isObj(x) && Object.values(x).every(isNum));
/** The parts of a forecast the paper sets beside the results (I500). Every one is optional: older reports have fewer. */
function comparable(f: Record<string, unknown>): boolean {
  return numbers(f.after) && numbers(f.power) && numbers(f.moved) && (f.bouts === undefined || (isObj(f.bouts) && Object.values(f.bouts).every((b) =>
    isObj(b) && isNum(b.low) && isNum(b.mid) && isNum(b.high) && (b.pair === undefined || (isArr(b.pair) && b.pair.length === 2 && b.pair.every(isStr))))));
}
function checkReport(r: unknown, k: number): void {
  const bad = (what: string) => new Error(`week report ${k + 1} is damaged (${what})`);
  if (!isObj(r)) throw bad('not a report');
  if (r.crowd !== undefined && (!isArr(r.crowd) || !r.crowd.every(x => isObj(x) && isStr(x.day) && isStr(x.matchId) && isStr(x.line) && (x.why === undefined || isStr(x.why))))) throw bad('crowd');
  // The lines a week's paper ran, by number (I546): the next one may not print them again too soon.
  if (r.notes !== undefined && !(isArr(r.notes) && r.notes.every((n) => NOTES[Number(n) - 1] !== undefined && typeof n === 'number'))) throw bad('the crowd notes');
  if (r.plans !== undefined && (!isArr(r.plans) || !r.plans.every(x => isObj(x) && isStr(x.text) && typeof x.met === 'boolean' && isStr(x.why)))) throw bad('plans');
  if (r.decisions !== undefined && (!isArr(r.decisions) || !r.decisions.every(x => isObj(x) && isStr(x.text)
    && oneOf(x.go, 'books', 'inbox') && oneOf(x.kind, 'call', 'booker', 'money', 'territory') && (x.bout === undefined || isStr(x.bout))))) throw bad('decisions');
  if (r.titleChanges !== undefined && (!isArr(r.titleChanges) || !r.titleChanges.every(x => isObj(x) && text(x.matchId)
    && text(x.day) && text(x.to) && strOrNull(x.from) && text(x.finish) && text(x.title)))) throw bad('title changes');
  for (const lines of [r.visitor, r.bids, r.moves, r.town]) if (lines !== undefined && (!isArr(lines) || !lines.every(isStr))) throw bad('the paper');
  if (r.rosterEvents !== undefined && !validRosterEvents(r.rosterEvents)) throw bad('roster notices');
  if (!isNum(r.week) || !isStr(r.label) || !isNum(r.cashBefore) || !isNum(r.cashAfter)) throw bad('week or cash');
  if (!isArr(r.nights) || !isArr(r.cancelled) || !isArr(r.items) || !isArr(r.feudsEnded ?? [])) throw bad('lists');
  for (const n of r.nights) {
    if (!isObj(n) || !isStr(n.day) || !isStr(n.town) || !isNum(n.attendance) || !isNum(n.capacity) || !isNum(n.gate) || !isArr(n.matches)) throw bad('a show night');
    if (n.townId !== undefined && !isStr(n.townId)) throw bad('a show night\'s town');
    const money = n.money;
    if (money !== undefined && !(isObj(money) && isNum(money.concessions) && isNum(money.payoffs) && isNum(money.rent)
      && isNum(money.travel) && isNum(money.production) && isNum(money.fee) && isNum(money.net))) throw bad('a show night\'s money');
    if (n.promos !== undefined && !(isArr(n.promos) && n.promos.every(promoNightOk))) throw bad('a show night\'s promos');
    if (n.crew !== undefined && n.crew !== 1) throw bad('a house crew');
    if (n.buzz !== undefined && !(isObj(n.buzz) && isStr(n.buzz.trend) && ['up', 'down', 'steady'].includes(n.buzz.trend) && typeof n.buzz.finishes === 'boolean')) throw bad('a town’s buzz');
    if (n.closerLift !== undefined && !isNum(n.closerLift)) throw bad('a show night\'s closing promo');
    if ((n.taste !== undefined && !(isObj(n.taste) && isNum(n.taste.love) && isNum(n.taste.hate))) || (n.turn !== undefined && n.turn !== 'hot' && n.turn !== 'cold')) throw bad('what a town thought');
    for (const m of n.matches) {
      if (!isObj(m) || !isStr(m.slot) || !isStr(m.a) || !isStr(m.b) || !isStr(m.finish) || !isNum(m.minutes)) throw bad('a match');
      if (!(m.winner === null || isStr(m.winner)) || typeof m.blowoff !== 'boolean' || typeof m.broken !== 'boolean') throw bad('a match');
      if (m.weekly !== undefined) {
        const w = m.weekly;
        if (!isObj(w) || (w.otherTowns !== undefined && (!isArr(w.otherTowns) || !w.otherTowns.every(isStr)))
          || (w.note !== undefined && !isStr(w.note)) || (w.ended !== undefined && w.ended !== true)
          || (w.heat !== undefined && (!isArr(w.heat) || w.heat.length !== 2 || !w.heat.every(isNum) || w.ended))) throw bad('a weekly bout report');
      }
      if (m.scene !== undefined && m.scene !== 'break-1' && m.scene !== 'blind-1' && m.scene !== 'decision-1') throw bad('a finish scene');
      const b = m.belt;
      if (b !== undefined && (!isObj(b) || !isStr(b.id) || !isStr(b.title) || typeof b.first !== 'boolean'
        || ![b.from, b.to, b.holder].every((x) => x === null || isStr(x)))) throw bad('a title ruling');
      if (!(m.critic === null || isNum(m.critic)) || !(m.official === null || isNum(m.official))) throw bad('a match\'s ratings');
      if (m.ids !== undefined && !(isArr(m.ids) && m.ids.length === 2 && m.ids.every(isStr))) throw bad('a match\'s wrestlers');
    }
  }
  if (r.forecast !== undefined && (!isObj(r.forecast) || (r.forecast.causes !== undefined &&
    (r.archived || !validCauses(r.forecast.causes, r.nights))))) throw bad('causes');
  if (r.forecast !== undefined && !comparable(r.forecast)) throw bad('the forecast');
  // An item's paper (Parking lot 73) is optional (older reports have only the text) but must be whole when present.
  if (r.payLetters !== undefined && !(isArr(r.payLetters) && r.payLetters.every((group) => isArr(group) && group.length
    && group.every((p) => isObj(p) && isStr(p.id) && isStr(p.name) && typeof p.raised === 'boolean' && (p.no === undefined || p.no === true) && (p.said === undefined || isStr(p.said)))))) throw bad('a pay letter');
  for (const it of r.items) if (!isObj(it) || !isStr(it.masthead) || !isStr(it.headline) || !isStr(it.body) || (it.id !== undefined && !isStr(it.id))
    || (it.channel !== undefined && it.channel !== 'tv_letter' && (!isStr(it.channel) || !channels.has(it.channel)))
    || (it.subjects !== undefined && (!isArr(it.subjects) || !it.subjects.every(isStr))) || (it.paper !== undefined && !isPaper(it.paper))) throw bad('an inbox item');
  for (const c of r.cancelled as unknown[]) if (!isStr(c)) throw bad('a cancelled show');
  for (const f of (r.feudsEnded ?? []) as unknown[]) if (!isObj(f) || !isStr(f.a) || !isStr(f.b) || !FEUD_END_HOWS.includes(f.how as never)
    || (f.clip !== undefined && (typeof f.clip !== 'number' || CLIPPINGS[f.clip - 1] === undefined))) throw bad('an ended feud');
  const kinds: readonly unknown[] = PREMISE_KINDS;
  for (const f of (r.feudsEnded ?? []) as Array<Record<string, unknown>>) if ((f.premise !== undefined && !kinds.includes(f.premise)) || (f.paidOff !== undefined && typeof f.paidOff !== 'boolean')) throw bad('an ended feud\'s premise');
  if (r.premises !== undefined && !(isArr(r.premises) && r.premises.every((x) => isObj(x) && isStr(x.a) && isStr(x.b) && isArr(x.ids) && x.ids.length === 2 && x.ids.every(isStr)
    && kinds.includes(x.kind) && (x.verdict === 'route' || x.verdict === 'stall' || x.verdict === 'neither') && (x.opened === undefined || x.opened === true) && (x.paidOff === undefined || typeof x.paidOff === 'boolean')
    && (x.said === undefined || isStr(x.said))))) throw bad('the week\'s premises');
  if (r.title !== undefined && !(isArr(r.title) && r.title.every(isStr))) throw bad('the championship\'s lines');
  if (r.injured !== undefined && !isStr(r.injured)) throw bad('the injury report');
  const c = r.champ;
  if (c !== undefined && !(isObj(c) && (c.kind === 'new' || c.kind === 'vacant') && (c.name === null || isStr(c.name)) && isStr(c.title))) throw bad('the championship\'s news');
  if (!(r.budget === null || r.budget === undefined || (isObj(r.budget) && isNum(r.budget.production) && isNum(r.budget.promotion) && (r.budget.paid === undefined || Number.isSafeInteger(r.budget.paid))))) throw bad('the December budget');
  if (r.payroll !== undefined && !payrollOk(r.payroll)) throw bad('the payroll');
  if (r.tv !== undefined && !tvOk(r.tv)) throw bad('the broadcast');
  if (r.call !== undefined && !(isObj(r.call) && isArr(r.call.lead) && r.call.lead.every(isStr)
    && (r.call.heatPair === undefined || isStr(r.call.heatPair)) && (r.call.next === null || isStr(r.call.next)))) throw bad('the called main event');
}
/** A called main event as saved (BACKLOG 78): whole, or dropped (the week then leads as before). */
export function callRecordOk(c: unknown): c is CallRecord {
  return isObj(c) && isNum(c.week) && (c.which === 'loop' || c.which === 'big') && isStr(c.a) && isStr(c.b) && (c.winner === null || isStr(c.winner)) && isStr(c.finish)
    && (c.crowd === null || (isObj(c.crowd) && isNum(c.crowd.lo) && isNum(c.crowd.hi))) && (c.heatBefore === null || isNum(c.heatBefore))
    && (c.level === 'easy' || c.level === 'normal' || c.level === 'hard');
}

function checkVerdict(v: unknown): void {
  if (v === null || v === undefined) return;
  if (!isObj(v) || typeof v.won !== 'boolean' || !isArr(v.goals)) throw new Error('the verdict is damaged');
  for (const g of v.goals) if (!isObj(g) || !isStr(g.label) || typeof g.met !== 'boolean' || !isStr(g.detail)) throw new Error('a goal in the verdict is damaged');
}

const isInt = (x: unknown): x is number => Number.isInteger(x);
const oneOf = (x: unknown, ...ok: unknown[]) => x === undefined || ok.includes(x);
/** One saved slot's shape (I121); whether its wrestlers are on this week's card is checked on resume, against the view. */
function slotOk(s: unknown): boolean {
  if (s === null) return true;
  if (!isObj(s)) return false;
  if (s.wrestlers !== undefined && !(isArr(s.wrestlers) && s.wrestlers.length === 2 && s.wrestlers.every(isStr))) return false;
  if (s.locked !== undefined && typeof s.locked !== 'boolean') return false;
  if (s.locked === true && s.wrestlers === undefined) return false;
  if (s.blowoff !== undefined && typeof s.blowoff !== 'boolean') return false;
  // A stipulation and fall score (D207): null is the owner's "none"; a score only on falls, 1–1 if and only if a draw.
  if (s.stip !== undefined && s.stip !== null && !isStipulation(s.stip)) return false;
  if (s.falls !== undefined && (!isFallScore(s.falls) || s.stip !== 'falls' || (s.falls === '1-1') !== (s.finish === 'draw'))) return false;
  return (s.one === undefined || isStr(s.one)) && (s.plannedWinner === undefined || isStr(s.plannedWinner)) && oneOf(s.finish, 'clean', 'dirty', 'dq', 'draw')
    && (s.minutes === undefined || s.minutes === null || isNum(s.minutes)) && oneOf(s.minutesBy, 'owner', 'booker') && oneOf(s.blowoffBy, 'owner', 'booker');
}
/**
 * A saved build for `week` (I120, I121): whole cards are kept, a damaged one is dropped and reported. JSON turns an
 * invalid typed length (NaN) into null; it comes back as NaN, with the text that was typed.
 */
export function checkBuild(b: unknown, week: number): { build?: SavedBuild; damaged: boolean } {
  if (!isObj(b) || b.week !== week) return { damaged: false };
  let damaged = false;
  const card = (c: unknown): SavedBuildCard | undefined => {
    if (c === undefined) return undefined;
    const ok = isObj(c) && isArr(c.slots) && c.slots.length >= 1 && c.slots.length <= 20 && isInt(c.active) && c.active >= 0 && c.active < c.slots.length
      && (c.pick === 'feuds' || c.pick === 'wrestlers') && c.slots.every(slotOk)
      && (c.choose === undefined || typeof c.choose === 'boolean') && (c.resized === undefined || typeof c.resized === 'boolean')
      && (c.suggested === undefined || (isArr(c.suggested) && c.suggested.every((k) => isInt(k) && k >= 0 && k < (c.slots as unknown[]).length)));
    if (!ok) { damaged = true; return undefined; }
    // Typed text is a convenience: when it doesn't fit (too long, the wrong shape), only it is dropped, never the card (I126).
    const typed = isObj(c.typed) && isInt(c.typed.slot) && isStr(c.typed.text) && c.typed.text.length <= 40 ? c.typed as SavedBuildCard['typed'] : undefined;
    return { slots: (c.slots as Array<Record<string, unknown> | null>).map((s) => (s === null ? null : { ...s, ...(s.minutes === null ? { minutes: Number.NaN } : {}) } as BoutPlan)), active: c.active as number, pick: c.pick as SavedBuildCard['pick'], ...(typed ? { typed } : {}), ...(c.choose === true ? { choose: true } : {}), ...(c.resized === true ? { resized: true } : {}), ...(isArr(c.suggested) && c.suggested.length ? { suggested: c.suggested as number[] } : {}), ...(c.call === true ? { call: true as const } : {}) };
  };
  const loop = card(b.loop), big = card(b.big);
  const tab = b.tab === 'loop' || b.tab === 'big' ? { tab: b.tab as 'loop' | 'big' } : {};
  const started = b.started === true ? { started: true } : {};
  const keep = Array.isArray(b.keep) && b.keep.every((x) => typeof x === 'string') && b.keep.length ? { keep: b.keep as string[] } : {};
  // The promo drafts (D211): a card's list is kept whole or dropped whole.
  const drafts = (x: unknown): PromoDraft[] | undefined => {
    if (x === undefined) return undefined;
    if (isArr(x) && x.length <= 20 && x.every(promoDraftOk)) return structuredClone(x) as PromoDraft[];
    damaged = true;
    return undefined;
  };
  const pl = isObj(b.promos) ? drafts(b.promos.loop) : undefined, pb = isObj(b.promos) ? drafts(b.promos.big) : undefined;
  if (b.promos !== undefined && !isObj(b.promos)) damaged = true;
  const promos = pl || pb ? { promos: { ...(pl ? { loop: pl } : {}), ...(pb ? { big: pb } : {}) } } : {};
  return { damaged, ...(loop || big || b.started === true || 'keep' in keep || 'promos' in promos ? { build: { week, ...tab, ...started, ...keep, ...promos, ...(loop ? { loop } : {}), ...(big ? { big } : {}) } } : {}) };
}

const strOrNull = (x: unknown) => x === null || isStr(x);
const optNum = (x: unknown) => x === undefined || isNum(x);
/** A promo's shape (D211): its speaker, and optionally its target, focus, tone and place on the card. */
/** A promo draft (D211): an id, and any of a segment's fields, each well-formed. */
const promoDraftOk = (x: unknown): boolean => isObj(x) && isStr(x.id) && (x.wrestlerId === undefined || isStr(x.wrestlerId)) && (x.targetId === undefined || x.targetId === null || isStr(x.targetId))
  && (x.focus === undefined || x.focus === 'self' || x.focus === 'match') && (x.tone === undefined || x.tone === 'over' || x.tone === 'heat')
  && (x.at === undefined || (isObj(x.at) && Object.keys(x.at).length === 1 && (isStr(x.at.before) || isStr(x.at.after))));
const segmentOk = (x: unknown): boolean => isObj(x) && isStr(x.wrestlerId) && (x.targetId === undefined || isStr(x.targetId))
  && (x.focus === undefined || x.focus === 'self' || x.focus === 'match') && (x.tone === undefined || x.tone === 'over' || x.tone === 'heat')
  && (x.at === undefined || (isObj(x.at) && Object.keys(x.at).length === 1 && (isStr(x.at.before) || isStr(x.at.after))));
/** A booked card's shape: its bouts' wrestlers, winners, finishes and lengths, and its promos. */
function cardOk(c: unknown): boolean {
  return isObj(c) && isStr(c.id) && isStr(c.kind) && isArr(c.matches) && (c.allocation === undefined || isArr(c.allocation))
    && (c.segments === undefined || (isArr(c.segments) && c.segments.every(segmentOk)))
    && c.matches.every((m) => isObj(m) && isStr(m.id) && isArr(m.wrestlers) && m.wrestlers.length === 2 && m.wrestlers.every(isStr)
      && isStr(m.plannedWinner) && isStr(m.finish) && (m.minutes === null || isNum(m.minutes)) && (m.blowoff === undefined || typeof m.blowoff === 'boolean')
      && (m.title === undefined || m.title === true || isStr(m.title))
      && (m.stip === undefined || isStipulation(m.stip)) && (m.falls === undefined || (isFallScore(m.falls) && m.stip === 'falls')));
}
function validMoves(v: Record<string, unknown>): boolean {
  const names = new Set<string>();
  for (const [first, more] of [[v.hire, v.extraHires], [v.release, v.extraReleases]]) {
    if (more !== undefined && (!isArr(more) || !more.every(isStr) || !isStr(first))) return false;
    for (const id of [first, ...(isArr(more) ? more : [])]) {
      if (id === null) continue;
      if (!isStr(id) || !id || names.has(id)) return false;
      names.add(id);
    }
  }
  return true;
}

/** One answer to a man who asked for a raise, under salary talks (D257). */
function raiseAnswerOk(a: unknown): boolean {
  const terms = (t: unknown) => isObj(t) && Number.isSafeInteger(t.guarantee) && isNum(t.points);
  return isObj(a) && isStr(a.id) && (a.say === 'no' || (a.say === 'offer' && terms(a) && (a.last === undefined || a.last === 'pay' || a.last === 'leave')
    && (a.deal === undefined || terms(a.deal)) && (a.torn === undefined || a.torn === true)));
}

/**
 * Whether an unsaved edit's contents fit its decision (Codex R15): the office's draft, the cards, or a broken finish's
 * plan. A damaged one is dropped on its own, and the rest of the save loads.
 */
export function draftValueOk(key: string, v: unknown): boolean {
  if (key === 'owner') {
    return isObj(v) && isNum(v.price) && strOrNull(v.hire) && strOrNull(v.release) && validMoves(v) && isNum(v.production) && isNum(v.promotion)
      && optNum(v.prodChange) && optNum(v.promoChange) && (v.turns === undefined || (isArr(v.turns) && v.turns.every(isStr)))
      && (v.raises === undefined || (isArr(v.raises) && v.raises.every(isStr)))
      && (v.raiseTalks === undefined || (isArr(v.raiseTalks) && v.raiseTalks.every(raiseAnswerOk)))
      && (v.sat === undefined || v.sat === null || isNum(v.sat));
  }
  if (key === 'cards') return isObj(v) && cardOk(v.loop) && (v.big === undefined || cardOk(v.big));
  if (key.startsWith('renewal:')) return isObj(v) && isNum(v.guarantee) && isNum(v.points) && (v.weeks === undefined || v.weeks === 26);
  // The offers' desk (I439) keeps which one is open and the names chosen for each.
  if (key === 'broadcast') return isObj(v) && ((strOrNull(v.matchId) && strOrNull(v.interview)) || (isStr(v.on) && isObj(v.names) && Object.values(v.names).every(isStr)));
  if (key.startsWith('recovery:')) {
    return isObj(v) && typeof v.storyAngle === 'boolean' && isNum(v.suspendWeeks) && typeof v.makeItRight === 'boolean' && typeof v.fire === 'boolean'
      && (v.verify === undefined || typeof v.verify === 'boolean');
  }
  return false;
}

const ECONOMY_UNKNOWN = 'it was made with pay rules this version doesn\'t know';
const MARKET_DAMAGED = 'the saved talent market could not be read';
const marketRules = (career: Record<string, unknown>): boolean =>
  (career.market === undefined && career.draw === undefined) || (career.market === 'living-v1' && career.draw === 'names-v1');

function marketKnown(w: Record<string, unknown>): boolean {
  const career = isObj(w.career) ? w.career : {};
  if (!marketRules(career) || (!!career.market !== (w.outside !== undefined))) return false;
  if (!career.market) return !isArr(w.talentPool) || w.talentPool.every(e => !isObj(e) || e.listing === undefined);
  if (!validCareerRecord(career) || !isObj(w.outside) || !isArr(w.talentPool)) return false;
  const m = w.outside, s = m.stretch;
  if (!isObj(s) || !isStr(s.kind) || !['ordinary', 'rich', 'thin'].includes(s.kind) || !isInt(s.from) || !isInt(s.until) ||
    (s.kind !== 'ordinary' && (!isStr(s.officeId) || !isStr(s.cause) || !['hall', 'television_lost', 'cuts', 'television', 'town', 'hot'].includes(s.cause)))) return false;
  if (m.format === undefined && (!isArr(m.cast) || !m.cast.every(p => isObj(p) && isStr(p.id) && isObj(p.character) &&
    isObj(p.wrestler) && isInt(p.since) && isInt(p.until) && isStr(p.officeId)))) return false;
  return w.talentPool.every(e => {
    if (!isObj(e) || !isStr(e.id) || !isInt(e.arrivedWeek)) return false;
    const l = e.listing;
    // Before the first tick the undrafted still carry the draft's original departure schedule.
    if (l === undefined) return w.week === 0;
    return isObj(l) && isInt(l.until) && isStr(l.why) && ['between', 'fading', 'school', 'new', 'released', 'back', 'undrafted'].includes(l.why)
      && (l.officeId === undefined || isStr(l.officeId)) && (l.yours === undefined || (isObj(l.yours) && isInt(l.yours.week)));
  });
}

// These records go straight to the engine. Never infer a missing figure or substitute a
// different wrestler. Check the expanded world, so the wire format and a live save agree.
const text = (x: unknown): x is string => isStr(x) && x.trim().length > 0;
const circuit = new Set(STANDARD_LOOP.map(t => t.id));
const onMap = (x: unknown) => isStr(x) && (circuit.has(x) || x === MARKET_TOWN.id);
const numbersOk = (x: unknown) => isObj(x) && Object.values(x).every(isNum);
const taste = (x: unknown): x is keyof typeof TASTE_OF => isStr(x) && Object.hasOwn(TASTE_OF, x);
function townsOk(w: World): boolean {
  const ids = new Set<string>();
  for (const t of w.towns) {
    if (!isObj(t) || !onMap(t.id) || ids.has(t.id) || !text(t.name) || !isNum(t.population) || !isNum(t.capacity)
      || !isNum(t.buzz) || !isNum(t.popularity) || !isNum(t.reputation) || !optNum(t.smart) || !optNum(t.closerLift)) return false;
    ids.add(t.id);
    const p = t.taste;
    if (p === undefined && !w.townRules) continue;
    if (!isObj(p) || !taste(p.love) || !taste(p.hate) || TASTE_OF[p.love].pair === TASTE_OF[p.hate].pair) return false;
  }
  for (const id of circuit) if (!ids.has(id)) return false;
  return true;
}

const grade = (g: unknown) => isObj(g) && isNum(g.value) && isNum(g.floor) && isNum(g.ceiling);
const statuses = new Set(['prospect', 'active', 'suspended', 'away', 'retired', 'released', 'departed', 'unsigned']);
function characterOk(p: World['characters'][string] | undefined, id: string): boolean {
  if (!isObj(p) || p.id !== id || !text(p.name) || !isNum(p.birthWeek) || !isObj(p.traits)
    || !['school', 'other', 'veteran', 'staff'].includes(p.source) || !oneOf(p.division, 'men', 'women')
    || !isNum(p.faceLean) || !isNum(p.heelLean)) return false;
  for (const name of TRAIT_NAMES) {
    const t = p.traits[name];
    if (!isObj(t) || !isNum(t.start) || !isNum(t.floor) || !isNum(t.ceiling)) return false;
  }
  return true;
}
function wrestlerOk(p: World['wrestlers'][string] | undefined, id: string): boolean {
  if (!isObj(p) || p.id !== id || !text(p.name) || (p.ringName !== undefined && !isStr(p.ringName))
    || !statuses.has(p.status) || (p.alignment !== 'face' && p.alignment !== 'heel') || !isNum(p.starPower)
    || !isNum(p.longevity) || !isNum(p.longevityStart) || !isNum(p.promoterLoyalty) || !isNum(p.doBusiness)
    || !isNum(p.refusalPrecedent) || !isNum(p.weeksUnbooked) || !isNum(p.careerMatches) || !isNum(p.lifetimeAppearances)
    || !isNum(p.suspendedWeeksLeft) || !isArr(p.recentNights) || !p.recentNights.every(isNum)
    || typeof p.pendingRetirement !== 'boolean' || typeof p.pendingDeparture !== 'boolean') return false;
  const g = p.grades, a = p.attraction, d = p.deal, crowd = p.crowd;
  if (!isObj(g) || !grade(g.physicality) || !grade(g.persona) || !grade(g.storytelling) || !grade(g.face) || !grade(g.heel)) return false;
  if (crowd !== undefined && (!isObj(crowd) || !isNum(crowd.run) || !isNum(crowd.badLosses) || !isNum(crowd.lastWeek)
    || !isArr(crowd.recent) || !crowd.recent.every(isNum))) return false;
  if (a !== undefined && (!isObj(a) || !text(a.hook) || !isInt(a.from) || !isInt(a.to)
    || (a.deal !== undefined && (!isObj(a.deal) || !isNum(a.deal.guarantee) || !isNum(a.deal.share) || !isNum(a.deal.over))))) return false;
  return d === undefined || (isObj(d) && text(d.key) && isNum(d.guarantee) && isNum(d.points) && optNum(d.traded)
    && isInt(d.signedWeek) && isInt(d.endsWeek)
    // What salary talks remember about it (I523): the cut he took, his Drawing Power that day, and how long he's been here.
    && (d.cut === undefined || (isNum(d.cut) && d.cut >= 0 && d.cut < 1)) && optNum(d.power) && (d.since === undefined || isInt(d.since)));
}

function rosterOk(w: World): boolean {
  if (!isObj(w.characters)) return false;
  for (const id in w.characters) if (!characterOk(w.characters[id], id)) return false;
  for (const id in w.wrestlers) if (!Object.hasOwn(w.characters, id) || !wrestlerOk(w.wrestlers[id], id)) return false;
  const p = w.promotion;
  if (!p) return w.status === 'folded';
  if (!text(p.name) || !isNum(p.cash) || !isArr(p.roster) || !p.roster.length || !isObj(p.staff)
    || new Set(p.roster).size !== p.roster.length) return false;
  for (const role of [p.staff.owner, p.staff.booker, p.staff.announcer]) {
    if (!isObj(role) || !text(role.id) || !Object.hasOwn(w.characters, role.id) || !numbersOk(role.grades)) return false;
  }
  for (const id of p.roster) {
    if (!text(id) || !Object.hasOwn(w.wrestlers, id)) return false;
    const worker = w.wrestlers[id]!;
    // A visitor may be working on the manager’s terms instead of a personal contract.
    if (w.economy && !worker.deal && !worker.attraction) return false;
  }
  return true;
}

const pairValues = (x: unknown) => isObj(x) && isNum(x.a) && isNum(x.b);
const finishKinds = new Set(['clean', 'dirty', 'dq', 'draw', 'no_contest']);
function relationshipsOk(w: World): boolean {
  if (!isArr(w.relationships) || !isArr(w.pastRelationships) || (w.promotion && !w.relationships.length)) return false;
  for (const list of [w.relationships, w.pastRelationships]) for (const r of list) {
    if (!isObj(r) || !text(r.a) || !text(r.b) || r.a === r.b || r.key !== r.a + '|' + r.b
      || !isNum(r.createdWeek) || !pairValues(r.affinity) || (r.coopMemory !== null && !pairValues(r.coopMemory))
      || (r.heat !== null && (!isObj(r.heat) || !isNum(r.heat.base) || !isNum(r.heat.exponent)))
      || !isNum(r.storyAngleWeeksLeft) || (r.lastWorkedWeek !== null && !isNum(r.lastWorkedWeek))) return false;
    if (list === w.relationships && (!Object.hasOwn(w.characters, r.a) || !Object.hasOwn(w.characters, r.b))) return false;
    const p = r.program;
    if (p !== null) {
      if (!isObj(p) || !isInt(p.startWeek) || !isInt(p.weeks) || !oneOf(p.how, 'declared', 'grown')
        || !oneOf(p.by, 'owner', 'booker') || !optNum(p.unbooked) || !optNum(p.loopMeetings)) return false;
      const q = p.premise;
      if (q !== undefined && (!isObj(q) || !(PREMISE_KINDS as readonly unknown[]).includes(q.kind) || (q.favoured !== r.a && q.favoured !== r.b)
        || !isStr(q.fit) || !['strong', 'fair', 'weak'].includes(q.fit) || !isNum(q.routes) || !isNum(q.stalls) || !isNum(q.streak))) return false;
    }
    if (r.meetings !== undefined && (!isArr(r.meetings) || !r.meetings.every(m => isObj(m) && isInt(m.week)
      && (m.winner === null || m.winner === r.a || m.winner === r.b) && isStr(m.finish) && finishKinds.has(m.finish)
      && isNum(m.minutes) && typeof m.big === 'boolean' && typeof m.blowoff === 'boolean'))) return false;
    if (r.townBeats !== undefined && (!isArr(r.townBeats) || !r.townBeats.every(t => isObj(t) && onMap(t.townId)
      && isNum(t.count) && isInt(t.week) && (t.winner === r.a || t.winner === r.b) && (t.kind === 'clean' || t.kind === 'escape')))) return false;
  }
  return true;
}

function listingsOk(w: World): boolean {
  if (!isArr(w.contacts) || !isArr(w.talentPool)) return false;
  const offices = new Set(w.contacts.map(p => p.id));
  const validReturn = (r: unknown) => r === undefined || (isObj(r) && isInt(r.week) && isInt(r.signed) && (r.how === 'left' || r.how === 'released'));
  for (const e of w.talentPool) {
    if (!isObj(e) || !text(e.id) || !Object.hasOwn(w.wrestlers, e.id) || !isInt(e.arrivedWeek)) return false;
    const l = e.listing;
    if (l !== undefined && (!isObj(l) || (l.officeId !== undefined && (!isStr(l.officeId) || !offices.has(l.officeId))) || !validReturn(l.yours))) return false;
  }
  const m = w.outside;
  if (!m) return true;
  if (!isArr(m.cast) || !m.cast.length || (m.stretch.officeId !== undefined && !offices.has(m.stretch.officeId))
    || (m.last !== undefined && (!isObj(m.last) || !text(m.last.name) || !offices.has(m.last.officeId) || !isInt(m.last.week)))) return false;
  return m.cast.every(p => offices.has(p.officeId) && validReturn(p.yours) && optNum(p.forgetAt)
    && characterOk(p.character, p.id) && wrestlerOk(p.wrestler, p.id));
}

const stationOk = (s: unknown) => isObj(s) && text(s.name) && text(s.callSign) && numbersOk(s.reach);
const recognitionOk = (x: unknown) => isObj(x) && Object.values(x).every(numbersOk);
const airTerms = (x: unknown) => isObj(x) && stationOk(x.station) && isNum(x.production) && isNum(x.pilotFee) && isNum(x.fee);
const airBout = (x: unknown) => x === null || (isObj(x) && text(x.matchId) && isArr(x.wrestlers)
  && x.wrestlers.length === 2 && x.wrestlers.every(text) && (x.winnerId === null || (isStr(x.winnerId) && x.wrestlers.includes(x.winnerId)))
  && isStr(x.finish) && finishKinds.has(x.finish) && (x.starsRaw === null || isNum(x.starsRaw)) && typeof x.decisive === 'boolean'
  && (x.presence === undefined || (isArr(x.presence) && x.presence.length === 2 && x.presence.every(isNum))));
const airVoice = (x: unknown) => isObj(x) && text(x.wrestlerId) && isNum(x.talk) && optNum(x.presence);
/** What a broadcast was for and did under the offers (I439), as the station's own record keeps it. */
const offerOk = (o: unknown) => isObj(o) && airOk(o) && isNum(o.flopChance)
  && (o.townId === undefined || onMap(o.townId)) && (!isObj(o.show) || onMap(o.show.townId))
  && (o.cooled === undefined || (isArr(o.cooled) && o.cooled.every(c => isObj(c) && onMap(c.townId) && isNum(c.popularity))))
  && (o.voices === undefined || (isArr(o.voices) && o.voices.every(airVoice)))
  && (o.moment === undefined || (isObj(o.moment) && text(o.moment.id) && (o.moment.answer === 'bold' || o.moment.answer === 'safe')));
const waitingOk = (x: unknown) => isObj(x) && (x.kind === 'sold' || x.kind === 'given') && isArr(x.pair) && x.pair.length === 2 && x.pair.every(text)
  && isNum(x.lift) && isInt(x.from) && isInt(x.week);
function televisionOk(w: World, scenario: string): boolean {
  const m = w.tvMarket, tv = w.tv;
  if (m !== undefined && (!airTerms(m) || !isInt(m.next))) return false;
  // A folded office can have closed before its first broadcast. Its last paper
  // is still readable. Both television scenarios need the deal to run a week.
  if (tv === undefined) return w.status === 'folded' || (scenario !== CHANNEL6.id && scenario !== BIDS.id);
  if (!airTerms(tv) || !isInt(tv.offered) || !isInt(tv.from) || !isInt(tv.review) || !isInt(tv.decide) || !isInt(tv.until)
    || !Object.keys(tv.station.reach).length || !Object.keys(tv.station.reach).every(onMap)
    || !['offered', 'pilot', 'renewed', 'passed', 'declined', 'cancelled'].includes(tv.status)
    || !isArr(tv.episodes) || !isArr(tv.reviews) || !recognitionOk(tv.recognition)) return false;
  for (const e of tv.episodes) {
    if (!isObj(e) || !isInt(e.week) || !text(e.day) || !onMap(e.townId) || !isNum(e.audience)
      || (e.pickedBy !== 'owner' && e.pickedBy !== 'booker') || !airBout(e.bout) || (e.second !== undefined && !airBout(e.second))
      || (e.interview !== null && !airVoice(e.interview)) || (e.offer !== undefined && !offerOk(e.offer))) return false;
  }
  if (tv.waiting !== undefined && (!isArr(tv.waiting) || !tv.waiting.every(waitingOk))) return false;
  for (const r of tv.reviews) {
    if (!isObj(r) || !isInt(r.week) || !isInt(r.episodes) || (r.kind !== 'review' && r.kind !== 'renewal')
      || !isNum(r.score) || !isNum(r.early) || !isNum(r.late) || !isNum(r.bar) || typeof r.ok !== 'boolean') return false;
  }
  const p = tv.presence, n = tv.network;
  if (p !== undefined && (!isObj(p) || !numbersOk(p.exposure) || !isObj(p.start)
    || !recognitionOk(p.start.recognition) || !numbersOk(p.start.exposure))) return false;
  return n === undefined || (isObj(n) && text(n.id) && text(n.name) && isInt(n.weeks) && isArr(n.stations)
    && n.stations.length > 0 && n.stations.every(stationOk) && isObj(n.slot) && text(n.slot.label)
    && isNum(n.slot.minutes) && isNum(n.slot.teach) && (n.slot.bouts === 1 || n.slot.bouts === 2));
}

const channels = new Set(['sports_page', 'office_memo', 'phone_call', 'telegram']);
function historyOk(w: World): boolean {
  for (const m of w.inbox) {
    if (!isObj(m) || !text(m.id) || !channels.has(m.channel) || !isNum(m.seq) || !text(m.claim) || !isInt(m.deliveredWeek)
      || !isArr(m.subjects) || !m.subjects.every(isStr) || !isObj(m.names) || !Object.values(m.names).every(isStr) || !isObj(m.content)) return false;
  }
  if (!isArr(w.history)) return false;
  for (const week of w.history) {
    if (!isObj(week) || !isInt(week.week) || !isNum(week.net) || !isNum(week.outflow) || !numbersOk(week.pay) || !isArr(week.shows)) return false;
    for (const s of week.shows) {
      if (!isObj(s) || !onMap(s.townId) || !isInt(s.week) || !isStr(s.kind) || !['loop', 'big', 'tentpole'].includes(s.kind)
        || !isNum(s.capacity) || !isNum(s.attendance) || !isNum(s.price) || !isNum(s.gate) || !isNum(s.payoffPool)
        || !isNum(s.rent) || !isNum(s.concessions) || !isArr(s.lineup) || !s.lineup.every(x => isObj(x)
          && text(x.label) && isArr(x.wrestlers) && x.wrestlers.length === 2 && x.wrestlers.every(text))) return false;
    }
  }
  return true;
}

function checkRecords(w: World, scenario: string) {
  if (!townsOk(w) || !rosterOk(w) || !relationshipsOk(w)) throw new Error('the saved territory is incomplete');
  if (!listingsOk(w)) throw new Error(MARKET_DAMAGED);
  if (!televisionOk(w, scenario) || !historyOk(w)) throw new Error('the saved weeks are missing');
}

const RULES_UNKNOWN = 'it was made with booking rules this version doesn\'t know';
const HALLS_UNKNOWN = 'it was made with hall rules this version doesn\'t know';
const SATURDAY_UNKNOWN = 'its Saturday price is damaged';
/** A rule a world carries as `{ version: 1 }` (D158 onward): absent is a run without it; present, it must be version 1. */
const v1 = (p: unknown): boolean => p === undefined || (isObj(p) && p.version === 1);
/**
 * Hall rules this version can run (D198; the 0.53.0 review): none (the flat rent), or version 1 with a finite, non-negative
 * rate a seat and a share of the gate from 0 up to (not including) all of it.
 */
export const hallsKnown = (p: unknown): boolean => p === undefined
  || (isObj(p) && p.version === 1 && isNum(p.perSeat) && Number.isFinite(p.perSeat) && p.perSeat >= 0 && isNum(p.gateShare) && Number.isFinite(p.gateShare) && p.gateShare >= 0 && p.gateShare < 1);
/**
 * Settled rules this version can run (D187; the 0.53.0 review): none, or version 1 with its tuning, if any, in range: a
 * cost from 0 to 1, a whole number of weeks from 1, and the booker left alone (`booker: false`) or not.
 */
export const settledKnown = (p: unknown): boolean => p === undefined
  || (isObj(p) && p.version === 1 && (p.cost === undefined || (isNum(p.cost) && Number.isFinite(p.cost) && p.cost >= 0 && p.cost <= 1))
    && (p.weeks === undefined || (isNum(p.weeks) && Number.isSafeInteger(p.weeks) && p.weeks >= 1)) && (p.booker === undefined || p.booker === false));
/** A save's settled rules with their tuning, to rebuild it on its own terms (as its hall rate), or null for none. */
export const settledTuneOf = (p: unknown): SettledTune | null => {
  if (!p || !settledKnown(p)) return null;
  const x = p as SettledTune;
  return { ...(x.cost !== undefined ? { cost: x.cost } : {}), ...(x.weeks !== undefined ? { weeks: x.weeks } : {}), ...(x.booker === false ? { booker: false as const } : {}) };
};
/** A save's hall rate, to rebuild it on its own terms, or null for none. */
export const hallRateOf = (p: unknown): HallRate | null => (p && hallsKnown(p) ? { perSeat: (p as HallRate).perSeat, gateShare: (p as HallRate).gateShare } : null);
/**
 * Saturday's own price (D199): none, or, under the admission rules only, a price the engine would let the owner set: its
 * own check, floor and steps (the 0.54.0 review: $0.25 passed here and was refused at the next week's run).
 */
let pinned: ReturnType<typeof loadPinnedConstants> | undefined;
const saturdayPriceKnown = (w: Record<string, unknown>): boolean => {
  const p = isObj(w.promotion) ? w.promotion.saturdayPrice : undefined;
  const by = isObj(w.promotion) ? w.promotion.saturdayBy : undefined;
  // Who set it (the 0.54.0 review): the office or the owner, under the admission rules only.
  if (by !== undefined && (w.admission === undefined || (by !== 'office' && by !== 'owner'))) return false;
  return p === undefined || (w.admission !== undefined && isNum(p) && isValidPrice(p as Cents, (pinned ??= loadPinnedConstants())));
};
/** The owner's own cap on points (I525): whole points under the game's limit. */
const capKnown = (x: unknown): boolean => Number.isInteger(x) && (x as number) > 0 && (x as number) < (pinned ??= loadPinnedConstants()).CONTRACT_POINT_CAP;
/** A logged cap: whole points under the game's limit, null for none, or undefined when that week says nothing (or nothing usable) about it. */
export const capOf = (x: unknown): number | null | undefined => (x === null || capKnown(x) ? x as number | null : undefined);
/**
 * Why this version can't run the rules a saved world carries, or null when it can (the 0.53.0 review): the pay rules, the
 * style rules and each rule after them, the hall rules with their terms, and Saturday's own price (D199). Continue, Import and a rebuild all ask it, so
 * a save no path can run is refused by every path, and stays in the list to export.
 */
export function rulesProblem(world: unknown): string | null {
  const w = isObj(world) ? world : {};
  if (!marketKnown(w)) return RULES_UNKNOWN;
  if (w.starPowerRules !== undefined && w.starPowerRules !== 'walk-v1') return RULES_UNKNOWN;
  if (w.repeatRules !== undefined && w.repeatRules !== 'rotate-v1') return RULES_UNKNOWN;
  if (w.nightRules !== undefined && w.nightRules !== 'night-v1') return RULES_UNKNOWN;
  if (w.townRules !== undefined && w.townRules !== 'tastes-v1') return RULES_UNKNOWN;
  if (w.tvRules !== undefined && w.tvRules !== 'offers-v1') return RULES_UNKNOWN;
  if (w.decemberRules !== undefined && w.decemberRules !== 'feud-v1' && w.decemberRules !== 'feud-v2') return RULES_UNKNOWN;
  if (!(w.economy === undefined || (isObj(w.economy) && (ECONOMY_VERSIONS as readonly unknown[]).includes(w.economy.version)
    && (w.economy.talks === undefined || (w.economy.talks === 1 && w.economy.version === 2))))) return ECONOMY_UNKNOWN;
  if (w.premises !== undefined && !(isObj(w.premises) && (w.premises.version === 1 || w.premises.version === 2))) return RULES_UNKNOWN;
  if (!['style', 'presence', 'townMemory', 'styleFit', 'moves', 'admission', 'feuds', 'promos', 'promoEnds'].every((k) => v1(w[k])) || !settledKnown(w.settledMemory)) return RULES_UNKNOWN;
  if (!hallsKnown(w.halls)) return HALLS_UNKNOWN;
  if (!saturdayPriceKnown(w)) return SATURDAY_UNKNOWN;
  if (isObj(w.promotion) && w.promotion.pointsCap !== undefined && !(isObj(w.economy) && w.economy.version === 2 && capKnown(w.promotion.pointsCap))) return RULES_UNKNOWN;
  return null;
}

/** The save, if it is whole and from this build; otherwise the reason it can't be used. */
/** An unsaved edit of the Cards, its promos fitted like the answers' (I340); any other edit as it is. */
function fitHeldDraft(d: Draft): Draft {
  const { finishEdit: edit, ...draft } = d;
  if (d.key !== 'cards' || !isObj(d.value) || !isObj(d.value.loop)) return draft;
  const valid = edit && edit.week === d.week && isStr(edit.id) && isStr(edit.clean) &&
    (edit.from === 'dq' || edit.from === 'dirty') && (edit.ready === undefined || isStr(edit.ready));
  const value = fitHeldPromos({ cards: d.value as unknown as NonNullable<WeekAnswers['cards']> }).cards;
  return { ...draft, value, ...(valid && value && undoFinish(value, edit, d.week) ? { finishEdit: edit } : {}) };
}

/** The old proposal is the comparison point for the owner's edits. Never use the new proposal in its place. */
function checkHeldCards(h: unknown, week: number): { heldCards?: SavedHeldCards; damaged: boolean } {
  if (!isObj(h) || h.week !== week) return { damaged: false };
  if (!draftValueOk('cards', h.proposal)) return { damaged: true };
  const { build, damaged } = checkBuild(h, week);
  const draft = draftValueOk('cards', h.draft)
    ? fitHeldDraft({ key: 'cards', week, value: h.draft, finishEdit: h.finishEdit as FinishEdit | undefined }) : null;
  return {
    damaged: damaged || (h.draft !== undefined && !draft),
    heldCards: { week, ...build, proposal: h.proposal as WeekCards,
      ...(draft ? { draft: draft.value as WeekCards } : {}), ...(draft?.finishEdit ? { finishEdit: draft.finishEdit } : {}) },
  };
}

// Check every value a save could use. Neither legacy fingerprint is valid for a world with the walk.
const currentRules = loadPinnedConstants();
// The browser checks inspect and edit the expanded world, just as they did before the cast was packed.
if (typeof window !== 'undefined') {
  (window as unknown as { __payoffExpand: (text: string) => string }).__payoffExpand = text => {
    if (!text.includes('"cast-1"')) return text;
    const raw = JSON.parse(text) as Save;
    return JSON.stringify({ ...raw, world: readMarketSave(raw.world, currentRules) });
  };
}
const currentHash = constantsHash(currentRules);
const beforeWalk = Object.entries(currentRules).filter(([k]) => !k.startsWith('WALK_')).sort(([a], [b]) => a < b ? -1 : 1);
const preWalkHash = sha256Hex(JSON.stringify(Object.fromEntries(beforeWalk)));
const prePointsHash = sha256Hex(JSON.stringify(Object.fromEntries(beforeWalk.filter(([k]) => !k.startsWith('CONTRACT_')))));
function matchingRules(hash: unknown, world: Record<string, unknown>, id: SaveIdentity): boolean {
  if (hash === id.constantsHash) return true;
  if (id.constantsHash !== currentHash || world.starPowerRules !== undefined) return false;
  const economy = world.economy;
  return hash === preWalkHash || (hash === prePointsHash && (economy === undefined || (isObj(economy) && economy.version === 1)));
}

export function checkSave(input: unknown, id: SaveIdentity): (Save & { dropped?: Dropped }) | string {
  try {
    if (!isObj(input)) throw new Error('it is not a saved game');
    let expanded = input;
    if (isObj(input.world)) {
      const w = input.world;
      const career = isObj(w.career) ? w.career : {};
      const draft = isObj(input.drafted) ? input.drafted.careerRecord : undefined;
      if (!marketKnown(w) || (isObj(draft) && (!marketRules(draft) || draft.market !== career.market)) ||
        (career.market && input.drafted !== undefined && (!validDrafted(input.drafted) || !validCareerRecord(draft)))) return RULES_UNKNOWN;
      if (w.outside !== undefined) {
        try { expanded = { ...input, world: readMarketSave(w as unknown as World, currentRules) }; }
        catch { return MARKET_DAMAGED; }
        // The world is readable, but without its draft there is no way to replay this promotion.
        if (input.drafted === undefined) return MISSING_DRAFT;
      }
    }
    if (input.v !== 2 || !sameEngine(input.engine, id)) throw new Error('it was made by an older version of the game');
    const raw = homeNames(expanded);
    const w = raw.world;
    if (!isObj(w) || !isObj(w.identity) || !isArr(w.towns) || !isNum(w.week) || !isObj(w.wrestlers) || !isArr(w.inbox)) throw new Error('the saved territory is incomplete');
    if (!matchingRules(w.identity.constantsHash, w, id) || w.identity.rulesetVersion !== id.rulesetVersion) throw new Error('it was made with different rules');
    if (w.status !== 'folded' && !isObj(w.promotion)) throw new Error('the saved promotion is missing');
    // Rules this version can't run aren't played as if they were today's (the 0.53.0 review).
    const rules = rulesProblem(w);
    if (rules) throw new Error(rules);
    const sc = raw.scenario;
    if (!isObj(sc) || !id.scenarioIds.includes(sc.id as string) || !isNum(sc.startCash) || !isNum(sc.endWeek) || !isNum(sc.startWeek) || (sc.moneyGate !== undefined && !(isNum(sc.moneyGate) && sc.moneyGate > 0))) throw new Error('the scenario is missing');
    checkRecords(w as unknown as World, sc.id as string);
    if (!isArr(raw.reports)) throw new Error('the saved weeks are missing');
    // Older weeks of a long run are stored packed (D135 S3): unpacked here, then checked like any other week.
    const reports = unpackReports(raw.reports);
    reports.forEach(checkReport);
    const reviews = validReviews(raw.reviews) ? raw.reviews : undefined;
    if (!isObj(raw.answers)) throw new Error('this week\'s decisions are damaged');
    if (isObj(raw.answers.owner) && (raw.answers.owner.extraHires !== undefined || raw.answers.owner.extraReleases !== undefined)
      && !validMoves(raw.answers.owner)) throw new Error('the roster changes are damaged');
    checkVerdict(raw.verdict);
    // An unsaved edit that's damaged (no decision, or contents that don't fit it) is dropped on its own (Codex R15).
    const draft0 = raw.draft;
    const edit = draft0 !== null && draft0 !== undefined && (!isObj(draft0) || !isStr(draft0.key) || !draftValueOk(draft0.key, draft0.value));
    const draft = edit ? null : draft0;
    // This week's answers and draft count only for the week they were made in (I114): from another week, they're dropped.
    const thisWeek = (w.week as number) + 1;
    const openings = readOpenings(raw.openings, sc.startWeek, thisWeek);
    const rosterHistory = readRosterHistory(raw.rosterHistory, thisWeek - 1, sc.startWeek, raw.difficulty === 'easy' || raw.difficulty === 'hard' ? raw.difficulty : 'standard');
    const bookerMail = readBookerMail(raw.bookerMail, thisWeek);
    const introductions = readIntroductions(raw.introductions, { week: thisWeek - 1, wrestlers: w.wrestlers as object });
    const answersFit = raw.answersWeek === thisWeek;
    const draftFits = answersFit && isObj(draft) && draft.week === thisWeek;
    const hadAnswers = Object.keys(raw.answers as object).length > 0;
    const built = answersFit ? checkBuild(raw.build, thisWeek) : { damaged: false };
    const demoOpening = answersFit && sc.id === ROAD.id && raw.demoOpening === thisWeek && sc.startWeek === thisWeek && !reports.length;
    const pendingOffice = answersFit && (demoOpening || (isObj(w.economy) && w.economy.version === 2)) && raw.officeOpen === thisWeek
      && !raw.answers.owner && !raw.answers.cards && (!draft0 || (draftFits && draft.key === 'owner'));
    const held = checkHeldCards(pendingOffice ? raw.heldCards : undefined, thisWeek);
    const dropped: Dropped = { answers: !answersFit && hadAnswers, draft: isObj(draft) && !draftFits, keptAnswers: answersFit && hadAnswers, ...(built.damaged || held.damaged ? { build: true } : {}), ...(edit ? { edit: true } : {}) };
    return {
      v: 2, engine: id.engine, world: w as unknown as World, scenario: sc as unknown as ScenarioState,
      // A save stuck on the held-Cards promos (the 0.66.0 iPad playtest, I340) loads with each promo beside its speaker's bout.
      answers: answersFit ? fitHeldPromos(raw.answers as WeekAnswers) : {}, answersWeek: thisWeek,
      reports: withTv((reports as WeekReport[]).map(r => r.feudsEnded ? r : { ...r, feudsEnded: [] }), w as unknown as World), verdict: (raw.verdict ?? null) as ScenarioVerdict | null,
      draft: draftFits ? fitHeldDraft(draft as unknown as Draft) : null,
      ...(built.build ? { build: built.build } : {}),
      ...(demoOpening ? { demoOpening: thisWeek } : {}),
      ...(held.heldCards ? { heldCards: held.heldCards } : {}),
      ...(raw.difficulty === 'easy' || raw.difficulty === 'hard' ? { difficulty: raw.difficulty } : {}),
      ...(rosterHistory ? { rosterHistory } : {}),
      ...(openings ? { openings } : {}),
      ...(introductions ? { introductions } : {}),
      ...(bookerMail ? { bookerMail } : {}),
      ...(validLog(raw.log) ? { log: raw.log as WeekLog[] } : {}),
      // A plan about someone this world doesn't know is dropped (Codex, I141).
      ...(validDesk(raw.premiseDesk) ? { premiseDesk: raw.premiseDesk } : {}),
      ...((next) => (next ? { winOverNext: { town: next.town } } : {}))(w.townRules ? winOverOf(raw.winOverNext, (w as unknown as World).towns) : null),
      ...((books) => (books ? { townBooks: books } : {}))(w.townRules ? townBooksOf(raw.townBooks) : null),
      ...(validFeudDesk(raw.feudDesk) ? { feudDesk: raw.feudDesk } : {}),
      ...(isObj(raw.planPick) && isNum(raw.planPick.week) && PLAN_IDS.includes(raw.planPick.plan as string) ? { planPick: { week: raw.planPick.week, plan: raw.planPick.plan as PlanId, ...(raw.planPick.set === true ? { set: true as const } : {}) } } : {}),
      ...(!LEGACY_ADVICE.includes(raw.engine as string) && isObj(raw.satAdvice) && (raw.satAdvice.plan === 'money' || raw.satAdvice.plan === 'star' || raw.satAdvice.plan === 'town') ? { satAdvice: { plan: raw.satAdvice.plan } } : {}),
      ...(!LEGACY_ADVICE.includes(raw.engine as string) && isObj(raw.bidsAdvice) && (raw.bidsAdvice.plan === 'money' || raw.bidsAdvice.plan === 'face' || raw.bidsAdvice.plan === 'market') && (raw.bidsAdvice.face === undefined || isStr(raw.bidsAdvice.face)) ? { bidsAdvice: { plan: raw.bidsAdvice.plan, ...(isStr(raw.bidsAdvice.face) ? { face: raw.bidsAdvice.face } : {}) } } : {}),
      ...(isObj(raw.tvFlag) && isNum(raw.tvFlag.week) && isArr(raw.tvFlag.pair) && raw.tvFlag.pair.length === 2 && raw.tvFlag.pair.every(isStr) ? { tvFlag: { week: raw.tvFlag.week, pair: [raw.tvFlag.pair[0], raw.tvFlag.pair[1]] as [string, string] } } : {}),
      ...(isObj(raw.mine) && isNum(raw.mine.week) && isArr(raw.mine.ids) && raw.mine.ids.every(isStr) ? { mine: { week: raw.mine.week, ids: raw.mine.ids as string[], ...(raw.mine.approved === true ? { approved: true } : {}), ...(callRecordOk(raw.mine.call) ? { call: raw.mine.call } : {}) } } : {}),
      ...(isObj(raw.filled) && isNum(raw.filled.week) && isObj(raw.filled.bouts) && Object.values(raw.filled.bouts).every(isStr) ? { filled: { week: raw.filled.week, bouts: raw.filled.bouts as Record<string, string>, ...(isObj(raw.filled.owned) && Object.values(raw.filled.owned).every(isStr) ? { owned: raw.filled.owned as Record<string, string> } : {}) } } : {}),
      ...(validPlans(raw.plans) ? { plans: raw.plans.filter((p) => p.who.every((x) => x in (w.wrestlers as object))) } : {}),
      ...(validScripts(raw.scripts) ? { scripts: raw.scripts.filter((x) => x.who.every((id) => id in (w.wrestlers as object))) } : {}),
      ...(isObj(raw.guide) && ['price', 'book', 'details', 'finish', 'result'].includes(raw.guide.step as string) ? { guide: { step: raw.guide.step as GuideStep } } : {}),
      ...(isObj(raw.rebuilt) && isStr(raw.rebuilt.from) && isNum(raw.rebuilt.fallbacks) ? { rebuilt: { from: raw.rebuilt.from, fallbacks: raw.rebuilt.fallbacks, ...(raw.rebuilt.seen === true ? { seen: true } : {}) } } : {}),
      ...(answersFit && isObj(raw.forecast) && raw.forecast.week === thisWeek && isObj(raw.forecast.value) && comparable(raw.forecast.value) ? { forecast: raw.forecast as { week: number; value: WeekForecast } } : {}),
      ...(validFacts(raw.year) ? { year: raw.year } : {}),
      ...(isObj(raw.seen) && Object.values(raw.seen).every(isNum) ? { seen: raw.seen as Record<string, number> } : {}),
      ...(validPayBook(raw.pay) ? { pay: raw.pay } : {}),
      ...(raw.officeOpen === thisWeek ? { officeOpen: thisWeek } : {}),
      ...(answersFit && raw.officeAuto === thisWeek ? { officeAuto: thisWeek } : {}),
      ...(isInt(raw.roadMine) && raw.roadMine > 0 ? { roadMine: raw.roadMine } : {}),
      ...((kept) => (kept ? { officeKept: kept } : {}))(readKept(raw.officeKept, thisWeek)),
      ...(isObj(raw.called) && raw.called.week === thisWeek && (raw.called.which === 'loop' || raw.called.which === 'big') && isStr(raw.called.id) ? { called: { week: thisWeek, which: raw.called.which as 'loop' | 'big', id: raw.called.id } } : {}),
      ...(isInt(raw.resultsDue) && (reports as WeekReport[]).some((r) => r.week === raw.resultsDue) ? { resultsDue: raw.resultsDue } : {}),
      ...(reviews?.length ? { reviews } : {}),
      ...(raw.verdict && isInt(raw.farewell) && raw.farewell >= 0 && raw.farewell <= 4 ? { farewell: raw.farewell } : {}),
      // Only a year the save has closed can have been read (Codex R9).
      ...(isInt(raw.lastReviewedYear) && reviews?.some((x) => x.year === raw.lastReviewedYear) ? { lastReviewedYear: raw.lastReviewedYear } : {}),
      ...(validDrafted(raw.drafted) ? { drafted: raw.drafted } : {}),
      ...(validStarBook(raw.stars) ? { stars: raw.stars } : {}),
      ...(validRunRecord(raw.run) ? { run: raw.run } : {}),
      ...careerFields(raw),
      ...(Array.isArray(raw.bills) && raw.bills.some(validShowBill) ? { bills: (raw.bills as unknown[]).filter(validShowBill) } : {}),
      ...(Array.isArray(raw.cards) && raw.cards.some(validCard) ? { cards: (raw.cards as unknown[]).filter(validCard) } : {}),
      ...(isArr(raw.revealed) && raw.revealed.every(isStr) && raw.revealed.length ? { revealed: (raw.revealed as string[]).slice(-24) } : {}),
      ...(isArr(raw.turns) && raw.turns.some(validTurn) ? { turns: (raw.turns as unknown[]).filter(validTurn).slice(-12) } : {}),
      ...(dropped.answers || dropped.draft || dropped.build || dropped.edit ? { dropped } : {}),
    } as Save & { dropped?: Dropped };
  } catch (e) {
    return e instanceof Error ? e.message : 'it could not be read';
  }
}

/** One logged week turn (D167 slice 2). */
export const validTurn = (x: unknown): x is NonNullable<Save['turns']>[number] => isObj(x) && isInt(x.week) && (x.kind === 'road' || x.kind === 'program') && (x.who === undefined || isStr(x.who));
/** A sandbox draft's shape (D135 S2). Whether its pool still matches is checked when the run is rebuilt. */
const validDrafted = (x: unknown): x is Drafted => isObj(x) && isArr(x.picks) && x.picks.every(isStr) && isInt(x.poolVersion) && isStr(x.fingerprint) && (x.title === undefined || x.title === true)
  && (x.career === undefined || validFeatures(x.career)) && (x.careerRecord === undefined || validCareerRecord(x.careerRecord));
const FEATURES: readonly string[] = ['championships', 'succession', 'touring', 'flagshipPlanning', 'localTV', 'rights'] satisfies readonly CareerFeature[];
const validFeatures = (x: unknown): x is CareerFeature[] => isArr(x) && x.every((f) => FEATURES.includes(f as string));
/** A promotion's stored career record (D236): the mode, its features, the last turn and the story window, each as release 1 writes them. */
const validCareerRecord = (x: unknown): x is CareerOpening => isObj(x) && x.mode === 'promotion-1952-v1' && marketRules(x) && (x.openingPay === undefined || x.openingPay === 'trade-v1') && validFeatures(x.features) && x.lastTurn === 416 && isObj(x.window)
  && x.window.story === 'first-champion' && x.window.feature === 'championships' && isInt(x.window.introduction)
  && isArr(x.window.beats) && x.window.beats.every((b) => isObj(b) && (b.key === 'announce' || b.key === 'crown' || b.key === 'defend') && isInt(b.week));
const validLog = (x: unknown): boolean => isArr(x) && x.every((e) => isObj(e) && isNum(e.week) && isObj(e.answers) && (e.pick === undefined || (isObj(e.pick) && PLAN_IDS.includes(e.pick.plan as string))));
/**
 * A log that can rebuild the run (Codex, I141): one entry for each played week, in order, from the scenario's first week
 * through the saved world's week. A save resumed from before logging started has gaps and can't be rebuilt.
 */
export function completeLog(log: unknown, startWeek: number, worldWeek: number): boolean {
  if (!validLog(log)) return false;
  const l = log as WeekLog[];
  if (l.length !== worldWeek - startWeek + 1) return false;
  return l.every((e, k) => e.week === startWeek + k);
}
/** -1, 0 or 1 as version a is older than, the same as, or newer than b ("0.17.1"); null if either isn't a version. */
export function compareVersions(a: string, b: string): number | null {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  if (pa.length !== 3 || pb.length !== 3 || [...pa, ...pb].some((x) => !Number.isInteger(x) || x < 0)) return null;
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i]! < pb[i]! ? -1 : 1;
  return 0;
}

/** What a save is, for listing it even when it can't be loaded (D132 K1): who, what, which week, and what can be done with it. */
export interface SaveInfo {
  promotion: string | null; scenarioId: string | null; territory: number | null; difficulty: Difficulty;
  /** The year and the week of the year the save is at (the next week to play), or null. */
  year: number | null; week: number | null; engine: string | null; finished: boolean;
  /** A finished run whose last week's paper hasn't been read (Codex R13): Continue still offers it. */
  paperDue: boolean;
  /** A promotion's last unread review precedes its close. Derived for display, never stored. */
  reviewYear?: number;
  closeDate?: string;
  /** Where in the week it was saved (D133): "At the Office", "Office done", "Cards approved", "Classic finished". */
  stage: string | null;
  /** The name it was exported under, if any (D133: a branch keeps its name across export and import). */
  name: string | null;
  /**
   * Loads as it is (same version and rules); can be rebuilt by replaying its complete log; made by an older version
   * without a complete log; made by a newer version; damaged (including a file that isn't a Payoff save at all); or a
   * development save of the mixed divisions on a page without that setup (D144); or a mixed save played under the first
   * mixed rules, which restarts from its draft (D144).
   */
  status: 'ok' | 'rebuild' | 'old' | 'newer' | 'damaged' | 'dev' | 'redraft';
  reason?: string;
}
/** A save of the mixed divisions (D143): drafted from recipe 3, or a world with divisions. */
export const isMixedSave = (r: Record<string, unknown>): boolean => (isObj(r.drafted) && r.drafted.poolVersion === 3) || (isObj(r.world) && r.world.divisions !== undefined);
export const MIXED_DEV_REASON = 'it\'s a development save of the mixed divisions, which plays only in the development setup (open the page with ?mixed). You can still export it';
/** The first engine whose mixed runs keep bouts within a division (D144). A mixed save from before it restarts from its draft. */
export const MIXED_RULES_ENGINE = '0.21.0';
export const MIXED_REDRAFT_REASON = 'it was played under the first mixed rules, when bouts could cross divisions. Restart from the same draft to play it under the current rules. You can still export it';
/** The draft a save was started from, when it has a valid one (for a restart from the same draft). */
export const draftedOf = (raw: unknown): Drafted | null => (isObj(raw) && validDrafted(raw.drafted) ? raw.drafted : null);
/** A running-order slot's name as the builder shows it: main event, semi-main, then by number, the last the opener. */
function slotWord(k: number, n: number): string {
  if (k === 0) return 'main event';
  if (k === 1 && n > 2) return 'semi-main';
  if (k === n - 1) return 'opener';
  return `${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][k] ?? `${k + 1}th`} bout`;
}
/**
 * Where a save past the Office resumes (save test, 0.46.0): "Booking the loop · 1 bout locked · editing the semi-main",
 * so two versions of one week can be told apart before either is loaded. Null when nothing is being built.
 */
function bookingStage(r: Record<string, unknown>): string | null {
  const b = isObj(r.build) ? r.build : null;
  if (b && (b.week === r.answersWeek || r.answersWeek === undefined)) {
    const tab = b.tab === 'big' ? 'big' : 'loop';
    const card = isObj(b[tab]) ? b[tab] : null;
    // The call of the main event (BACKLOG 78) is the week's one decision, not a build in progress.
    if (card && card.call === true) return tab === 'big' ? 'Calling Saturday\'s main event' : 'Calling the main event';
    if (card && Array.isArray(card.slots)) {
      const slots = card.slots as unknown[], n = slots.length;
      const locked = slots.filter((x) => isObj(x) && x.locked === true).length;
      const k = Number.isInteger(card.active) ? card.active as number : -1;
      const at = k >= 0 && k < n ? slots[k] : undefined;
      const where = tab === 'big' ? 'Booking Saturday' : 'Booking the loop';
      const lockWords = `${locked} bout${locked === 1 ? '' : 's'} locked`;
      const doing = at === undefined || (isObj(at) && at.locked === true) ? null : `${isObj(at) ? 'editing' : 'picking'} the ${slotWord(k, n)}`;
      return [where, lockWords, doing].filter(Boolean).join(' · ');
    }
  }
  return isObj(r.draft) ? 'Changing the booker\'s cards' : null;
}
export function saveInfo(raw: unknown, id: SaveIdentity, when: (absWeek: number) => { year: number; weekOfYear: number }): SaveInfo {
  const r = isObj(raw) ? raw : {};
  const w = isObj(r.world) ? r.world : {};
  const ident = isObj(w.identity) ? w.identity : {};
  const promo = isObj(w.promotion) ? w.promotion : null;
  const sc = isObj(r.scenario) ? r.scenario : {};
  const difficulty: Difficulty = r.difficulty === 'easy' || r.difficulty === 'hard' ? r.difficulty : 'standard';
  const finished = isObj(r.verdict);
  const lastReport = Array.isArray(r.reports) ? r.reports.at(-1) as unknown : undefined;
  const paperDue = finished && isInt(r.resultsDue) && isObj(lastReport) && lastReport.week === r.resultsDue;
  // A closed year whose review the player hasn't read yet (Codex R9): the save sits at that checkpoint, not in the next week.
  const careerEnd = finished && sc.id === PROMOTION.id;
  const review = validReviews(r.reviews) && (!finished || careerEnd)
    ? reviewDue(r.reviews, isInt(r.lastReviewedYear) ? r.lastReviewedYear : undefined) : null;
  const reviewPending = !paperDue && review !== null;
  // A finished run shows the week it finished; one in play, the week to play next. A week that isn't a sane whole number shows none.
  const wk = Number.isInteger(w.week) && (w.week as number) >= 0 && (w.week as number) < 100_000 ? (w.week as number) : null;
  let week: number | null = null, year: number | null = null;
  if (wk !== null) { try { const c = when(finished || reviewPending ? wk : wk + 1); week = c.weekOfYear; year = c.year; } catch { week = null; } }
  const answers = isObj(r.answers) ? r.answers : {};
  const closed = careerEnd && !paperDue && !reviewPending;
  const folded = w.status === 'folded' || !promo;
  const lastWeek = isObj(lastReport) && isInt(lastReport.week) && lastReport.week > 0 && lastReport.week <= (wk ?? 0) ? lastReport.week : wk;
  const story = finished && isStr(sc.id) ? scenarioDef(sc.id) : undefined;
  const lastShow = story?.lastWeek === wk ? story.lastShow : undefined;
  const stage = paperDue ? 'Final paper unread' : reviewPending ? `${yearName(review.year)} review pending`
    : finished && folded ? 'Promotion folded' : closed ? 'Promotion closed'
    : finished ? (isObj(r.verdict) && r.verdict.finished === true ? `${lastShow ?? 'Season'} finished` : 'Season over')
    : answers.cards ? 'Cards approved' : answers.owner ? bookingStage(r) ?? 'Office done' : wk !== null ? 'At the Office' : null;
  const base = {
    ...(careerEnd && reviewPending ? { reviewYear: review.year } : {}),
    ...(closed && lastWeek !== null ? { closeDate: closeDate(folded ? Math.max(1, lastWeek) : undefined) } : {}),
    stage, name: isStr(r.name) && r.name.trim() ? r.name.trim().slice(0, 60) : null,
    promotion: promo && isStr(promo.name) ? promotionName(promo.name) : null, scenarioId: isStr(sc.id) ? sc.id : null, territory: Number.isInteger(ident.seed) ? ident.seed as number : null,
    difficulty, year, week, engine: isStr(r.engine) ? r.engine : null, finished, paperDue,
  };
  // Anything without a save's shape isn't one, whatever its version says (Codex, I141).
  if (r.v !== 2 || !isObj(r.world) || !isObj(r.scenario) || base.territory === null || wk === null || !isStr(r.engine)) return { ...base, status: 'damaged', reason: 'it isn\'t a Payoff save' };
  // A mixed save (draft recipe 3, or a world with divisions) is development-only until cycle 2 enforces divisions (D144):
  // every load path refuses it on a page without the development setup, and it stays exportable.
  if (isMixedSave(r) && !id.mixed) return { ...base, status: 'dev', reason: MIXED_DEV_REASON };
  // A mixed save played before bouts kept within a division (D144): its weeks can't be replayed under today's rules, nor
  // continued as they are. It restarts from the same draft, when it has one, and stays exportable.
  if (isMixedSave(r) && (compareVersions(r.engine as string, MIXED_RULES_ENGINE) ?? -1) < 0) return { ...base, status: 'redraft', reason: MIXED_REDRAFT_REASON };
  const checked = checkSave(raw, id);
  if (typeof checked !== 'string') return { ...base, status: 'ok' };
  const sameRules = sameEngine(r.engine, id) && matchingRules(ident.constantsHash, r.world, id) && ident.rulesetVersion === id.rulesetVersion;
  if (sameRules || checked === MARKET_DAMAGED || (checked === RULES_UNKNOWN && (w.outside !== undefined || !marketKnown(w)))) {
    return { ...base, status: 'damaged', reason: checked };
  }
  if ((compareVersions(r.engine as string, id.engine) ?? 1) > 0) return { ...base, status: 'newer', reason: `it was made by a newer version (${r.engine as string})` };
  if (checked === MISSING_DRAFT) return { ...base, status: 'old', reason: checked };
  if (id.scenarioIds.includes(sc.id as string) && isNum(sc.startWeek) && completeLog(r.log, sc.startWeek, wk)) {
    // A rebuild known to fail (the review after I218) is offered as what it is: an older save to export or start over from.
    const why = id.rebuildProblem?.(r) ?? null;
    return why ? { ...base, status: 'old', reason: why } : { ...base, status: 'rebuild', reason: checked };
  }
  return { ...base, status: 'old', reason: validLog(r.log) ? 'its record of decisions is incomplete, because part of it was played before decisions were recorded' : 'it was made before decisions were recorded' };
}
/**
 * Describe each stored save once (the review of Version 295). The title and Load Game are drawn again at every press, and
 * reading a living career's save means putting its cast back together. A text always says the same thing.
 */
export function describer(read: (raw: unknown) => SaveInfo, most = 24): (text: string, raw: unknown) => SaveInfo {
  const known = new Map<string, SaveInfo>();
  return (text, raw) => {
    const info = known.get(text) ?? read(raw);
    known.delete(text);
    known.set(text, info);
    if (known.size > most) known.delete(known.keys().next().value!);
    return info;
  };
}
