/**
 * Load Game's list (D229, BACKLOG 94): saves grouped by game, the current game first, and when each was last played.
 */
import { describe, expect, it } from 'vitest';
import { gameKey, groupSaves, playedWhen, type LoadEntry } from '../src/load-list';

const e = (id: string, kind: LoadEntry['kind'], savedAt: number | null, game: string | null, gameName = 'Road to December · PQW'): LoadEntry => ({ id, kind, savedAt, game, gameName });

describe('gameKey', () => {
  it('is the run record\'s ID', () => {
    expect(gameKey({ run: { id: 'run-abc' } })).toBe('run-abc');
  });
  it('is null for a save without a run record, or not a save at all', () => {
    expect(gameKey({ world: {} })).toBeNull();
    expect(gameKey(null)).toBeNull();
    expect(gameKey({ run: { id: 7 } })).toBeNull();
  });
});

describe('groupSaves', () => {
  it('puts the autosave first, then this game\'s other saves newest first, then each other game', () => {
    const groups = groupSaves([
      e('auto', 'auto', null, 'A'),
      e('slot-1', 'slot', 100, 'B', 'The First Champion · PQW'),
      e('backup-1', 'backup', 300, 'A'),
      e('slot-2', 'slot', 200, 'A'),
      e('slot-3', 'slot', 400, 'C', 'Channel 6 · PQW'),
    ]);
    expect(groups.map((g) => [g.kind, g.title, g.ids])).toEqual([
      ['current', 'Current game', ['auto']],
      ['earlier', 'Earlier saves of this game', ['backup-1', 'slot-2']],
      ['other', 'Channel 6 · PQW', ['slot-3']],
      ['other', 'The First Champion · PQW', ['slot-1']],
    ]);
  });
  it('leaves out an empty group', () => {
    expect(groupSaves([e('auto', 'auto', null, 'A')]).map((g) => g.kind)).toEqual(['current']);
  });
  it('without an autosave, lists each game by its newest save', () => {
    const groups = groupSaves([e('slot-1', 'slot', 100, 'B', 'B game'), e('slot-2', 'slot', 500, 'A', 'A game'), e('slot-3', 'slot', 50, 'B', 'B game')]);
    expect(groups.map((g) => [g.kind, g.title, g.ids])).toEqual([['other', 'A game', ['slot-2']], ['other', 'B game', ['slot-1', 'slot-3']]]);
  });
  it('gathers saves it can\'t tell the game of last, under Other saves', () => {
    const groups = groupSaves([e('auto', 'auto', null, null), e('slot-1', 'slot', 100, null), e('slot-2', 'slot', 200, 'B', 'B game')]);
    expect(groups.map((g) => [g.kind, g.title, g.ids])).toEqual([['current', 'Current game', ['auto']], ['other', 'B game', ['slot-2']], ['other', 'Other saves', ['slot-1']]]);
  });
});

describe('playedWhen', () => {
  const now = new Date(2026, 11, 15, 18, 30).getTime();
  it('says Current for the autosave', () => {
    expect(playedWhen(null, now)).toBe('Current');
  });
  it('gives the time today, Yesterday, a weekday this week, else the date', () => {
    expect(playedWhen(new Date(2026, 11, 15, 15, 5).getTime(), now)).toBe('Today, 3:05 PM');
    expect(playedWhen(new Date(2026, 11, 14, 23, 59).getTime(), now)).toBe('Yesterday');
    expect(playedWhen(new Date(2026, 11, 11, 9, 0).getTime(), now)).toBe('Friday');
    expect(playedWhen(new Date(2026, 11, 3, 9, 0).getTime(), now)).toBe('Dec 3');
    expect(playedWhen(new Date(2025, 11, 3, 9, 0).getTime(), now)).toBe('Dec 3, 2025');
  });
  it('says Unknown for a slot from before saves were dated', () => {
    expect(playedWhen(0, now)).toBe('Unknown');
  });
});
