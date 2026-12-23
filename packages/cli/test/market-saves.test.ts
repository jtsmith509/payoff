import { expect, it } from 'vitest';
import { packText } from '../../web/src/packText';
import { measure, triples } from '../src/market-saves';

it('distinguishes the deflated bytes from packed storage including keys, headers and backups', () => {
  const body = packText('A long run in Port Quinlan. '.repeat(50));
  const stored = '{}\n' + body;
  const entries = { 'payoff-promo-p': stored, 'payoff-save-backup-x': stored, 'payoff-last': 'payoff-promo-p' };
  const result = measure(entries);
  expect(result.deflated).toBe(Number(body.split(':')[1]));
  expect(result.packed).toBe(body.length);
  expect(result.backups).toBe(1);
  expect(result.units).toBe(2 * stored.length + 'payoff-promo-ppayoff-save-backup-x'.length);
  expect(() => measure({ 'payoff-promo-p': '{}\n{}' })).toThrow();
});

it('checks all ten three-promotion combinations, including the largest', () => {
  expect(triples([4, 2, 1, 5, 3])).toEqual([6, 7, 8, 8, 9, 9, 10, 10, 11, 12]);
});
