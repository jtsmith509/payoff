/**
 * The week's opening (BACKLOG 78, the first three minutes): an ordinary week opens on the call of its main event, the
 * Office taken as it stands, unless the Office still needs an answer. Pure: the page supplies the facts.
 */

/** What the Office could still need answered this week; any one sends the week to the Office first. */
export interface OfficeOwed {
  /** The run's first week: its opening price. */
  firstWeek: boolean;
  /** The December budget week. */
  budgetWeek: boolean;
  /** A station's offer due this week. */
  tvOffer: boolean;
  /** The championship's commission due this week. */
  commission: boolean;
  /** Three Saturdays' visitor, whose terms are answered at the Office. */
  visitor: boolean;
  /** The Television Bids' letters open at the Office. */
  bids: boolean;
  /** The player reopened the Office this week (its Change), or the guide's price step is on. */
  held: boolean;
}

export function officeOwed(x: OfficeOwed): boolean {
  return x.firstWeek || x.budgetWeek || x.tvOffer || x.commission || x.visitor || x.bids || x.held;
}

/**
 * The Office as one line on the call: the ticket price as it stands, or as the office changed it; a Saturday price the
 * office changed; and the rest of what it took, in the Office's own words (BACKLOG 79: a signing, a turn, a budget).
 */
export function officeLine(x: { price: number; was: number; sat?: { price: number; was: number }; also?: readonly string[] }, money: (cents: number) => string): string {
  const ticket = x.price === x.was ? `Ticket ${money(x.price)}, as last week` : `Ticket ${money(x.was)} → ${money(x.price)}, the office's suggestion`;
  const sat = x.sat && x.sat.price !== x.sat.was ? `Saturday ${money(x.sat.was)} → ${money(x.sat.price)}` : null;
  return [ticket, sat, ...(x.also ?? [])].filter(Boolean).join(' · ');
}

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const countWord = (n: number): string => COUNT[n] ?? String(n);

/** The call's button: the booker fills the card's other bouts, or on a big week both cards. */
export function callButton(big: boolean, others: number): string {
  return big ? 'Lock & fill both cards' : `Lock & fill ${countWord(others)} bout${others === 1 ? '' : 's'}`;
}
