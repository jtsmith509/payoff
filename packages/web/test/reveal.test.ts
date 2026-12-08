/**
 * A picture reveals itself once (D152): the first time it's drawn in a run, and for a recorded night, once in the save. A
 * second run in the same tab starts the memory afresh (the 0.57.0 review, tested here at the 0.58.0 review's ask).
 */
import { describe, expect, it } from 'vitest';
import { REVEALS_KEPT, revealMemory } from '../src/reveal';

describe('the reveal memory', () => {
  it('once per run: a redraw shows the still', () => {
    const r = revealMemory(), run = {};
    expect(r.first(run, 'turn:5', undefined, () => {})).toBe(true);
    expect(r.first(run, 'turn:5', undefined, () => {})).toBe(false);
  });
  it('a second run in the same tab reveals its own night again, even under the same key', () => {
    const r = revealMemory(), one = {}, two = {};
    let saved: string[] | undefined;
    expect(r.first(one, 'ring:9:Sat:M3:a:clean', saved, (k) => { saved = k; })).toBe(true);
    expect(saved).toEqual(['ring:9:Sat:M3:a:clean']);
    // the New Game: a fresh run, its save empty
    let saved2: string[] | undefined;
    expect(r.first(two, 'ring:9:Sat:M3:a:clean', saved2, (k) => { saved2 = k; })).toBe(true);
    expect(saved2).toEqual(['ring:9:Sat:M3:a:clean']);
    // and back on the first (a load): its save already recorded it, so the still
    expect(r.first(one, 'ring:9:Sat:M3:a:clean', saved, () => { throw new Error('recorded twice'); })).toBe(false);
  });
  it('records only the nights a save keeps, the latest kept', () => {
    const r = revealMemory(), run = {};
    let saved = Array.from({ length: REVEALS_KEPT }, (_, k) => `inside:${k}`);
    expect(r.first(run, 'inside:99', saved, (k) => { saved = k; })).toBe(true);
    expect(saved.length).toBe(REVEALS_KEPT);
    expect(saved.at(-1)).toBe('inside:99');
    expect(saved[0]).toBe('inside:1');
    let touched = false;
    expect(r.first(run, 'photo:3', saved, () => { touched = true; })).toBe(true);
    expect(touched).toBe(false);
  });
});
