import { describe, expect, it } from 'vitest';
import { type Character, type ProfileSubject, RING_STYLES, wrestlerProfile } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { biography, dealFiles } from '../src/biography';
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
        expect(words(bio.story)).toBeGreaterThanOrEqual(45);
        expect(words(bio.story)).toBeLessThanOrEqual(125);
        expect(bio.story + bio.hook).not.toMatch(/Private|Name|\b(?:he|she|his|her|him)\b/i);
        if (masked) expect(bio.story).toMatch(/mask/i);
        stories.add(bio.story);
      }
    }
    expect(stories.size).toBeGreaterThan(400);
  });
});

describe('a promotion’s printed lines', () => {
  const crew = Array.from({ length: 28 }, (_, i): ProfileSubject => ({
    seed: 97, character: { ...person, id: 'W' + i, source: 'veteran' }, billedName: 'Val Vale', alignment: 'face',
  }));
  const counts = (lines: string[]) => [...new Set(lines)].map(x => lines.filter(y => y === x).length);
  it('uses each style, manner and background list evenly and gives a habit only once', () => {
    const { files } = dealFiles(crew);
    const all = [...files.values()];
    const balanced = (lines: string[], size: number) => {
      const ns = counts(lines);
      expect(ns.length).toBe(Math.min(lines.length, size));
      expect(Math.max(...ns)).toBeLessThanOrEqual(Math.ceil(lines.length / size));
    };
    balanced(all.map(x => x.profile.blurb[1]!), 8);
    for (const style of RING_STYLES) {
      const group = all.filter(x => x.profile.style === style);
      if (!group.length) continue;
      balanced(group.map(x => x.profile.blurb[0]!), 8);
      expect(group.filter(x => x.background.story.split(/\.”? /).length === 5)).toHaveLength(1);
    }
    for (const [i, size] of [8, 10, 4, 5].entries()) balanced(all.map(x => x.background.story.replace(/\.$/, '').split(/\.”? /)[i]!), size);
    expect(all.every(x => !x.background.story.includes('Years on the road'))).toBe(true);
  });
  it('deals the mask, giant and specialist lists without changing a measurement', () => {
    for (const role of [undefined, { kind: 'giant' }, { kind: 'specialist', skill: 'persona' }] as const) {
      const people = crew.slice(0, 6).map(p => ({ ...p, billedName: 'The Phantom Terror', ...(role ? { role } : {}) }));
      const { files } = dealFiles(people);
      const lines = people.map(p => {
        const { blurb, ...facts } = files.get(p.character.id)!.profile;
        expect(wrestlerProfile(p)).toMatchObject(facts);
        return blurb[role ? 0 : 1]!;
      });
      expect(counts(lines)).toEqual([2, 2, 2]);
    }
  });
  it('keeps a file when the roster changes, across a saved copy and through a turn', () => {
    const first = dealFiles(crew.slice(0, 14));
    const second = dealFiles([...crew].reverse().slice(0, -3), JSON.parse(JSON.stringify(first.choices)));
    const turned = dealFiles(crew.map(p => ({ ...p, alignment: 'heel' })), second.choices);
    for (const p of crew.slice(3, 14)) {
      const id = p.character.id, original = first.files.get(id)!;
      expect(second.files.get(id)).toEqual(original);
      const later = turned.files.get(id)!;
      expect(later.background).toEqual(original.background);
      expect(later.profile.blurb[0]).toBe(original.profile.blurb[0]);
      expect(later.profile.blurb[1]).not.toBe(original.profile.blurb[1]);
    }
  });
});
