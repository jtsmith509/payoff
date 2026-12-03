/**
 * Naming generator (docs/NAMING.md): determinism, heritage coherence,
 * non-repetition, blocklists, the nonsense guard, and property tests over seeds.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { RngStream, seedStream } from '../src/core/rng';
import {
  AMERICAN_FIRST_FEMALE,
  AMERICAN_FIRST_MALE,
  BLOCKED_NICKNAMES,
  CITIES,
  CITY_TIERS,
  CULTURES,
  CULTURE_IDS,
  FEUD_OBJECTS,
  FEUD_PLACES,
  FORBIDDEN_PERSONA_WORDS,
  GIMMICK_NOUNS,
  MASK_ADJECTIVES,
  MASK_NOUNS,
  NICKNAMES,
  OCCASIONS,
  PROMOTION_FORMS,
  REAL_EVENTS,
  REAL_FAMOUS_PEOPLE,
  REAL_PROMOTIONS,
  REAL_RING_NAMES,
  REAL_VENUES,
  REAL_WRESTLING_PEOPLE,
  REGION_CULTURE_WEIGHTS,
  REGION_DESCRIPTORS,
  REGION_IDS,
  STIPULATIONS,
  TITLES,
  VENUE_BENEFACTORS,
  VENUE_KINDS,
  VENUE_NEIGHBORHOODS,
  VENUE_STREETS,
  citiesInRegion,
  coherentCultures,
  containsPhrase,
  drawCityLoop,
  drawUnique,
  formProblems,
  generateFeudName,
  generatePersonName,
  generatePromotionName,
  generateRingName,
  generateShowName,
  generateStipulation,
  generateTerritoryName,
  generateUniquePersonName,
  generateUniqueRingName,
  generateUniqueVenueName,
  generateVenueName,
  hasDuplicateWord,
  isBlockedEventName,
  isBlockedPersonName,
  isBlockedPromotionName,
  isBlockedRingName,
  isBlockedVenueName,
  isCoherentPair,
  nameKey,
  nicknameFits,
  titleFits,
  type Alignment,
  type CultureId,
  type NamingContext,
  type PersonName,
  type RegionId,
  type RingName,
} from '../src/gen/naming/index';

const ERA = '1950s' as const;
const ctxOf = (region: RegionId): NamingContext => ({ era: ERA, region });
const stream = (seed: number, name = 'talent') => new RngStream(seedStream(seed, name));
const keys = (xs: readonly string[]) => new Set(xs.map(nameKey));

const PEOPLE_KEYS = keys([...REAL_WRESTLING_PEOPLE, ...REAL_FAMOUS_PEOPLE]);
const RING_KEYS = keys(REAL_RING_NAMES);
const stripThe = (k: string) => (k.startsWith('the ') ? k.slice(4) : k);
const CITY_KEYS = [...new Set(CITIES.map((c) => nameKey(c.name)))];
/** True when a name is, or begins with, a real city's name ("Tulsa Coliseum"); words like "Labor Temple" elsewhere are fine. */
const startsWithCity = (name: string) => {
  const k = nameKey(name);
  return CITY_KEYS.some((c) => k === c || k.startsWith(`${c} `));
};

/** Everything one seed produces for one region (used for determinism and sweep checks). */
function sampleWorld(seed: number, region: RegionId) {
  const rng = stream(seed);
  const ctx = ctxOf(region);
  const people = Array.from({ length: 12 }, () => generatePersonName(rng, ctx));
  const rings = people.map((p, i) => generateRingName(rng, ctx, p, { alignment: i % 2 ? 'heel' : 'face' }));
  return {
    people: people.map((p) => p.full),
    rings: rings.map((r) => r.display),
    venues: CITY_TIERS.map((tier) => generateVenueName(rng, ctx, { tier }).name),
    promotions: Array.from({ length: 4 }, () => generatePromotionName(rng, ctx).name),
    territories: Array.from({ length: 3 }, () => generateTerritoryName(rng, ctx).inProse),
    shows: (['weekly', 'major', 'tentpole'] as const).map((kind) => generateShowName(rng, ctx, { kind }).name),
    feuds: Array.from({ length: 3 }, () => generateFeudName(rng, ctx, { rivals: [people[0]!.last, people[1]!.last] }).name),
    stipulations: Array.from({ length: 3 }, () => generateStipulation(rng, ctx)),
    loop: drawCityLoop(rng, region).map((c) => `${c.name}, ${c.state}`),
  };
}

