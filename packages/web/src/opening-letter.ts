/** Which careers' opening letters have been put away (I473). Kept in this browser by the run's ID, not in the save. */
export type Shelf = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'payoff-letters-read', KEEP = 20;

// A browser that blocks storage throws on the word itself, so it's only said inside the guard.
const read = (s?: Shelf): string[] => { try { return ((s ?? localStorage).getItem(KEY) ?? '').split(' ').filter(Boolean); } catch { return []; } };
export const wasPutAway = (run: string | undefined, s?: Shelf): boolean => !!run && read(s).includes(run);
export function putAway(run: string | undefined, s?: Shelf): void {
  if (!run) return;
  try { (s ?? localStorage).setItem(KEY, [...read(s).filter((id) => id !== run), run].slice(-KEEP).join(' ')); } catch { /* it stays shut until the page closes */ }
}
