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

/**
 * The hand-off button (the copy deck §5): what the booker books, counted from the bouts still open. With none open it is
 * the card's own Finish card.
 */
export function handoffLabel(open: number, size: number, booker: string): string {
  if (open <= 0) return 'Finish card';
  if (open >= size) return `Let ${booker} book all ${size}`;
  return open === 1 ? `Let ${booker} book the last bout` : `Let ${booker} book the other ${open}`;
}

/** The booker's pitched length when it isn't the ideal: which of his ideas, its minutes and why. */
export interface PitchNote { booker: string; first: boolean; minutes: number; why: string }

/**
 * A bout's length advice in one line (the copy deck §5): "Best around 16 min · Fatigue after about 21", then the
 * booker's pitched length as its own clause when there is one (final review I1).
 */
export function lengthLine(best: number, tire: number, pitch?: PitchNote | null): string {
  const line = `Best around ${best} min · Fatigue after about ${tire}`;
  if (!pitch) return line;
  return `${line} · ${pitch.booker}'s ${pitch.first ? 'pick' : 'other idea'} runs ${pitch.minutes}: ${pitch.why}`;
}
