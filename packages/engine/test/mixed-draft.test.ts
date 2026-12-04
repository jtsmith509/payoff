/**
 * Build 2's first cycle (D143): the mixed draft (recipe 3) replays, its six women fill curated slots on the pool's own
 * tier cuts, the Booker's picks balance division, side and cost, the warm-up books only legal pairs, and the women's
 * prospect stream arrives on its rhythm whatever the week's decisions. Recipe 2 and every older world are unchanged.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, MIXED, RULESET_VERSION, STANDARD_SCENARIO, billedWomanName, canonical, createDraftWorld, divisionOf, draftCover,
  draftFingerprint, draftProblem, draftSpend, drawWomanName, generateDraftPool, officeDraft,
  RngStream, WOMEN_MONIKERS, WOMEN_NICKNAMES, WOMEN_TITLES, decorate, seedIndexedStream, tick, womanNameUsable, worldHash, type SimHooks, type World,
} from '../src/index';
import { BLOCKED_NICKNAMES, isBlockedPersonName, isBlockedRingName } from '../src/gen/naming/blocklist';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const pool = generateDraftPool(id(1), c, { recipe: 3 });
const div = (cid: string) => divisionOf(pool.characters.find((ch) => ch.id === cid));
const women = pool.candidates.filter((x) => x.division === 'women');
const men = pool.candidates.filter((x) => x.division === 'men');
const count = (xs: typeof women, t: string) => xs.filter((x) => x.tier === t).length;

describe('the mixed pool (recipe 3)', () => {
  it('is 22 men and 6 women, every wrestler with a division, on the pool\'s 6 / 12 / 10 tiers', () => {
    expect(pool.version).toBe(3);
    expect(pool.candidates).toHaveLength(DRAFT.POOL_SIZE);
    expect(men).toHaveLength(MIXED.MEN);
    expect(women).toHaveLength(6);
    for (const x of pool.candidates) expect(pool.characters.find((ch) => ch.id === x.id)!.division).toBe(x.division);
    expect(pool.characters.filter((ch) => ch.source === 'staff').every((ch) => ch.division === undefined)).toBe(true);
    expect(['star', 'regular', 'prospect'].map((t) => count(pool.candidates as typeof women, t))).toEqual([6, 12, 10]);
    expect(pool.divisions).toEqual(MIXED.DIVISIONS);
  });
  it('fills the women\'s curated slots in every sampled territory: 1 star, 3 regulars, 2 prospects, three faces and three heels', () => {
    for (let seed = 1001; seed <= 1012; seed++) {
      const p = seed === 1001 ? pool : generateDraftPool(id(seed), c, { recipe: 3, typicalWeeklyGain: 3 });
      const w = p.candidates.filter((x) => x.division === 'women');
      expect(['star', 'regular', 'prospect'].map((t) => count(w, t)), `seed ${seed}`).toEqual([1, 3, 2]);
      expect(['star', 'regular', 'prospect'].map((t) => count(p.candidates as typeof w, t)), `seed ${seed}`).toEqual([6, 12, 10]);
      expect(w.filter((x) => p.wrestlers[x.id]!.alignment === 'face')).toHaveLength(3);
      // Who fills the slots varies by territory.
      if (seed > 1001) expect(w.map((x) => p.wrestlers[x.id]!.name)).not.toEqual(women.map((x) => pool.wrestlers[x.id]!.name));
    }
  });
  it('counts the closest-miss fallback, which replays and stays legal but can fill a slot off its tier (Codex R15)', () => {
    expect(pool.womenFallbacks).toBe(0);
    // A forced cap: six draws, so the bands can't all fill and the closest misses take the rest.
    let offTier = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const p = generateDraftPool(id(seed), c, { recipe: 3, typicalWeeklyGain: 3, drawCap: 6 });
      const again = generateDraftPool(id(seed), c, { recipe: 3, typicalWeeklyGain: 3, drawCap: 6 });
      const w = p.candidates.filter((x) => x.division === 'women');
      expect(p.womenFallbacks, `seed ${seed}`).toBeGreaterThan(0);
      expect(again.fingerprint).toBe(p.fingerprint);
      expect(worldHash(createDraftWorld(again, officeDraft(again, 'booker'), c))).toBe(worldHash(createDraftWorld(p, officeDraft(p, 'booker'), c)));
      expect(draftProblem(p, officeDraft(p, 'booker'))).toBeNull();
      expect(w).toHaveLength(6);
      expect(w.filter((x) => p.wrestlers[x.id]!.alignment === 'face')).toHaveLength(3);
      // The pool's tiers are cut across everyone, so they hold; the women's split is what can move.
      expect(['star', 'regular', 'prospect'].map((t) => count(p.candidates as typeof w, t))).toEqual([6, 12, 10]);
      if (['star', 'regular', 'prospect'].map((t) => count(w, t)).join('/') !== '1/3/2') offTier++;
    }
    expect(offTier).toBeGreaterThan(0);
  });
  it('replays: the same seed makes the same pool and fingerprint, and the fingerprint checks itself', () => {
    const again = generateDraftPool(id(1), c, { recipe: 3 });
    expect(again.fingerprint).toBe(pool.fingerprint);
    expect(again.wrestlers).toEqual(pool.wrestlers);
    expect(draftFingerprint(pool, 3)).toBe(pool.fingerprint);
    expect(generateDraftPool(id(2), c, { recipe: 3 }).fingerprint).not.toBe(pool.fingerprint);
  });
  it('pins its fingerprint (the browser suite checks the same value in Chromium)', () => {
    expect(pool.fingerprint).toBe(MIXED_FIXTURE);
  });
  it('fingerprints divisions, billed names, the setup and the recipe versions', () => {
    const w0 = women[0]!.id;
    const swap = { ...pool, characters: pool.characters.map((ch) => (ch.id === w0 ? { ...ch, division: 'men' as const } : ch)) };
    expect(draftFingerprint(swap, 3)).not.toBe(pool.fingerprint);
    const billed = { ...pool, wrestlers: { ...pool.wrestlers, [w0]: { ...pool.wrestlers[w0]!, ringName: 'Someone Else' } } };
    expect(draftFingerprint(billed, 3)).not.toBe(pool.fingerprint);
    const stream = { ...pool, divisions: { ...pool.divisions!, prospects: { ...pool.divisions!.prospects, every: 7 } } };
    expect(draftFingerprint(stream, 3)).not.toBe(pool.fingerprint);
    expect(draftFingerprint({ ...pool, reference: [...pool.reference!].reverse() }, 3)).not.toBe(pool.fingerprint);
  });
  it('writes numbers in millionths, so a last-digit difference can\'t move the hash', () => {
    expect(canonical({ b: 0.1 + 0.2, a: 3, z: undefined })).toEqual({ a: 3, b: '~300000' });
    expect(JSON.stringify(canonical({ x: 1.0000000000000002 }))).toBe(JSON.stringify(canonical({ x: 1 })));
    expect(canonical([0.30000000000000004])).toEqual(canonical([0.3]));
  });
  it('leaves recipe 2 as it was: no divisions anywhere', () => {
    const p2 = generateDraftPool(id(1), c, { recipe: 2 });
    expect(p2.version).toBe(2);
    expect(p2.divisions).toBeUndefined();
    expect(p2.characters.every((ch) => ch.division === undefined)).toBe(true);
    expect(p2.candidates.every((x) => x.division === undefined)).toBe(true);
    expect(createDraftWorld(p2, officeDraft(p2, 'booker'), c).divisions).toBeUndefined();
  });
});

describe('the women\'s names', () => {
  it('are original: no real person\'s legal or billed name, well formed, unbilled and no shared gimmick word', () => {
    const billed = Object.values(pool.wrestlers).map((x) => x.ringName!);
    expect(new Set(billed).size).toBe(billed.length);
    for (const x of women) {
      const w = pool.wrestlers[x.id]!;
      expect(isBlockedPersonName(w.name)).toBe(false);
      expect(isBlockedRingName(w.ringName!)).toBe(false);
    }
  });
  it('draw thousands of names without a real one, and bill each side from its own words', () => {
    const r = new RngStream(seedIndexedStream(9, 'test_names', 0));
    const taken = new Set<string>();
    for (let k = 0; k < 2000; k++) { const n = drawWomanName(r, taken); expect(isBlockedPersonName(n)).toBe(false); taken.add(n); }
    const billed = new Set<string>();
    for (const n of [...taken].slice(0, 300)) {
      const x = billedWomanName(r, n, billed.size % 2 ? 'face' : 'heel', billed);
      expect(billed.has(x.display)).toBe(false);
      expect(isBlockedRingName(x.display)).toBe(false);
      billed.add(x.display);
    }
  });
});

describe('the women\'s billed-name words (Codex R15)', () => {
  const legal = (() => {
    const r = new RngStream(seedIndexedStream(11, 'test_names', 0));
    const taken = new Set<string>();
    for (let k = 0; k < 200; k++) taken.add(drawWomanName(r, taken));
    return [...taken];
  })();
  const lists = { nickname: WOMEN_NICKNAMES, title: WOMEN_TITLES, moniker: WOMEN_MONIKERS } as const;
  it('every authored word bills with any legal name, and none is a famous wrestler\'s nickname', () => {
    const blocked = new Set(BLOCKED_NICKNAMES.map((x) => x.toLowerCase()));
    for (const [kind, words] of Object.entries(lists) as Array<[keyof typeof lists, (typeof lists)[keyof typeof lists]]>) {
      for (const w of words) {
        expect(blocked.has(w.text.toLowerCase()), w.text).toBe(false);
        // A word that repeats her own name fails the form check by design, and the draw is made again.
        for (const n of legal.filter((x) => !x.toLowerCase().split(' ').includes(w.text.toLowerCase()))) {
          expect(womanNameUsable(decorate(n, kind, w.text)), `${kind} ${w.text}: ${decorate(n, kind, w.text)}`).toBe(true);
        }
      }
    }
  });
  it('gives each side at least one word of every style', () => {
    for (const words of Object.values(lists)) for (const side of ['face', 'heel'] as const) expect(words.some((w) => w.align === side || w.align === 'any')).toBe(true);
  });
  it('settles for an unbilled name when every draw shares a gimmick word, then for her legal name when every draw is billed', () => {
    const n = legal[0]!;
    const all = Object.values(lists).flatMap((ws) => ws.map((w) => w.text));
    // Her legal name is billed, and every word is in use: no draw is distinct, so the first unbilled one is taken.
    const shares = new Set([n, ...all.map((w) => `${w} Someone`)]);
    for (const side of ['face', 'heel'] as const) {
      const x = billedWomanName(new RngStream(seedIndexedStream(3, 'test_names', 1)), n, side, shares);
      expect(x.display).not.toBe(n);
      expect(shares.has(x.display)).toBe(false);
      expect(womanNameUsable(x.display)).toBe(true);
    }
    // Every name she could draw is billed: the last resort is her legal name.
    const every = new Set([n, ...(Object.entries(lists) as Array<[keyof typeof lists, readonly { text: string }[]]>).flatMap(([k, ws]) => ws.map((w) => decorate(n, k, w.text)))]);
    const x = billedWomanName(new RngStream(seedIndexedStream(3, 'test_names', 2)), n, 'heel', every);
    expect(x).toMatchObject({ display: n, style: 'real', usesLegalName: true });
  });
});

describe('the Booker\'s mixed picks', () => {
  it('take 4 women (1 / 2 / 1, two of each side) and 10 men (2 / 3 / 5), $33,500 of the $35,000, in every sampled pool', () => {
    for (let seed = 1001; seed <= 1012; seed++) {
      const p = generateDraftPool(id(seed), c, { recipe: 3, typicalWeeklyGain: 3 });
      const picks = officeDraft(p, 'booker');
      expect(draftProblem(p, picks)).toBeNull();
      const by = new Map(p.candidates.map((x) => [x.id, x]));
      const w = picks.map((x) => by.get(x)!).filter((x) => x.division === 'women');
      const m = picks.map((x) => by.get(x)!).filter((x) => x.division === 'men');
      expect(['star', 'regular', 'prospect'].map((t) => count(w, t))).toEqual([1, 2, 1]);
      expect(['star', 'regular', 'prospect'].map((t) => count(m, t))).toEqual([2, 3, 5]);
      expect(w.filter((x) => p.wrestlers[x.id]!.alignment === 'face')).toHaveLength(2);
      expect(draftSpend(p, picks).spent).toBe(3_350_000);
    }
  });
  it('show the injury cover: 10 men and 4 women make 7 legal pairs, and one woman out leaves one women\'s bout', () => {
    const picks = officeDraft(pool, 'booker');
    const cover = draftCover(picks.map(div), c.MAX_CARD_MATCHES);
    expect(cover).toEqual({ men: 10, women: 4, pairs: 7, showBouts: 6, menBoutsOneOut: 4, womenBoutsOneOut: 1 });
    expect(draftCover(['men', 'men', 'men'], 6).pairs).toBe(1);
  });
});

describe('the mixed warm-up', () => {
  it('uses a reference of 10 men and 4 women, balanced by side within each division', () => {
    const ref = pool.reference!;
    expect(ref.filter((x) => div(x) === 'men')).toHaveLength(MIXED.REFERENCE_MEN);
    expect(ref.filter((x) => div(x) === 'women')).toHaveLength(MIXED.REFERENCE_WOMEN);
    for (const d of ['men', 'women'] as const) {
      const xs = ref.filter((x) => div(x) === d);
      expect(xs.filter((x) => pool.wrestlers[x]!.alignment === 'face')).toHaveLength(xs.length / 2);
    }
  });
  it('books only legal pairs, both divisions on the card: watched inside the pool\'s own generation (Codex R15)', () => {
    const seen: Array<readonly string[]> = [];
    let chars: World['characters'] = {};
    const watched = generateDraftPool(id(1), c, { recipe: 3, observeWarmup: (r) => { chars = r.world.characters; for (const e of r.events) if (e.type === 'match_result') seen.push(e.participants); } });
    // Watching changes nothing.
    expect(watched.fingerprint).toBe(pool.fingerprint);
    expect(seen.length).toBeGreaterThan(0);
    for (const s of seen) expect(new Set(s.map((x) => divisionOf(chars[x]))).size).toBe(1);
    expect(seen.some((s) => divisionOf(chars[s[0]!]) === 'women')).toBe(true);
    // The warm-up's roster is the reference, not anyone's picks.
    expect(new Set(seen.flat()).size).toBeLessThanOrEqual(pool.reference!.length);
    for (const x of seen.flat()) expect(pool.reference).toContain(x);
  });
});

describe('the women\'s prospect stream', () => {
  const run = (hooks: SimHooks, weeks = 52) => {
    let w: World = createDraftWorld(pool, officeDraft(pool, 'booker'), c);
    const arrivals: string[] = [];
    for (let k = 0; k < weeks && w.status === 'running'; k++) {
      const r = tick(w, { constants: c, hooks });
      for (const e of r.events) {
        if (e.type !== 'arrival') continue;
        const ch = r.world.characters[e.participants[0]!]!;
        // What the stream alone decides: week, legal name, birth week, traits and drawn grade ranges. Her ID, side,
        // billed name and grades' values (a week's development on the roster's shared stream) can follow the decisions.
        const ranges = Object.values(r.world.wrestlers[ch.id]!.grades).map((g) => `${g.floor}/${g.ceiling}`).join(',');
        if (ch.division === 'women') arrivals.push(`${r.world.week} ${ch.name} ${ch.birthWeek} ${JSON.stringify(ch.traits)} ${ranges}`);
        else expect(ch.division).toBe('men');
      }
      w = r.world;
    }
    return { w, arrivals };
  };
  const a = run(DEFAULT_HOOKS);
  it('brings a woman in week 5, then every six weeks: eight in year one', () => {
    expect(a.arrivals.map((x) => Number(x.split(' ')[0]))).toEqual([5, 11, 17, 23, 29, 35, 41, 47]);
    expect(run(DEFAULT_HOOKS).w).toEqual(a.w);
  });
  it('brings the same women whatever the weeks\' decisions', () => {
    // A different office: no refusals, so the weeks run differently.
    const other = run({ ...DEFAULT_HOOKS, refusalCheck: () => ({ refused: false }) });
    expect(worldHash(other.w)).not.toBe(worldHash(a.w));
    expect(other.arrivals).toEqual(a.arrivals);
  });
  it('reserves billed names against the whole record, archived prospects included', () => {
    const all = [...Object.values(a.w.wrestlers), ...a.w.pastProspects.map((x) => x.wrestler)].map((x) => x.ringName ?? x.name);
    expect(new Set(all).size).toBe(all.length);
  });
});

/** Seed 1's mixed pool under the pinned constants. */
const MIXED_FIXTURE = 'bec892f35b097ef1'; // 0.29.0: the warm-up's bouts are judged on the pair's range
