import { describe, expect, it } from 'vitest';
import { sortShown, TALENT_SORT_DEFAULTS, viewSort } from '../src/list-sort';

describe('a sort for each view (Version 226: Contracts\' Pay/wk order followed into Scouting, unseen)', () => {
  it('viewSort keeps each view\'s own', () => {
    expect(viewSort({ contracts: { sort: 'pay', dir: -1 } }, 'scouting', ['pot', 'sp'], { sort: 'pot', dir: -1 })).toEqual({ sort: 'pot', dir: -1 });
    expect(viewSort({ contracts: { sort: 'pay', dir: -1 } }, 'contracts', ['pay'], { sort: 'deal', dir: 1 })).toEqual({ sort: 'pay', dir: -1 });
  });
  it('a key the view can\'t show falls back', () => {
    expect(viewSort({ scouting: { sort: 'pay', dir: 1 } }, 'scouting', ['pot'], { sort: 'pot', dir: -1 })).toEqual({ sort: 'pot', dir: -1 });
  });
  it('legacy state: a Version 225 list kept no view sorts', () => {
    expect(viewSort(undefined, 'booking', ['star'], TALENT_SORT_DEFAULTS.booking)).toEqual(TALENT_SORT_DEFAULTS.booking);
  });
  it('the defaults: Drawing Power for Booking, Performance and All; Potential for Scouting', () => {
    expect(TALENT_SORT_DEFAULTS.booking).toEqual({ sort: 'star', dir: -1 });
    expect(TALENT_SORT_DEFAULTS.performance).toEqual({ sort: 'star', dir: -1 });
    expect(TALENT_SORT_DEFAULTS.all).toEqual({ sort: 'star', dir: -1 });
    expect(TALENT_SORT_DEFAULTS.scouting).toEqual({ sort: 'pot', dir: -1 });
  });
  const rows = [{ n: 'A', v: null as number | null }, { n: 'B', v: 3 }, { n: 'C', v: 1 }];
  const by = (x: { v: number | null }, y: { v: number | null }) => (x.v ?? 0) - (y.v ?? 0);
  it('missing last both ways', () => {
    expect(sortShown([...rows], by, 1, (r) => r.v === null, (r) => r.n).map((r) => r.n)).toEqual(['C', 'B', 'A']);
    expect(sortShown([...rows], by, -1, (r) => r.v === null, (r) => r.n).map((r) => r.n)).toEqual(['B', 'C', 'A']);
  });
  it('ties by name then id, in either direction', () => {
    const t = [{ n: 'Zed', v: 2 }, { n: 'Abe', v: 2 }];
    expect(sortShown([...t], by, 1, () => false, (r) => r.n).map((r) => r.n)).toEqual(['Abe', 'Zed']);
    expect(sortShown([...t], by, -1, () => false, (r) => r.n).map((r) => r.n)).toEqual(['Abe', 'Zed']);
  });
});
