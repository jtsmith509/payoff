import { describe, expect, it } from 'vitest';
import { signedFixed } from '../src/signed';

describe('signedFixed (Version 226: the audit saw "2.24 (−0.00)")', () => {
  it('a change that rounds to zero has no sign', () => {
    expect(signedFixed(-0.001, 2)).toBe('0.00');
    expect(signedFixed(0.004, 2)).toBe('0.00');
    expect(signedFixed(0, 2)).toBe('0.00');
    expect(signedFixed(-0.04, 1)).toBe('0.0');
  });
  it('signs every other change with + or the minus sign', () => {
    expect(signedFixed(-0.006, 2)).toBe('−0.01');
    expect(signedFixed(1.234, 2)).toBe('+1.23');
    expect(signedFixed(-2.5, 1)).toBe('−2.5');
  });
});
