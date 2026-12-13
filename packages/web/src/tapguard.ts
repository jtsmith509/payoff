/**
 * The action bar's guard against a stray second press (the mobile playtest, High 01). On a phone the bar's next action
 * takes the place of the one just pressed (Review cards becomes Run the booker's card), so the second half of a quick
 * double tap, or of a mouse double-click, used to press a button the player never saw. Such a press is ignored; a
 * press on the same button, elsewhere on the bar, or after the moment has passed goes through.
 */

/** A press on the action bar, as the guard remembers it: when, where, whether by touch, and on which button. */
export interface BarPress { at: number; x: number; y: number; touch: boolean; id: string }

/** How long after a press a second one in the same place counts as part of it, in milliseconds. */
export const STRAY_TAP_MS = 600;
/** How far apart, in CSS pixels, two presses still count as the same place. */
export const STRAY_TAP_PX = 24;

/** Whether `cur` is the stray second half of a double press that began with `prev` on a different button. */
export function strayPress(prev: BarPress | null, cur: BarPress, clicks: number): boolean {
  // A keyboard or assistive press has no pointer and no click count: it is always meant.
  if (!prev || prev.id === cur.id || clicks === 0) return false;
  // The browser already counted a double-click: its second click is never meant for the button that replaced the first.
  if (clicks >= 2) return true;
  return (prev.touch || cur.touch) && cur.at - prev.at < STRAY_TAP_MS
    && Math.abs(cur.x - prev.x) <= STRAY_TAP_PX && Math.abs(cur.y - prev.y) <= STRAY_TAP_PX;
}
