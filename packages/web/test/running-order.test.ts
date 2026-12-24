/**
 * The running order's rows (audit pass 3), pure: main event on top, where an add point puts a promo, a bout's result in
 * words, and warnings grouped once over the rows they cover.
 */
import { describe, expect, it } from 'vitest';
import type { BookingWarning } from '@payoff/engine';
import { insertPromo, orderRows, type OrderRow, type PromoDraft } from '../src/promos';
import { addIndex, boutResult, displayRows, groupWarnings, promoAnchorMissing, promoMoves, withoutFactor } from '../src/running-order';

const bout = (slot: number, id: string): OrderRow => ({ kind: 'bout', slot, id });
const promo = (id: string): OrderRow => ({ kind: 'promo', id });
const names: Record<string, string> = { a: 'Graves', b: 'Radford' };
const short = (id: string) => names[id] ?? id;

describe('displayRows', () => {
  it('puts the main event first and keeps each row\'s place in the night', () => {
    const rows = [bout(0, 'm1'), promo('p1'), bout(1, 'm2')];
    expect(displayRows(rows)).toEqual([
      { row: bout(1, 'm2'), night: 2 },
      { row: promo('p1'), night: 1 },
      { row: bout(0, 'm1'), night: 0 },
    ]);
  });
  it('shows bouts alone in reverse', () => {
    const rows = [bout(0, 'm1'), bout(1, 'm2'), bout(2, 'm3')];
    expect(displayRows(rows).map((d) => d.row)).toEqual([...rows].reverse());
  });
});

describe('addIndex', () => {
  it('after the main event is the end of the night', () => expect(addIndex('after', 5, 6)).toBe(6));
  it('before the opener is the start of the night', () => expect(addIndex('before', 0, 6)).toBe(0));
  it('the top add point is the end of the night', () => expect(addIndex('top', 0, 7)).toBe(7));
  it('the top add point puts the new promo after the main event', () => {
    const slots = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }];
    const rows = orderRows(slots, []);
    const promos = insertPromo([], addIndex('top', 0, rows.length), rows, 'p-new');
    expect(promos).toEqual([{ id: 'p-new', at: { after: 'm3' } }]);
    expect(orderRows(slots, promos).at(-1)).toEqual(promo('p-new'));
  });
});

describe('boutResult', () => {
  it('a clean win', () => expect(boutResult({ plannedWinner: 'a', finish: 'clean', minutes: 12, wrestlers: ['a', 'b'] }, short)).toBe('Graves · Clean · 12 min'));
  it('a DQ', () => expect(boutResult({ plannedWinner: 'b', finish: 'dq', minutes: 9, wrestlers: ['a', 'b'] }, short)).toBe('Radford · DQ · 9 min'));
  it('a draw names no winner and says the whole word', () => {
    const line = boutResult({ finish: 'draw', minutes: 20, wrestlers: ['a', 'b'] }, short);
    expect(line).toBe('Time-limit draw · 20 min');
    expect(line).toContain('Time-limit draw');
  });
});

describe('groupWarnings', () => {
  const w = (text: string): BookingWarning => ({ index: 0, kind: 'same-side', text });
  it('one text on two rows is one group, rows in display order', () => {
    const byRow = new Map([['main', [w('Two faces')]], ['opener', [w('Two faces')]]]);
    expect(groupWarnings(byRow)).toEqual([{ text: 'Two faces', rows: ['main', 'opener'] }]);
  });
  it('two texts are two groups in order of their first row', () => {
    const byRow = new Map([['main', [w('Short main event')]], ['middle', [w('Two faces')]], ['opener', [w('Two faces')]]]);
    expect(groupWarnings(byRow)).toEqual([
      { text: 'Short main event', rows: ['main'] },
      { text: 'Two faces', rows: ['middle', 'opener'] },
    ]);
  });
  it('says a same-side warning without its figure for Champion (I488)', () => {
    expect(withoutFactor('Two faces: with nobody to boo, the crowd holds back (×0.85). Put a face against a heel to give them a side.'))
      .toBe('Two faces: with nobody to boo, the crowd holds back. Put a face against a heel to give them a side.');
    expect(withoutFactor('A short main event leaves the crowd wanting more.')).toBe('A short main event leaves the crowd wanting more.');
  });
  it('the engine\'s same-side warnings, which name their bout, are said once naming every bout (final review)', () => {
    const tail = 'with nobody to boo, the crowd holds back (×0.85). Put a face against a heel to give them a side.';
    const byRow = new Map([
      ['main', [w(`Two faces in the main event: ${tail}`)]],
      ['semi', [w('Two heels in the semi-main: with nobody to cheer, the crowd holds back (×0.85). Put a face against a heel to give them a side.')]],
      ['third', [w(`Two faces in the third bout: ${tail}`)]],
      ['opener', [w(`Two faces in the opener: ${tail}`)]],
    ]);
    expect(groupWarnings(byRow)).toEqual([
      { text: `Two faces in the main event, the third bout and the opener: ${tail}`, rows: ['main', 'third', 'opener'] },
      { text: 'Two heels in the semi-main: with nobody to cheer, the crowd holds back (×0.85). Put a face against a heel to give them a side.', rows: ['semi'] },
    ]);
  });
});

describe('promoAnchorMissing', () => {
  const rows = [bout(0, 'm1'), promo('p1'), bout(1, 'm2')];
  it('a promo tied to a bout that is gone', () => {
    const p: PromoDraft = { id: 'p1', at: { after: 'gone' } };
    expect(promoAnchorMissing(p, rows)).toBe(true);
    expect(displayRows(rows).some((d) => d.row.kind === 'promo' && d.row.id === 'p1')).toBe(true);
  });
  it('a promo tied to a bout on the card', () => expect(promoAnchorMissing({ id: 'p1', at: { before: 'm2' } }, rows)).toBe(false));
  it('a promo whose pairing left a rebuilt card, until it has a place again', () => {
    expect(promoAnchorMissing({ id: 'p1', left: true }, rows)).toBe(true);
    expect(promoAnchorMissing({ id: 'p1', left: true, at: { after: 'm1' } }, rows)).toBe(false);
    expect(promoAnchorMissing({ id: 'p1' }, rows)).toBe(false);
  });
});

describe('promoMoves', () => {
  it('a placed promo on top of the night has no Up; one at the bottom has no Down', () => {
    const rows = [promo('p0'), bout(0, 'm1'), promo('p1')];
    expect(promoMoves({ id: 'p1', at: { after: 'm1' } }, rows)).toEqual({ up: false, down: true });
    expect(promoMoves({ id: 'p0', at: { before: 'm1' } }, rows)).toEqual({ up: true, down: false });
  });
  it('a promo whose bout left the card can move both ways, as its line says', () => {
    const rows = [bout(0, 'm1'), bout(1, 'm2'), promo('p1')];
    expect(promoMoves({ id: 'p1', at: { after: 'gone' } }, rows)).toEqual({ up: true, down: true });
    expect(promoMoves({ id: 'p1', left: true }, rows)).toEqual({ up: true, down: true });
    expect(promoMoves({ id: 'p1' }, rows)).toEqual({ up: true, down: true });
  });
});
