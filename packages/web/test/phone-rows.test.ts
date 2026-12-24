import { describe, expect, it } from 'vitest';
import { filtersLabel, focusFallback, itemText, matchupItems, phoneLine, startItems, PHONE_QUERY, sortChoices, viewOf, type PhoneItem } from '../src/phone-rows.js';

const ring: PhoneItem = { key: 'ring', label: 'Ring', text: 'B' };
const talk: PhoneItem = { key: 'talk', label: 'Talk', text: 'C' };
const look: PhoneItem = { key: 'look', label: 'Look', text: 'A' };
const f = () => 0;

describe('the phone rows (management at 360 px)', () => {
  it('the phone width is the Inbox\'s', () => {
    expect(PHONE_QUERY).toBe('(max-width: 760px)');
  });

  it('an item reads "label value", or a mark alone', () => {
    expect(itemText(ring)).toBe('Ring B');
    expect(itemText({ key: 'feud', label: '', text: 'in a feud' })).toBe('in a feud');
  });

  it('keeps the crowd mark with Drawing Power on a sorted row', () => {
    const star = { key: 'star', label: 'DP', text: '425', crowd: 'cold' as const };
    expect(phoneLine([star], star, [])).toEqual([{ text: 'DP 425', bold: true, crowd: 'cold' }]);
  });

  it('the sorted figure is bold where line 2 carries it', () => {
    expect(phoneLine([ring, talk, look], talk, ['name'])).toEqual([
      { text: 'Ring B', bold: false }, { text: 'Talk C', bold: true }, { text: 'Look A', bold: false },
    ]);
  });

  it('a sorted figure line 2 does not carry is appended, bold', () => {
    const line = phoneLine([ring, talk, look], { key: 'age', label: 'Age', text: '31' }, ['name']);
    expect(line).toHaveLength(4);
    expect(line[3]).toEqual({ text: 'Age 31', bold: true });
  });

  it('a line-1 column sorted on appends and bolds nothing', () => {
    const line = phoneLine([ring, talk, look], { key: 'name', label: 'Wrestler', text: 'Sid Tully' }, ['name']);
    expect(line).toHaveLength(3);
    expect(line.some((b) => b.bold)).toBe(false);
  });

  it('no sort, no bold', () => {
    expect(phoneLine([ring, talk], null, []).some((b) => b.bold)).toBe(false);
  });

  it('an empty item is dropped', () => {
    expect(phoneLine([ring, { key: 'charge', label: 'charge', text: '' }, look], null, [])).toEqual([
      { text: 'Ring B', bold: false }, { text: 'Look A', bold: false },
    ]);
  });

  it('the sort choices are the sortable columns in order, by name, else label, else key', () => {
    expect(sortChoices([{ key: 'name', label: 'Wrestler', sort: f }, { key: 'feud', label: 'Feud' }, { key: 'ring', label: {}, name: 'Ring', sort: f }]))
      .toEqual([{ key: 'name', name: 'Wrestler' }, { key: 'ring', name: 'Ring' }]);
    expect(sortChoices([{ key: 'heat', label: {}, sort: f }])).toEqual([{ key: 'heat', name: 'heat' }]);
  });

  it('the view is Compare only when kept as Compare', () => {
    expect(viewOf({})).toBe('rows');
    expect(viewOf({ view: 'compare' })).toBe('compare');
    expect(viewOf({ view: 'x' })).toBe('rows');
  });
});

describe('the Filters button (Version 227)', () => {
  it('counts only the filters the list has', () => {
    expect(filtersLabel([], ['a', 'b'])).toBe('Filters');
    expect(filtersLabel(['a', 'b'], ['a', 'b'])).toBe('Filters (2 on)');
    expect(filtersLabel(['a', 'gone'], ['a', 'b'])).toBe('Filters (1 on)');
  });
});

describe('Start a feud and the matchup picker on a phone (Version 227)', () => {
  it('a pair to start shows its heat and first match', () => {
    expect(startItems({ heat: '1.00', first: '2.25–3★' }).map(itemText)).toEqual(['Heat 1.00', 'First match 2.25–3★']);
    expect(startItems({ heat: 'warm', first: null }).map(itemText)).toEqual(['Heat warm']);
  });
  it('a matchup shows stars, heat, feud, the payoff mark and its length', () => {
    expect(matchupItems({ stars: '2.25–3', heat: 'warm → hot ▲', feud: '4 wk', canEnd: true, mins: '14' }).map(itemText)).toEqual(['Stars 2.25–3', 'Heat warm → hot ▲', 'Feud 4 wk', 'Can end', '14 min']);
    expect(matchupItems({ stars: null, heat: 'new', feud: null, canEnd: false, mins: '12' }).map(itemText)).toEqual(['Heat new', '12 min']);
  });
});

describe('focusFallback (the final review): a focused control that a width change hides hands focus to its neighbour', () => {
  it('a chip goes behind the Filters button on a phone', () => {
    expect(focusFallback('roster-board-chip-hurt')).toBe('roster-board-filters');
  });
  it('the Filters button and its Clear filters go to the search box and the button on a wide screen', () => {
    expect(focusFallback('roster-board-filters')).toBe('roster-board-search');
    expect(focusFallback('matchups-filters-clear')).toBe('matchups-filters');
  });
  it('anything else has no fallback', () => {
    expect(focusFallback('roster-board-search')).toBeNull();
    expect(focusFallback('desk-title')).toBeNull();
  });
});
