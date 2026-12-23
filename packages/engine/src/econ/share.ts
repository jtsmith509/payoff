import { cents, type Cents } from '../core/money';
import type { Deal } from '../model/types';

export const SHARES = [30, 35, 40, 45, 50, 55, 60] as const;
export type GateShare = (typeof SHARES)[number];

export const SHARE = {
  DEFAULT: 40, POINTS: 4, REF: 600, EXP: 1.5, LEAST: 0.5,
  GUARANTEE: { 30: 1.4, 35: 1.2, 40: 1, 45: 0.8175, 50: 0.635, 55: 0.4525, 60: 0.27 },
} as const;

/** Convert the original cents once. Express the table in ten-thousandths so a half dollar always rounds up. */
export function guaranteeAt(at40: Cents, share: GateShare): Cents {
  const rate = Math.round(SHARE.GUARANTEE[share] * 10_000);
  return cents(100 * Math.max(15, Math.round(at40 * rate / 1_000_000)));
}

/** Keep cent precision when a counter fixes the actual dollars at a different share. */
export function guaranteeAt40(guarantee: Cents, share: GateShare): Cents {
  return cents(Math.round(guarantee / SHARE.GUARANTEE[share]));
}

export function sharePoints(starPower: number, temperament: number): number {
  const raw = SHARE.POINTS * (Math.max(0, starPower) / SHARE.REF) ** SHARE.EXP * temperament;
  return raw < SHARE.LEAST ? 0 : Math.round(raw * 100) / 100;
}

/** The agreed trade stays in 40% dollars, even when the floor binds. */
export function dealAt(deal: Deal, share: GateShare): Deal {
  if (!deal.at40) throw new Error('A share deal needs the original guarantee');
  return Object.freeze({ ...deal, guarantee: guaranteeAt(deal.at40.guarantee, share) });
}

/** The owner already picked week one's share at the draft. */
export function canChangeShare(week: number): boolean {
  return week > 1 && (week - 1) % 13 === 0;
}

export function shareProblem(week: number, share: number, promised: number): string | null {
  if (!canChangeShare(week)) return 'Change the share in the first week of a new quarter.';
  if (!SHARES.some(s => s === share)) return 'Choose a share from 30% to 60% in steps of 5%.';
  if (share < promised) return 'The roster already has ' + promised + ' points promised.';
  return null;
}
