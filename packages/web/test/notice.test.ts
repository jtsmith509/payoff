/**
 * The start notice (Ringside A03): a success belongs to the screen and week it happened on; a warning follows the player
 * until it is dismissed or the week runs.
 */
import { describe, expect, it } from 'vitest';
import { addWarning, noticeShown, type Notice } from '../src/notice';

describe('the start notice (Ringside A03)', () => {
  it('a success shows on its own screen and week only', () => {
    const n: Notice = { text: 'Saved as “A”.', kind: 'success', place: 'play:home', week: 41 };
    expect(noticeShown(n, 'play:home', 41)).toBe(n);
    expect(noticeShown(n, 'play:card', 41)).toBeNull();
    expect(noticeShown(n, 'play:home', 42)).toBeNull();
  });

  it('a warning follows the player across screens until the week runs', () => {
    const n: Notice = { text: 'No room.', kind: 'warning', place: 'play:home', week: 41 };
    expect(noticeShown(n, 'play:card', 41)).toBe(n);
    expect(noticeShown(n, 'settings:home', 41)).toBe(n);
    expect(noticeShown(n, 'play:home', 42)).toBeNull();
  });

  it('addWarning appends to a warning and replaces a success', () => {
    const a = addWarning(null, 'A.', 'load:home', 3);
    expect(a).toEqual({ text: 'A.', kind: 'warning', place: 'load:home', week: 3 });
    expect(addWarning(a, 'B.', 'load:home', 3).text).toBe('A. B.');
    expect(addWarning({ text: 'Saved.', kind: 'success', place: 'play:home', week: 3 }, 'C.', 'play:home', 3).text).toBe('C.');
  });

  it('nothing to show', () => {
    expect(noticeShown(null, 'x', 1)).toBeNull();
  });
});
