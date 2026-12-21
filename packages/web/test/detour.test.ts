/** The detour's pure decisions (Promotion Mode §5.4). */
import { describe, expect, it } from 'vitest';
import { detourConfirm, detourStep } from '../src/detour';

describe('detourStep', () => {
  it('no room: stay at the desk', () => {
    expect(detourStep({ room: false, storyAuto: null })).toEqual({ kind: 'no-room' });
    expect(detourStep({ room: false, storyAuto: { scenarioId: 'road-to-december', finished: false, name: 'Road to December', week: 9 } })).toEqual({ kind: 'no-room' });
  });
  it('an unfinished storyline is offered, with its name and week', () => {
    expect(detourStep({ room: true, storyAuto: { scenarioId: 'road-to-december', finished: false, name: 'Road to December', week: 9 } }))
      .toEqual({ kind: 'story-in-progress', name: 'Road to December', week: 9 });
  });
  it('a finished storyline, or none, goes', () => {
    expect(detourStep({ room: true, storyAuto: { scenarioId: 'first-champion', finished: true, name: 'The First Champion', week: 12 } })).toEqual({ kind: 'go' });
    expect(detourStep({ room: true, storyAuto: null })).toEqual({ kind: 'go' });
  });
});

describe('detourConfirm', () => {
  it('says which save gets the reward and which week the player returns to', () => {
    expect(detourConfirm(2)).toBe('Your promotion is saved at Week 2. A win earns championships for your next promotion; this one stays as it is.');
    expect(detourConfirm(41)).toContain('Week 41.');
  });
});
