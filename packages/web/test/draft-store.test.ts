import { describe, expect, it } from 'vitest';
import { draftChange } from '../src/draft-store';

describe('Roster draft storage', () => {
  const original = '{"v":1,"picks":["C0028"]}';
  const newer = '{"v":1,"picks":["C0004","C0028"]}';

  it('allows a first save, a retry against the last good copy and an intentional discard', () => {
    expect(draftChange(null, null, original)).toBe('write');
    expect(draftChange(original, original, newer)).toBe('write');
    expect(draftChange(original, original, null)).toBe('remove');
    expect(draftChange(original, original, original)).toBe('same');
  });

  it('stops edits and removals even if the other tab changed only the sort', () => {
    for (const current of [newer, '{"v":1,"picks":["C0028"],"sort":"name"}']) {
      expect(draftChange(original, current, '{"picks":[]}')).toBe('conflict');
      expect(draftChange(original, current, null)).toBe('conflict');
    }
  });

  it('cannot recreate a discarded draft or replace one created while the pool was opening', () => {
    expect(draftChange(original, null, newer)).toBe('conflict');
    expect(draftChange(null, newer, original)).toBe('conflict');
  });

  it('never mistakes an unreadable store for an empty one', () => {
    expect(draftChange(null, undefined, original)).toBe('unavailable');
    expect(draftChange(original, undefined, null)).toBe('unavailable');
  });
});
