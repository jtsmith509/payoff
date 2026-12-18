/**
 * Settling an underpaid wrestler where the mark is (the owner, 2026-12-11: "How you resolve underpaid wrestlers is very
 * unclear"). Which fix the Underpaid mark offers, and its words. Pure, so the wording is tested.
 */
import type { HelpSection } from './help-copy';

export type UnderpayFix = 'raise' | 'raised' | 'next-week' | 'before-office' | 'renewal' | null;

/** An answered Office that can reopen still counts as this week's, even on the last chance to raise someone.
 * Today's renewal has its own memo. A release takes precedence over an earlier draft of a raise. */
export function underpayFix(o: { atOffice: boolean; canReopen?: boolean; beforeOffice?: boolean; canRaise: boolean; active: boolean; leaving: boolean; payAbove: boolean; endsWeek: number; week: number; clearWeeks: number; raising?: boolean }): UnderpayFix {
  if (!o.active || o.leaving || !o.payAbove || o.endsWeek <= o.week) return null;
  if (o.raising) return 'raised';
  const thisWeek = o.atOffice || o.canReopen || o.beforeOffice;
  const office = thisWeek ? o.week : o.week + 1;
  if (o.endsWeek <= office + o.clearWeeks) return 'renewal';
  if (!thisWeek) return 'next-week';
  if (o.beforeOffice) return 'before-office';
  return o.canRaise ? 'raise' : null;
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

export function fixLine(fix: Exclude<UnderpayFix, 'raise' | null>, renewalWeek?: string): string {
  if (fix === 'raised') return 'Raise approved · Starts when the week runs';
  if (fix === 'before-office') return 'At the Office after the first decisions';
  if (fix === 'next-week') return 'Revisit next week';
  return renewalWeek ? `Renewal in Week ${renewalWeek}` : 'At renewal';
}

export const RAISE_HELP: HelpSection = {
  title: 'Raises',
  text: 'A raise re-signs a wrestler for a year at full worth and settles what\'s owed, so loyalty stops slipping. Anyone underpaid can be raised at the Office, unless the deal is close to ending; then it\'s settled at the renewal.',
};
