import type { WrestlerState } from '../model/types';

/** Card-rank score for O9's percentile: mean of Physicality, Persona, Storytelling and the active alignment grade [override O30]. */
export function cardRankScore(w: Pick<WrestlerState, 'grades' | 'alignment'>): number {
  const g = w.grades;
  return (g.physicality.value + g.persona.value + g.storytelling.value + (w.alignment === 'face' ? g.face.value : g.heel.value)) / 4;
}
