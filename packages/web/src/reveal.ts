/**
 * Each picture that reveals itself (D152) does it once: the first time it's drawn, not on every redraw. The arena's
 * interior, the marquee substitution (D167), a new champion's photo and the ring shot (D200) are also recorded in the
 * save by their night, so a reload or a reopened report shows the still. The memory belongs to one run (the 0.57.0
 * review): a New Game or a load in the same tab starts it afresh.
 */
export const SAVED_REVEAL = /^(inside|marquee|champ|ring):/;
/** How many recorded reveals a save keeps: the latest nights are the only ones that could still be first seen. */
export const REVEALS_KEPT = 24;

export interface Reveals {
  /**
   * Whether `key` reveals now, for `run` (the loaded game, or null before one). `saved` is the run's recorded reveals;
   * when a recorded key is newly revealed, `record` gets the list to keep.
   */
  first(run: object | null, key: string, saved: readonly string[] | undefined, record: (keep: string[]) => void): boolean;
}

export function revealMemory(): Reveals {
  const seen = new Set<string>();
  let owner: object | null = null;
  return {
    first(run, key, saved, record) {
      if (owner !== run) { seen.clear(); owner = run; }
      if (seen.has(key)) return false;
      seen.add(key);
      if (!SAVED_REVEAL.test(key) || !run) return true;
      if (saved?.includes(key)) return false;
      record([...(saved ?? []), key].slice(-REVEALS_KEPT));
      return true;
    },
  };
}
