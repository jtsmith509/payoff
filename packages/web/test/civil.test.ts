/** The civil calendar under the simulation's weeks (I202): 1952 on, every weekday right, every big Saturday in its month. */
import { describe, expect, it } from 'vitest';
import { calendarWeek, WEEKS_PER_YEAR, type Weekday } from '@payoff/engine';
import { CIVIL_START_YEAR, civilYear, firstNightOf, dateFull, dateLong, dayDate, nightDate, saturdayOf, weekSpan, winter, yearName } from '../src/civil';

describe('the civil calendar', () => {
  it('opens year 1 in 1952 on a Monday, and keeps each night on its weekday', () => {
    expect(CIVIL_START_YEAR).toBe(1952);
    expect(yearName(1)).toBe('1952');
    expect(civilYear(3)).toBe(1954);
    const first = nightDate(1, 'Mon');
    expect(first.getUTCDay()).toBe(1);
    expect(dateLong(first)).toBe('Dec. 31, 1951');
    const days: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let wk = 1; wk <= WEEKS_PER_YEAR * 30; wk += 7) days.forEach((d, k) => expect(nightDate(wk, d).getUTCDay()).toBe(k + 1));
  });
  it('puts every big Saturday in the month the game calls it, for decades', () => {
    for (let wk = 1; wk <= WEEKS_PER_YEAR * 40; wk++) {
      const c = calendarWeek(wk);
      if (!c.isBigShowWeek) continue;
      const sat = saturdayOf(wk);
      expect(sat.getUTCMonth() + 1).toBe(c.month);
      expect(sat.getUTCFullYear()).toBe(civilYear(c.year));
    }
  });
  it('runs the weeks on without a gap inside a year, and starts each year on its own Monday', () => {
    for (let wk = 1; wk < WEEKS_PER_YEAR; wk++) expect(nightDate(wk + 1, 'Mon').getTime() - nightDate(wk, 'Mon').getTime()).toBe(7 * 86_400_000);
    const gap = (nightDate(WEEKS_PER_YEAR + 1, 'Mon').getTime() - nightDate(WEEKS_PER_YEAR, 'Mon').getTime()) / 86_400_000;
    expect([7, 14]).toContain(gap);
  });
  it('prints dates the way the papers did', () => {
    const classic = saturdayOf(51);
    expect(dayDate(classic)).toMatch(/^Sat\. Dec\. \d{1,2}$/);
    expect(dateFull(classic)).toMatch(/^December \d{1,2}, 1952$/);
    expect(weekSpan(40)).toMatch(/^(Sept\.|Oct\.) \d{1,2}–((Oct\.) )?\d{1,2}, 1952$/);
    expect(weekSpan(44)).toBe('Oct. 27–Nov. 1, 1952');
  });
  it('is winter from December to the end of February (I518)', () => {
    const snowy = Array.from({ length: 52 }, (_, i) => i + 1).filter((w) => winter(nightDate(w, 'Tue')));
    expect(snowy.map((w) => nightDate(w, 'Tue').getUTCMonth()).every((m) => [11, 0, 1].includes(m))).toBe(true);
    expect(winter(nightDate(1, 'Tue'))).toBe(true);
    expect(winter(nightDate(8, 'Tue'))).toBe(true); // February 19, where the review saw autumn bushes
    expect(winter(nightDate(10, 'Tue'))).toBe(false);
    expect(winter(nightDate(47, 'Tue'))).toBe(false);
    expect(winter(nightDate(51, 'Tue'))).toBe(true);
  });
  it('opens a career on Tuesday, January 1', () => {
    expect(firstNightOf(1, true)).toBe('Tue');
    expect(firstNightOf(1)).toBe('Mon');
    expect(weekSpan(1, true)).toContain('Jan. 1');
    expect(weekSpan(1, true)).not.toContain('Dec. 31');
    expect(weekSpan(1)).toContain('Dec. 31');
    expect(weekSpan(1, false)).toBe(weekSpan(1));
  });
});
