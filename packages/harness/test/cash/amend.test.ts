import { beforeAll, it, expect } from 'vitest';
import { capture, type Trial } from '../../src/cash/capture';
import { histories, readAt, type History } from '../../src/cash/amend';
let target: Trial, h: ReturnType<typeof histories>;
beforeAll(async () => {
  target = (await capture())[6]!;
  h = histories(target);
}, 45000);
it('keeps the original sealed interpretation and applies a proven link only at the later cutoff', () => {
  const x = h.link;
  const prior = readAt(target, x, 10);
  expect(prior).toMatchObject({ link: 'A', state: { A: 'open', B: 'cleared', boundary: 1 }, count: 1, net: -137154 });
  expect(readAt(target, x, 11).link).toBe('A');
  const after = readAt(target, x, 13);
  expect(after).toMatchObject({ link: 'B', count: 1, net: -137154, status: 'corrected' });
  expect(after.state).toEqual(prior.state);
  expect(readAt(target, x, 10)).toEqual(prior);
});
it('requires scoped confirmation to compensate the wrong clearance, without another movement', () => {
  const prior = readAt(target, h.cleared, 12);
  expect(prior).toMatchObject({ link: 'A', state: { A: 'cleared', B: 'open', boundary: 1 }, status: 'confirmed' });
  const after = readAt(target, h.cleared, 13);
  expect(after).toMatchObject({
    link: 'B',
    state: { A: 'open', B: 'cleared', boundary: 2 },
    count: 1,
    status: 'compensated',
  });
  expect(after.state.cash).toBe(prior.state.cash);
  expect(readAt(target, h.blocked, 13)).toMatchObject({
    link: null,
    status: 'contained',
    count: 1,
    state: { boundary: 1 },
  });
});
it('reverses exactly once, as a signed movement referring to the original payment', () => {
  const prior = readAt(target, h.reverse, 12);
  expect(prior.net).toBe(-137154);
  const done = readAt(target, h.reverse, 13);
  expect(done).toMatchObject({
    link: 'B',
    count: 2,
    net: 0,
    state: { A: 'open', B: 'open', boundary: 2 },
    status: 'reversed',
  });
  expect(done.state.cash).toBe(prior.state.cash + 137154);
});
it('fails closed on conflicting amendments, crossed authority, missing proof, double collection and unverified effects', () => {
  function reject(x: History, edit: (t: History) => void) {
    const t = structuredClone(x);
    edit(t);
    expect(() => readAt(target, t, 13)).toThrow(/WH05 rejected/);
  }
  reject(h.link, (x) => x.steps.push(x.steps.at(-1)!));
  reject(h.link, (x) => {
    x.steps[0]!.proof = 'missing';
  });
  reject(h.link, (x) => {
    Object.assign(x.steps.at(-1)!, { prior: 'self' });
  });
  reject(h.link, (x) => {
    Object.assign(x.steps.at(-1)!, { path: 'amount' });
  });
  reject(h.link, (x) => {
    Object.assign(x.steps.at(-1)!, { authority: 'unknown' });
  });
  reject(h.link, (x) => {
    x.seal.state.A = 'cleared';
    x.seal.state.B = 'open';
  });
  reject(h.cleared, (x) => x.steps.splice(1, 1));
  reject(h.cleared, (x) => {
    Object.assign(x.steps[1]!, { actor: 'staff' });
  });
  reject(h.cleared, (x) => {
    Object.assign(x.steps[1]!, { backup: 'other' });
  });
  reject(h.cleared, (x) => {
    Object.assign(x.steps.at(-1)!, { kind: 'link' });
  });
  reject(h.cleared, (x) => {
    Object.assign(x.steps.at(-1)!, { after: x.seal.state });
  });
  reject(h.blocked, (x) => {
    x.steps.push(h.cleared.steps.at(-1)!);
  });
  reject(h.reverse, (x) => {
    Object.assign(x.steps.at(-1)!, { amount: 137153 });
  });
  reject(h.reverse, (x) => {
    Object.assign(x.steps.at(-1)!, { reverses: 'other' });
  });
  reject(h.reverse, (x) => x.steps.push(x.steps.at(-1)!));
  const future = structuredClone(h.cleared);
  future.steps.at(-1)!.proof = 'damaged';
  expect(readAt(target, future, 10)).toEqual(readAt(target, h.cleared, 10));
  expect(() => readAt(target, future, 13)).toThrow();
});
