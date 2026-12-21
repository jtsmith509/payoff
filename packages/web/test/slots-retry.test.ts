/** Review 36: a refused autosave must return control even when storage is readable but cannot be changed. */
import { afterEach, expect, it, vi } from 'vitest';
import { AUTO_KEY, PROMO_PREFIX, usePromotion, useStory, writeAuto } from '../src/slots';

const quota = new DOMException('full', 'QuotaExceededError');
const blocked = new DOMException('blocked', 'SecurityError');
const held = 'backup-held';
const old = 'payoff-save-backup-old', recent = 'payoff-save-backup-recent';
const slot = (id: string, savedAt: number, kind = 'backup') =>
  JSON.stringify({ id, kind, name: id, savedAt }) + '\n{"week":1}';
const save = () => writeAuto('{"week":3}', new Set([held]));

function storage(...failures: Error[]) {
  const data = new Map([
    [AUTO_KEY, '{"week":2}'],
    [PROMO_PREFIX + 'p-a', 'another career'],
    ['payoff-wins', 'wins'],
    ['payoff-save-slot-one', slot('slot-one', 1, 'slot')],
    ['payoff-save-' + held, slot(held, 2)],
    [recent, slot('backup-recent', 4)],
    [old, slot('backup-old', 3)],
  ]);
  const before = new Map(data);
  let scans = 0;
  const st = {
    // Interrupt the old unbounded loop outside its mutation handlers.
    get length() { if (++scans > 40) throw new Error('retry limit exceeded'); return data.size; },
    key: vi.fn((i: number) => [...data.keys()][i] ?? null),
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    removeItem: vi.fn((key: string) => { data.delete(key); }),
    setItem: vi.fn((key: string, value: string) => {
      const error = failures.shift();
      if (error) throw error;
      data.set(key, value);
    }),
  };
  vi.stubGlobal('window', { localStorage: st });
  return { st, before, data };
}

afterEach(() => { useStory(); vi.unstubAllGlobals(); });

it('stops at the first permission refusal even if both writes and removals are blocked', () => {
  const { st, before, data } = storage();
  st.setItem.mockImplementation(() => { throw blocked; });
  st.removeItem.mockImplementation(() => { throw blocked; });
  expect(save()).toBe(false);
  expect(st.setItem).toHaveBeenCalledTimes(1);
  expect(st.key).not.toHaveBeenCalled();
  expect(st.removeItem).not.toHaveBeenCalled();
  expect(data).toEqual(before);
});

it('keeps every backup on an unrecognised error even when its message resembles a quota error', () => {
  const { st, before, data } = storage(new Error('QuotaExceededError'));
  expect(save()).toBe(false);
  expect(st.removeItem).not.toHaveBeenCalled();
  expect(data).toEqual(before);
});

it('retries a full store after removing only the oldest eligible backup', () => {
  const { st, before, data } = storage(quota);
  expect(save()).toBe(true);
  expect(st.setItem).toHaveBeenCalledTimes(2);
  expect(st.removeItem.mock.calls).toEqual([[old]]);
  before.delete(old);
  before.set(AUTO_KEY, '{"week":3}');
  expect(data).toEqual(before);
});

it('bounds repeated quota retries by the original candidates even when another backup arrives', () => {
  const { st, before, data } = storage(quota, quota, quota);
  const late = 'payoff-save-backup-late';
  st.removeItem.mockImplementationOnce((key) => {
    data.delete(key);
    data.set(late, slot('backup-late', 5));
  });
  expect(save()).toBe(false);
  expect(st.setItem).toHaveBeenCalledTimes(3);
  expect(st.removeItem.mock.calls).toEqual([[old], [recent]]);
  before.delete(old);
  before.delete(recent);
  before.set(late, slot('backup-late', 5));
  expect(data).toEqual(before);
});

it('stops as soon as a retry fails for a different reason', () => {
  const { st, before, data } = storage(quota, blocked);
  expect(save()).toBe(false);
  expect(st.removeItem.mock.calls).toEqual([[old]]);
  before.delete(old);
  expect(data).toEqual(before);
});

it.each(['length', 'key', 'read', 'remove', 'no-op'])('keeps the save and all copies when storage refuses %s', (step) => {
  const { st, before, data } = storage(quota);
  const refuse = () => { throw blocked; };
  if (step === 'length') Object.defineProperty(st, 'length', { get: refuse });
  if (step === 'key') st.key.mockImplementation(refuse);
  if (step === 'read') st.getItem.mockImplementation((k) => k === old ? refuse() : data.get(k) ?? null);
  if (step === 'remove') st.removeItem.mockImplementation(refuse);
  if (step === 'no-op') st.removeItem.mockImplementation(() => {});
  expect(save()).toBe(false);
  expect(st.setItem).toHaveBeenCalledTimes(1);
  expect(data).toEqual(before);
});

it('stops if the browser will not verify a removal', () => {
  const { st, before, data } = storage(quota);
  st.removeItem.mockImplementationOnce((key) => {
    data.delete(key);
    st.getItem.mockImplementation(() => { throw blocked; });
  });
  expect(save()).toBe(false);
  expect(st.setItem).toHaveBeenCalledTimes(1);
  before.delete(old);
  expect(data).toEqual(before);
});

it('never overwrites a destination it cannot read', () => {
  const { st, before, data } = storage();
  st.getItem.mockImplementation(() => { throw blocked; });
  expect(save()).toBe(false);
  expect(st.setItem).not.toHaveBeenCalled();
  expect(data).toEqual(before);
});

it('stops if another tab replaces the destination during a removal', () => {
  const { st, before, data } = storage(quota);
  st.removeItem.mockImplementationOnce((key) => {
    data.delete(key);
    data.set(AUTO_KEY, '{"week":4}');
  });
  expect(save()).toBe(false);
  expect(st.setItem).toHaveBeenCalledTimes(1);
  before.delete(old);
  before.set(AUTO_KEY, '{"week":4}');
  expect(data).toEqual(before);
});

it('never removes a copy replaced after the initial list was read', () => {
  const { st, before, data } = storage(quota, quota);
  const replacement = slot('backup-recent', 5, 'slot');
  st.removeItem.mockImplementationOnce((key) => {
    data.delete(key);
    data.set(recent, replacement);
  });
  expect(save()).toBe(false);
  expect(st.removeItem.mock.calls).toEqual([[old]]);
  before.delete(old);
  before.set(recent, replacement);
  expect(data).toEqual(before);
});

it('does not treat an unrecognised save with a backup-like key as a confirmed rolling backup', () => {
  const { st, data } = storage(quota);
  data.delete(recent);
  data.set(old, 'unreadable');
  expect(save()).toBe(false);
  expect(st.removeItem).not.toHaveBeenCalled();
  expect(data.get(old)).toBe('unreadable');
});

it('preserves the promotion when its first metadata read is refused', () => {
  const { st, before, data } = storage();
  usePromotion('p-a');
  st.getItem.mockImplementationOnce(() => { throw blocked; });
  expect(save()).toBe(false);
  expect(st.setItem).not.toHaveBeenCalled();
  expect(data).toEqual(before);
});
