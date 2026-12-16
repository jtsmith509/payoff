/**
 * The running order's rows (audit pass 3), pure. The page shows the card main event first, the way a bill reads; the
 * night still runs opener first, so each displayed row keeps its index in the night for adding and moving promos.
 */
import type { BookingWarning, FinishType } from '@payoff/engine';
import type { OrderRow, PromoDraft } from './promos';

/** The rows main event first, each with its index in the night. */
export function displayRows(rows: readonly OrderRow[]): Array<{ row: OrderRow; night: number }> {
  return rows.map((row, night) => ({ row, night })).reverse();
}

/** The `insertPromo` index for an add point: before or after the row at `night`, or above the main event (`top`). */
export function addIndex(where: 'before' | 'after' | 'top', night: number, total: number): number {
  return where === 'top' ? total : where === 'after' ? night + 1 : night;
}

const FINISH_WORDS: Record<FinishType, string> = { clean: 'Clean', dirty: 'Dirty', dq: 'DQ', draw: 'Time-limit draw' };

/** A bout's planned result in words: "<winner> · <Finish> · <n> min", or "Time-limit draw · <n> min". */
export function boutResult(
  m: { plannedWinner?: string; finish?: FinishType; minutes: number; wrestlers: readonly [string, string] },
  shortName: (id: string) => string,
): string {
  const min = `${m.minutes} min`;
  if (m.finish === 'draw') return `${FINISH_WORDS.draw} · ${min}`;
  if (!m.plannedWinner) return min;
  return [shortName(m.plannedWinner), m.finish ? FINISH_WORDS[m.finish] : null, min].filter(Boolean).join(' · ');
}

/** "the main event", "the main event and the opener", "the main event, the third bout and the opener". */
const listed = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/** The engine's same-side warning names its bout ("Two faces in the opener: …"); grouped, it names every bout once. */
const SAME_SIDE = /^(Two (?:faces|heels)) in (the [^:]+): (.*)$/s;

/**
 * Warnings with the same words once, over every row they cover; rows in the map's (display) order. Same-side warnings
 * of one side are one group whatever bout they name, and the group's words name each of its bouts (final review).
 */
export function groupWarnings(byRow: ReadonlyMap<string, readonly BookingWarning[]>): Array<{ text: string; rows: string[] }> {
  const groups = new Map<string, { rows: string[]; bouts: string[]; text: (bouts: readonly string[]) => string }>();
  for (const [row, warnings] of byRow) {
    for (const w of warnings) {
      const m = w.kind === 'same-side' ? SAME_SIDE.exec(w.text) : null;
      const side = m ? [m[0], m[1]!, m[2]!, m[3]!] as const : null;
      const key = side ? `same-side\u0000${side[1]}\u0000${side[3]}` : w.text;
      const g = groups.get(key) ?? { rows: [], bouts: [], text: side ? (bs: readonly string[]) => `${side[1]} in ${listed(bs)}: ${side[3]}` : () => w.text };
      if (!g.rows.includes(row)) g.rows.push(row);
      if (side && !g.bouts.includes(side[2])) g.bouts.push(side[2]);
      groups.set(key, g);
    }
  }
  return [...groups.values()].map((g) => ({ text: g.text(g.bouts), rows: g.rows }));
}

/** A promo tied to a bout that is no longer on the card, or whose pairing left a rebuilt card (`left`) and has no place yet. */
export function promoAnchorMissing(p: PromoDraft, rows: readonly OrderRow[]): boolean {
  if (!p.at) return !!p.left;
  const id = 'before' in p.at ? p.at.before : p.at.after;
  return !rows.some((r) => r.kind === 'bout' && r.id === id);
}

/** A promo row's Up and Down: a placed promo on top of the night has no Up, one at the bottom no Down; one without a place can always go up (it takes one). */
export function promoMoves(p: PromoDraft, rows: readonly OrderRow[]): { up: boolean; down: boolean } {
  const k = rows.findIndex((r) => r.kind === 'promo' && r.id === p.id);
  const placed = !!p.at && !promoAnchorMissing(p, rows);
  return { up: !(placed && k >= rows.length - 1), down: k > 0 };
}
