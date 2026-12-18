/**
 * The notice above the page (Ringside A03). A success (Save As worked) belongs to the screen and the week it happened on,
 * and is gone at the next of either. A warning (no room to save, a rebuilt save, dropped wrestlers) follows the player
 * across screens until it is dismissed or the week runs. Pure: no DOM.
 */
export interface Notice { text: string; kind: 'success' | 'warning'; /** `screen:view` when it was set. */ place: string; week: number }

/** The notice to show here and now, or null once it has lapsed. */
export function noticeShown(n: Notice | null, place: string, week: number): Notice | null {
  if (!n || n.week !== week) return null;
  return n.kind === 'warning' || n.place === place ? n : null;
}

/** A warning added to the notice: appended to a warning already up, in place of a success. */
export function addWarning(n: Notice | null, text: string, place: string, week: number): Notice {
  return { text: n?.kind === 'warning' ? [n.text, text].filter(Boolean).join(' ') : text, kind: 'warning', place, week };
}
