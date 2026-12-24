import { expect, it } from 'vitest';
import { portraitParts } from '../src/art';
import { trunksOf } from '../src/trunks';

it('keeps a wrestler in the same trunks in every picture, and a masked one in the colour of the mask', () => {
  const ids = Array.from({ length: 40 }, (_, k) => `w-${k}`);
  expect(ids.map(id => trunksOf(id))).toEqual(ids.map(id => trunksOf(id)));
  expect(new Set(ids.map(id => trunksOf(id))).size).toBe(6);
  for (const id of ids) expect(trunksOf(id, { masked: true })).toBe(portraitParts(id, { masked: true }).mask);
});
