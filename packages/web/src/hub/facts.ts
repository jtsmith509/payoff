/** Plain types the game hub's frame reads. No logic: main.ts gathers these, the view models in this folder decide from them. */

export type View = 'home' | 'card' | 'roster' | 'feuds' | 'circuit' | 'books' | 'inbox' | 'office';
/** What a panel hosts: the current step's desk, the call, the Office as answered, or a standalone section. */
export type PanelKey = 'step' | 'call' | 'office' | 'headliner' | 'plans' | 'goals';
export type StepKind = 'renewal' | 'recovery' | 'owner' | 'cards' | 'broadcast' | 'refusal' | 'run';
/** Why the Office is owed (officeOwed's inputs, opening.ts), or 'changing' after Change and before Confirm. */
export type OfficeReason = 'opening' | 'budget' | 'tv' | 'commission' | 'visitor' | 'bids' | 'held' | 'changing';

export interface WeekFacts {
  step: StepKind;
  office: OfficeReason | null;          // non-null only when the Office is owed now
  who: string | null;                   // the renewal's or refusal's wrestler, by name
  /** The main event at the cards step and after it; 'mine' = the player's own card (a draft or answer that differs from the proposal, or bouts of their own) without a call. */
  call: 'open' | 'building' | 'called' | 'mine' | 'booker';
  broadcastLater: boolean;              // a broadcast pick follows this week (at the cards and refusal steps, and before them)
  results: boolean; review: boolean; finished: boolean;
  /** What the results page continues to (continueLabel's branches); name = the next week, short ("Week 12"), or the year. */
  resultsNext: { kind: 'week' | 'review' | 'verdict' | 'ended' | 'back'; name: string } | null;
  planAsk: boolean;                     // a plan stop is waiting for an answer (#plan-ask)
  cardsBlocked: { reason: string; focus: string } | null; // the card rules refuse the card: #card-status's text, the blocking row's id
  fault: { key: string; message: string } | null; // the engine refused an answer (or the week hit a fault): the desk's plain words, no ids
  officeNext: OfficeReason | null;      // at renewal/recovery: the Office will be owed next (any reason but 'held')
  underpaid: ReadonlyArray<{ id: string; name: string }>;
  pricesDiffer: boolean;                // the office's suggested price differs from last week's
  headliner: boolean;                   // week 40+ and no headliner plan yet
  planWarnings: number;                 // plans with a warning or a fix
  officeAnswered: boolean;
  bookerName: string;
}

export type CallKind = 'renewal' | 'recovery' | 'office' | 'call' | 'broadcast' | 'refusal' | 'underpaid' | 'prices' | 'headliner' | 'plans' | 'fault';
/** One call on the week's list; `tab` opens that tab rather than a panel (the card in progress opens the Card tab). */
export interface Call { key: string; kind: CallKind; stamp: 'owed' | 'waiting' | 'optional'; title: string; line: string; panel: PanelKey; who?: string; tab?: View }

export interface NextAction {
  label: string;
  /** The second line: what pressing does, or where it stops. */
  sub: string | null;
  id: 'week-answer' | 'week-call' | 'week-card' | 'approve-run' | 'run-week' | 'results-continue' | 'review-continue';
  act: 'panel' | 'card' | 'approve' | 'run' | 'continue' | 'review';
  panel?: PanelKey;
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

/** What the home screen reads. A missing part (no feud running, no reports yet) is null and its tile is left out. */
export interface HubFacts {
  step: StepKind;
  call: WeekFacts['call'];
  /** The title of the first owed call, for the big panel's "First, the office" line. */
  owedTitle: string | null;
  /** A scenario run's goal line; it takes the big-date tile. */
  goal: { line: string } | null;
  star: { id: string; name: string; power: number } | null;
  feud: { aId: string; bId: string; aName: string; bName: string; heat: number; delta: number | null } | null;
  gate: { line: string; weeks: readonly number[]; delta: number | null } | null;
  date: { label: string; weeks: number; headliner: boolean } | null;
  courier: { title: string; photo: string | null } | null;
}
