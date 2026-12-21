import { describe, expect, it } from 'vitest';
import { satGoalPick, satGoalsLine } from '../src/saturdays';

// The playtest's High (BACKLOG 95): the call's goal line kept the money goal while the owner played for Millbrook.
// Outside Easy there's no pinned route, so the line names every ending still open instead of guessing one.
const open = { money: true, star: true, town: true };
describe('the Three Saturdays goal line', () => {
  it('follows the pinned route while it is open, at any level', () => {
    expect(satGoalPick({ easy: false, chosen: 'town', recommended: 'star', open })).toEqual({ one: 'town' });
    expect(satGoalPick({ easy: true, chosen: 'town', recommended: 'star', open })).toEqual({ one: 'town' });
  });
  it('names every open ending on Normal and Hard when nothing is pinned', () => {
    expect(satGoalPick({ easy: false, chosen: null, recommended: 'star', open })).toEqual({ all: ['money', 'star', 'town'] });
    expect(satGoalPick({ easy: false, chosen: null, recommended: null, open: null })).toEqual({ all: ['money', 'star', 'town'] });
    expect(satGoalPick({ easy: false, chosen: null, recommended: 'star', open: { money: false, star: true, town: true } })).toEqual({ all: ['star', 'town'] });
  });
  it('names the one ending left when only one is open', () => {
    expect(satGoalPick({ easy: false, chosen: 'money', recommended: 'star', open: { money: false, star: false, town: true } })).toEqual({ one: 'town' });
  });
  it("keeps Easy's recommended route, then the first open one", () => {
    expect(satGoalPick({ easy: true, chosen: null, recommended: 'star', open })).toEqual({ one: 'star' });
    expect(satGoalPick({ easy: true, chosen: null, recommended: 'star', open: { money: true, star: false, town: true } })).toEqual({ one: 'money' });
  });
  it('says the open endings in one line', () => {
    expect(satGoalsLine(['The money', 'A local star', 'Millbrook'])).toBe('Any one wins: The money · A local star · Millbrook');
  });
});
