import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FinishIndex, Fighter } from '../src/finish-plan';
import type { FlashIndex } from '../src/flash-index';
import { stillKey, planStill, type RingShot } from '../src/ring-still';

const index = (name: string) => JSON.parse(readFileSync(join(__dirname, '..', 'art', name, 'derived', 'index.json'), 'utf8'));
const art = { finishes: index('finishes') as FinishIndex, flashes: index('flashes') as FlashIndex };
const a: Fighter = { id: 'a', head: 'phantom-terror', build: 'heavy', trunks: '#132a43' };
const b: Fighter = { id: 'b', head: 'abe-slade', build: 'light', trunks: '#812715' };
const shots: [RingShot, string][] = [['clean', 'knee-2'], ['dirty', 'cheat'], ['dq', 'decisive-1'], ['draw', 'called_off-1'], ['lockup', 'lockup']];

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
  it('keys a picture by both looks, the wrestler on top and the ending, even when ids repeat in another career', () => {
    const saved = stillKey([a, b], a.id, 'dq');
    expect(saved).toBe(stillKey([b, a], a.id, 'dq'));
    expect(saved).not.toBe(stillKey([a, b], b.id, 'dq'));
    expect(saved).not.toBe(stillKey([a, b], a.id, 'clean'));
    expect(saved).not.toBe(stillKey([a, { ...b, trunks: '#000000' }], a.id, 'dq'));
    expect(saved).not.toBe(stillKey([{ ...a, head: 'midnight-condor' }, b], a.id, 'dq'));
  });
});
