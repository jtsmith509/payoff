import type { Difficulty } from './save';

/**
 * Difficulty (D123, D128 H3): how much of the office's arithmetic the page shows. The simulation is the same at every
 * level; the choice is made at the start and kept for the run.
 */
interface DifficultyEntry { id: Difficulty; title: string; description: string }
export const DIFFICULTIES: readonly DifficultyEntry[] = [
  { id: 'easy', title: 'Jobber', description: 'Full forecasts and costs' },
  { id: 'standard', title: 'Veteran', description: 'Staff estimates in ranges' },
  { id: 'hard', title: 'Champion', description: 'Grades and advice only' },
];

/** The name stands alone outside New Game. Old records may call the middle level 'normal'. */
export function levelName(id: string): string {
  const entry = DIFFICULTIES.find(d => d.id === (id === 'normal' ? 'standard' : id));
  return entry ? `${entry.title} level` : id;
}
