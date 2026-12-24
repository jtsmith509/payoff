import { expect, it } from 'vitest';
import { faceGroups, moveFace } from '../src/wrestler-wall';

const people = [
  { id: 'a', group: 'Men', power: 56 }, { id: 'b', group: 'Women', power: 79 },
  { id: 'c', group: 'Men', power: 71 }, { id: 'd', group: 'Women', power: 80 },
];
it('orders every division by Drawing Power and leaves the booker’s ordering intact', () => {
  expect(faceGroups(people).map(([name, rows]) => [name, rows.map(r => r.id)])).toEqual([
    ['Men', ['c', 'a']], ['Women', ['d', 'b']],
  ]);
  expect(people.map(r => r.id)).toEqual(['a', 'b', 'c', 'd']);
});
it('keeps the column across division breaks, including a short last row', () => {
  const move = (from: number, key: string) => moveFace(from, key, 4, [6, 5]);
  expect(move(3, 'ArrowDown')).toBe(5);
  expect(move(5, 'ArrowDown')).toBe(7);
  expect(move(9, 'ArrowUp')).toBe(5);
  expect(move(6, 'ArrowLeft')).toBe(5);
  expect(move(10, 'ArrowRight')).toBe(10);
  expect(move(0, 'ArrowUp')).toBe(0);
  expect(move(3, 'Enter')).toBeNull();
});
