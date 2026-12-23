/**
 * The world cards' words and pictures (D161 second slice): the five buildings keyed to the circuit's stable town IDs, a
 * plain card for any other town, Port Quinlan Wrestling's history against a sandbox's new company, and each building's
 * pixel front, the same every time.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { HARBOR_CITY_PROFILE, STANDARD_LOOP } from '@payoff/engine';
import { BUILDINGS, buildingOf, companyOf, townPrefix } from '../src/places';
import { VENUES } from '../src/bill';
import { buildingSvg, setSceneSource } from '../src/art';
import { fakeSource } from './scene-fixture';

describe('the circuit\'s buildings', () => {
  it('names a town once and keeps the directions at Fairview', () => {
    expect(townPrefix('Port Quinlan', 'Port Quinlan Memorial Hall')).toBe('');
    expect(townPrefix('Port Adair', 'Memorial Hall')).toBe('Port Adair · ');
    expect(BUILDINGS['T-A']?.stop).toBe('Home office, Mondays and big Saturdays.');
    expect(BUILDINGS['T-C']?.stop).toBe('Wednesdays at the Route 9 roller rink.');
  });
  it('has a hand-written card for each of the five, by the same IDs as their halls', () => {
    expect(Object.keys(BUILDINGS).sort()).toEqual(STANDARD_LOOP.map((t) => t.id).sort());
    expect(Object.keys(VENUES).sort()).toEqual(Object.keys(BUILDINGS).sort());
    for (const b of Object.values(BUILDINGS)) {
      expect(b.backstage?.length).toBeGreaterThan(80);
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
  it('keeps Port Quinlan Wrestling\'s 1946 history wherever a scenario inherits it', () => {
    const c = companyOf(HARBOR_CITY_PROFILE, null);
    expect(c).toMatchObject({ founded: 1946, newCompany: false, history: HARBOR_CITY_PROFILE.history });
    expect(c.knownFor[0]).toBe(`${HARBOR_CITY_PROFILE.bookingIdentity}.`);
  });
  it('makes a from-scratch sandbox a company opened that run: founded that year, with no past', () => {
    const c = companyOf(HARBOR_CITY_PROFILE, { year: 1952, name: 'Port Quinlan Wrestling' });
    expect(c).toMatchObject({ founded: 1952, newCompany: true });
    expect(c.history).toContain('opened in 1952');
    expect(c.history).not.toContain('1946');
    expect(c.knownFor[0]).toMatch(/Nothing yet/);
  });
});

describe('the circuit\'s buildings, painted (BACKLOG 76, scenes)', () => {
  afterEach(() => setSceneSource(null));
  it('draws today\'s pixels without a source', () => {
    expect(buildingSvg('T-C', 'x', 280)).not.toContain('painted');
  });
  it('paints each named hall with its own sign, and the small hall for any other town', () => {
    setSceneSource(fakeSource);
    const fairview = buildingSvg('T-C', 'x', 280);
    expect(fairview).toContain('building-scene b-T-C painted');
    expect(fairview).toContain('<image href="data:base" x="0" y="0" width="280" height="90"');
    expect(fairview).toContain('>SPORTS ARENA</text>');
    expect(fairview).toContain('>SKATING</text>');
    expect(fairview).toContain('>SUN 2PM</text>');
    for (const [id, word] of [['T-B', 'ARMORY'], ['T-D', 'LEGION HALL'], ['T-E', 'GRANGE']] as const) expect(buildingSvg(id, 'x', 280)).toContain(`>${word}</text>`);
    const narrow = buildingSvg('T-B', 'x', 160);
    expect(narrow).toContain('viewBox="0 0 160 90"');
    expect(narrow).toContain('translate(-60 0)');
    const other = buildingSvg('T-Z', 'x', 280);
    expect(other).toContain('hall-scene');
    expect(other).toContain('painted');
  });
});
