/**
 * Channel 6's gate goal once the renewal is settled (Version 229): Home and the call lead with the end week's big show, its
 * gross against what a sellout grosses at this price, the paid house that needs, and the forecast where the level gives one.
 * Money in cents; `week` is the scenario's week number. Pure, so tested.
 */
const money = (cents: number): string => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const price = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

export function gateLead(x: { week: number; goal: number; price: number; capacity: number; forecast: string | null }): string {
  const sellout = x.capacity * x.price;
  const parts = [`Week ${x.week}: the big show must gross ${money(x.goal)}`];
  if (sellout < x.goal) parts.push(`at ${price(x.price)} a sellout grosses ${money(sellout)}, short of ${money(x.goal)}`);
  else parts.push(`at ${price(x.price)} a sellout grosses ${money(sellout)}`, `${Math.ceil(x.goal / Math.max(1, x.price)).toLocaleString('en-US')} paid needed`);
  if (x.forecast) parts.push(`forecast ${x.forecast}`);
  return parts.join(' · ');
}
