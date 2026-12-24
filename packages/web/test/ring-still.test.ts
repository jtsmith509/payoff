import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cageLayer, type FinishIndex, type Fighter } from '../src/finish-plan';
import type { FlashIndex } from '../src/flash-index';
import { stillKey, planStill, type RingShot } from '../src/ring-still';

const index = (name: string) => JSON.parse(readFileSync(join(__dirname, '..', 'art', name, 'derived', 'index.json'), 'utf8'));
const art = { finishes: index('finishes') as FinishIndex, flashes: index('flashes') as FlashIndex };
const a: Fighter = { id: 'a', head: 'phantom-terror', build: 'heavy', trunks: '#132a43' };
const b: Fighter = { id: 'b', head: 'abe-slade', build: 'light', trunks: '#812715' };
const shots: [RingShot, string][] = [['clean', 'knee-2'], ['dirty', 'cheat'], ['dq', 'decisive-1'], ['draw', 'called_off-1'], ['lockup', 'lockup'], ['belt', 'belt-1']];

describe('still pictures for a bout (I479)', () => {
  it.each(shots)('uses the approved view for %s and puts the selected wrestler on top', (shot, view) => {
    const left = planStill(art, [a, b], a.id, shot);
    const right = planStill(art, [a, b], b.id, shot);
    expect(left?.view.id).toBe(view);
    expect(right?.view.id).toBe(view);
    expect(right?.view).toEqual(planStill(art, [b, a], b.id, shot)?.view);
    expect(right?.view).not.toEqual(left?.view);
  });
  it('leaves the portraits in place without both painted heads or either index', () => {
    expect(planStill(art, [a, { ...b, head: 'unknown' }], a.id, 'clean')).toBeNull();
    expect(planStill({ ...art, flashes: null }, [a, b], a.id, 'dirty')).toBeNull();
    expect(planStill({ ...art, finishes: null }, [a, b], a.id, 'draw')).toBeNull();
  });
  // The results have one picture (I494), so it carries what the night had: the cage, and the empty rows of a poor house.
  it.each(shots)('draws the cage and a thin house round %s', (shot) => {
    const files = (night = {}) => {
      const p = planStill(art, [a, b], a.id, shot, night)!;
      return { drawn: p.view.steps.flatMap(x => x.op === 'layer' ? [x.layer] : []), asked: new Set([...p.finishes, ...p.flashes]) };
    };
    const cage = cageLayer(art.finishes)!, plain = files(), caged = files({ cage: true }), thin = files({ thin: true });
    expect(plain.drawn).not.toContainEqual(cage);
    expect(caged.drawn.at(-1)).toEqual(cage);
    expect(caged.asked.has(cage.file)).toBe(true);
    expect(thin.drawn[0]).not.toEqual(plain.drawn[0]);
    expect(thin.drawn.slice(1)).toEqual(plain.drawn.slice(1));
    expect(files({ cage: false, thin: false })).toEqual(plain);
  });
  it('keys a picture by the night too', () => {
    const key = (night = {}) => stillKey([a, b], a.id, 'clean', night);
    expect(new Set([key(), key({ cage: true }), key({ thin: true }), key({ cage: true, thin: true })]).size).toBe(4);
    expect(key({ cage: false, thin: false })).toBe(key());
  });
  it('keys a picture by both looks, the wrestler on top and the ending, even when ids repeat in another career', () => {
    const saved = stillKey([a, b], a.id, 'dq');
    expect(saved).toBe(stillKey([b, a], a.id, 'dq'));
    expect(saved).not.toBe(stillKey([a, b], b.id, 'dq'));
    expect(saved).not.toBe(stillKey([a, b], a.id, 'clean'));
    expect(saved).not.toBe(stillKey([a, { ...b, trunks: '#000000' }], a.id, 'dq'));
    expect(saved).not.toBe(stillKey([{ ...a, head: 'midnight-condor' }, b], a.id, 'dq'));
  });
});
