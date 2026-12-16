/**
 * The falls slip's rules (The Regulars): who took each fall of a best-two-falls bout, in order, and the standing line the
 * slip reads after each mark. Read from the result only (`falls`, `firstFall`, the winner); nothing here is invented.
 */
import type { MatchLine } from './report';

/** A falls bout: a best-two-falls stipulation, or a report that carries a fall score. */
export function isFallsBout(m: MatchLine): boolean {
  return m.stip === 'falls' || m.falls !== undefined;
}

const idOf = (m: MatchLine, name: string | null | undefined): string | null =>
  !m.ids || !name ? null : name === m.a ? m.ids[0] : name === m.b ? m.ids[1] : null;
const nameOf = (m: MatchLine, id: string): string => (m.ids && id === m.ids[1] ? m.b : m.a);

/**
 * The takers' wrestler IDs in fall order: `2-0` gives [W, W], `2-1` gives [F, the other, W], `1-1` gives [F, the other],
 * where F took the first fall and W won. Null for a bout that isn't a falls bout, or when the score, the first fall or
 * the IDs are missing (older reports).
 */
export function fallOrder(m: MatchLine): string[] | null {
  if (!isFallsBout(m) || !m.falls || !m.firstFall || !m.ids) return null;
  const f = idOf(m, m.firstFall);
  if (!f) return null;
  const other = f === m.ids[0] ? m.ids[1] : m.ids[0];
  if (m.falls === '1-1') return [f, other];
  const w = m.winnerId && m.ids.includes(m.winnerId) ? m.winnerId : idOf(m, m.winner);
  if (!w) return null;
  return m.falls === '2-0' ? [w, w] : [f, other, w];
}

function finalLine(m: MatchLine): string {
  if (m.falls === '1-1') return 'Time: one fall apiece';
  const w = m.winner ?? '';
  return m.falls === '2-0' ? `${w} wins, two straight falls` : `${w} wins, two falls to one`;
}

/**
 * The standing after `upTo` awarded falls, in billed names: "No falls yet", "<Name> leads", "One fall apiece", and at
 * the end the result's own line. With no known order, the final line from the score alone.
 */
export function slipStanding(order: string[] | null, m: MatchLine, upTo: number): string {
  if (!order) return m.falls ? finalLine(m) : 'No falls yet';
  const n = Math.max(0, Math.min(upTo, order.length));
  if (n === 0) return 'No falls yet';
  if (n === order.length) return finalLine(m);
  const taken = order.slice(0, n);
  const first = taken.filter((id) => id === taken[0]).length, second = n - first;
  if (first === second) return 'One fall apiece';
  const leader = first > second ? taken[0]! : taken.find((id) => id !== taken[0])!;
  return `${nameOf(m, leader)} leads`;
}
