import { it, expect } from 'vitest';
import { parity } from '../../src/replies/compare';
import { makeCase } from '../../src/replies/journal';
import { native } from '../../src/replies/reference';
it('detects a different result, different answers or changed browser content before accepting a comparison', () => {
  const x = makeCase('manual', 49);
  const a = native(x.opening, x.mode === 'manual' ? 'manual' : 'delegate');
  const base = {
    click: { issue: x.id + '/A', button: 'refusal-threaten', trusted: true },
    stop: null,
    answers: a.answers,
    result: a.result,
    ready: null,
    issued: 'test',
    visible: 'test',
  };
  parity(x, base, structuredClone(base));
  for (const bad of [
    { ...base, answers: {} },
    { ...base, visible: 'other' },
    { ...base, issued: 'changed' },
    { ...base, result: null },
  ]) {
    expect(() => parity(x, base, bad)).toThrow(/WH06 rejected/);
  }
});
it('keeps each cross-runtime numeric difference exact without weakening browser equality', () => {
  const x = makeCase('manual', 49);
  const r = native(x.opening, 'manual');
  const c = {
    click: { issue: x.id + '/A', button: 'refusal-threaten', trusted: true },
    stop: null,
    answers: r.answers,
    result: r.result,
    ready: null,
    issued: 'test',
    visible: 'test',
  };
  const z = structuredClone(c);
  const e = z.result.events.find((e) => typeof e.payload.demand === 'number')!;
  const old = Number(e.payload.demand);
  Object.assign(e.payload, { demand: old + 1e-12 });
  expect(() => parity(x, c, z, z.result)).toThrow(/browser observation/);
  const review = parity(x, z, structuredClone(z), z.result)!;
  expect(review.differences).toHaveLength(1);
  expect(review.differences[0]).toMatchObject({ node: old, browser: old + 1e-12 });
  expect(() => parity(x, z, z, r.result)).toThrow(/browser engine/);
});
