/** Review 36: exercise the real story and packed promotion keys without using a browser profile. */
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { calendarWeek, ENGINE_VERSION, RULESET_VERSION } from '@payoff/engine';
import { civilYear } from '../src/civil';
import { checkSave, COMPATIBLE_ENGINES, saveText, type Save } from '../src/save';
import { beginSave, finishSave, saveStatus } from '../src/save-status';
import * as slots from '../src/slots';

const identity = {
  engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, rulesetVersion: RULESET_VERSION,
  constantsHash: constantsHash(loadPinnedConstants()), scenarioIds: ['road-to-december', 'promotion-1952'],
};
function open(text: string): Save {
  const game = checkSave(JSON.parse(text), identity);
  if (typeof game === 'string') throw new Error(game);
  return game;
}

function storage() {
  const data = new Map<string, string>();
  return {
    data,
    get length() { return data.size; },
    key: (n: number) => [...data.keys()][n] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: (key: string) => { data.delete(key); },
  };
}

afterEach(() => {
  slots.useStory();
  vi.unstubAllGlobals();
});

describe.each([
  ['story', './fixtures/road-0.63.0.json'],
  ['promotion', '../test-browser/fixtures/promo-w415.json'],
])('%s autosave', (_, path) => {
  const original = readFileSync(new URL(path, import.meta.url), 'utf8');
  const game = open(original), resumed = saveText(game);
  const promo = game.promo;
  const key = promo ? slots.PROMO_PREFIX + promo.id : slots.AUTO_KEY;
  const calendar = calendarWeek(game.world.week + 1);
  const meta = (savedAt: number) => promo && { id: promo.id, name: game.world.promotion!.name, year: civilYear(calendar.year), week: calendar.weekOfYear, savedAt, scenarioId: game.scenario.id };
  const edit = structuredClone(game);
  if (edit.build?.big) {
    const card = edit.build.big;
    card.slots[card.active] = { ...card.slots[card.active], finish: 'dq' };
    card.typed = { slot: card.active, text: '18' };
  } else {
    edit.draft = { key: 'owner', week: game.answersWeek, value: { price: 200, hire: null, release: null, production: 0, promotion: 0 } };
  }
  const current = saveText(edit);
  const time = promo ? 100 : null;
  const loaded = () => saveStatus(key, resumed, { text: original, savedAt: time, resumed });
  const read = () => ({ key: slots.autosaveKey(), text: slots.readAuto() });
  let st: ReturnType<typeof storage>;
  beforeEach(() => {
    st = storage();
    vi.stubGlobal('window', { localStorage: st });
    if (promo) slots.usePromotion(promo.id);
    expect(slots.writeAuto(original, new Set(), meta(100))).toBe(true);
    st.setItem.mockClear();
  });

  it('resuming twice leaves the original and its time alone even when validation normalises the JSON', () => {
    const previous = st.data.get(key);
    const snapshot = slots.readAutoSnapshot();
    if ('error' in snapshot) throw new Error(snapshot.error);
    expect(snapshot.text === original).toBe(true);
    expect(snapshot.savedAt).toBe(time);
    expect(snapshot.key).toBe(key);
    const first = beginSave(loaded(), resumed, read());
    const second = beginSave(first, resumed, read());
    expect(second.state).toBe('unchanged');
    expect(second.confirmed?.savedAt).toBe(time);
    expect(second.confirmed?.text === original).toBe(true);
    expect(st.setItem).not.toHaveBeenCalled();
    expect(st.data.get(key) === previous).toBe(true);
  });

  it('distinguishes a blocked read from a genuinely empty key and keeps the last good position', () => {
    const previous = st.data.get(key);
    vi.stubGlobal('window', { get localStorage() { throw new Error('blocked'); } });
    expect(slots.readAuto()).toBeNull();
    const stopped = beginSave(loaded(), current, slots.readAutoSnapshot());
    expect(stopped).toMatchObject({ state: 'failed', reason: 'blocked' });
    expect(stopped.confirmed?.savedAt).toBe(time);
    expect(stopped.current === current).toBe(true);
    expect(st.data.get(key) === previous).toBe(true);
    const fresh = saveStatus(key, current);
    expect(fresh.state).toBe('unsaved');
    expect(fresh.confirmed).toBeNull();
    expect(beginSave(fresh, current, { key, text: null }).state).toBe('saving');
  });

  it('exports the unfinished change after a full write and dates only the successful retry', () => {
    const previous = st.data.get(key);
    st.setItem.mockImplementationOnce(() => { throw new Error('QuotaExceededError'); });
    const pending = beginSave(loaded(), current, read());
    if (pending.state !== 'saving') throw new Error(pending.state);
    expect(slots.writeAuto(pending.current, new Set(), meta(200))).toBe(false);
    const failed = finishSave(pending, { error: 'full' });
    expect(failed).toMatchObject({ state: 'failed', reason: 'full' });
    expect(failed.confirmed?.savedAt).toBe(time);
    expect(st.data.get(key) === previous).toBe(true);
    expect(failed.current === current).toBe(true);
    const recovered = open(failed.current);
    expect(recovered.build).toEqual(edit.build);
    expect(recovered.draft).toEqual(edit.draft);
    expect(recovered.world.promotion?.cash).toEqual(edit.world.promotion?.cash);
    expect(recovered.run?.id).toBe(game.run?.id);
    expect(recovered.reports).toHaveLength(game.reports.length);
    // Validation may reorder fields such as typed and call. All values must survive.
    expect(isDeepStrictEqual(JSON.parse(saveText(recovered)), JSON.parse(current))).toBe(true);

    const retry = beginSave(failed, current, read());
    if (retry.state !== 'saving') throw new Error(retry.state);
    expect(slots.writeAuto(retry.current, new Set(), meta(300))).toBe(true);
    const saved = finishSave(retry, { savedAt: 300 });
    expect(saved.state).toBe('saved');
    expect(saved.confirmed?.text === read().text).toBe(true);
    if (promo) expect(slots.listPromotions()[0]?.savedAt).toBe(300);
    const same = beginSave(saved, current, read());
    expect(same.state).toBe('unchanged');
    expect(same.confirmed?.savedAt).toBe(300);
    expect(st.setItem).toHaveBeenCalledTimes(2);
  });

  it('keeps a weekly backup failure visible when the main write succeeds and is then skipped', () => {
    const pending = beginSave(loaded(), current, read());
    if (pending.state !== 'saving') throw new Error(pending.state);
    st.setItem.mockImplementationOnce(() => { throw new Error('QuotaExceededError'); });
    expect(slots.backUp(original)).toBeNull();
    expect(slots.writeAuto(pending.current, new Set(), meta(400))).toBe(true);
    const saved = finishSave(pending, { savedAt: 400 }, 'failed');
    expect(saved.state).toBe('saved');
    expect(saved.backupFailed).toBe(true);
    expect(saved.confirmed?.savedAt).toBe(400);
    expect(beginSave(saved, current, read()).backupFailed).toBe(true);
  });

  it('stops on a second tab before skipping unchanged data, retaining this tab’s draft for export', () => {
    const other = saveText({ ...game, difficulty: 'hard' });
    expect(slots.writeAuto(other, new Set(), meta(500))).toBe(true);
    const stopped = beginSave(loaded(), resumed, read());
    expect(stopped).toMatchObject({ state: 'failed', reason: 'other-tab' });
    const event = beginSave(loaded(), current, { error: 'other-tab' });
    const retry = beginSave(event, current, { key, text: original });
    expect(retry).toMatchObject({ state: 'failed', reason: 'other-tab' });
    expect(retry.current === current).toBe(true);
    expect(retry.confirmed?.savedAt).toBe(time);
    expect(slots.readAuto() === other).toBe(true);
    expect(st.setItem).toHaveBeenCalledTimes(1);
    expect(beginSave(loaded(), current, { key, text: null })).toMatchObject({ state: 'failed', reason: 'other-tab' });
  });
});

