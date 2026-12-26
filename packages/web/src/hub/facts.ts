/** Plain types the game hub's frame reads. No logic: main.ts gathers these, the view models in this folder decide from them. */
import type { UnderpayFix } from '../underpay-copy';
import type { RoadCrowd } from '../crowd-scope';
import type { NewsLine } from '../big-news';

/** `air` is the broadcast's page (I543): it has no tab, and the Card's is lit while it's open. */
export type View = 'home' | 'card' | 'roster' | 'feuds' | 'circuit' | 'books' | 'inbox' | 'office' | 'air';
/** What a panel hosts: the current step's desk, the call, the Office as answered, or a standalone section. */
export type PanelKey = 'step' | 'call' | 'office' | 'headliner' | 'plans' | 'goals';
export type StepKind = 'renewal' | 'recovery' | 'owner' | 'cards' | 'broadcast' | 'refusal' | 'run';
/** Why the Office is owed (officeOwed's inputs, opening.ts), or 'changing' after Change and before Confirm. */
export type OfficeReason = 'opening' | 'budget' | 'tv' | 'commission' | 'visitor' | 'bids' | 'held' | 'changing';

export interface WeekFacts {
  step: StepKind;
  office: OfficeReason | null;          // non-null only when the Office is owed now
  officeShown?: boolean;                // its page is open and nothing on it still needs an answer (I524)
  airShown?: boolean;                   // the broadcast's page is open on its offers (I543)
  who: string | null;                   // the renewal's or refusal's wrestler, by name
  /** The main event at the cards step and after it; 'mine' = the player's own card (a draft or answer that differs from the proposal, or bouts of their own) without a call. */
  call: 'open' | 'building' | 'called' | 'mine' | 'booker';
  broadcastLater: boolean;              // a broadcast pick follows this week (at the cards and refusal steps, and before them)
  /** This week's broadcast is already picked, and stands on the card as it is (I469). */
  broadcastSet?: boolean;
  /** The broadcast has started and stopped for an answer: what goes on it was picked before that. */
  live?: boolean;
  results: boolean; review: boolean; finished: boolean; /** The run is over (a promotion's last review still leads to its close): the year's review reads On to the close. */ closing?: boolean;
  /** What the results page continues to (continueLabel's branches); name = the next week, short ("Week 12"), or the year. */
  resultsNext: { kind: 'week' | 'review' | 'verdict' | 'ended' | 'back'; name: string } | null;
  planAsk: boolean;                     // a plan stop is waiting for an answer (#plan-ask)
  /** The stop is for the Classic alone: the cards would leave it no feud to settle (I489). */
  classicAsk?: boolean;
  /** The first plan the stop conflicts with, in the plans strip's words, or null (Review plan). */
  planConflict: string | null;
  cardsBlocked: { reason: string; focus: string } | null; // the card rules refuse the card: #card-status's text, the blocking row's id
  fault: { key: string; message: string } | null; // the engine refused an answer (or the week hit a fault): the desk's plain words, no ids
  officeNext: OfficeReason | null;      // at renewal/recovery: the Office will be owed next (any reason but 'held')
  /** Who is short on pay (`sore`: past the grace weeks, Loyalty slipping), the champion marked. */
  /**
   * The underpaid, each with what can be done about it now (copy audit §1, Version 231), as the Inbox letter's slip says it:
   * a raise now, an approved raise, the next Office or renewal, or nothing. Absent
   * reads as a raise.
   */
  underpaid: ReadonlyArray<{ id: string; name: string; sore: boolean; champ: boolean; state?: NonNullable<UnderpayFix> | 'none'; renewalWeek?: string; /** Under salary talks the letter takes an offer or a no as well as a raise (D257). */ talks?: boolean; /** He has named the least he'd take, and waits. */ named?: boolean }>;
  pricesDiffer: boolean;                // the office's suggested price differs from last week's
  pricesKept: boolean;                  // the promoter answered the price letter with Keep: no call for it (final review)
  /** Last week's big news (I501): who left, a show called off, a program dropped. */
  news?: readonly NewsLine[];
  /** The Classic's headliner row: week 40+ with no plan, or the plan's wrestler out (`out`, their name). */
  headliner: { label: string; weeks: number; out: string | null } | null;
  planWarnings: number;                 // plans with a warning or a fix
  officeAnswered: boolean;
  bookerName: string;
  /** The renewal's and the refusal's decision keys while those steps are the step: their Inbox letters' keys. */
  renewalKey: string | null;
  refusalKey: string | null;
}

export type CallKind = 'renewal' | 'recovery' | 'office' | 'call' | 'broadcast' | 'refusal' | 'underpaid' | 'prices' | 'headliner' | 'plans' | 'fault' | 'news';
/**
 * One call on the week's list; `tab` opens that tab rather than a panel (the card in progress opens the Card tab);
 * `letter` opens that Inbox letter (audit pass 2: a question someone put to the promoter is answered on its letter).
 */
