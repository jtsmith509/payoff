import { cents, type Cents } from '../core/money';
import type { Deal } from '../model/types';

export const SHARES = [30, 35, 40, 45, 50, 55, 60] as const;
export type GateShare = (typeof SHARES)[number];

export const SHARE = {
  DEFAULT: 40, POINTS: 3.5, REF: 600, EXP: 1.5, LEAST: 0.5,
  GUARANTEE: { 30: 1.55, 35: 1.275, 40: 1, 45: 0.8, 50: 0.6, 55: 0.4, 60: 0.2 },
} as const;

/** Convert the original cents once. Express the table in thousandths so a half dollar always rounds up. */
export function guaranteeAt(at40: Cents, share: GateShare): Cents {
  const rate = Math.round(SHARE.GUARANTEE[share] * 1000);
  return cents(100 * Math.max(15, Math.round(at40 * rate / 100_000)));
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