it('never fills in a missing or unusable timestamp from the clock', () => {
  for (const savedAt of [undefined, null, 0, -1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER]) {
    const status = saveStatus(slots.AUTO_KEY, 'old', { text: 'old', savedAt });
    expect(status.confirmed?.savedAt).toBeNull();
  }
});

it('does not mix story and promotion confirmations, or advance a known story time on a blocked write', () => {
  const key = slots.AUTO_KEY;
  const original = saveStatus(key, 'first', { text: 'first', savedAt: 100 });
  const other = beginSave(original, 'next', { key: slots.PROMO_PREFIX + 'p-1', text: 'first' });
  expect(other.state).toBe('failed');
  const pending = beginSave(original, 'next', { key, text: 'first' });
  if (pending.state !== 'saving') throw new Error(pending.state);
  const failed = finishSave(pending, { error: 'blocked' });
  expect(failed).toMatchObject({ state: 'failed', reason: 'blocked', current: 'next', confirmed: { text: 'first', savedAt: 100 } });
});

it('keeps an empty key distinct from a refused read and an undated promotion', () => {
  const st = storage();
  vi.stubGlobal('window', { localStorage: st });
  expect(slots.readAutoSnapshot()).toEqual({ key: slots.AUTO_KEY, text: null, savedAt: null });
  slots.usePromotion('p-1');
  const key = slots.autosaveKey();
  st.setItem(key, '{"world":{}}');
  expect(slots.readAutoSnapshot()).toEqual({ key, text: '{"world":{}}', savedAt: null });
  st.getItem = () => { throw new DOMException('blocked', 'SecurityError'); };
  expect(slots.readAutoSnapshot()).toEqual({ error: 'blocked' });
});

