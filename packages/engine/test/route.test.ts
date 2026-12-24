/**
 * How a feud develops (D182 release 1): the booker lays a feud out along one of three routes, each week's beat one he
 * would book that week, and the route he picks is the same however the pair is asked for.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  FEUD_ROUTES, HOLD_RATIO, NEWCOMER_MATCHES, VETERAN_MATCHES, bookerPremise, openPremise, pickRoute, protectedStarsOf, readPremise, routeBeats, routeDraw, routeLead, syntheticBookerView,
  type BookerView, type FeudRoute, type PremiseSubject, type RouteBeat, type RouteWeek,
} from '../src';

const C = loadPinnedConstants();

// W10–W12 the protected top three; W13 (face) and W14 (heel) the feud; W15 a heel close to W14; W16 and W17 well below.
const view = syntheticBookerView({
  week: 10,
  roster: [['face', 60, 60, 50], ['heel', 55, 60, 50], ['face', 50, 60, 50], ['face', 20, 60, 70], ['heel', 15, 60, 62], ['heel', 13, 60, 66], ['heel', 5, 60, 40], ['face', 4, 60, 45]],
});
/** Six weeks of loop main events, then the blowoff on a big card. */
const weeks: RouteWeek[] = [...Array.from({ length: 6 }, (_, k) => ({ week: 10 + k, kind: 'loop' as const, blowoff: false })), { week: 16, kind: 'big', blowoff: true }];
const lay = (v: BookerView, a: string, b: string, route?: FeudRoute): RouteBeat[] => {
  const pick = pickRoute(v, a, b, 7);
  return routeBeats(v, a, b, route ?? pick.route, routeLead(v, a, b, route ?? pick.route, pick), weeks, C);
};
const streak = (beats: readonly RouteBeat[]) => { let best = 1, n = 1; for (let k = 1; k < beats.length; k++) { n = beats[k]!.winner === beats[k - 1]!.winner && beats[k]!.finish === beats[k - 1]!.finish ? n + 1 : 1; best = Math.max(best, n); } return best; };

describe('the booker picks a route (D182)', () => {
  it('a heel and a face: the heel escapes; the bigger heel draw says so', () => {
    expect(pickRoute(view, 'W13', 'W14', 1)).toMatchObject({ route: 'escape', code: 'heel', lead: 'W14', other: 'W13' });
    expect(pickRoute(view, 'W11', 'W12', 1)).toMatchObject({ route: 'escape', code: 'heel_draw', lead: 'W11', other: 'W12' });
  });
  it('a heel who is the much bigger draw holds the face off', () => {
    expect(pickRoute(view, 'W11', 'W13', 1)).toMatchObject({ route: 'hold', code: 'heel_gap', lead: 'W11', other: 'W13' });
    const beats = lay(view, 'W11', 'W13');
    expect(beats.slice(0, -1).every((x) => x.winner === 'W11')).toBe(true);
    expect(beats.at(-1)).toMatchObject({ winner: 'W13', finish: 'clean' });
  });
  it('the same side: a favourite holds on when he is well ahead, and close ones trade', () => {
    expect(pickRoute(view, 'W13', 'W17', 1)).toMatchObject({ route: 'hold', code: 'gap', lead: 'W13', other: 'W17' });
    expect(pickRoute(view, 'W10', 'W12', 1)).toMatchObject({ route: 'trade', code: 'close' });
    expect(13 / 15).toBeGreaterThan(HOLD_RATIO);
  });
  it('a premise picks its own route', () => {
    expect(pickRoute(view, 'W13', 'W14', 1, { kind: 'size', favoured: 'W13' })).toMatchObject({ route: 'escape', lead: 'W14', other: 'W13' });
    expect(pickRoute(view, 'W13', 'W14', 1, { kind: 'oldGuard', favoured: 'W14' })).toMatchObject({ route: 'hold', lead: 'W13', other: 'W14' });
    expect(pickRoute(view, 'W13', 'W14', 1, { kind: 'lastWord', favoured: 'W13' }).route).toBe('trade');
    // A big hero cutting a small heel down: the heel gets away with it, and the hero gets the last one (I502).
    const at = (id: string, alignment: 'face' | 'heel', weightLb: number): PremiseSubject => ({ id, alignment, weightLb, starPower: 20, careerMatches: 600, est: { physicality: 50, storytelling: 50 } });
    const hero = readPremise('size', at('W13', 'face', 290), at('W14', 'heel', 215)), pick = pickRoute(view, 'W13', 'W14', 1, hero);
    expect(pick).toMatchObject({ route: 'escape', lead: 'W14', other: 'W13' });
    expect(routeBeats(view, 'W13', 'W14', pick.route, routeLead(view, 'W13', 'W14', pick.route, pick), weeks, C).at(-1)).toMatchObject({ winner: 'W13', finish: 'clean' });
  });
  it('a close call is the same in either order and on every asking, and differs between pairs and seeds', () => {
    // A heel and a face within a hair: escape or trade, by the pair's keyed stream.
    const even = syntheticBookerView({ week: 10, roster: [['face', 60, 60, 50], ['heel', 59, 60, 50], ['face', 58, 60, 50], ['face', 30, 60, 50], ['heel', 29, 60, 50]] });
    for (let seed = 1; seed <= 20; seed++) {
      const ab = pickRoute(even, 'W13', 'W14', seed), ba = pickRoute(even, 'W14', 'W13', seed);
      expect(ab.close).toBe(true);
      expect(ba.route).toBe(ab.route);
      expect(routeDraw(seed, 'W13', 'W14')).toBe(routeDraw(seed, 'W14', 'W13'));
    }
    const routes = new Set(Array.from({ length: 20 }, (_, k) => pickRoute(even, 'W13', 'W14', k + 1).route));
    expect([...routes].sort()).toEqual(['escape', 'trade']);
  });
});

