import type { GateShare } from '../econ/share';
import type { Cents } from '../core/money';
import type { Weekday } from '../model/types';

/**
 * Append-only event log entries (brief §3.5). Every meaningful happening is a
 * typed event with week, night, place, participants and values. The log is the
 * simulation's truth: the news media, the inbox and character-facing views read
 * the facts disclosed from it (`sim/disclosure.ts`), never the log itself [override O88].
 */
export type EventType =
  | 'week_start'
  | 'retirement'
  | 'allowance_refund'
  | 'departure'
  | 'market_joined' | 'market_signed' | 'market_stretch'
  | 'arrival'
  | 'unsigned_expiry'
  | 'show_cancelled'
  | 'price_change'
  | 'event_budget'
  | 'release'
  | 'hire'
  | 'turn'
  | 'refusal_check'
  | 'refusal'
  | 'double_cross_decision'
  | 'recovery'
  | 'suspension'
  | 'suspension_end'
  | 'cards_locked'
  | 'show'
  | 'match_result'
  | 'injury'
  | 'substitution'
  | 'match_dropped'
  | 'roster_shortage'
  | 'night_settled'
  | 'week_settled'
  | 'year_end'
  | 'fold'
  | 'program_start'
  | 'heat'
  | 'blowoff'
  | 'program_end'
  | 'segment'
  | 'promo_effect'
  | 'blown_finish'
  | 'contact_call'
  | 'recovery_deferred'
  | 'booker_finding'
  | 'locker_room_reaction'
  | 'case_closed'
  | 'title_change'
  | 'title_defense'
  | 'title_vacated'
  /** The owner commissions the promotion's first championship and names its crowning night (D168). */
  | 'title_commissioned'
  /** A loser-leaves-town loser leaves the territory (D150). */
  | 'left_town'
  /** He comes back from being away (D150). */
  | 'returned'
  /** A wrestler signs a deal: on hiring, or a renewal (D156); economy-1 worlds only. */
  | 'deal'
  /** The owner's word on a visiting star (D192): his dates moved, his manager's counteroffer taken, or a loss asked for and answered. */
  | 'visitor'
  /** A television deal (D166): the station's offer, an episode, its halfway review, and its renewal or pass. */
  | 'tv_offer'
  | 'tv_episode'
  | 'tv_review'
  | 'tv_renewal'
  | 'tv_answer'
  | 'tv_cancelled'
  /** The Television Bids (D197): the office's counter, the network's answer to it, the office's answer, and the new market's Saturday booked. */
  | 'tv_bid_counter'
  | 'tv_bid_answer'
  | 'tv_bid_choice'
  | 'tv_bid_market'
  /** Signature moves (D196): the owner switches a wrestler to Stan's other suggestion. */
  | 'move_change'
  /** Signature moves (D196): a town catches on to a wrestler's move, or comes to know it. */
  | 'move_town';

/** The office's record of a change in the weekly bill, before any individual renewal. */
export interface GateShareEvent {
  readonly type: 'gate_share';
  readonly payload: { readonly from: GateShare; readonly to: GateShare; readonly guaranteesFrom: Cents; readonly guaranteesTo: Cents };
}

export interface SimEvent {
  /** Stable, unique for the run: "E" + sequence number. */
  readonly id: string;
  readonly week: number;
  /** The show night, or null for start- and end-of-week events. */
  readonly day: Weekday | null;
  /** The town of that night's show, or null for start- and end-of-week events [override O88]. */
  readonly townId: string | null;
  /** The show occurrence, `W<week>-<day>` (one show a night), or null [override O88]. */
  readonly showId: string | null;
  /** When in the week it happened: before the shows (the owner's and booker's decisions), on a show night, or after the last show [override O100]. */
  readonly phase: 'start_of_week' | 'night' | 'end_of_week';
  readonly type: EventType;
  /** Character IDs involved, sorted. */
  readonly participants: readonly string[];
  readonly payload: Readonly<Record<string, unknown>>;
}

export type LedgerAccount =
  | 'gate'
  | 'concessions'
  | 'payoff'
  | 'rent'
  | 'travel'
  | 'production'
  | 'retainer'
  /** A wrestler's weekly guarantee under his deal, in place of the retainer (D156); economy-1 worlds only. */
  | 'guarantee'
  /** A visiting star's fee for a night he works (D192): his guarantee and his share of the gate. */
  | 'attraction_fee'
  | 'staff_booker'
  | 'staff_announcer'
  | 'promotion'
  | 'event_budget'
  | 'overhead'
  | 'refusal_payoff'
  | 'make_it_right'
  /** A television deal (D166): the office's production expense, and the station's rights fee once renewed. */
  | 'tv_production'
  | 'tv_rights';

/**
 * One cash movement, in cents: positive in, negative out. The ledger balances
 * when opening cash + Σ amounts = closing cash (checked every tick).
 */
export interface LedgerEntry {
  readonly seq: number;
  readonly week: number;
  readonly day: Weekday | null;
  readonly townId: string | null;
  readonly account: LedgerAccount;
  readonly amount: Cents;
  /** The wrestler or staff member paid, when there is one. */
  readonly party: string | null;
}
