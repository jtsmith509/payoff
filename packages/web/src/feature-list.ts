/**
 * New Game's feature list (Promotion Mode, spec §5.1): what the next promotion opens with. Pure.
 */
import { dateLong } from './civil';
import type { PlayerRecord } from './wins';

export interface FeatureRow { ok: boolean; label: string; note: string }

export const FEATURE_FOOTER = 'Wins after today apply to your next promotion.';

export function featureRows(r: PlayerRecord, difficultyName: (d: string) => string): FeatureRow[] {
  const win = r.wins['first-champion'];
  return [
    { ok: true, label: 'Television, touring stars, the December budget', note: 'open to every promotion for now' },
    win
      ? { ok: true, label: 'Championships', note: `earned ${dateLong(new Date(win.at))}, ${difficultyName(win.difficulty)}` }
      : { ok: false, label: 'Championships', note: 'Win The First Champion to bring titles to your next promotion' },
  ];
}
