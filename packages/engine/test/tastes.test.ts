/**
 * Towns with tastes (I418): every world deals each town one love and one hate, and a night is scored on five opposite
 * pairs. The pure rule, away from the tick.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, TASTE, TASTE_OF, TASTE_PAIRS, TASTE_YARD, boutAxes, createDraftWorld, dealTaste, generateDraftPool,
  officeDraft, rankOf, smartOf, tastePoints, tasteScore, tasteShare, withTastes, type Taste, type TasteBout, type TastePair, type TasteScore, type World,
} from '../src/index';

const c = loadPinnedConstants();
const TASTES = Object.keys(TASTE_OF) as Taste[];
const MEANS = Object.fromEntries(TASTE_PAIRS.map((p) => [p, TASTE_YARD.loop[p].mean])) as TasteScore;
const at = (pair: TastePair, v: number): TasteScore => ({ ...MEANS, [pair]: v });
const bout = (o: Partial<TasteBout> = {}): TasteBout => ({ styles: ['technical', 'brawler'], alignments: ['face', 'heel'], winner: 0, rank: [0, 0], feud: false, metRecently: true, ...o });

describe('the deal', () => {
  it('gives a love and a hate from two different pairs, the same each time', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 2000; seed++) {
      const t = dealTaste(seed, 'T-B');
      kinds.add(`${t.love}/${t.hate}`);
      expect(TASTE_OF[t.love].pair).not.toBe(TASTE_OF[t.hate].pair);
    }
    expect(kinds.size).toBe(80);
    expect(dealTaste(7, 'T-B')).toEqual(dealTaste(7, 'T-B'));
  });

  it('gives every taste its turn, and each town its own', () => {
    const loves = new Map<Taste, number>();
    let same = 0;
    for (let seed = 1; seed <= 2000; seed++) {
      const a = dealTaste(seed, 'T-A'), b = dealTaste(seed, 'T-B');
      loves.set(a.love, (loves.get(a.love) ?? 0) + 1);
      if (a.love === b.love) same++;
    }
    for (const t of TASTES) expect(loves.get(t)!).toBeGreaterThan(140); // a tenth of 2,000 is 200
    expect(same).toBeGreaterThan(140);
    expect(same).toBeLessThan(260);
  });
});

describe('one bout', () => {
  it('reads styles, and match types count over them', () => {
    expect(boutAxes(bout({ styles: ['technical', 'aerial'] })).style).toBe(1);
    expect(boutAxes(bout({ styles: ['brawler', 'power'] })).style).toBe(-1);
    expect(boutAxes(bout({ styles: ['technical', 'power'] })).style).toBe(0);
    expect(boutAxes(bout({ styles: ['aerial', 'allRounder'] })).style).toBe(0.5);
    expect(boutAxes(bout({ styles: ['brawler', 'power'], stip: 'falls' })).style).toBe(1);
    expect(boutAxes(bout({ styles: ['technical', 'aerial'], stip: 'cage' })).style).toBe(-1);
    expect(boutAxes(bout({ styles: ['technical', 'aerial'], stip: 'nodq' })).style).toBe(-1);
  });

  it('counts a side only when a face and a heel meet and somebody wins', () => {
    expect(boutAxes(bout()).side).toBe(1);
    expect(boutAxes(bout({ winner: 1 })).side).toBe(-1);
    expect(boutAxes(bout({ winner: null })).side).toBe(0);
    expect(boutAxes(bout({ alignments: ['face', 'face'] })).side).toBe(0);
    expect(boutAxes(bout({ alignments: ['heel', 'face'] })).side).toBe(-1);
  });

  it('reads names and the story between the two', () => {
    expect(boutAxes(bout({ rank: [1, 0] })).names).toBe(0.5);
    expect(boutAxes(bout({ feud: true, metRecently: true })).story).toBe(1);
    expect(boutAxes(bout({ metRecently: true })).story).toBe(0);
    expect(boutAxes(bout({ metRecently: false })).story).toBe(-1);
  });

  it('ranks a wrestler from the bottom of the roster to the top', () => {
    const roster = [10, 20, 30, 40, 50];
    expect(roster.map((x) => rankOf(x, roster))).toEqual([-1, -0.5, 0, 0.5, 1]);
    expect(rankOf(10, [10])).toBe(0);
  });
});

describe('a night', () => {
  it('weighs the main event most and counts the promos', () => {
    const wrestling = bout({ styles: ['technical', 'aerial'] }), fight = bout({ styles: ['brawler', 'power'] });
    const top = tasteScore([fight, fight, fight, fight, fight, wrestling], 3, c), bottom = tasteScore([wrestling, fight, fight, fight, fight, fight], 3, c);
    expect(top.style).toBeGreaterThan(bottom.style);
    expect(top.style).toBeCloseTo((c.W_POS_MAIN - c.W_POS_SEMI - c.W_POS_THIRD - c.W_POS_FOURTH - c.W_POS_FIFTH - c.W_POS_OPENER) / (c.W_POS_MAIN + c.W_POS_SEMI + c.W_POS_THIRD + c.W_POS_FOURTH + c.W_POS_FIFTH + c.W_POS_OPENER), 10);
    expect(top.talk).toBe(3);
  });

  it('an ordinary card moves nobody and opposite tastes pull opposite ways', () => {
    for (const t of TASTES) expect(tasteShare(t, MEANS)).toBeCloseTo(0, 10);
    expect(tasteShare('heels', at('side', -1))).toBeGreaterThan(0.95);
    expect(tasteShare('faces', at('side', -1))).toBe(0);
    expect(tasteShare('talk', at('talk', 5))).toBe(1);
    expect(tasteShare('action', at('talk', 0))).toBeGreaterThan(0.85);
    const night = at('side', -1);
    expect(tastePoints({ love: 'heels', hate: 'talk' }, night)).toBeCloseTo(-tastePoints({ love: 'talk', hate: 'heels' }, night), 10);
    // What he can hardly give counts for more when he does.
    expect(tastePoints({ love: 'fresh', hate: 'talk' }, at('story', -1))).toBeGreaterThan(2 * tastePoints({ love: 'heels', hate: 'talk' }, night));
    expect(tastePoints({ love: 'heels', hate: 'talk' }, night)).toBeGreaterThan(0);
  });

  it('judges a big Saturday against his usual Saturday, which has no promos', () => {
    const saturday = Object.fromEntries(TASTE_PAIRS.map((p) => [p, TASTE_YARD.big[p].mean])) as TasteScore;
    for (const t of TASTES) expect(tasteShare(t, saturday, 'big')).toBeCloseTo(0, 10);
    expect(saturday.talk).toBe(0);
    expect(tasteShare('action', saturday)).toBeGreaterThan(0.85);
    expect(tastePoints({ love: 'action', hate: 'talk' }, saturday, 'big')).toBeCloseTo(0, 10);
    expect(tasteShare('talk', { ...saturday, talk: 2 }, 'big')).toBeGreaterThan(0.5);
  });

  it('a full night of a love, with none of a hate, is about the most a night can do', () => {
    for (const love of TASTES) for (const hate of TASTES) {
      if (TASTE_OF[love].pair === TASTE_OF[hate].pair) continue;
      for (const v of [-9, 9]) for (const p of TASTE_PAIRS) for (const show of ['loop', 'big'] as const) expect(Math.abs(tastePoints({ love, hate }, at(p, v), show))).toBeLessThan(TASTE.NIGHT[love] + TASTE.NIGHT[hate]);
    }
  });
});

describe('a town in the world', () => {
  it('cheap finishes follow the taste', () => {
    expect(smartOf({ love: 'wrestling', hate: 'faces' })).toBe(75);
    expect(smartOf({ love: 'talk', hate: 'fight' })).toBe(75);
    expect(smartOf({ love: 'fight', hate: 'talk' })).toBe(35);
    expect(smartOf({ love: 'faces', hate: 'wrestling' })).toBe(35);
    expect(smartOf({ love: 'faces', hate: 'talk' })).toBeUndefined();
  });

  it('the flag deals every town and changes nothing else', () => {
    const pool = generateDraftPool({ seed: 11, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c), scenarioId: STANDARD_SCENARIO }, c);
    const start = (townRules?: World['townRules']) => createDraftWorld(pool, officeDraft(pool, 'booker'), c, { style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, ...(townRules ? { townRules } : {}) });
    const plain = start(), dealt = start('tastes-v1');
    expect(dealt.townRules).toBe('tastes-v1');
    expect(plain.townRules).toBeUndefined();
    for (const t of dealt.towns) {
      expect(t.taste).toEqual(dealTaste(11, t.id));
      expect(t.smart).toBe(smartOf(t.taste!));
      expect('smart' in t).toBe(smartOf(t.taste!) !== undefined);
    }
    const bare = (w: World) => ({ ...w, townRules: undefined, towns: w.towns.map(({ smart: _s, taste: _t, ...t }) => t) });
    expect(bare(dealt)).toEqual(bare(plain));
    expect(withTastes(dealt)).toEqual(dealt);
  });
});
