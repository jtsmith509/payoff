import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION } from '@payoff/engine';
import { checkSave, COMPATIBLE_ENGINES, saveText, type Save } from '../src/save';
import { FIRST } from '../src/scenarios';
import { canEarn, claimPending } from '../src/wins';
import { recoveryWeek, separateCareer } from '../src/recovery';
import * as slots from '../src/slots';

const identity = {
  engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, rulesetVersion: RULESET_VERSION,
  constantsHash: constantsHash(loadPinnedConstants()), scenarioIds: ['road-to-december', 'promotion-1952'],
};
function valid(text: string): Save {
  const g = checkSave(JSON.parse(text), identity);
  if (typeof g === 'string' || g.dropped) throw new Error('expected a clean copy');
  return g;
}
const runId = 'c'.repeat(32), copy = 'copy-' + runId;
const meta = { id: copy, name: 'Local', savedAt: 200, year: 1952, week: 40, scenarioId: 'road-to-december' };

function store() {
  const data = new Map<string, string>();
  const st = {
    data, get length() { return data.size; }, key: (n: number) => [...data.keys()][n] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: vi.fn((k: string, v: string) => { data.set(k, v); }),
    removeItem: vi.fn((k: string) => { data.delete(k); }),
  };
  vi.stubGlobal('window', { localStorage: st });
  return st;
}
afterEach(() => { slots.useStory(); vi.unstubAllGlobals(); });

describe.each([
  ['story', './fixtures/road-0.63.0.json'],
  ['promotion', '../test-browser/fixtures/promo-w415.json'],
])('earlier %s week', (_, path) => {
  const source = valid(readFileSync(new URL(path, import.meta.url), 'utf8'));
  source.introductions = { [source.world.promotion!.roster[0]!]: { week: source.world.week, power: 5 } };
  source.stamp = { release: 'pm1', at: 100 };
  source.award = 'pending';
  const text = saveText(source);
  const active = { ...source, world: { ...source.world, week: source.world.week + 1 } };

  it('gives the earlier week its own run and autosave, retaining the roster, booking, reports and introductions', () => {
    const preview = recoveryWeek(active, text, identity);
    expect(preview).toBeTruthy();
    const fork = separateCareer(preview!, runId, 200);
    const restored = valid(saveText(fork));
    expect(restored.run).toEqual({ ...source.run, id: runId });
    expect(restored.promo).toEqual(source.promo ? { ...source.promo, id: copy, begun: 200 } : undefined);
    expect([restored.stamp, restored.award, claimPending(restored, false)]).toEqual([undefined, undefined, null]);
    const eligible = { ...source, scenario: { id: FIRST.id } };
    expect(canEarn(eligible, false)).toBe(true);
    expect(canEarn({ ...restored, scenario: eligible.scenario }, false)).toBe(false);
    for (const k of ['world', 'introductions', 'build', 'heldCards', 'draft', 'answers', 'log', 'reports'] as const) {
      expect(JSON.stringify(restored[k]) === JSON.stringify(source[k]), k).toBe(true);
    }
    expect(saveText(source) === text).toBe(true);
    const st = store();
    if (source.promo) slots.usePromotion(source.promo.id);
    const current = saveText(active), key = slots.autosaveKey();
    expect(slots.writeAuto(current)).toBe(true);
    slots.setLast(key);
    const backup = slots.backUp(text)!;
    const before = new Map(st.data);
    const result = slots.createRecovery({ ...meta, scenarioId: source.scenario.id }, saveText(fork), { key, current, backup, text });
    expect(result).toBe('created');
    expect(slots.autosaveKey()).toBe(key);
    for (const [k, v] of before) expect(st.data.get(k) === v).toBe(true);
    expect(st.data.size).toBe(before.size + 1);
    expect(slots.readPromotion(copy) === saveText(fork)).toBe(true);
    expect(slots.loadKeyFor(restored, { from: copy, newId: () => 'unused' })).toBe(slots.PROMO_PREFIX + copy);
    expect(st.removeItem).not.toHaveBeenCalled();
  });

  it('declines another run, a newer or damaged copy, a rebuild, and the same week', () => {
    expect(recoveryWeek(active, '{', identity)).toBeNull();
    expect(recoveryWeek(active, saveText({ ...source, engine: '999.1.0' }), identity)).toBeNull();
    expect(recoveryWeek(source, text, identity)).toBeNull();
    expect(recoveryWeek(active, saveText({ ...source, run: { ...source.run!, id: 'd'.repeat(32) } }), identity)).toBeNull();
    expect(recoveryWeek(active, saveText({ ...source, engine: '0.0.1' }), identity)).toBeNull();
  });
});