// ---- data integrity --------------------------------------------------------

describe('name data', () => {
  it('has no duplicate or malformed entries in any heritage pool', () => {
    const pools = [...Object.values(CULTURES).flatMap((c) => [c.male, c.female, c.surnames]), AMERICAN_FIRST_MALE, AMERICAN_FIRST_FEMALE];
    for (const pool of pools) {
      expect(new Set(pool.names).size, pool.names.slice(0, 3).join(',')).toBe(pool.names.length);
      for (const n of pool.names) expect(formProblems(n), n).toEqual([]);
    }
  });

  it('has hundreds of names in each major pool', () => {
    for (const id of ['anglo', 'irish', 'german', 'italian', 'polish', 'blackAmerican', 'mexicanAmerican', 'jewishAmerican'] as const) {
      const c = CULTURES[id];
      expect(c.male.size + c.surnames.size, id).toBeGreaterThanOrEqual(250);
      expect(c.surnames.size, id).toBeGreaterThanOrEqual(130);
    }
  });

  it('weights only known cultures, and every culture appears in some region', () => {
    const used = new Set<string>();
    for (const region of REGION_IDS) {
      const row = REGION_CULTURE_WEIGHTS[ERA][region];
      for (const [id, w] of Object.entries(row)) {
        expect(CULTURE_IDS).toContain(id);
        expect(w).toBeGreaterThan(0);
        used.add(id);
      }
    }
    expect([...used].sort()).toEqual([...CULTURE_IDS].sort());
  });

  it('decoration and gimmick vocabularies are well formed and avoid famous nicknames and forbidden words', () => {
    const blockedNick = keys(BLOCKED_NICKNAMES);
    const forbidden = [...keys(FORBIDDEN_PERSONA_WORDS)];
    const vocab = [...NICKNAMES.map((n) => n.text), ...TITLES.map((t) => t.text), ...GIMMICK_NOUNS.map((g) => g.text), ...MASK_ADJECTIVES.map((g) => g.text), ...MASK_NOUNS.map((g) => g.text)];
    for (const v of vocab) {
      expect(formProblems(v), v).toEqual([]);
      expect(blockedNick.has(nameKey(v)), v).toBe(false);
      expect(forbidden.some((f) => containsPhrase(nameKey(v), f)), v).toBe(false);
    }
  });

  it('place vocabularies never start with a real city name and avoid real venue/promotion brands', () => {
    const pools = [...VENUE_BENEFACTORS, ...VENUE_NEIGHBORHOODS, ...VENUE_STREETS, ...REGION_IDS.flatMap((r) => REGION_DESCRIPTORS[r])];
    for (const p of pools) {
      expect(startsWithCity(p), p).toBe(false);
      expect(formProblems(p), p).toEqual([]);
    }
    for (const b of VENUE_BENEFACTORS) expect(isBlockedVenueName(`${b} Arena`), b).toBe(false);
    for (const r of REGION_IDS) for (const d of REGION_DESCRIPTORS[r]) expect(isBlockedPromotionName(`${d} Sports Club`), d).toBe(false);
  });

  it('every venue kind, occasion, feud phrase, stipulation and promotion form is reachable and well formed', () => {
    // A combination that always fails the form guard would be silently redrawn and never appear.
    const rng = stream(21);
    for (const k of VENUE_KINDS) {
      const region = k.regions?.[0] ?? 'midAtlantic';
      expect(generateVenueName(rng, ctxOf(region), { kind: k.kind }).kind).toBe(k.kind);
    }
    for (const o of OCCASIONS) for (const w of o.words) expect(formProblems(`Annual ${o.text} ${w}`), o.text).toEqual([]);
    for (const p of FEUD_PLACES) expect(formProblems(`${p.text} Grudge`), p.text).toEqual([]);
    for (const o of FEUD_OBJECTS) expect(formProblems(`${o} Affair`), o).toEqual([]);
    for (const s of STIPULATIONS) expect(formProblems(s.name), s.name).toEqual([]);
    for (const r of REGION_IDS) {
      for (const d of REGION_DESCRIPTORS[r]) for (const f of PROMOTION_FORMS) expect(formProblems(`${d} ${f.value}`), d).toEqual([]);
    }
  });

  it('cities: unique per state, valid tiers, enough per region for several distinct loops', () => {
    expect(new Set(CITIES.map((c) => `${c.name}/${c.state}`)).size).toBe(CITIES.length);
    for (const region of REGION_IDS) {
      const cities = citiesInRegion(region);
      expect(cities.length, region).toBeGreaterThanOrEqual(20);
      expect(cities.filter((c) => c.tier === 'town').length, region).toBeGreaterThanOrEqual(5);
      expect(cities.filter((c) => c.tier === 'large' || c.tier === 'metro').length, region).toBeGreaterThanOrEqual(2);
      for (const c of cities) expect(CITY_TIERS).toContain(c.tier);
    }
  });

  it('city loops have distinct towns, an anchor and a small town', () => {
    for (const region of REGION_IDS) {
      const rng = stream(11, 'town');
      const loops = new Set<string>();
      for (let i = 0; i < 20; i++) {
        const loop = drawCityLoop(rng, region);
        expect(new Set(loop).size).toBe(5);
        expect(['large', 'metro']).toContain(loop[0]!.tier);
        expect(loop.some((c) => c.tier === 'town')).toBe(true);
        loops.add(loop.map((c) => c.name).sort().join('|'));
      }
      expect(loops.size, region).toBeGreaterThanOrEqual(15);
    }
  });
});

