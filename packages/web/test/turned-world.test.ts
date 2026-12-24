import { describe, expect, it } from 'vitest';
import { bookerViewOf, bookingWarnings, pairKey, sameSide, stepWeek, type WeekAnswers } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { ROAD } from '../src/scenarios';
import { turnedWorld } from '../src/turned-world';

const C = loadPinnedConstants();
const start = (seed: number) => ROAD.start(seed, C).world;

describe('the booker’s read with a turn waiting in the Office (I488)', () => {
  it('is the read the cards will have once the turn is in', () => {
    const world = start(341), owner = stepWeek(world, C, {});
    if (owner.kind !== 'decision' || owner.decision.kind !== 'owner') throw new Error('the Office should be first');
    const { proposal } = owner.decision, id = [...world.promotion!.roster].sort().find(x => world.wrestlers[x]!.alignment === 'face' && !world.wrestlers[x]!.attraction)!;
    let answers: WeekAnswers = { owner: { ...proposal, turns: [id] } };
    let at = stepWeek(world, C, answers);
    // Take whatever stands between the Office and the cards as proposed.
    for (let k = 0; k < 6 && at.kind === 'decision' && at.decision.kind !== 'cards'; k++) {
      const d = at.decision;
      if (d.kind === 'air') answers = { ...answers, air: d.proposal };
      else throw new Error('unexpected ' + d.kind);
      at = stepWeek(world, C, answers);
    }
    if (at.kind !== 'decision' || at.decision.kind !== 'cards') throw new Error('no cards');
    const cards = at.decision.view, before = bookerViewOf(world, C)!, read = bookerViewOf(turnedWorld(world, [id]), C)!;
    const side = (v: typeof cards, x: string) => v.roster.find(r => r.id === x)?.alignment;
    expect(side(before, id)).toBe('face');
    expect(side(cards, id)).toBe('heel');
    for (const r of cards.roster) {
      const mine = read.roster.find(x => x.id === r.id);
      if (!mine) continue;
      expect([r.id, mine.alignment, mine.turnShare]).toEqual([r.id, r.alignment, r.turnShare]);
    }
    for (const [key, p] of cards.pairs) {
      const mine = read.pairs.get(key);
      if (mine) expect([key, mine.estHeat, mine.settledCost]).toEqual([key, p.estHeat, p.settledCost]);
    }
    // The pitch warns of the same two the main event does.
    const heel = cards.roster.find(r => r.id !== id && r.alignment === 'heel')!.id;
    expect(sameSide(before, id, heel)).toBeNull();
    const pitch = sameSide(read, id, heel)!, main = bookingWarnings(cards, 'loop', [{ wrestlers: [id, heel] }], C).find(w => w.kind === 'same-side')!;
    expect(pitch.side).toBe('heel');
    expect(main.text).toBe(pitch.text('in the main event'));
    expect(pitch.text()).toMatch(/^Two heels: with nobody to cheer, the crowd holds back \(×0\.\d+\)\. Put a face against a heel to give them a side\.$/);
    expect(pairKey(id, heel)).toContain('|');
  });

  it('leaves the world alone, and gives it back unturned', () => {
    const world = start(341), id = world.promotion!.roster[0]!, was = world.wrestlers[id]!.alignment;
    expect(turnedWorld(world, [])).toBe(world);
    expect(turnedWorld(world, ['nobody'])).toBe(world);
    expect(turnedWorld(world, [id]).wrestlers[id]!.alignment).not.toBe(was);
    expect(world.wrestlers[id]!.alignment).toBe(was);
  });
});
