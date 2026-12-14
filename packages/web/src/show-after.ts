/**
 * When the match show opens after Run, and what follows it (the match-show plan, Task 6). Pure, so main.ts's two
 * decisions are tested on their own.
 */

/** The show plays after the player's own Run of a week with a big night, with Motion on, unless the test switch is off. */
export function showDue(o: { resultsDue: number | undefined; week: number; bigNight: boolean; motion: boolean; testOff: boolean }): boolean {
  return o.resultsDue === o.week && o.bigNight && o.motion && !o.testOff;
}

/** After the show: the Show File when today's rule would have opened it after Run, else the results. */
export function nextAfterShow(o: { autoOff: boolean; hasBill: boolean }): 'show-file' | 'results' {
  return !o.autoOff && o.hasBill ? 'show-file' : 'results';
}