// ---- determinism -----------------------------------------------------------

describe('determinism', () => {
  it('the same stream state gives identical output for every generator', () => {
    for (const region of REGION_IDS) expect(sampleWorld(42, region)).toEqual(sampleWorld(42, region));
  });

  it('different seeds give different people', () => {
    expect(sampleWorld(1, 'greatLakes').people).not.toEqual(sampleWorld(2, 'greatLakes').people);
  });

  it('the uniqueness helper is deterministic for the same state and taken set', () => {
    const taken = new Set(sampleWorld(5, 'texas').people);
    const a = generateUniquePersonName(stream(9), ctxOf('texas'), taken);
    const b = generateUniquePersonName(stream(9), ctxOf('texas'), taken);
    expect(a).toEqual(b);
    expect(taken.has(a.full)).toBe(false);
  });

  it('property: replaying a stream reproduces every name', () => {
    fc.assert(
      fc.property(fc.nat({ max: 2 ** 31 }), fc.constantFrom(...REGION_IDS), (seed, region) => {
        expect(sampleWorld(seed, region)).toEqual(sampleWorld(seed, region));
      }),
      { numRuns: 40 },
    );
  });
});

// ---- coherence -------------------------------------------------------------

/** First names that belong only to one culture's heritage pool (not shared, not Americanized). */
function heritageOnlyFirst(sex: 'male' | 'female'): Map<string, CultureId> {
  const owners = new Map<string, Set<CultureId>>();
  for (const id of CULTURE_IDS) {
    for (const n of (sex === 'male' ? CULTURES[id].male : CULTURES[id].female).names) {
      if (!owners.has(n)) owners.set(n, new Set());
      owners.get(n)!.add(id);
    }
  }
  const american = sex === 'male' ? AMERICAN_FIRST_MALE : AMERICAN_FIRST_FEMALE;
  const out = new Map<string, CultureId>();
  for (const [n, set] of owners) if (set.size === 1 && !american.has(n)) out.set(n, [...set][0]!);
  return out;
}

