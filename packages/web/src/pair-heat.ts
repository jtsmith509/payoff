import { feudGrade } from '@payoff/engine';

/** How far the week moves a pair's heat: the difference between the two figures the match sheet prints (I492). */
export interface HeatChange {
  /** "▲ 0.12", "▼ 0.05" or "±0.00". */
  text: string;
  /** The same for a screen reader: "up 0.12". */
  said: string;
  good: boolean | null;
}
export interface HeatWords {
  /** "D- → D+", or "new → F-" for a pairing with no feud. */
  line: string;
  /** One grade for a small tile: after the week, or the feud's heat now on Champion. */
  tile: string | null;
  change: HeatChange | null;
}

export function heatChange(now: number, after: number): HeatChange {
  const by = Number(after.toFixed(2)) - Number(now.toFixed(2)), size = Math.abs(by).toFixed(2);
  if (size === '0.00') return { text: '±0.00', said: 'no change', good: null };
  return by > 0 ? { text: `▲ ${size}`, said: `up ${size}`, good: true } : { text: `▼ ${size}`, said: `down ${size}`, good: false };
}

/** A pairing's heat by the booker's estimate, the same words in the Matchups list and the face-off. Champion hides the forecast. */
export function heatWords(heat: { now: number; after: number } | null, feud: boolean, champion: boolean): HeatWords | null {
  if (!heat) return null;
  const now = feud ? feudGrade(heat.now) : 'new';
  if (champion) return { line: now, tile: feud ? now : null, change: null };
  const after = feudGrade(heat.after);
  return { line: `${now} → ${after}`, tile: after, change: heatChange(heat.now, heat.after) };
}
