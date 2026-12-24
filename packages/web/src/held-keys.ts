/**
 * A held key presses once (I468). A browser repeats Enter on a button for as long as the key is down, and the page puts
 * its next button under the focus as soon as one is answered. So a key leaned on for a second could confirm the Office,
 * approve the cards and run the week. Space presses on release, but a repeat arms whatever took the focus meanwhile.
 */

/** A key going down on a control. `target` is anything that tells one control from another. */
export interface KeyPress { key: string; target: unknown; repeat: boolean }

/** Whether `cur` is a held key pressing again, rather than a press the player made. `first` is where this hold began. */
export function heldPress(first: KeyPress | null, cur: KeyPress): boolean {
  if (!cur.repeat) return false;
  if (cur.key === 'Enter') return true;
  // The same button's own repeats are harmless, and stopping them would stop its release from pressing it in Firefox.
  return cur.key === ' ' && (first?.key !== ' ' || first.target !== cur.target);
}

const CONTROLS = 'button, summary, a[href], [role="button"], [role="switch"], [role="tab"]';

/** Watch the page. Text fields keep their own Enter and Space. */
export function guardHeldKeys(): void {
  let first: KeyPress | null = null;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target instanceof Element ? e.target.closest(CONTROLS) : null;
    const cur = { key: e.key, target, repeat: e.repeat };
    if (!e.repeat) first = cur;
    if (target && heldPress(first, cur)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
}