describe('heritage coherence', () => {
  const people: PersonName[] = [];
  const rng = stream(2024);
  for (let i = 0; i < 10_000; i++) {
    const region = REGION_IDS[i % REGION_IDS.length]!;
    people.push(generatePersonName(rng, ctxOf(region), { sex: i % 7 === 0 ? 'female' : 'male' }));
  }

  it('every one of 10,000 people pairs a first and last name from one culture (or its Americanized pattern)', () => {
    for (const p of people) {
      expect(isCoherentPair(p.first, p.last, p.culture, p.sex), p.full).toBe(true);
      expect(coherentCultures(p.first, p.last, p.sex).length, p.full).toBeGreaterThan(0);
      if (p.pattern === 'americanized') {
        expect(CULTURES[p.culture].americanizedFirstChance).toBeGreaterThan(0);
        expect((p.sex === 'male' ? AMERICAN_FIRST_MALE : AMERICAN_FIRST_FEMALE).has(p.first), p.full).toBe(true);
      } else {
        expect((p.sex === 'male' ? CULTURES[p.culture].male : CULTURES[p.culture].female).has(p.first), p.full).toBe(true);
      }
      expect(p.full).toBe(`${p.first} ${p.last}`);
    }
  });

  it('a heritage-specific first name always comes with a surname of that heritage ("Jose Wong" never happens)', () => {
    const male = heritageOnlyFirst('male');
    const female = heritageOnlyFirst('female');
    for (const p of people) {
      const owner = (p.sex === 'male' ? male : female).get(p.first);
      if (owner) expect(CULTURES[owner].surnames.has(p.last), p.full).toBe(true);
    }
    expect(coherentCultures('Jose', 'Wong')).toEqual([]);
    expect(coherentCultures('Giuseppe', 'Kowalski')).toEqual([]);
    expect(coherentCultures('Frank', 'Kowalski')).toEqual(['polish']);
  });

  it('weights heritage by region', () => {
    const share = (region: RegionId, ids: readonly CultureId[]) => {
      const r = stream(77);
      let hits = 0;
      for (let i = 0; i < 4000; i++) if (ids.includes(generatePersonName(r, ctxOf(region)).culture)) hits++;
      return hits / 4000;
    };
    expect(share('texas', ['mexicanAmerican'])).toBeGreaterThan(0.18);
    expect(share('northeast', ['mexicanAmerican'])).toBeLessThan(0.01);
    expect(share('northeast', ['irish', 'italian'])).toBeGreaterThan(0.25);
    expect(share('greatLakes', ['polish'])).toBeGreaterThan(0.07);
    expect(share('plains', ['german', 'scandinavian'])).toBeGreaterThan(0.25);
    expect(share('south', ['blackAmerican'])).toBeGreaterThan(0.2);
    expect(share('south', ['japaneseAmerican', 'chineseAmerican', 'portuguese'])).toBe(0);
  });

  it('honours a forced culture and sex', () => {
    const r = stream(3);
    for (let i = 0; i < 200; i++) {
      const p = generatePersonName(r, ctxOf('south'), { culture: 'greek', sex: 'female' });
      expect(p.culture).toBe('greek');
      expect(isCoherentPair(p.first, p.last, 'greek', 'female')).toBe(true);
    }
  });
});

// ---- non-repetition ----------------------------------------------------------

describe('non-repetition', () => {
  it('a 30-year world of 400 people per region has no repeated names with the uniqueness helper', () => {
    for (const region of REGION_IDS) {
      const rng = stream(31, 'talent');
      const taken = new Set<string>();
      for (let i = 0; i < 400; i++) taken.add(generateUniquePersonName(rng, ctxOf(region), taken).full);
      expect(taken.size).toBe(400);
    }
  });

  it('even without the helper, duplicate full names are rare (≤ 2% of 400 draws in any region)', () => {
    for (const region of REGION_IDS) {
      const rng = stream(8);
      const seen = new Set<string>();
      let dupes = 0;
      for (let i = 0; i < 400; i++) {
        const n = generatePersonName(rng, ctxOf(region)).full;
        if (seen.has(n)) dupes++;
        seen.add(n);
      }
      expect(dupes / 400, region).toBeLessThanOrEqual(0.02);
    }
  });

  it('no first name or surname dominates a roster (most common ≤ 6% and ≤ 4% of 400)', () => {
    for (const region of REGION_IDS) {
      const rng = stream(19);
      const firsts = new Map<string, number>();
      const lasts = new Map<string, number>();
      for (let i = 0; i < 400; i++) {
        const p = generatePersonName(rng, ctxOf(region));
        firsts.set(p.first, (firsts.get(p.first) ?? 0) + 1);
        lasts.set(p.last, (lasts.get(p.last) ?? 0) + 1);
      }
      expect(Math.max(...firsts.values()) / 400, region).toBeLessThanOrEqual(0.06);
      expect(Math.max(...lasts.values()) / 400, region).toBeLessThanOrEqual(0.04);
    }
  });

  it('a single heritage can supply 2,000 unique names in a row', () => {
    for (const culture of ['anglo', 'irish', 'italian', 'mexicanAmerican', 'blackAmerican'] as const) {
      const rng = stream(4);
      const taken = new Set<string>();
      for (let i = 0; i < 2000; i++) taken.add(generateUniquePersonName(rng, ctxOf('midAtlantic'), taken, { culture }).full);
      expect(taken.size).toBe(2000);
    }
  }, 20_000); // 10,000 names: over vitest's 5 s default on a slower machine

  it('venues and ring names can be made unique too', () => {
    const rng = stream(6);
    const venues = new Set<string>();
    for (let i = 0; i < 150; i++) venues.add(generateUniqueVenueName(rng, ctxOf('midSouth'), venues, { tier: 'city' }).name);
    expect(venues.size).toBe(150);
    const rings = new Set<string>();
    for (let i = 0; i < 150; i++) {
      const p = generatePersonName(rng, ctxOf('texas'));
      rings.add(generateUniqueRingName(rng, ctxOf('texas'), p, rings, { alignment: i % 2 ? 'heel' : 'face' }).display);
    }
    expect(rings.size).toBe(150);
  });

  it('drawUnique compares names case- and punctuation-insensitively, and throws when exhausted', () => {
    const rng = stream(1);
    expect(() => drawUnique(rng, new Set(['JACK  DOLAN']), () => 'Jack Dolan', (x) => x, 10)).toThrow(/no unused name/);
  });
});

