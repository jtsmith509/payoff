import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  advanceMark, crowdDraw, crowdLump, expectedNight, expectedReaction, markStrength, react, reactionReason, sharpSwing, splitTransfer, winTransfer,
  type ReactionFacts, type WinTransferInput,
} from '../src';

const c = loadPinnedConstants();
const clean: WinTransferInput = { sWinner: 150, sLoser: 300, kind: 'loop', finish: 'clean', blowoff: false, paidOff: false };
const good = { winnerPerf: 0.5, loserPerf: 0.49, minutes: 16, surprise: 0.2 };
const facts: ReactionFacts = {
  classic: true, upset: true, home: true, signature: true, back: true, run: c.WALK_RUN, stale: true,
};

describe('uneven wins', () => {
  it('pays an upset, protects a good loss and charges the full share for a squash', () => {
    const upset = splitTransfer(clean, good, c);
    const squash = splitTransfer(clean, { ...good, minutes: 4, loserPerf: 0.2 }, c);
    expect(upset.loss).toBeLessThan(squash.loss);
    expect(squash.loss).toBe(winTransfer(clean, c));
    expect(upset.win).toBeGreaterThan(splitTransfer({ ...clean, sWinner: 450 }, good, c).win);
    expect(upset.win).toBeGreaterThan(winTransfer(clean, c));
    expect(splitTransfer({ ...clean, sWinner: 900 }, good, c).win).toBeLessThan(winTransfer({ ...clean, sWinner: 900 }, c));
  });
  it('keeps finish factors on both sides and pays the winner for a sweep and the promised finish', () => {
    const base = splitTransfer(clean, good, c);
    for (const [finish, factor] of [['dirty', 0.5], ['dq', 0.2], ['no_contest', 0]] as const) {
      const x = splitTransfer({ ...clean, finish }, good, c);
      expect(x.win).toBeCloseTo(base.win * factor);
      expect(x.loss).toBeCloseTo(base.loss * factor);
    }
    const payoff = { ...clean, blowoff: true, paidOff: true, moveWin: 1, falls: '2-0' as const };
    expect(splitTransfer(payoff, good, c).win / base.win).toBeCloseTo(winTransfer(payoff, c) / winTransfer(clean, c));
    expect(splitTransfer(payoff, good, c).win).toBeGreaterThan(base.win);
  });
});

