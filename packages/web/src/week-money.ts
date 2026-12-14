/**
 * The week's money on the results, as figures that add up (the 0.66.0 playtest (proposal A)): a playtester saw the nights
 * net in green and the week's cash move by a different sum, with a sentence in place of the difference. The line gives
 * both and names the difference. Pure: main.ts passes the nights' net and the week's net, both in cents.
 */

/** Signed whole dollars from cents, with the surrounding code's minus sign. */
const signed = (dollars: number) => `${dollars < 0 ? '−' : '+'}$${Math.abs(dollars).toLocaleString('en-US')}`;

/** What the week's report itemizes beyond the nights, in cents: the December budget paid this week, and the episode's net (rights less production). */
export interface WeekMoneyParts { budget?: number; tv?: number }

/**
 * "Nights +$4,985 · the week's other costs −$3,268 · week +$1,717". The other money is the difference of the two rounded
 * figures, so what is printed always adds up. The December budget (paid in full in its week) and a broadcast week's
 * television are named when the report carries them; the rest keeps one neutral phrase, since the tick also posts
 * promotion, payoffs, make-it-rights, staff and the office there (the 0.66.0 playtest (proposal A), final review: the
 * line had called every such cost "guarantees, staff and office"). A gain is not called a cost. With nothing between the
 * two, the middle part is left out.
 */
export function weekMoneyLine(nightsNet: number, weekNet: number, parts: WeekMoneyParts = {}): string {
  const nights = Math.round(nightsNet / 100), week = Math.round(weekNet / 100);
  const named: Array<[string, number]> = [];
  if (parts.budget) named.push(['the December budget', -Math.round(parts.budget / 100)]);
  if (parts.tv) named.push(['television, rights less production', Math.round(parts.tv / 100)]);
  const other = week - nights - named.reduce((s, [, d]) => s + d, 0);
  const middle = [...named, ...(other === 0 ? [] : [[other < 0 ? 'the week\'s other costs' : 'the week\'s other money', other] as [string, number]])];
  return [`Nights ${signed(nights)}`, ...middle.map(([l, d]) => `${l} ${signed(d)}`), `week ${signed(week)}`].join(' · ');
}