// ---- blocklists ----------------------------------------------------------------

describe('blocklists', () => {
  it('matcher self-test: catches real people, ring names, organizations, venues and events', () => {
    expect(isBlockedPersonName('lou thesz')).toBe(true);
    expect(isBlockedPersonName('Verne GAGNE')).toBe(true);
    expect(isBlockedPersonName('George Washington')).toBe(true);
    expect(isBlockedRingName('"Killer" Walter Kowalski')).toBe(true);
    expect(isBlockedRingName('Killer Kowalski')).toBe(true);
    expect(isBlockedRingName('"Nature Boy" Jack Dolan')).toBe(true);
    expect(isBlockedRingName('The Sheik')).toBe(true);
    expect(isBlockedRingName('Sailor Art Thomas')).toBe(true);
    expect(isBlockedRingName('Baron Kurt von Hess')).toBe(true);
    expect(isBlockedRingName('The Crimson Executioner')).toBe(false);
    expect(isBlockedRingName('"Iron" Jack Dolan')).toBe(false);
    expect(isBlockedPromotionName('Gulf Coast Championship Wrestling')).toBe(true);
    expect(isBlockedPromotionName('Tri-State Wrestling Alliance')).toBe(true);
    expect(isBlockedPromotionName('Big Sky NWA Club')).toBe(true);
    expect(isBlockedPromotionName('Tidewater Wrestling Alliance', 'TWA')).toBe(true);
    expect(isBlockedPromotionName('Big Sky Sports Club', 'BSSC')).toBe(false);
    expect(isBlockedVenueName('Madison Square Garden')).toBe(true);
    expect(isBlockedVenueName('Kiel Memorial Auditorium')).toBe(true);
    expect(isBlockedVenueName('Municipal Auditorium')).toBe(true);
    expect(isBlockedVenueName('Harlan Memorial Coliseum')).toBe(false);
    expect(isBlockedEventName('Great American Bash')).toBe(true);
    expect(isBlockedEventName('Harvest Moon Spectacular')).toBe(false);
  });

  it('no generated name in a large sweep matches any blocklist', () => {
    for (let seed = 0; seed < 60; seed++) {
      for (const region of REGION_IDS) {
        const w = sampleWorld(seed, region);
        for (const n of w.people) expect(isBlockedPersonName(n), n).toBe(false);
        for (const n of w.rings) {
          expect(isBlockedRingName(n), n).toBe(false);
          expect(PEOPLE_KEYS.has(nameKey(n)), n).toBe(false);
          expect(RING_KEYS.has(nameKey(n)) || RING_KEYS.has(stripThe(nameKey(n))), n).toBe(false);
        }
        for (const n of w.venues) expect(isBlockedVenueName(n), n).toBe(false);
        for (const n of w.promotions) expect(isBlockedPromotionName(n), n).toBe(false);
        for (const n of [...w.shows, ...w.feuds]) expect(isBlockedEventName(n), n).toBe(false);
      }
    }
  });

  it('no generated name exactly equals a curated real name (independent exact-match check)', () => {
    const all = keys([...REAL_WRESTLING_PEOPLE, ...REAL_FAMOUS_PEOPLE, ...REAL_RING_NAMES, ...REAL_PROMOTIONS, ...REAL_VENUES, ...REAL_EVENTS]);
    const rng = stream(99);
    for (let i = 0; i < 3000; i++) {
      const region = REGION_IDS[i % REGION_IDS.length]!;
      const ctx = ctxOf(region);
      const p = generatePersonName(rng, ctx);
      const names = [
        p.full,
        generateRingName(rng, ctx, p, { alignment: i % 2 ? 'heel' : 'face' }).display,
        generateVenueName(rng, ctx).name,
        generatePromotionName(rng, ctx).name,
        generateShowName(rng, ctx, { kind: 'tentpole' }).name,
      ];
      for (const n of names) expect(all.has(nameKey(n)), n).toBe(false);
    }
  });
});

