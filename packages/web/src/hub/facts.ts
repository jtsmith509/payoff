/** Plain types the game hub's frame reads. No logic: main.ts gathers these, the view models in this folder decide from them. */

export type View = 'home' | 'card' | 'roster' | 'feuds' | 'circuit' | 'books' | 'inbox' | 'office';
/** What a panel hosts: the current step's desk, the call, the Office as answered, or a standalone section. */
export type PanelKey = 'step' | 'call' | 'office' | 'headliner' | 'plans' | 'goals';
export type StepKind = 'renewal' | 'recovery' | 'owner' | 'cards' | 'broadcast' | 'refusal' | 'run' | 'blocked';
/** Why the Office is owed (officeOwed's inputs, opening.ts), or 'changing' after Change and before Confirm. */
export type OfficeReason = 'opening' | 'budget' | 'tv' | 'commission' | 'visitor' | 'bids' | 'held' | 'changing';

export interface WeekFacts {
  step: StepKind;
  office: OfficeReason | null;          // non-null only when the Office is owed now
  who: string | null;                   // the renewal's or refusal's wrestler, by name
  call: 'open' | 'building' | 'called' | 'booker'; // the main event at the cards step and after it
  broadcastLater: boolean;              // a broadcast pick is due after the cards this week
  results: boolean; review: boolean; finished: boolean;
  underpaid: ReadonlyArray<{ id: string; name: string }>;
  pricesDiffer: boolean;                // the office's suggested price differs from last week's
  headliner: boolean;                   // week 40+ and no headliner plan yet
  planWarnings: number;                 // plans with a warning or a fix
  officeAnswered: boolean;
  bookerName: string;
}

export type CallKind = 'renewal' | 'recovery' | 'office' | 'call' | 'broadcast' | 'refusal' | 'underpaid' | 'prices' | 'headliner' | 'plans';
export interface Call { key: string; kind: CallKind; stamp: 'owed' | 'waiting' | 'optional'; title: string; line: string; panel: PanelKey; who?: string }

export interface NextAction {
  label: string;
  id: 'week-answer' | 'week-call' | 'week-card' | 'approve-run' | 'run-week' | 'results-continue' | 'review-continue';
  act: 'panel' | 'card' | 'approve' | 'run' | 'continue' | 'review';
  panel?: PanelKey;
}

/** What the top bar and tabs read. Cash is in cents. */
export interface FrameFacts {
  view: View;
  cash: number;
  prestige: number;
  countdown: { id: string; label: string; weeks: number } | null;
  owed: number;
  inboxUnread: number;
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
