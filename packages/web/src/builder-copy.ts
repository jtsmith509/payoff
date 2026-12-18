/**
 * The card builder's lock reasons by key (copy pass release 1): links and styling follow the key, so the reason's
 * words can change without breaking where Next goes.
 */
export type LockKey = 'pick-one' | 'pick-pair' | 'stale-call' | 'winner' | 'finish' | 'length' | 'minutes' | 'stip-min' | 'draw-min' | 'feud-call' | 'room';

/** A reason Lock waits on: its key and the words shown. */
export interface LockWhy { key: LockKey; text: string }

/** The control that clears a lock reason ('length' is the minutes field), or null when the steps show it. */
export function lockTarget(key: LockKey): 'step-winner' | 'step-finish' | 'feud-call' | 'length' | null {
  switch (key) {
    case 'winner': return 'step-winner';
    case 'finish': return 'step-finish';
    case 'feud-call': return 'feud-call';
    case 'length': case 'minutes': case 'room': case 'stip-min': case 'draw-min': return 'length';
    default: return null;
  }
}