// ---- nonsense guard -------------------------------------------------------------

function checkRing(ring: RingName, person: PersonName, ctx: NamingContext, alignment: Alignment) {
  expect(formProblems(ring.display), ring.display).toEqual([]);
  expect(ring.alignment).toBe(alignment);
  if (ring.style === 'foreignMenace') expect(alignment).toBe('heel');
  if (ring.masked) expect(ring.usesLegalName).toBe(false);
  if (ring.usesLegalName) expect(nameKey(ring.display)).toContain(nameKey(person.last));
  else expect(ring.decoration).toBeUndefined();
  const d = ring.decoration;
  if (d?.kind === 'nickname' || d?.kind === 'moniker') {
    const def = NICKNAMES.find((n) => n.text === d.text)!;
    expect(nicknameFits(def, d.kind === 'nickname' ? 'quoted' : 'moniker', person, ctx, alignment), ring.display).toBe(true);
  }
  if (d?.kind === 'title') {
    const def = TITLES.find((t) => t.text === d.text)!;
    expect(titleFits(def, person, ctx, alignment), ring.display).toBe(true);
  }
  // at most one decoration: a nickname-styled name has no title or moniker word in front of the quotes
  if (ring.style === 'nickname') expect(ring.display.startsWith('"')).toBe(true);
}

