/** The band on a storyline's end screen (Promotion Mode §5.5): what the run did for championships, and where to go next. Pure copy. */
import { dateLong } from './civil';
import type { Win } from './wins';
import type { ReturnPoint } from './slots';

export interface BandAction { id: string; label: string }
const DIFFICULTY: Record<string, string> = { easy: 'Easy', standard: 'Normal', normal: 'Normal', hard: 'Hard' };
const named = (d: string): string => DIFFICULTY[d] ?? d.charAt(0).toUpperCase() + d.slice(1);

export function verdictBand(o: { won: boolean; first?: Win; earnedNow: boolean; returnTo?: ReturnPoint; storyLabel: string }): { lines: string[]; actions: BandAction[] } {
  const back: BandAction[] = o.returnTo ? [{ id: 'return', label: `Return to ${o.returnTo.name}` }] : [];
  if (!o.won) return { lines: ['Championships still need a win.'], actions: [{ id: 'retry', label: 'Try again' }, ...back] };
  const date = o.first ? dateLong(new Date(o.first.at)) : '';
  const lines = o.earnedNow
    ? ['Championships earned for new promotions. The Vacant Belt is now playable.', `${named(o.first?.difficulty ?? 'normal')} · ${date}`]
    : [`Already earned · ${date}`];
  return { lines, actions: [...back, { id: 'new-promotion', label: 'Start a new promotion' }, { id: 'vacant', label: 'Play The Vacant Belt' }] };
}