it.each(['quota', 'blocked', 'changed', 'stale', 'occupied', 'read'] as const)('leaves every local copy intact on %s', (fault) => {
  const st = store(), key = slots.autosaveKey(), current = 'current', text = 'earlier';
  slots.writeAuto(current);
  const backup = slots.backUp(text)!;
  slots.setLast(key);
  if (fault === 'changed') slots.deleteSlot(backup);
  if (fault === 'stale') slots.writeAuto('another tab');
  if (fault === 'occupied') st.data.set(slots.PROMO_PREFIX + copy, 'other career');
  if (fault === 'read') st.getItem = () => { throw new DOMException('blocked', 'SecurityError'); };
  if (fault === 'blocked' || fault === 'quota') st.setItem.mockImplementation(() => {
    throw new DOMException('denied', fault === 'quota' ? 'QuotaExceededError' : 'SecurityError');
  });
  st.setItem.mockClear();
  st.removeItem.mockClear();
  const before = new Map(st.data);
  const result = slots.createRecovery(meta, '{}', { key, current, backup, text });
  expect(result).toBe(fault === 'quota' ? 'full' : fault === 'stale' ? 'stale' : fault === 'changed' ? 'changed' : 'blocked');
  expect(st.data).toEqual(before);
  expect(st.setItem).toHaveBeenCalledTimes(fault === 'quota' || fault === 'blocked' ? 1 : 0);
  expect(st.removeItem).not.toHaveBeenCalled();
});

it('keeps the origin and both kinds of story slots attached to the copy after play and a fresh start', () => {
  const st = store(), text = '{"run":{"id":"' + runId + '"}}', key = slots.PROMO_PREFIX + copy;
  const recovery = { year: 1952, week: 40, at: 100 };
  expect(slots.writeAuto('original')).toBe(true);
  const backup = slots.backUp('earlier')!;
  expect(slots.createRecovery({ ...meta, recovery }, text,
    { key: slots.AUTO_KEY, current: 'original', backup, text: 'earlier' })).toBe('created');
  slots.useKey(key);
  const first = slots.backUp(text)!;
  const named = slots.newSlotId('slot');
  expect(slots.writeSlot({ id: named, kind: 'slot', name: 'December', savedAt: 200, game: runId, promo: copy }, text)).toBe(true);
  expect(slots.writeAuto('later', new Set(), { ...meta, savedAt: 300, week: 41 })).toBe(true);
  slots.useStory();
  expect(slots.listPromotions()[0]).toMatchObject({ id: copy, recovery, year: 1952, week: 41, savedAt: 300 });
  const story = { scenario: { id: 'road-to-december' }, world: {}, run: { id: runId } };
  for (const slot of [first, named]) {
    const from = slots.listSlots().find(m => m.id === slot)?.promo;
    expect(slots.loadKeyFor(story, { from, current: { key: slots.AUTO_KEY, game: null }, newId: () => 'unused' })).toBe(key);
    expect(slots.loadKeyFor({ ...story, run: { id: 'e'.repeat(32) } }, { from, newId: () => 'unused' })).toBe(slots.AUTO_KEY);
  }
  expect(st.data.get(slots.AUTO_KEY)).toBe('original');
});

it('ignores malformed recovery details in the local description without losing the playable body', () => {
  const st = store();
  const key = slots.PROMO_PREFIX + copy;
  for (const recovery of ['bogus', { week: 80, year: 1952, at: 100 }, { week: 1, year: -1, at: 100 }, { week: 1, year: 1952, at: 1e30 }]) {
    st.data.set(key, JSON.stringify({ ...meta, recovery }) + '\n{}');
    expect(slots.listPromotions()[0]?.recovery).toBeUndefined();
    expect(slots.readPromotion(copy)).toBe('{}');
  }
});
