import { feudGrade } from '@payoff/engine';

export interface HeatWords {
  /** "D- → D+", or "new → F-" for a pairing with no feud. */
  line: string;
  /** One grade for a small tile: after the week, or the feud's heat now on Champion. */
  tile: string | null;
  turn: '▲' | '▼' | null;
}

/** A pairing's heat by the booker's estimate, the same words in the Matchups table and the face-off. Champion hides the forecast. */
export function heatWords(heat: { now: number; after: number } | null, feud: boolean, champion: boolean): HeatWords | null {
  if (!heat) return null;
  const now = feud ? feudGrade(heat.now) : 'new';
  if (champion) return { line: now, tile: feud ? now : null, turn: null };
  const after = feudGrade(heat.after), change = heat.after - heat.now;
  return { line: `${now} → ${after}`, tile: after, turn: change > 0.005 ? '▲' : change < -0.005 ? '▼' : null };
}
