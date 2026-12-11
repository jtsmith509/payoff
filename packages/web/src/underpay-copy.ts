/**
 * Settling an underpaid wrestler where the mark is (the owner, 2026-12-11: "How you resolve underpaid wrestlers is very
 * unclear"). Which fix the Underpaid mark offers, and its words. Pure, so the wording is tested.
 */
import type { HelpSection } from './help-copy';

export type UnderpayFix = 'raise' | 'raising' | 'next-week' | 'renewal' | null;

/**
 * The mark's fix: raising once the Office went in with his raise (its new deal starts when the week runs); nothing for
 * a wrestler away or leaving, or one whose worth is no longer above his pay; the renewal when his deal ends within the
 * raise's clear weeks of the Office that could raise him (this week's at the Office; outside it, `week` is the week
 * whose Office has passed, so next week's); at the Office, a Raise when he can be raised and nothing otherwise;
 * outside it, the Office next week.
 */
export function underpayFix(o: { atOffice: boolean; canRaise: boolean; active: boolean; leaving: boolean; payAbove: boolean; endsWeek: number; week: number; clearWeeks: number; raising?: boolean }): UnderpayFix {
  if (o.raising) return 'raising';
  if (!o.active || o.leaving || !o.payAbove) return null;
  const office = o.atOffice ? o.week : o.week + 1;
  if (o.endsWeek <= office + o.clearWeeks) return 'renewal';
  if (o.atOffice) return o.canRaise ? 'raise' : null;
  return 'next-week';
}

/** What a raise adds to the weekly payroll, by level (D157): Easy a figure, Normal a range as `worthText` rounds it, Hard none. */
export function raiseCostLine(level: 'easy' | 'standard' | 'hard', worth: number, guarantee: number, dollars: (c: number) => string): string {
  const up = (x: number) => Math.max(0, x - guarantee);
  if (level === 'easy') return `+${dollars(up(worth))} a week on the payroll, for a year`;
  if (level === 'standard') {
    const lo = Math.max(100, Math.round((worth * 0.85) / 500) * 500), hi = Math.round((worth * 1.15) / 500) * 500;
    return `+${dollars(up(lo))}–${dollars(up(hi))} a week on the payroll, for a year`;
  }
  return 'More on the payroll, for a year';
}

/** The mark's line when there's no button to press. */
export function fixLine(fix: 'raising' | 'next-week' | 'renewal', x: { him: string; His: string }, endsWeekNo: number | string): string {
  if (fix === 'raising') return `Raising ${x.him} this week: the new deal starts when the week runs.`;
  return fix === 'renewal' ? `${x.His} deal comes up in week ${endsWeekNo}: settle it at the renewal.` : `You can raise ${x.him} at the Office, at the start of next week.`;
}

export const RAISE_HELP: HelpSection = {
  title: 'Raises',
  text: 'A raise re-signs a wrestler for a year at full worth and settles what\'s owed, so loyalty stops slipping. Anyone underpaid can be raised at the Office, unless the deal is close to ending; then it\'s settled at the renewal.',
};
