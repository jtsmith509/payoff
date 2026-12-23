import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { careerOpening, createDraftWorld, ENGINE_VERSION, generateDraftPool, isMaskedRingName, officeDraft,
  RULESET_VERSION, STANDARD_SCENARIO, draftFaces, faceFor, FACES } from '../src';
import manifest from '../../web/art/portraits/manifest.json';

const c = loadPinnedConstants();
const draft = (seed: number) => generateDraftPool({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION,
  rulesetVersion: RULESET_VERSION, constantsHash: 'faces' }, c);
const pool = draft(3);
const man = { character: pool.characters.find(ch => ch.source === 'veteran')!, ringName: 'Al West' };

it('holds the same faces as the manifest', () => {
  expect(FACES).toHaveLength(78);
  expect(FACES).toEqual(manifest.pool.map(({ file, division, build, age, masked }) =>
    ({ key: file.slice(5, -5), division, build, age, masked })));
});

it('gives 28 different faces at every draft and keeps masks on', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const p = draft(seed);
    const faces = draftFaces(p);
    expect(new Set(Object.values(faces)).size).toBe(28);
    for (const { id } of p.candidates) {
      const w = p.wrestlers[id]!;
      expect(FACES.find(f => f.key === faces[id])?.masked).toBe(isMaskedRingName(w.ringName ?? w.name));
    }
  }
}, 90_000);

it('saves the draft faces only in market careers', () => {
  const picks = officeDraft(pool, 'booker');
  const living = createDraftWorld(pool, picks, c, { career: { ...careerOpening([]), market: 'living-v1', draw: 'names-v1' } });
  const old = createDraftWorld(pool, picks, c, { career: careerOpening([]) });
  const faces = draftFaces(pool);
  for (const { id } of pool.candidates) {
    expect(living.wrestlers[id]?.face).toBe(faces[id]);
    expect(old.wrestlers[id]).not.toHaveProperty('face');
  }
});

it('never gives a face somebody present is wearing', () => {
  const wearing = new Set(FACES.filter(f => f.division === 'men' && !f.masked).map(f => f.key));
  expect(faceFor(3, man, wearing, new Map())).toBeNull();
});

it('uses a finished wrestler’s face before one still around, after unused ones', () => {
  const pair = FACES.filter(f => f.division === 'men' && !f.masked && f.age === 'u30' && f.build === 'light').slice(0, 2);
  expect(pair).toHaveLength(2);
  const [a, b] = pair.map(f => f.key) as [string, string];
  const wearing = new Set(FACES.filter(f => !pair.includes(f)).map(f => f.key));
  for (const seed of [1, 2, 3, 4]) {
    expect(faceFor(seed, man, wearing, new Map([[a, 'finished'], [b, 'around']]))).toBe(a);
    expect(faceFor(seed, man, wearing, new Map([[a, 'finished']]))).toBe(b);
  }
});
