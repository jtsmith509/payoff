/**
 * Ring names (D118): every wrestler is billed under a generated ring name, drawn from the `naming` stream only, unique
 * and distinct in the territory (no gimmick word billed twice), with his legal name kept on the record.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, RngStream, billedName, generateWorld, personFromLegal, seedStream, tick, type World } from '@payoff/engine';
import { C } from './fixtures/territory';

const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const PARTICLES = new Set(['the', 'of', 'von', 'van', 'der', 'den', 'de', 'del', 'la', 'le', 'el', 'du', 'da', 'di', 'mr', 'and']);
const gimmickWords = (ring: string, legal: string): string[] => {
  const w = (s: string) => s.toLowerCase().replace(/["'“”.,]/g, '').split(/\s+/).filter((x) => x && !PARTICLES.has(x));
  const own = new Set(w(legal));
  return w(ring).filter((x) => !own.has(x));
};
const checkRoster = (w: World) => {
  const xs = Object.values(w.wrestlers);
  for (const x of xs) expect(x.ringName, x.name).toBeTruthy();
  expect(new Set(xs.map((x) => x.ringName!.toLowerCase())).size).toBe(xs.length);
  return xs;
};

describe('ring names (D118)', () => {
  it('bills every starting wrestler, deterministically, keeping his legal name', () => {
    const a = generateWorld(identity(7), C), b = generateWorld(identity(7), C);
    expect(Object.values(a.wrestlers).map((x) => [x.name, x.ringName])).toEqual(Object.values(b.wrestlers).map((x) => [x.name, x.ringName]));
    const xs = checkRoster(a);
    expect(xs.some((x) => x.ringName !== x.name)).toBe(true);
  });

  it('keeps names unique and gimmick words unrepeated across ten territories at the start', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const xs = checkRoster(generateWorld(identity(seed), C));
      const seen = new Map<string, string>();
      for (const x of xs) for (const g of gimmickWords(x.ringName!, x.name)) {
        expect(seen.get(g), `seed ${seed}: "${g}" in ${x.ringName} and ${seen.get(g)}`).toBeUndefined();
        seen.set(g, x.ringName!);
      }
    }
  });

  it('bills arrivals as they come, unique among the men in the territory', () => {
    let w = generateWorld(identity(3), C);
    const legal = new Map(Object.values(w.wrestlers).map((x) => [x.id, x.name]));
    for (let k = 0; k < 104 && w.status === 'running'; k++) {
      w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
      checkRoster(w);
      for (const x of Object.values(w.wrestlers)) {
        if (legal.has(x.id)) expect(x.name).toBe(legal.get(x.id));
        else legal.set(x.id, x.name);
      }
    }
    expect(legal.size).toBeGreaterThan(14);
  });

  it('refuses a candidate that repeats a gimmick word already billed', () => {
    const taken = new Set(['"Red" Otis Colter', 'The Crimson Defender', 'Mad Dog Baum']);
    for (let i = 0; i < 40; i++) {
      const rng = new RngStream(seedStream(i, 'naming'));
      const r = billedName(rng, 1, 'Harv Sutter', i % 2 ? 'heel' : 'face', taken);
      expect(gimmickWords(r.display, 'Harv Sutter').filter((g) => ['red', 'crimson', 'defender', 'mad', 'dog'].includes(g))).toEqual([]);
    }
  });

  it('reads heritage from a legal name', () => {
    expect(personFromLegal('Walt Sutter').full).toBe('Walt Sutter');
    expect(personFromLegal('Cher').last).toBe('Cher');
  });
});

describe('masked ring names (D124)', () => {
  it('recognises the generator\'s masked templates and nothing else', async () => {
    const { isMaskedRingName } = await import('@payoff/engine');
    for (const n of ['The Masked Inquisitor', 'The Crimson Defender', 'The Midnight Avenger', 'Mr. Mystery', 'The Phantom Terror']) expect(isMaskedRingName(n), n).toBe(true);
    for (const n of ['The Weasel', 'The Grizzly', 'Doctor Zeller', '"Smilin\'" Walt Sutter', 'Mr. Smith', 'The Tempest']) expect(isMaskedRingName(n), n).toBe(false);
  });
});
