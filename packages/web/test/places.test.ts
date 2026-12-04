/**
 * The world cards' words and pictures (D161 second slice): the five buildings keyed to the circuit's stable town IDs, a
 * plain card for any other town, Harbor City Wrestling's history against a sandbox's new company, and each building's
 * pixel front, the same every time.
 */
import { describe, expect, it } from 'vitest';
import { HARBOR_CITY_PROFILE, STANDARD_LOOP } from '@payoff/engine';
import { BUILDINGS, buildingOf, companyOf } from '../src/places';
import { VENUES } from '../src/bill';
import { buildingSvg } from '../src/art';

describe('the circuit\'s buildings', () => {
  it('has a hand-written card for each of the five, by the same IDs as their halls', () => {
    expect(Object.keys(BUILDINGS).sort()).toEqual(STANDARD_LOOP.map((t) => t.id).sort());
    expect(Object.keys(VENUES).sort()).toEqual(Object.keys(BUILDINGS).sort());
    for (const b of Object.values(BUILDINGS)) {
      expect(b.detail.length).toBeGreaterThan(10);
      expect(b.passage.length).toBeGreaterThan(b.detail.length);
      // no claim that a crowd rewards something the simulation doesn't model
      expect(`${b.detail} ${b.passage} ${b.stop}`).not.toMatch(/rewards|loves talkers|prefers/i);
    }
  });
  it('gives any other town a plain card from its size', () => {
    expect(buildingOf('T-Z', 'Elm Grove', 900)).toMatchObject({ detail: 'A small hall.' });
    expect(buildingOf(undefined, 'Elm Grove', 3000).detail).toBe('A big municipal floor.');
    expect(buildingOf('T-C', 'Fairview', 1800)).toBe(BUILDINGS['T-C']);
  });
  it('draws each building\'s own front, the same every time, at any width', () => {
    const fronts = ['T-B', 'T-C', 'T-D', 'T-E'].map((id) => buildingSvg(id, `the ${id} hall`, 280));
    expect(new Set(fronts).size).toBe(4);
    expect(fronts[0]).toBe(buildingSvg('T-B', 'the T-B hall', 280));
    expect(fronts[0]).toContain('viewBox="0 0 280 90"');
    expect(fronts[3]).toContain('aria-label="the T-E hall"');
    // a town off the circuit gets the small hall
    expect(buildingSvg('T-Z', 'elsewhere')).toContain('hall-scene');
  });
});

describe('the promotion\'s card', () => {
  it('keeps Harbor City Wrestling\'s 1946 history wherever a scenario inherits it', () => {
    const c = companyOf(HARBOR_CITY_PROFILE, null);
    expect(c).toMatchObject({ founded: 1946, newCompany: false, history: HARBOR_CITY_PROFILE.history });
    expect(c.knownFor[0]).toBe(`${HARBOR_CITY_PROFILE.bookingIdentity}.`);
  });
  it('makes a from-scratch sandbox a company opened that run: founded that year, with no past', () => {
    const c = companyOf(HARBOR_CITY_PROFILE, { year: 1952, name: 'Harbor City Wrestling' });
    expect(c).toMatchObject({ founded: 1952, newCompany: true });
    expect(c.history).toContain('opened in 1952');
    expect(c.history).not.toContain('1946');
    expect(c.knownFor[0]).toMatch(/Nothing yet/);
  });
});
