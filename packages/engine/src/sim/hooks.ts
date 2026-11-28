import type { RngSource } from '../core/rng';
import type { Cents } from '../core/money';
import type { Alignment, Card, Dials, MatchBooking, MatchOutcome, PairValues, Town, WeekCards, WrestlerState } from '../model/types';
import type { CalendarWeek, NightPlan } from './calendar';
import type { SubCandidate } from './card';

/**
 * Pluggable parts of the weekly tick. Step 2 builds the timing contract (brief
 * §3a) and the ledger around these seams; later steps replace each default
 * with the real system:
 *
 * | Hook                  | Replaced in | By                                      |
 * |-----------------------|-------------|-----------------------------------------|
 * | bookCards             | step 8      | greedy booker over the booker's AIView  |
 * | chooseSubstitute      | step 8      | booker's estimated value                |
 * | refusalCheck          | step 9      | §4.12 refusal logit + owner responses   |
 * | attendance            | step 6      | §5.2–5.3 appeal and demand              |
 * | resolveMatch          | step 5      | §4 four-phase match                     |
 * | rollInjuries          | step 7      | §6.4 injury roll (charged nightly, O3)  |
 * | weeklyLongevityDrift  | step 7      | §6.4 weekly update without injury (O3)  |
 *
 * Each hook receives only what it may see: AI hooks get a view of public
 * information, resolvers get the week's frozen inputs. Each gets its own named
 * RNG stream.
 */

/** Values frozen at the start of the week and read by every night (brief §3a). */
export interface FrozenWeek {
  readonly calendar: CalendarWeek;
  readonly wrestlers: Readonly<Record<string, { readonly alignment: Alignment; readonly starPower: number }>>;
  readonly towns: readonly Town[];
  readonly ticketPrice: Cents;
  readonly dials: Dials;
  /** Pairs of current employees by pair key: Heat (wrestler pairs), Affinity and cooperation memory per direction (`.a` = lower ID's). */
  readonly relationships: ReadonlyMap<string, FrozenRelationship>;
}

export interface FrozenRelationship {
  readonly a: string;
  readonly b: string;
  readonly heat: number | null;
  readonly affinity: PairValues;
  readonly coopMemory: PairValues | null;
}

/** What the booker may see (public information only; estimates arrive in step 8). */
export interface BookerView {
  readonly calendar: CalendarWeek;
  readonly roster: ReadonlyArray<{ readonly id: string; readonly name: string; readonly alignment: Alignment; readonly starPower: number }>;
}

export interface SimHooks {
  /** Start of week: the loop card, plus the big-show card in big-show weeks. Stream: ai. */
  bookCards(input: { calendar: CalendarWeek; view: BookerView; rng: RngSource }): WeekCards;
  /** Start of week: does the booked loser of a significant match refuse? Stream: refusal. */
  refusalCheck(input: { wrestlerId: string; match: MatchBooking; card: Card; stakes: number; rng: RngSource }): { refused: boolean };
  /** Each night: paying attendance, an integer in [0, capacity]. Stream: draw. */
  attendance(input: { night: NightPlan; town: Town; card: readonly MatchBooking[]; frozen: FrozenWeek; rng: RngSource }): number;
  /** Each match: what happened. Stream: match. */
  resolveMatch(input: { match: MatchBooking; night: NightPlan; frozen: FrozenWeek; rng: RngSource }): MatchOutcome;
  /** After each match: injuries, as Longevity drops. Stream: longevity. */
  rollInjuries(input: { match: MatchBooking; outcome: MatchOutcome; night: NightPlan; frozen: FrozenWeek; rng: RngSource }): ReadonlyArray<{ wrestlerId: string; drop: number }>;
  /** Mid-week: pick a substitute from one fallback tier (O4), or null to try the next tier. Stream: ai. */
  chooseSubstitute(input: { match: MatchBooking; outId: string; tier: 'opposite' | 'any'; candidates: readonly SubCandidate[]; view: BookerView; rng: RngSource }): string | null;
  /** End of week, after the fold check: Longevity drift (no injury term, O3). Stream: longevity. */
  weeklyLongevityDrift(input: { wrestler: WrestlerState; nightsWorked: number; rng: RngSource }): number;
}

/**
 * Defaults for hooks whose real systems don't exist yet. `bookCards` and
 * `attendance` have no sensible default, so callers must supply them.
 */
export const PLACEHOLDER_HOOKS: Omit<SimHooks, 'bookCards' | 'attendance'> = {
  refusalCheck: () => ({ refused: false }),
  resolveMatch: ({ match }) => ({ winnerId: match.plannedWinner, finish: match.finish, minutes: match.minutes, starsRaw: null }),
  rollInjuries: () => [],
  chooseSubstitute: ({ candidates }) => candidates[0]?.id ?? null,
  weeklyLongevityDrift: () => 0,
};