it('returns a confirmed backup even if older copies cannot be listed, then resumes rotation on the next backup', () => {
  const st = storage();
  vi.stubGlobal('window', { localStorage: st });
  for (let i = 0; i < slots.BACKUPS; i++) expect(slots.backUp('old-' + i)).toBeTruthy();
  const list = st.key;
  st.key = () => { throw new DOMException('blocked', 'SecurityError'); };
  const id = slots.backUp('before the retry');
  expect(id).toBeTruthy();
  expect(slots.readSlot(id!)).toBe('before the retry');
  expect(st.data.size).toBe(slots.BACKUPS + 1);
  st.key = list;
  const next = slots.backUp('next week');
  expect(slots.readSlot(next!)).toBe('next week');
  expect(slots.listSlots()).toHaveLength(slots.BACKUPS);
});

it('still reports a denied backup write as a failure and leaves the existing copies alone', () => {
  const st = storage();
  vi.stubGlobal('window', { localStorage: st });
  const old = slots.backUp('already saved');
  st.setItem.mockImplementationOnce(() => { throw new DOMException('blocked', 'SecurityError'); });
  expect(slots.backUp('refused')).toBeNull();
  expect(slots.readSlot(old!)).toBe('already saved');
  expect(st.data.size).toBe(1);
});

it('keeps the finished story, all backups and every other slot if either Classic write fails', () => {
  const meta = { id: 'slot-classic', name: 'Classic try 1', kind: 'slot' as const, savedAt: 2 };
  for (const fail of [slots.AUTO_KEY, 'payoff-save-slot-classic', null]) {
    const st = storage();
    vi.stubGlobal('window', { localStorage: st });
    st.setItem(slots.AUTO_KEY, 'first');
    expect(slots.backUp('keep this too')).toBeTruthy();
    expect(slots.writeSlot({ ...meta, id: 'slot-else' }, 'elsewhere')).toBe(true);
    const before = new Map(st.data);
    st.setItem.mockImplementation((key, value) => {
      if (key === fail) throw new DOMException('full', 'QuotaExceededError');
      st.data.set(key, value);
    });
    expect(slots.storeClassicTry(meta, 'stale', 'another')).toBe(false);
    expect(st.data).toEqual(before);
    expect(slots.storeClassicTry(meta, 'first', 'next')).toBe(!fail);
    if (fail) expect(st.data).toEqual(before);
    else {
      expect(slots.readSlot(meta.id)).toBe('first');
      expect(slots.readAuto()).toBe('next');
      expect(slots.storeClassicTry(meta, 'next', 'third')).toBe(false);
      expect(slots.readSlot(meta.id)).toBe('first');
    }
  }
});