describe('nonsense guard', () => {
  it('formProblems flags repeated words, bad capitals and spacing', () => {
    expect(hasDuplicateWord('Iron Iron Jack')).toBe(true);
    expect(hasDuplicateWord('The Courthouse Steps Grudge of the Year')).toBe(false);
    expect(formProblems('"Iron" Iron Jack')).toContain('repeated word');
    expect(formProblems('jack dolan').length).toBeGreaterThan(0);
    expect(formProblems('Jack  Dolan')).toContain('double space');
    expect(formProblems(' Jack Dolan')).toContain('leading or trailing space');
    expect(formProblems('"Iron Jack Dolan')).toContain('unbalanced quotes');
    for (const ok of ['"Iron" Jack Dolan', "Sean O'Malley", 'Aurelio De la Garza', 'Baron Kurt von Stahlberg', "St. Patrick's Night Gala", 'Boxer vs. Wrestler', 'Mr. Midnight']) {
      expect(formProblems(ok), ok).toEqual([]);
    }
  });

  it('every ring name follows the pairing rules across many people, regions and alignments', () => {
    const rng = stream(123);
    const styles = new Set<string>();
    for (let i = 0; i < 6000; i++) {
      const region = REGION_IDS[i % REGION_IDS.length]!;
      const ctx = ctxOf(region);
      const alignment: Alignment = i % 3 === 0 ? 'face' : 'heel';
      const person = generatePersonName(rng, ctx);
      const ring = generateRingName(rng, ctx, person, { alignment });
      styles.add(ring.style);
      checkRing(ring, person, ctx, alignment);
    }
    expect(styles.size).toBe(7);
  });

  it('faces never get heel-only decorations; heritage nicknames only fit their heritage', () => {
    const rng = stream(55);
    for (let i = 0; i < 3000; i++) {
      const ctx = ctxOf(REGION_IDS[i % REGION_IDS.length]!);
      const person = generatePersonName(rng, ctx);
      const ring = generateRingName(rng, ctx, person, { alignment: 'face', style: i % 2 ? 'nickname' : 'moniker' });
      const def = NICKNAMES.find((n) => n.text === ring.decoration?.text);
      expect(def?.align).not.toBe('heel');
      if (def?.cultures) expect(def.cultures).toContain(person.culture);
    }
  });

  it('every forced style works for every alignment it supports', () => {
    const rng = stream(8);
    const person = generatePersonName(rng, ctxOf('texas'), { culture: 'german' });
    for (const style of ['real', 'nickname', 'moniker', 'title', 'theNoun', 'masked'] as const) {
      for (const alignment of ['face', 'heel'] as const) checkRing(generateRingName(rng, ctxOf('texas'), person, { alignment, style }), person, ctxOf('texas'), alignment);
    }
    expect(generateRingName(rng, ctxOf('texas'), person, { alignment: 'heel', style: 'foreignMenace' }).persona).toBeDefined();
    expect(() => generateRingName(rng, ctxOf('texas'), person, { alignment: 'face', style: 'foreignMenace' })).toThrow();
  });

  it('venue, promotion, territory, show and feud names are well formed and suit the context', () => {
    for (let seed = 0; seed < 40; seed++) {
      for (const region of REGION_IDS) {
        const w = sampleWorld(seed, region);
        for (const n of [...w.people, ...w.venues, ...w.promotions, ...w.shows, ...w.feuds, ...w.stipulations]) expect(formProblems(n), n).toEqual([]);
        for (const t of w.territories) expect(t).toMatch(/^the [A-Z][\w' -]+ (circuit|loop|territory|run|swing|wheel)$/);
        for (const n of [...w.venues, ...w.territories.map((t) => t.slice(4))]) expect(startsWithCity(n), n).toBe(false);
        const rng = stream(seed, 'ai');
        for (let i = 0; i < 6; i++) {
          const pr = generatePromotionName(rng, ctxOf(region));
          // regional and corporate names never start with a city; a promoter's surname may coincide with one ("Jackson Promotions")
          if (pr.form !== 'promoter') expect(startsWithCity(pr.name), pr.name).toBe(false);
        }
      }
    }
  });

  it('regional occasions only appear in their regions', () => {
    const regional = OCCASIONS.filter((o) => o.regions);
    for (const region of REGION_IDS) {
      const rng = stream(13);
      for (let i = 0; i < 300; i++) {
        const name = generateShowName(rng, ctxOf(region), { kind: 'major' }).name;
        const occ = regional.find((o) => name.includes(o.text));
        if (occ) expect(occ.regions, name).toContain(region);
      }
    }
  });
});

// ---- property tests ----------------------------------------------------------

describe('properties over seeds', () => {
  const arb = fc.record({ seed: fc.nat({ max: 2 ** 31 }), region: fc.constantFrom(...REGION_IDS), alignment: fc.constantFrom<Alignment>('face', 'heel') });

  it('people are coherent, not famous, well formed', () => {
    fc.assert(
      fc.property(arb, ({ seed, region }) => {
        const rng = stream(seed);
        for (let i = 0; i < 25; i++) {
          const p = generatePersonName(rng, ctxOf(region));
          expect(isCoherentPair(p.first, p.last, p.culture)).toBe(true);
          expect(isBlockedPersonName(p.full)).toBe(false);
          expect(formProblems(p.full)).toEqual([]);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('ring names obey the pairing rules and never hit the blocklist', () => {
    fc.assert(
      fc.property(arb, ({ seed, region, alignment }) => {
        const rng = stream(seed);
        const ctx = ctxOf(region);
        for (let i = 0; i < 25; i++) {
          const p = generatePersonName(rng, ctx);
          const ring = generateRingName(rng, ctx, p, { alignment });
          checkRing(ring, p, ctx, alignment);
          expect(isBlockedRingName(ring.display)).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('places and organizations are well formed and never real', () => {
    fc.assert(
      fc.property(arb, ({ seed, region }) => {
        const rng = stream(seed);
        const ctx = ctxOf(region);
        for (let i = 0; i < 10; i++) {
          const v = generateVenueName(rng, ctx, { tier: CITY_TIERS[i % 4]! }).name;
          const pr = generatePromotionName(rng, ctx);
          const s = generateShowName(rng, ctx, { kind: (['weekly', 'major', 'tentpole'] as const)[i % 3]! }).name;
          const f = generateFeudName(rng, ctx).name;
          for (const n of [v, pr.name, s, f]) expect(formProblems(n), n).toEqual([]);
          expect(isBlockedVenueName(v)).toBe(false);
          expect(isBlockedPromotionName(pr.name, pr.abbreviation)).toBe(false);
          expect(isBlockedEventName(s) || isBlockedEventName(f)).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });
});
