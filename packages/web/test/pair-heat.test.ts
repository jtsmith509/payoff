import { expect, it } from 'vitest';
import { heatWords } from '../src/pair-heat';

it('gives a feud’s heat now and after the week, and which way it moves', () => {
  expect(heatWords({ now: 1.6, after: 1.9 }, true, false)).toEqual({ line: 'D- → D+', tile: 'D+', turn: '▲' });
  expect(heatWords({ now: 1.6, after: 1.602 }, true, false)).toEqual({ line: 'D- → D-', tile: 'D-', turn: null });
  expect(heatWords({ now: 1.9, after: 1.6 }, true, false)).toEqual({ line: 'D+ → D-', tile: 'D-', turn: '▼' });
});
it('calls a pairing without a feud new', () => {
  expect(heatWords({ now: 1, after: 1.02 }, false, false)).toEqual({ line: 'new → F-', tile: 'F-', turn: '▲' });
});
it('gives only the feud’s heat now on Champion, and nothing to compare for a new pairing', () => {
  expect(heatWords({ now: 1.6, after: 1.9 }, true, true)).toEqual({ line: 'D-', tile: 'D-', turn: null });
  expect(heatWords({ now: 1, after: 1.02 }, false, true)).toEqual({ line: 'new', tile: null, turn: null });
});
it('has nothing to say without a forecast', () => {
  expect(heatWords(null, true, false)).toBeNull();
});
