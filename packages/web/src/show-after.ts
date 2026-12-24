/**
 * When the match show opens after Run, and the guards that keep it from blocking the results (the match-show plan,
 * Tasks 6 and 8). Pure, so main.ts's decisions are tested on their own. After the show it is always the results.
 */

/** The show plays after the player's own Run of a week with a big night, with Motion on, unless the test switch is off. */
export function showDue(o: { resultsDue: number | undefined; week: number; bigNight: boolean; motion: boolean; testOff: boolean }): boolean {
  return o.resultsDue === o.week && o.bigNight && o.motion && !o.testOff;
}

/** The show must never block the results: a build that throws (a malformed flash index, say) is no show. */
export function guardedShow<T>(build: () => T | null): T | null {
  try { return build(); } catch { return null; }
}

/** A play that throws hands over at once through `onFail`, so the results go on and the show is not left "playing". */
export function guardedPlay(play: () => void, onFail: () => void): void {
  try { play(); } catch { onFail(); }
}

/** Select from the finished plan. Keep card indexes for slips, cage pictures and decisions. */
export function mainCard(night: { day: string; matches: readonly { id?: string }[] }, changes?: readonly { day: string; matchId: string }[]) {
  return ({ index }: { index: number }) => index === night.matches.length - 1 ||
    !!changes?.some(c => c.day === night.day && c.matchId === night.matches[index]?.id);
}
