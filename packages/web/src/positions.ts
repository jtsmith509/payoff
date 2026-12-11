/**
 * Prepared test positions (D176, BETA-PLAN piece 1): a scenario, seed, difficulty and week, and the decision to stop at.
 * The game builds a position on the tester's machine by playing the office's own decisions up to it, so every tester
 * on the same build reaches the same state and no save file ships with the page. A position plays under its own
 * autosave (`payoff-test-<id>`), so the tester's own game is untouched.
 */
import { CHANNEL_SIX } from '@payoff/engine';
import type { Difficulty } from './save';
import type { Assignment } from './assignments';

/** The decision a position stops at: the Office, the cards, or the station's broadcast desk. */
export type PositionStop = 'owner' | 'cards' | 'broadcast';

export interface Position {
  id: string;
  /** What the tester sees in the list and on the banner. */
  title: string;
  scenarioId: string;
  seed: number;
  difficulty: Difficulty;
  /** The absolute week whose decisions the position opens on. */
  week: number;
  stop: PositionStop;
  /** The question asked before the tester confirms. */
  question: string;
  /** A fresh campaign (an assignment's): the game opens at its start, as New Game leaves it. */
  fresh?: boolean;
}

export const POSITIONS: readonly Position[] = [
  {
    id: 'c6-w14', title: 'Channel 6, week 14: the first broadcast', scenarioId: CHANNEL_SIX.id, seed: 2, difficulty: 'standard', week: CHANNEL_SIX.pilotWeek, stop: 'broadcast',
    question: 'Before you confirm: would you air the decisive semi-main or the unresolved main event, and why?',
  },
  {
    id: 'c6-w26', title: 'Channel 6, week 26: the renewal broadcast', scenarioId: CHANNEL_SIX.id, seed: 2, difficulty: 'standard', week: CHANNEL_SIX.decideWeek, stop: 'broadcast',
    question: 'Before you confirm: what does tonight\'s broadcast need to score, and what would you air?',
  },
  {
    id: 'c6-w38', title: 'Channel 6, week 38: September\'s big show', scenarioId: CHANNEL_SIX.id, seed: 2, difficulty: 'standard', week: CHANNEL_SIX.endWeek, stop: 'owner',
    question: 'Before you confirm: what ticket price can make the $7,000, and how full does the hall have to be?',
  },
];

export const positionById = (id: string): Position | undefined => POSITIONS.find((p) => p.id === id);

/**
 * What an assignment opens (D176 B3): its prepared position under the assignment's ID, title and question, or a fresh
 * campaign. Undefined when it names a position or scenario this build doesn't have (a newer file than the page).
 */
export function positionFor(a: Assignment, hasScenario: (id: string) => boolean): Position | undefined {
  if (a.campaign) {
    if (!hasScenario(a.campaign.scenario)) return undefined;
    return { id: a.id, title: a.title ?? a.id, scenarioId: a.campaign.scenario, seed: a.campaign.seed, difficulty: a.campaign.difficulty, week: 0, stop: 'owner', question: a.question ?? '', fresh: true };
  }
  const base = a.position ? positionById(a.position) : undefined;
  return base ? { ...base, id: a.id, title: a.title ?? base.title, question: a.question ?? base.question } : undefined;
}
