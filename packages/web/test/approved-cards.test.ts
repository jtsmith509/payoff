import { expect, it } from 'vitest';
import type { Card } from '@payoff/engine';
import { cardCredit } from '../src/approved-cards';

it('credits only the submitted matches on this bill, including a locked main event', () => {
  const card: Card = {
    kind: 'loop', id: 'road',
    matches: ['one', 'two', 'main'].map(id => ({ id, wrestlers: ['a', 'b'], finish: 'clean', minutes: 15, plannedWinner: 'a' })),
  };
  expect(cardCredit(card, null)).toBe('You approved this card.');
  expect(cardCredit(card, ['saturday'])).toBe('The booker’s card, as you approved it.');
  expect(cardCredit(card, ['saturday', 'main'])).toBe('You booked the main event. The booker did the rest.');
  expect(cardCredit(card, ['one'])).toMatch(/1 match\./);
  expect(cardCredit(card, ['two', 'main'])).toMatch(/2 matches\./);
  expect(cardCredit(card, ['one', 'two', 'main'])).toBe('You booked every match.');
});
