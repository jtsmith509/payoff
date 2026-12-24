/**
 * Load Game's list (D229, BACKLOG 94): saves grouped by game, the current game first, and when each was last played.
 */
import { describe, expect, it } from 'vitest';
import { deletePlan, gameKey, groupSaves, playedWhen, rowWords, type LoadEntry } from '../src/load-list';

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

describe('what a row says (I503)', () => {
  const at = { promotion: 'Port Quinlan Wrestling', scenario: 'Promotion Mode', when: 'Week 2, 1952', stage: 'Booking the card' };
  it('names a promotion once, then its week, where it was left and when it began', () => {
    expect(rowWords({ ...at, kind: 'promo', name: 'Port Quinlan Wrestling', begun: 'Dec 3, 2026' })).toEqual({ name: 'Port Quinlan Wrestling', line: 'Week 2, 1952 · Booking the card · begun Dec 3, 2026' });
  });
  it('says which kind of promotion only when it isn\'t the usual one', () => {
    expect(rowWords({ ...at, kind: 'promo', name: 'Port Quinlan Wrestling', scenario: 'Sandbox', mode: 'Sandbox' }).line).toBe('Sandbox · Week 2, 1952 · Booking the card');
  });
  it('leaves the game out where the heading above names it', () => {
    expect(rowWords({ ...at, kind: 'slot', name: 'Before the first week', headed: true })).toEqual({ name: 'Before the first week', line: 'Week 2, 1952 · Booking the card' });
    expect(rowWords({ ...at, kind: 'backup', name: 'Backup', headed: true }).line).toBe('Week 2, 1952 · Booking the card');
  });
  it('names the game where nothing above does', () => {
    expect(rowWords({ ...at, kind: 'slot', name: 'An old one' }).line).toBe('Port Quinlan Wrestling · Promotion Mode · Week 2, 1952 · Booking the card');
  });
  it('gives the autosave its game\'s name', () => {
    expect(rowWords({ ...at, scenario: 'Road to December', kind: 'auto', name: 'Autosave' })).toEqual({ name: 'Port Quinlan Wrestling', line: 'Road to December · Week 2, 1952 · Booking the card' });
  });
  it('doesn\'t repeat a week the save\'s own name gives', () => {
    expect(rowWords({ ...at, kind: 'slot', name: 'PQW · Veteran · Week 2, 1952', headed: true }).line).toBe('Booking the card');
    expect(rowWords({ ...at, stage: null, kind: 'slot', name: 'PQW · Veteran · Week 2, 1952', headed: true }).line).toBe('');
  });
  it('says so when the week can\'t be told', () => {
    expect(rowWords({ ...at, when: null, stage: null, kind: 'slot', name: 'Old one', headed: true }).line).toBe('Week unknown');
  });
});

describe('what Delete takes (I503)', () => {
  const rows = [
    { id: 'promo-a', kind: 'promo' as const }, { id: 'promo-b', kind: 'promo' as const }, { id: 'auto', kind: 'auto' as const },
    { id: 'slot-1', kind: 'slot' as const, promo: 'a' }, { id: 'backup-1', kind: 'backup' as const, promo: 'a' }, { id: 'backup-2', kind: 'backup' as const, promo: 'b' }, { id: 'backup-3', kind: 'backup' as const },
  ];
  it('takes what\'s ticked, but never the autosave or the game being played', () => {
    expect(deletePlan(rows, new Set(['promo-a', 'promo-b', 'auto', 'slot-1']), 'promo-b')).toEqual({ go: ['promo-a', 'slot-1'], stay: ['promo-b', 'auto'], backups: 1 });
  });
  it('counts the backups that go with a promotion, unless they\'re ticked themselves', () => {
    expect(deletePlan(rows, new Set(['promo-a', 'backup-1']), null)).toEqual({ go: ['promo-a', 'backup-1'], stay: [], backups: 0 });
    expect(deletePlan(rows, new Set(['slot-1', 'backup-3']), null).backups).toBe(0);
  });
});