describe('the walk', () => {
  it('keys each draw by the show, bout and wrestler, independently of iteration order', () => {
    const ids = { seed: 7, show: 'W4-Mon', match: 'C4-L-2', id: 'C0022' };
    const draw = crowdDraw(ids);
    expect(crowdDraw({ ...ids, id: 'C0023' })).not.toBe(draw);
    expect(crowdDraw({ ...ids, show: 'W4-Tue' })).not.toBe(draw);
    expect(crowdDraw(JSON.parse(JSON.stringify(ids)))).toBe(draw);
  });
  it('uses the same expected gain and lump for different draws, including the odds on home ground', () => {
    const bout = {
      seed: 1, week: 2, day: 'Mon', matchId: 'C2-L-2', id: 'C0022', opponent: 'C0033',
      name: 'Jones', opponentName: 'Dale', town: 'Millbrook', home: false, remembered: false,
      persona: 50, storytelling: 50, age: 27, featured: true, nights: 15, result: 1, goodLoss: false,
      lostUpset: false, squash: false, upset: false, signature: false, surprise: 0, base: 2, power: 100, leader: 400,
    } as const;
    const first = react(bout, undefined, c);
    expect(expectedNight(bout, undefined, c).expected).toBe(first.reaction.expected);
    const second = react({ ...bout, seed: 2 }, undefined, c);
    expect(first.reaction.gain).not.toBe(second.reaction.gain);
    expect(first.reaction.expected).toBe(second.reaction.expected);
    const neutral = { ...bout, ...first.facts, fresh: false, mark: 0, badLosses: 0 };
    const { hot, cold, mean } = expectedReaction(neutral, c);
    expect(first.reaction.expected).toBeCloseTo(2 * mean + hot * 300 * c.WALK_BIG_SHARE - cold * 100 * c.WALK_COLD_SHARE, 12);
    const repeated = { ...neutral, result: -1, stale: true, run: -c.WALK_RUN };
    expect(expectedReaction({ ...repeated, lostUpset: true }, c).cold).toBeGreaterThan(expectedReaction(repeated, c).cold);
    for (const lift of [{ home: true }, { remembered: true }, { signature: true }, { upset: true }, { mark: 1 }]) {
      expect(expectedReaction({ ...neutral, ...lift }, c).hot).toBeGreaterThan(hot);
    }
    for (const drag of [{ age: 42 }, { stale: true }, { badLosses: 2 }, { mark: -1 }]) {
      expect(expectedReaction({ ...neutral, ...drag }, c).cold).toBeGreaterThan(cold);
    }
  });
  it('takes only a share of the remaining gap, and charges a cold night against own power', () => {
    let power = 19;
    for (let i = 0; i < 1000; i++) {
      power += crowdLump('hot', power, 400, c);
      expect(power).toBeLessThanOrEqual(400);
    }
    expect(crowdLump('hot', 400, 400, c)).toBe(0);
    expect(crowdLump('cold', 100, 400, c)).toBe(-100 * c.WALK_COLD_SHARE);
  });
  it('renews like marks, reverses on the opposite one, and fades over five weeks off too', () => {
    const first = advanceMark(undefined, 8, 'hot', 'classic', c)!;
    expect(markStrength(first, 9, c)).toBeGreaterThan(markStrength(first, 12, c));
    const second = advanceMark(first, 10, 'hot', 'luck', c)!;
    expect(second).toMatchObject({ count: 2, first: 8, reason: 'classic' });
    const cold = advanceMark(second, 11, 'cold', 'stale', c)!;
    expect(markStrength(cold, 12, c)).toBeLessThan(0);
    expect(advanceMark(cold, 16, null, 'luck', c)).toBeUndefined();
    expect(markStrength(first, 14, c)).toBe(0);
  });
  it('uses the highest true cause or admits luck', () => {
    const x = { ...facts };
    for (const key of ['classic', 'upset', 'home', 'signature', 'back'] as const) {
      expect(reactionReason(x, 'hot', c)).toBe(key);
      x[key] = false;
    }
    expect(reactionReason(x, 'hot', c)).toBe('wins');
    expect(reactionReason({ ...x, run: -c.WALK_RUN }, 'cold', c)).toBe('stale');
    expect(reactionReason({ ...x, stale: false, run: -c.WALK_RUN }, 'cold', c)).toBe('losses');
    expect(reactionReason({ ...x, run: 0 }, 'hot', c)).toBe('luck');
  });
});

it('records a sharp four-week move once even when the last match drew no tail', () => {
  const move = sharpSwing([190, 205, 227], 290, 400, c);
  expect(move).toBe('hot');
  expect(sharpSwing([290, 260, 241], 190, 400, c)).toBe('cold');
  expect(sharpSwing([290, 291, 292], 294, 400, c)).toBeNull();
});

it('can draw for custom booking IDs with spaces or punctuation', () => {
  const key = { seed: 1, show: 'W7-Mon', match: 'Main: 1 / 2', id: 'C0001' };
  expect(crowdDraw(key)).toBe(crowdDraw({ ...key }));
});

it('still rewards an upset late in a series without adding to the good loser’s bill', () => {
  const upset = { ...clean, sWinner: 420, sLoser: 610, finish: 'dirty' as const };
  const now = splitTransfer(upset, good, c);
  expect(now.win).toBeGreaterThan(winTransfer(upset, c) * 3);
  expect(now.loss).toBeCloseTo(winTransfer(upset, c) * 0.15, 12);
  expect(splitTransfer({ ...upset, sWinner: 590 }, good, c).win).toBeLessThan(now.win);
});
