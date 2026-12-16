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

/** Warnings with the same words once, over every row they cover; rows in the map's (display) order. */
export function groupWarnings(byRow: ReadonlyMap<string, readonly BookingWarning[]>): Array<{ text: string; rows: string[] }> {
  const groups = new Map<string, string[]>();
  for (const [row, warnings] of byRow) {
    for (const w of warnings) {
      const rows = groups.get(w.text) ?? [];
      if (!rows.includes(row)) rows.push(row);
      groups.set(w.text, rows);
    }
  }
  return [...groups].map(([text, rows]) => ({ text, rows }));
}

/** A promo tied to a bout that is no longer on the card. */
export function promoAnchorMissing(p: PromoDraft, rows: readonly OrderRow[]): boolean {
  if (!p.at) return false;
  const id = 'before' in p.at ? p.at.before : p.at.after;
  return !rows.some((r) => r.kind === 'bout' && r.id === id);
}
