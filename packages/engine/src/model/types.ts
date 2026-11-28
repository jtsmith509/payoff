/**
 * Simulation model types used from build step 2 on (brief §5). Fields arrive
 * with the step that needs them; this is the minimum the weekly loop, the
 * ledger and the worked week require. Character core traits, relationships,
 * estimates and AI views are added in steps 3, 4 and 8.
 */
import type { Cents } from '../core/money';

export type Alignment = 'face' | 'heel';
export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export type DialLevel = 'low' | 'normal' | 'high';
export type OwnerArchetype = 'old_schooler' | 'money_man' | 'showman' | 'expansionist';

/** One town on the loop with its single venue (spec §5.1). Towns are listed in loop order: A (largest, Monday) … E (Friday). */
export interface Town {
  readonly id: string;
  readonly name: string;
  readonly population: number;
  readonly capacity: number;
}

export type WrestlerStatus = 'active' | 'suspended' | 'retired' | 'released' | 'departed';

export interface WrestlerState {
  readonly id: string;
  readonly name: string;
  readonly alignment: Alignment;
  /** Standing rating, ≥ 0 (spec §1.2, §6.5). */
  readonly starPower: number;
  /** Longevity grade (spec §6.4). Retirement below the F− edge (override O11). */
  readonly longevity: number;
  readonly status: WrestlerStatus;
  /** Set when Longevity falls below the retirement threshold; takes effect at the start of next week (spec §0). */
  readonly pendingRetirement: boolean;
  readonly careerMatches: number;
  readonly lifetimeAppearances: number;
}

/** Fixed staff in M1 calibration runs (spec §2.4). Full staff characters arrive in step 3. */
export interface StaffSet {
  readonly ownerId: string;
  readonly bookerId: string;
  readonly announcerId: string;
  readonly ownerArchetype: OwnerArchetype;
  /** Owner grades used by costs (spec §5.6, §8). 0–100. */
  readonly ownerNegotiation: number;
  readonly ownerFinancialMgmt: number;
}

export interface Dials {
  readonly production: DialLevel;
  readonly promotion: DialLevel;
}

export interface Promotion {
  readonly id: string;
  readonly name: string;
  readonly staff: StaffSet;
  /** Roster wrestler IDs, sorted. */
  readonly roster: readonly string[];
  readonly cash: Cents;
  readonly dials: Dials;
  /** Ticket price in cents (floor and step: spec §12). */
  readonly ticketPrice: Cents;
}

export type FinishType = 'clean' | 'dirty' | 'dq';
export type CardKind = 'loop' | 'big' | 'tentpole';

/** A booked match. Card matches are listed in running order: index 0 is the opener, the last is the main event. */
export interface MatchBooking {
  readonly id: string;
  readonly wrestlers: readonly [string, string];
  readonly plannedWinner: string;
  readonly finish: FinishType;
  readonly minutes: number;
}

export interface Card {
  readonly id: string;
  readonly kind: CardKind;
  readonly matches: readonly MatchBooking[];
}

/** The cards the booker builds at the start of the week (brief §3a). */
export interface WeekCards {
  readonly loop: Card;
  /** Present in big-show weeks: the big show or, in December, the tentpole. */
  readonly big?: Card;
}

/** What actually happened in a match. `winnerId` is null for a no contest. */
export interface MatchOutcome {
  readonly winnerId: string | null;
  readonly finish: FinishType | 'no_contest';
  readonly minutes: number;
  /** Unrounded star rating; null until the match model exists (step 5). */
  readonly starsRaw: number | null;
}
