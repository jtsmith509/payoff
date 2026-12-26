/**
 * Settling an underpaid wrestler where the mark is (the owner, 2026-12-11: "How you resolve underpaid wrestlers is very
 * unclear"). Which fix the Underpaid mark offers, and its words. Pure, so the wording is tested.
 */
import type { HelpSection } from './help-copy';

export type UnderpayFix = 'raise' | 'raised' | 'answered' | 'next-week' | 'before-office' | 'renewal' | null;

/** An answered Office that can reopen still counts as this week's, even on the last chance to raise someone.
 * Today's renewal has its own memo. A release takes precedence over an earlier draft of a raise. */
export function underpayFix(o: { atOffice: boolean; canReopen?: boolean; beforeOffice?: boolean; canRaise: boolean; active: boolean; leaving: boolean; payAbove: boolean; endsWeek: number; week: number; clearWeeks: number; raising?: boolean; /** Told no this week, or insulted by an offer (D257). */ answered?: boolean }): UnderpayFix {
  if (!o.active || o.leaving || !o.payAbove || o.endsWeek <= o.week) return null;
  if (o.raising) return 'raised';
  if (o.answered) return 'answered';
  const thisWeek = o.atOffice || o.canReopen || o.beforeOffice;
  const office = thisWeek ? o.week : o.week + 1;
  if (o.endsWeek <= office + o.clearWeeks) return 'renewal';
  if (!thisWeek) return 'next-week';
  if (o.beforeOffice) return 'before-office';
  return o.canRaise ? 'raise' : null;
}

type PayLevel = 'easy' | 'standard' | 'hard';
interface Offer { worth: number; guarantee: number }

/** Add the figures the player can see. On Normal, round each estimate and floor each increase before adding. */
export function raiseRange(level: PayLevel, deals: readonly Offer[]) {
  if (level === 'hard' && deals.length) return null;
  let low = 0, high = 0;
  for (const { worth, guarantee } of deals) {
    const lo = level === 'easy' ? worth : Math.max(100, Math.round((worth * 0.85) / 500) * 500);
    const hi = level === 'easy' ? worth : Math.round((worth * 1.15) / 500) * 500;
    low += Math.max(0, lo - guarantee);
    high += Math.max(0, hi - guarantee);
  }
  return { low, high };
}

export function weeklyRaiseCost(level: PayLevel, deals: readonly Offer[], dollars: (c: number) => string): string {
  const range = raiseRange(level, deals);
  if (!range || !deals.length) return '';
  const { low, high } = range;
  return `+${dollars(low)}${level === 'standard' ? '–' + dollars(high) : ''} a week`;
}

export function raiseCostLine(level: PayLevel, worth: number, guarantee: number, dollars: (c: number) => string): string {
  const cost = weeklyRaiseCost(level, [{ worth, guarantee }], dollars);
  return cost ? `${cost} on the payroll, for a year` : 'More on the payroll, for a year';
}

/** A separate letter (for example the champion's) keeps its own answer. */
export function replaceRaises(existing: readonly string[], eligible: readonly string[], selected: ReadonlySet<string>): string[] {
  const next = new Set(existing);
  for (const id of eligible) {
    if (selected.has(id)) next.add(id);
    else next.delete(id);
  }
  return [...next].sort();
}

export function fixLine(fix: Exclude<UnderpayFix, 'raise' | null>, renewalWeek?: string): string {
  if (fix === 'raised') return 'Raise approved · Starts when the week runs';
  if (fix === 'answered') return 'Turned down · The old deal runs on';
  if (fix === 'before-office') return 'At the Office after the first decisions';
  if (fix === 'next-week') return 'Revisit next week';
  return renewalWeek ? `Renewal in Week ${renewalWeek}` : 'At renewal';
}

export const RAISE_HELP: HelpSection = {
  title: 'Raises',
  text: 'A raise re-signs a wrestler for a year at full worth and settles what\'s owed, so loyalty stops slipping. Anyone underpaid can be raised at the Office, unless the deal is close to ending; then it\'s settled at the renewal.',
};
