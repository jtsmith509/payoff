/** Whose road price it is (I517): the player's stands until they move it or take the office's. */
import { describe, expect, it } from 'vitest';
import { roadMine, roadReason, roadStart } from '../src/price-row';

describe('the road price the player set', () => {
  it('opens at the office\'s price until the player sets one', () => {
    expect(roadStart(undefined, 150, 175)).toEqual({ price: 175, suggest: null });
  });
  it('stays the player\'s in the first week of a month, with the office\'s beside it', () => {
    expect(roadStart(200, 200, 175)).toEqual({ price: 200, suggest: 175 });
    expect(roadStart(200, 200, 200)).toEqual({ price: 200, suggest: null });
  });
  it('forgets a price no longer in force', () => {
    expect(roadStart(200, 150, 175)).toEqual({ price: 175, suggest: null });
  });
  it('is the player\'s once they move it, and nobody\'s once they take the office\'s', () => {
    expect(roadMine(undefined, 150, 150, 200)).toBe(200);
    expect(roadMine(undefined, 150, 175, 175)).toBeUndefined();
    expect(roadMine(undefined, 150, 175, 150)).toBe(150); // they turned the office's change down
    expect(roadMine(200, 200, 175, 200)).toBe(200);
    expect(roadMine(200, 200, 175, 175)).toBeUndefined();
    expect(roadMine(200, 200, 175, 225)).toBe(225);
  });
  it('gives the office\'s reason from the nights its rule reads', () => {
    const wk = (price: number) => ({ shows: [{ kind: 'loop', price }, { kind: 'big', price: 300 }] });
    expect(roadReason(200, 175, [wk(175), wk(200)])).toBe('The road made more a night at $1.75.');
    expect(roadReason(200, 225, [wk(175), wk(200)])).toBe('The last change paid, so take one more step.');
    expect(roadReason(150, 175, [wk(150)])).toBe('The road is better than three-quarters full.');
    expect(roadReason(150, 125, [wk(150)])).toBe('The road is under three-quarters full.');
  });
});
