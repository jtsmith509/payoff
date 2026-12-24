import { expect, it } from 'vitest';
import { heatWords } from '../src/pair-heat';

const up = (by: string) => ({ text: `▲ ${by}`, said: `up ${by}`, good: true });
it('gives a feud’s heat now and after the week, and how far it moves', () => {
  expect(heatWords({ now: 1.6, after: 1.9 }, true, false)).toEqual({ line: 'D- → D+', tile: 'D+', change: up('0.30') });
  expect(heatWords({ now: 1.6, after: 1.602 }, true, false)).toEqual({ line: 'D- → D-', tile: 'D-', change: { text: '±0.00', said: 'no change', good: null } });
  expect(heatWords({ now: 1.9, after: 1.6 }, true, false)).toEqual({ line: 'D+ → D-', tile: 'D-', change: { text: '▼ 0.30', said: 'down 0.30', good: false } });
});
it('calls a pairing without a feud new', () => {
  expect(heatWords({ now: 1, after: 1.02 }, false, false)).toEqual({ line: 'new → F-', tile: 'F-', change: up('0.02') });
});
it('moves by the difference between the two figures the match sheet prints', () => {
  // 1.0349 and 1.0951 print as 1.03 and 1.10. The change between them is 0.07, though they are 0.0602 apart.
  expect(heatWords({ now: 1.0349, after: 1.0951 }, false, false)?.change).toEqual(up('0.07'));
});
it('gives only the feud’s heat now on Champion, and nothing to compare for a new pairing', () => {
  expect(heatWords({ now: 1.6, after: 1.9 }, true, true)).toEqual({ line: 'D-', tile: 'D-', change: null });
  expect(heatWords({ now: 1, after: 1.02 }, false, true)).toEqual({ line: 'new', tile: null, change: null });
});
it('has nothing to say without a forecast', () => {
  expect(heatWords(null, true, false)).toBeNull();
});
