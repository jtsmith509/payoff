/** Talent's views (audit pass 3, release 2): which columns each view shows, the remembered view, the Underpaid jump. */
import { describe, expect, it } from 'vitest';
import { pronouns } from '@payoff/engine';
import { FREE_VIEW_COLUMNS, TALENT_VIEWS, TALENT_VIEW_KEY, VIEW_COLUMNS, SHEET_QUERY, programCopy, rememberedView, rosterTotals, talentPlace, viewForFilters } from '../src/talent-views';

describe('Talent copy', () => {
  it('counts booked wrestlers once across cards, regardless of the view', () => {
    const rows = [{ r: { alignment: 'face' }, slot: 'Loop, Sat' }, { r: { alignment: 'heel' }, slot: null }, { r: { alignment: 'face' }, slot: null }];
    expect(rosterTotals(rows)).toBe('2 faces · 1 heel · 1 booked');
    expect(rosterTotals([])).toBe('0 faces · 0 heels · 0 booked');
  });
  it('cuts only the repeated style line from the microphone profile and keeps the supplied pronouns', () => {
    const p = pronouns('women');
    const lead = `When ${p.he} picks up the microphone in Port Quinlan, the beer line stops moving.`;
    const style = `${p.He} is quick on ${p.his} feet and quicker off the top rope.`;
    expect(programCopy([lead, style])).toBe(lead);
    expect(programCopy([lead, 'Another line.'])).toBe(lead + ' Another line.');
    expect(programCopy(['Another line.', style])).toBe('Another line. ' + style);
  });
});

describe('Talent\'s views', () => {
  it('lists the views in order: Booking, Scouting, Contracts, Performance, All attributes', () => {
    expect(TALENT_VIEWS).toEqual([
      { id: 'booking', label: 'Booking' },
      { id: 'scouting', label: 'Scouting' },
      { id: 'contracts', label: 'Contracts' },
      { id: 'performance', label: 'Performance' },
      { id: 'all', label: 'All attributes' },
    ]);
  });
  it('shows each view\'s columns after the name', () => {
    expect(VIEW_COLUMNS).toEqual({
      booking: ['style', 'star', 'feud', 'slot', 'grade'],
      scouting: ['age', 'ring', 'talk', 'look', 'pot', 'prog'],
      contracts: ['deal', 'points', 'ends', 'pay', 'short'],
      performance: ['record', 'star', 'face', 'heel'],
      all: null,
    });
  });
  it('free agents show only Booking, Scouting, Contracts and All attributes', () => {
    expect(FREE_VIEW_COLUMNS).toEqual({
      booking: ['style', 'star', 'ask', 'points'],
      scouting: ['age', 'ring', 'talk', 'look', 'pot', 'prog'],
      contracts: ['ask', 'points', 'charge'],
      all: null,
    });
  });
  it('keeps the view under one storage key', () => {
    expect(TALENT_VIEW_KEY).toBe('payoff-talent-view');
  });
});

describe('the remembered view', () => {
  it('reads a stored view', () => {
    expect(rememberedView(() => 'scouting')).toBe('scouting');
  });
  it('opens on Booking with nothing stored or a value it doesn\'t know', () => {
    expect(rememberedView(() => null)).toBe('booking');
    expect(rememberedView(() => 'roster')).toBe('booking');
  });
  it('remembered view: garbage and throws', () => {
    expect(rememberedView(() => { throw new Error('storage blocked'); })).toBe('booking');
    expect(rememberedView(() => '{"view":"all"}')).toBe('booking');
    expect(rememberedView(() => 'toString')).toBe('booking');
  });
});

describe('the Underpaid jump', () => {
  it('opens Contracts when Underpaid is filtered, and leaves the view alone otherwise', () => {
    expect(viewForFilters(['short'], 'booking')).toBe('contracts');
    expect(viewForFilters(['face'], 'scouting')).toBe('scouting');
  });
});

describe('Where a picked wrestler opens (Version 227)', () => {
  it('is a sheet on a phone, a drawer below 1000 px or in All attributes, else the panel', () => {
    expect(SHEET_QUERY).toBe('(max-width: 999px)');
    expect(talentPlace({ phone: true, narrow: true, view: 'booking' })).toBe('sheet');
    expect(talentPlace({ phone: true, narrow: true, view: 'all' })).toBe('sheet');
    expect(talentPlace({ phone: false, narrow: true, view: 'booking' })).toBe('drawer');
    expect(talentPlace({ phone: false, narrow: false, view: 'all' })).toBe('drawer');
    expect(talentPlace({ phone: false, narrow: false, view: 'booking' })).toBe('panel');
  });
});
