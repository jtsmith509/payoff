import { it, expect } from 'vitest';
import { catalog, validate } from '../../src/history-trial/source-map';
import { collect, readBack, qualification } from '../../src/completeness/sources';
import { keys } from '../../src/completeness/contract';
it('refuses to qualify unmapped or unexercised sources as official, even on a clean run', () => {
  const q = qualification([]);
  expect(q.official).toBe(false);
  expect(q.events).toHaveLength(61);
  expect(q.accounts).toHaveLength(18);
  expect(q.events.every((x) => x.status === 'untested')).toBe(true);
  expect(() => validate(catalog().filter((x) => x.name !== 'contact_call'))).toThrow();
});
it('rejects a missing trial before trying to read partial evidence', () => {
  expect(keys).toHaveLength(10);
  expect(() => readBack({})).toThrow(/study set/);
  expect(collect).toBeTypeOf('function');
});
