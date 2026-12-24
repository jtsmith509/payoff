import { dollars } from './screens/formatters';

export const signedDollars = (c: number) => `${c >= 0 ? '+' : '−'}${dollars(Math.abs(c))}`;

/** Positive budget paid this week and net television rights, in cents. */
export interface WeekMoneyParts { budget?: number; tv?: number }

/** Work in cents before rounding. A loss of half a dollar rounds away from zero,
 * just as it does in the Books. Explain a mismatch without moving it into costs. */
export function weekMoneySummary(nights: number, net: number, { budget = 0, tv = 0 }: WeekMoneyParts = {}) {
  const other = net - nights + budget - tv;
  const parts: [string, number][] = [['Nights', nights]];
  if (budget) parts.push(['the December budget', -budget]);
  if (tv) parts.push(['television, rights less production', tv]);
  if (other) parts.push([other < 0 ? "the week's other costs" : "the week's other money", other]);
  const whole = (cents: number) => Math.sign(cents) * Math.round(Math.abs(cents) / 100);
  const rounded = parts.reduce((sum, [, cents]) => sum + whole(cents), 0) !== whole(net);
  const breakdown = parts.map(([name, cents]) => `${name} ${signedDollars(cents)}`).join(' · ');
  return { line: `${breakdown} · week ${signedDollars(net)}`, rounded };
}
