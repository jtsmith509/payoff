import { describe, expect, it } from 'vitest';
import { type Character, RING_STYLES, wrestlerProfile } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { biography } from '../src/biography';
import { NAMED_PORTRAITS, MASKED_NAMED } from '../src/portraits';
import { ROAD } from '../src/scenarios';

const world = ROAD.start(2, loadPinnedConstants()).world;
const person = world.characters.C0008!;
const words = (s: string) => s.split(/\s+/).length;
describe('the person behind the billing', () => {
  it('gives every established wrestler an individual sketch and recognizes both of Calder’s IDs', () => {
    const cast = new Map<string, string>();
    for (const { id, legal, key } of NAMED_PORTRAITS) {
      if (key === 'stan-colter') continue;
      const ch = { ...person, id, name: legal };
      const pf = { style: 'technical' as const, masked: MASKED_NAMED.has(key) };
      const bio = biography(2, ch, pf);
      expect(bio.authored).toBe(true);
      expect(words(bio.story), key).toBeGreaterThanOrEqual(75);
      expect(words(bio.story), key).toBeLessThanOrEqual(125);
      if (pf.masked) expect(bio.story + bio.hook).not.toContain(legal);
      if (cast.has(key)) expect(bio.story).toBe(cast.get(key));
      cast.set(key, bio.story);
      expect(biography(99, ch, pf).authored).toBe(false);
    }
    expect(new Set(cast.values()).size).toBe(17);
  });
  it('keeps the personal story when the program changes sides, the signing ends or the world reloads', () => {
    const read = (alignment: 'face' | 'heel' | null, seed: number) => biography(seed, { ...person },
      wrestlerProfile({ seed, character: person, billedName: 'Lefty Logan', alignment }));
    for (const seed of [2, 10]) {
      expect(read('face', seed)).toEqual(read('heel', seed));
      expect(read(null, seed)).toEqual(read('face', seed));
    }
    expect(read('face', 2).story).toContain('Logan');
    expect(read('face', 10).story).not.toContain('Logan');
  });
  it('writes a full period sketch for each division, experience, mask and style without disclosing a legal name', () => {
    const stories = new Set<string>();
    for (const division of ['women', 'men'] as const) for (const source of ['school', 'other', 'veteran'] as const) {
      for (const style of RING_STYLES) for (const masked of [true, false]) for (let seed = 10; seed < 30; seed++) {
        const ch: Character = { ...person, division, source, name: 'Private Name', birthWeek: source === 'veteran' ? -1900 : -1000 };
        const bio = biography(seed, ch, { style, masked });
        expect(bio.authored).toBe(false);
        expect(words(bio.story)).toBeGreaterThanOrEqual(75);
        expect(words(bio.story)).toBeLessThanOrEqual(125);
        expect(bio.story + bio.hook).not.toMatch(/Private|Name|\b(?:he|she|his|her|him)\b/i);
        if (masked) expect(bio.story).toMatch(/mask/i);
        stories.add(bio.story);
      }
    }
    expect(stories.size).toBeGreaterThan(400);
  });
});