export interface Call { key: string; kind: CallKind; stamp: 'owed' | 'waiting' | 'optional'; title: string; line: string; panel: PanelKey; who?: string; tab?: View; letter?: string; /** What a waiting row waits on: Home's link goes to that row. */ after?: 'office' | 'deals' | 'recovery' | 'refusal' | 'card'; /** The row's own action, where the kind's word would promise more than the letter can do (the underpaid). */ act?: string }

export interface NextAction {
  label: string;
  /** The second line: what pressing does, or where it stops. */
  sub: string | null;
  id: 'week-answer' | 'week-confirm' | 'week-air' | 'week-call' | 'week-card' | 'approve-run' | 'run-week' | 'results-continue' | 'review-continue';
  act: 'panel' | 'card' | 'approve' | 'run' | 'continue' | 'review' | 'letter';
  panel?: PanelKey;
  /** The Inbox letter it opens (act 'letter'). */
  letter?: string;
  /** The element the Card tab focuses (Fix the card). */
  focus?: string;
}

/** What the top bar and tabs read. Cash is in cents; Prestige is null with no promotion (a fold). The Inbox has no count. */
export interface FrameFacts {
  view: View;
  cash: number;
  prestige: number | null;
  countdown: { id: string; label: string; weeks: number } | null;
  owed: number;
  results: boolean;
  review: boolean;
}

/** A feud's heat as every surface shows it (`heatShown`): the figure, or on Hard the grade; its arrow; the bar's width. */
export interface HeatShown { text: string; arrow: '▲' | '▼' | ''; pct: number }
/** One side of the face-off: the wrestler, by name, with his side and ring style as the Roster words them. */
export interface Fighter { id: string; name: string; side: string; style: string }
/**
 * The week's main night: a big Saturday or the Classic (its label, date, town and seats), or the loop (its first and
 * last nights' days and its towns).
 */
export type NightFacts =
  | { kind: 'big' | 'tentpole'; label: string; date: string; town: string; seats: number | null }
  | { kind: 'loop'; days: string; towns: number };

/** What the home screen reads. A missing part (no feud running, no reports yet) is null and its tile is left out. */
export interface HubFacts {
  step: StepKind;
  call: WeekFacts['call'];
  /** The call has picks of the player's own on it (a winner or a finish): the card is in progress, as a build is. */
  started: boolean;
  /** The title of the first owed call, for the big panel's "First: …" line. */
  owedTitle: string | null;
  night: NightFacts | null;
  /** The main event's pair, from the cards step on. */
  pair: readonly [Fighter, Fighter] | null;
  /** Where the pair comes from (copy audit §1, Version 231): the booker's proposed bout, the player's draft in the editor,
   * or a bout the player locked in a build. Null once the card is called or the player's own. */
  pairBy?: 'booker' | 'editing' | 'locked' | null;
  /** The chips under the face-off: the pair's feud heat, the ticket price, the road's crowd at the player's level. */
  heat: HeatShown | null;
  price: string | null;
  /** A Saturday's paid house against its seats and its gate, as the Office's Saturday price row has them (null on Hard, at
   * the Classic, or with no Saturday on the office's record). */
  house: string | null;
  take: string | null;
  /** The road week's crowd from the loop card, over its nights (words on Hard): never "a night" (the 0.66.0 playtest
   * (proposal A)). */
  road: RoadCrowd | null;
  /** The Classic's hall: its seats and the gate at a sellout at Saturday's price. Known facts, so shown on Hard too. */
  classic: { seats: string; take: string } | null;
  /** The locked call, from its record (`callRecordOf`): the finish in the Courier's words ("by pinfall", "to a draw"). */
  called: { a: string; b: string; winner: string | null; finish: string } | null;
  bookerName: string;
  /** The open call's main event ends a feud on the booker's plan (spec §2): the big panel says so, as the call does. */
  plannedEnd: { booker: string } | null;
  /** A scenario run's goal line; it takes the big-date tile. */
  goal: { line: string } | null;
  /** Star Power as the Roster shows it (rounded). */
  star: { id: string; name: string; power: number } | null;
  feud: { aId: string; bId: string; aName: string; bName: string; heat: HeatShown; /** Feuds calls it the hottest too (I488). */ hottest: boolean } | null;
  /** The gate lately, in cents, as the Office's status line has it, and recent weeks' gates for the columns. */
  gate: { lately: number; weeks: readonly number[]; /** Weeks averaged into `lately`. */ n: number } | null;
  /** The Classic (with its headliner and the feuds that could carry it) or the next big show, and the weeks to it. */
  /** The big date: the Classic, or the next big show (`where` its night and town, as the top bar's next show says it).
   * `headlinerOut`: why the headliner plan can't run ("Hale has left"), so it isn't "chosen" (the 0.66.0 playtest
   * (proposal A)). */
  date: { label: string; weeks: number; classic: boolean; headliner: boolean; headlinerOut: string | null; carry: number; where: string | null } | null;
  /** Last week's paper, when there is one. */
  courier: boolean;
  /** The belt letter while it is unopened (Ringside A04): it takes the Hottest feud tile's place. */
  letter: { from: string; heading: string } | null;
}
