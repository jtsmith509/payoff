/**
 * The week's money on the results, as figures that add up (the 0.66.0 playtest (proposal A)): a playtester saw the nights
 * net in green and the week's cash move by a different sum, with a sentence in place of the difference. The line gives
 * both and names the difference. Pure: main.ts passes the nights' net and the week's net, both in cents.
 */

/** Signed whole dollars from cents, with the surrounding code's minus sign. */
const signed = (dollars: number) => `${dollars < 0 ? '−' : '+'}$${Math.abs(dollars).toLocaleString('en-US')}`;

/**
 * "Nights +$4,985 · the week's guarantees, staff and office −$3,268 · week +$1,717". The other costs are the difference of
 * the two rounded figures, so what is printed always adds up. The report does not itemize the week's other costs, so
 * they keep one generic phrase; a gain (other money outweighing the costs) is not called a cost. With nothing between the two, the middle part is left out.
 */
export function weekMoneyLine(nightsNet: number, weekNet: number): string {
  const nights = Math.round(nightsNet / 100), week = Math.round(weekNet / 100), other = week - nights;
  return other === 0
    ? `Nights ${signed(nights)} · week ${signed(week)}`
    : `Nights ${signed(nights)} · ${other < 0 ? 'the week\'s guarantees, staff and office' : 'the week\'s other money'} ${signed(other)} · week ${signed(week)}`;
}
