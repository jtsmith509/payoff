import { expect, it } from 'vitest';
import { CardHistory } from '../src/card-history';

it('restores ten mixed edits across both cards including a whole fill and the earlier locks', () => {
  const bout = { pair: ['a', 'b'], winner: 'a', finish: 'clean', minutes: 12, stip: '', locked: false };
  const cards = { loop: [structuredClone(bout)], big: [structuredClone(bout)], promos: ['b'] };
  const history = new CardHistory<typeof cards>();
  const edits = [
    () => { cards.loop[0]!.pair = ['c', 'd']; },
    () => { cards.loop[0]!.winner = 'd'; },
    () => { cards.big[0]!.finish = 'dirty'; },
    () => { cards.big[0]!.minutes = 20; },
    () => { cards.big[0]!.stip = 'falls'; },
    () => { cards.promos.push('c'); },
    () => { cards.big[0]!.locked = true; },
    () => { cards.loop.pop(); },
    () => { cards.loop.push(structuredClone(bout)); },
    () => { cards.loop[0]!.locked = true; },
    () => { cards.loop.push(structuredClone(bout), structuredClone(bout)); },
  ];
  const states = edits.map(edit => {
    const expected = structuredClone(cards);
    history.push(32, cards);
    edit();
    return expected;
  });
  for (const state of states.slice(1).reverse()) {
    expect(history.latest(32)).toStrictEqual(state);
    expect(history.take(32)).toStrictEqual(state);
  }
  expect(history.take(32)).toBeUndefined();
});

it('forgets both cards on a new week or a different career in the same week', () => {
  const history = new CardHistory<string>();
  history.push(8, 'Saturday');
  expect(history.latest(9)).toBeUndefined();
  expect(history.take(8)).toBeUndefined();
  history.push(9, 'Road');
  history.clear();
  expect(history.take(9)).toBeUndefined();
});
