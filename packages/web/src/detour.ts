/** The detour from a promotion to The First Champion (Promotion Mode §5.4): its pure decisions. */
export type DetourStep = { kind: 'no-room' } | { kind: 'story-in-progress'; name: string; week: number } | { kind: 'go' };

/** What the detour does next: stop for room, ask about a storyline in progress, or go. Nothing is replaced unasked. */
export function detourStep(o: { room: boolean; storyAuto: { scenarioId: string; finished: boolean; name: string; week: number } | null }): DetourStep {
  if (!o.room) return { kind: 'no-room' };
  const s = o.storyAuto;
  if (s && !s.finished) return { kind: 'story-in-progress', name: s.name, week: s.week };
  return { kind: 'go' };
}

/** The confirm line: which save gets the reward (none: the next promotion) and which week the player returns to. */
export function detourConfirm(week: number): string {
  return `Your promotion is saved at Week ${week}. A win earns championships for your next promotion; this one stays as it is.`;
}
