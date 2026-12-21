import type { Alignment } from '@payoff/engine';

/** Null is the draft heading on entry, or a key to leave to the browser on return. */
export function draftRow(key: string, index: number | null, count: number): number | null {
  if (!count) return null;
  switch (key) {
    case 'ArrowDown': return Math.min(count - 1, (index ?? -1) + 1);
    case 'ArrowUp': return Math.max(0, (index ?? count) - 1);
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}

export function draftSides(picks: readonly Alignment[]): { faces: number; heels: number } {
  const faces = picks.filter((side) => side === 'face').length;
  return { faces, heels: picks.length - faces };
}

type Bounds = { top: number; bottom: number };

/** The distance to scroll to put a draft row above the sticky totals. */
export function draftScroll(row: Bounds, control: Bounds, footerTop: number): number {
  // Large text or a short window can leave room for just the focused control.
  const target = row.bottom - row.top > footerTop ? control : row;
  if (target.bottom > footerTop) return Math.ceil(target.bottom - footerTop);
  return Math.min(0, Math.floor(target.top));
}
