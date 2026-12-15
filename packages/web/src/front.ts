/**
 * The front end's small pieces (BACKLOG 94 pass 1, D230): a campaign's length, what Continue resumes, this career's saves
 * on Save As, the name kept on a save-over, and moving between Settings' tabs. Pure: main.ts draws the screens.
 */

/** A campaign's length on New Game's catalog: "13 weeks", or "Year after year" for one with no last week. */
export function campaignLength(firstWeek: number, lastWeek: number | undefined): string {
  if (lastWeek === undefined) return 'Year after year';
  const n = lastWeek - firstWeek + 1;
  return `${n} week${n === 1 ? '' : 's'}`;
}

/** The line under the title's Continue: the promotion and where the game stands. */
export function continueLine(promotion: string, when: string | null, finished: boolean): string {
  if (finished) return `${promotion} — the final paper`;
  return when ? `${promotion} — ${when}` : promotion;
}

/** The saved slots of the running game (`current`, its run id), newest first; none when the game can't be told. */
export function careerSaves(slots: readonly { id: string; kind: 'slot' | 'backup'; savedAt: number; game: string | null }[], current: string | null): string[] {
  if (current === null) return [];
  return slots.filter((s) => s.kind === 'slot' && s.game === current).sort((a, b) => b.savedAt - a.savedAt).map((s) => s.id);
}

/** The name a slot keeps when it's saved over: its own, unless a different name was typed in place of the default. */
export function keptName(slotName: string, typed: string, def: string): string {
  const t = typed.trim();
  return t && t !== def ? t : slotName;
}

/** The tab a key moves to among `n` (wrapping arrows, Home, End), or null for any other key. */
export function tabStep(key: string, at: number, n: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (at + 1) % n;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (at - 1 + n) % n;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}
