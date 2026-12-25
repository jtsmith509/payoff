/**
 * A renewal's words (D208): the booker's advice gives the office's real reason, the payroll change is a figure, and how
 * renewals work is in the help card.
 */
import { describe, expect, it } from 'vitest';
import { isTheAsk, payrollLine, renewalAdvice, renewalHelp } from '../src/renewal-copy';

const he = { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His' };
const dollars = (c: number) => `$${Math.round(c / 100)}`;
const points = (p: number) => p.toFixed(2);

describe('what counts as his ask', () => {
  it('is the ask as the page shows it, though it was worked out finer', () => {
    // Road to December, territory 5, week 44: 2.254 points reads 2.25, and writing nothing in takes the ask.
    const ask = (points: number) => ({ guarantee: 23000, points }) as never;
    expect(isTheAsk(ask(2.254), { guarantee: 23000, points: 2.25 })).toBe(true);
    expect(isTheAsk(ask(2.256), { guarantee: 23000, points: 2.26 })).toBe(true);
    expect(isTheAsk(ask(2.254), { guarantee: 23000, points: 2.24 })).toBe(false);
    expect(isTheAsk(ask(2.254), { guarantee: 22900, points: 2.25 })).toBe(false);
  });
});

describe('the booker\'s advice on a renewal', () => {
  it('lets him go for the office\'s reason: losing money, and he draws less for his pay than most', () => {
    expect(renewalAdvice({ kind: 'let_go' }, he, dollars, points)).toBe('Let him go. We\'re losing money, and for what he costs he draws less than most of the roster.');
  });
  it('names zero points and uses the wrestler’s pronouns when signing', () => {
    const x = { he: 'she', him: 'her', his: 'her', He: 'She' };
    expect(renewalAdvice({ kind: 'accept' }, x, dollars, points)).toBe('Sign her. We can carry it.');
    expect(renewalAdvice({ kind: 'counter', guarantee: 7100, points: 0 }, x, dollars, points)).toBe('Offer $71/week and 0.00 points.');
  });
  it('signs him, or names the counter', () => {
    expect(renewalAdvice({ kind: 'accept' }, he, dollars, points)).toBe('Sign him. We can carry it.');
    expect(renewalAdvice({ kind: 'counter', guarantee: 7100, points: 1.65 }, he, dollars, points)).toBe('Offer $71/week and 1.65 points.');
  });
});

describe('the payroll at the ask', () => {
  it('is a figure, less or more', () => {
    expect(payrollLine(-1100, 0, dollars)).toBe('Payroll at the ask: $11 a week less');
    expect(payrollLine(900, 0, dollars)).toBe('Payroll at the ask: $9 a week more');
    expect(payrollLine(0, 0, dollars)).toBe('Payroll at the ask: no change');
  });
  it('adds what this week\'s other renewals already changed', () => {
    expect(payrollLine(900, -500, dollars)).toBe('Payroll at the ask: $9 a week more · other renewals this week: $5 a week less');
  });
});

describe('How renewals work', () => {
  it('says what points are, what letting a wrestler go does, what offering less risks, and the term', () => {
    const s = renewalHelp({ term: 52 });
    expect(s.map((x) => x.title)).toEqual(['Points', 'Letting a wrestler go', 'Offering less', 'The term']);
    expect(s[0]!.text).toBe('Points are a wrestler\'s share of each night\'s payoff, on top of the weekly guarantee.');
    expect(s[1]!.text).toBe('A wrestler you let go works this week as advertised, on the old deal, and leaves at the end of it. A champion who leaves vacates the belt.');
    expect(s[2]!.text).toBe('A wrestler offered less than the ask takes it or leaves. Turned down, the offer ends the same way as letting the wrestler go. The office\'s read of the chance is under the offer.');
    expect(s[3]!.text).toBe('A new deal runs 52 weeks.');
  });
});
