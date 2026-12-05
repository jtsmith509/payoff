/**
 * Prepared test positions (D176, BETA-PLAN piece 1): a scenario, seed, difficulty and week, and the decision to stop at.
 * The game builds a position on the tester's machine by playing the office's own decisions up to it, so every tester
 * on the same build reaches the same state and no save file ships with the page. A position plays under its own
 * autosave (`payoff-test-<id>`), so the tester's own game is untouched.
 */
import { CHANNEL_SIX } from '@payoff/engine';
import type { Difficulty } from './save';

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
}

export const POSITIONS: readonly Position[] = [
  {
    id: 'c6-w14', title: 'Channel 6, week 14: the first broadcast', scenarioId: CHANNEL_SIX.id, seed: 2, difficulty: 'standard', week: CHANNEL_SIX.pilotWeek, stop: 'broadcast',
    question: 'Before you confirm: would you air the decisive semi-main or the unresolved main event, and why?',
  },
  {
    id: 'c6-w26', title: 'Channel 6, week 26: the renewal episode', scenarioId: CHANNEL_SIX.id, seed: 2, difficulty: 'standard', week: CHANNEL_SIX.decideWeek, stop: 'broadcast',
    question: 'Before you confirm: what does tonight\'s episode need to score, and what would you air?',
  },
];

export const positionById = (id: string): Position | undefined => POSITIONS.find((p) => p.id === id);