describe('the booker lays a feud out along a route (D182)', () => {
  it('escape: the heel wins dirty or by DQ, never the same way three weeks running, then the face wins clean', () => {
    const beats = lay(view, 'W13', 'W14', 'escape');
    expect(beats).toHaveLength(7);
    const build = beats.slice(0, -1);
    expect(build.filter((x) => x.winner === 'W14' && x.finish !== 'clean').length).toBeGreaterThanOrEqual(4);
    expect(streak(beats)).toBeLessThanOrEqual(2);
    expect(beats.at(-1)).toMatchObject({ winner: 'W13', finish: 'clean' });
  });
  it('trade: the winner changes every week, then a clean decider', () => {
    const beats = lay(view, 'W13', 'W14', 'trade');
    for (let k = 1; k < beats.length - 1; k++) expect(beats[k]!.winner).not.toBe(beats[k - 1]!.winner);
    expect(beats.at(-1)!.finish).toBe('clean');
  });
  it('hold: the favourite wins, clean early and narrowly late, then the challenger wins clean', () => {
    const beats = lay(view, 'W13', 'W17');
    const build = beats.slice(0, -1);
    expect(build.every((x) => x.winner === 'W13')).toBe(true);
    expect(build[0]!.finish).toBe('clean');
    expect(build.at(-1)!.finish).not.toBe('clean');
    expect(streak(beats)).toBeLessThanOrEqual(2);
    expect(beats.at(-1)).toMatchObject({ winner: 'W17', finish: 'clean' });
  });
  it('a heel and a face switched to hold: the heel holds on, and the face wins the blowoff', () => {
    const beats = lay(view, 'W13', 'W14', 'hold');
    expect(beats.slice(0, -1).every((x) => x.winner === 'W14')).toBe(true);
    expect(beats.at(-1)).toMatchObject({ winner: 'W13', finish: 'clean' });
  });
  it('the three routes lay the same pair out differently', () => {
    const lines = FEUD_ROUTES.map((r) => lay(view, 'W13', 'W14', r).map((x) => `${x.winner}:${x.finish}`).join(' '));
    expect(new Set(lines).size).toBe(3);
  });
  it('never books what the booker wouldn\'t: a protected star loses clean only at the blowoff', () => {
    const stars = protectedStarsOf(view);
    for (const [a, b] of [['W10', 'W13'], ['W11', 'W12'], ['W10', 'W12'], ['W12', 'W14']] as const) {
      for (const r of FEUD_ROUTES) {
        const beats = lay(view, a, b, r);
        for (const x of beats.slice(0, -1)) {
          const loser = x.winner === a ? b : a;
          if (stars.has(loser) && !stars.has(x.winner)) expect(x.finish).not.toBe('clean');
        }
      }
    }
  });
  it('a premise route avoids stalling it: Cut Him Down to Size never lets the underdog win clean before the payoff', () => {
    const p = openPremise({ kind: 'size', favoured: 'W13', fit: 'strong' });
    const pick = pickRoute(view, 'W13', 'W14', 1, p);
    const beats = routeBeats(view, 'W13', 'W14', pick.route, pick, weeks, C, p);
    for (const x of beats.slice(0, -1)) expect(x.winner === 'W13' && x.finish === 'clean').toBe(false);
    expect(beats.at(-1)).toMatchObject({ winner: 'W13', finish: 'clean' });
  });
  it('is the same whichever way round the pair is named', () => {
    expect(lay(view, 'W14', 'W13')).toEqual(lay(view, 'W13', 'W14'));
  });
});

describe('the booker\'s premise tiebreak (D182)', () => {
  // A big veteran heel against a small newcomer face: Cut Him Down to Size and The Old Guard both fit strongly.
  const big: PremiseSubject = { id: 'W20', alignment: 'heel', starPower: 400, careerMatches: VETERAN_MATCHES + 50, est: { physicality: 60, storytelling: 40 }, weightLb: 290 };
  const small: PremiseSubject = { id: 'W21', alignment: 'face', starPower: 150, careerMatches: Math.max(0, NEWCOMER_MATCHES - 5), est: { physicality: 55, storytelling: 40 }, weightLb: 205 };
  it('takes the first strong fit when nothing is running, as before', () => {
    expect(bookerPremise(big, small)?.kind).toBe('size');
    expect(bookerPremise(big, small, new Map())?.kind).toBe('size');
  });
  it('prefers the strong fit the promotion is running least', () => {
    expect(bookerPremise(big, small, new Map([['size', 1]]))?.kind).toBe('oldGuard');
    expect(bookerPremise(big, small, new Map([['size', 1], ['oldGuard', 2]]))?.kind).toBe('size');
  });
  it('never trades a strong fit for a less used fair one', () => {
    const read = bookerPremise(big, small, new Map([['size', 3], ['oldGuard', 3]]));
    expect(read?.fit).toBe('strong');
  });
});
