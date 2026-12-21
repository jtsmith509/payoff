/**
 * The promo rules (D211), pure: a promo's focus (himself or the match), its tone (get over or get heat) and its place on
 * the card (before or after a match), and what each does to the speaker's Star Power, the feud's heat and his grades.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  PROMO_AFTER_LOSS_TERM, PROMO_AFTER_WIN, PROMO_MATCH_EXPOSURE, PROMO_OFFSIDE_COST, PROMO_REPEAT_FADE, PROMO_SELF_EXPOSURE,
  PROMO_CLOSER_LIFT, PROMO_OPENER_LIFT, PROMO_TONE_DRIVER, cardShapeProblems, openerStars, promoLifts, promoSpot, withPromoEnds, chapterValue, promoExposureMult, promoHeatPart, promoProblems, promoTerm, toneDrivers, withPromos, fitPromos,
  type Card, type Division, type PromoCtx, type SegmentBooking,
} from '../src/index';

describe('promoExposureMult: what a promo gives its speaker', () => {
  it('a self push pays PROMO_SELF_EXPOSURE, fading with each one in a row', () => {
    expect(promoExposureMult({ focus: 'self', streak: 0, afterWin: false })).toBeCloseTo(PROMO_SELF_EXPOSURE);
    expect(promoExposureMult({ focus: 'self', streak: 2, afterWin: false })).toBeCloseTo(PROMO_SELF_EXPOSURE * PROMO_REPEAT_FADE ** 2);
  });
  it('a winner pushing himself after his match gets PROMO_AFTER_WIN more', () => {
    expect(promoExposureMult({ focus: 'self', streak: 0, afterWin: true })).toBeCloseTo(PROMO_SELF_EXPOSURE * PROMO_AFTER_WIN);
  });
  it('a match push pays a little, never nothing', () => {
    const m = promoExposureMult({ focus: 'match', streak: 3, afterWin: true });
    expect(m).toBeCloseTo(PROMO_MATCH_EXPOSURE);
    expect(m).toBeGreaterThan(0);
    expect(m).toBeLessThan(PROMO_SELF_EXPOSURE * PROMO_REPEAT_FADE ** 3);
  });
});

describe('promoTerm: the promo part of the heat chapter', () => {
  it('a match push counts in full, a self push not at all', () => {
    expect(promoTerm({ focus: 'match', afterLoss: false, tone: 'over' })).toBe(1);
    expect(promoTerm({ focus: 'self', afterLoss: false, tone: 'heat' })).toBe(0);
    expect(promoTerm({ focus: 'self', afterLoss: true, tone: 'heat' })).toBe(0);
  });
  it('a loser selling the match with heat after it adds PROMO_AFTER_LOSS_TERM', () => {
    expect(promoTerm({ focus: 'match', afterLoss: true, tone: 'heat' })).toBeCloseTo(1 + PROMO_AFTER_LOSS_TERM);
    expect(promoTerm({ focus: 'match', afterLoss: true, tone: 'over' })).toBe(1);
  });
});

describe('toneDrivers: the grades a promo builds', () => {
  it('on-side tone builds his own grade', () => {
    expect(toneDrivers({ side: 'face', tone: 'over', charisma: 100 })).toEqual({ face: PROMO_TONE_DRIVER, heel: 0 });
    expect(toneDrivers({ side: 'heel', tone: 'heat', charisma: 100 })).toEqual({ face: 0, heel: PROMO_TONE_DRIVER });
  });
  it('off-side tone builds the other grade and costs a little of his own', () => {
    expect(toneDrivers({ side: 'face', tone: 'heat', charisma: 100 })).toEqual({ face: -PROMO_OFFSIDE_COST, heel: PROMO_TONE_DRIVER });
    expect(toneDrivers({ side: 'heel', tone: 'over', charisma: 100 })).toEqual({ face: PROMO_TONE_DRIVER, heel: -PROMO_OFFSIDE_COST });
  });
  it('scales with charisma', () => {
    const d = toneDrivers({ side: 'face', tone: 'heat', charisma: 50 });
    expect(d.heel).toBeCloseTo(PROMO_TONE_DRIVER / 2);
    expect(d.face).toBeCloseTo(-PROMO_OFFSIDE_COST / 2);
  });
});

describe('chapterValue with a promo term', () => {
  const base = { avgStars: 2.5, framing: 60, speaker: 70 };
  it('a zero term is no promo at all', () => {
    expect(chapterValue({ ...base, segment: true, promoTerm: 0 })).toBe(chapterValue({ ...base, segment: false }));
  });
  it('without a term, the old chapter', () => {
    const old = 0.4 + 0.6 * (2.5 / 5) + 0.3 * (0.8 + 0.4 * 0.6) * (1 + 0.5 * 0.2);
    expect(chapterValue({ ...base, segment: true })).toBeCloseTo(old, 12);
  });
  it('a larger term builds more', () => {
    expect(chapterValue({ ...base, segment: true, promoTerm: 1.5 })).toBeGreaterThan(chapterValue({ ...base, segment: true }));
  });
});

describe('withPromos', () => {
  it('sets the rules on a new world', () => {
    const w = { week: 1 } as unknown as Parameters<typeof withPromos>[0];
    const r = withPromos(w);
    expect(r.promos).toEqual({ version: 1 });
    expect(r).not.toBe(w);
  });
});

describe('promoProblems', () => {
  const div: Record<string, Division> = { A: 'men', B: 'men', C: 'men', D: 'men', E: 'men', F: 'men', W: 'women' };
  const ctx = (out: string[] = []): PromoCtx => ({ bookable: (id) => id in div && !out.includes(id), division: (id) => div[id] });
  const matches = [
    { id: 'm1', wrestlers: ['A', 'B'] as const, plannedWinner: 'A' },
    { id: 'm2', wrestlers: ['C', 'D'] as const, plannedWinner: 'C' },
  ] as unknown as Card['matches'];
  const card = (...segments: SegmentBooking[]) => ({ id: 'k', matches, segments });
  const sg = (o: Partial<SegmentBooking> & { wrestlerId: string }): SegmentBooking => ({ id: `s-${o.wrestlerId}`, focus: 'match', tone: 'over', ...o });

  it('without the rules, a promo has no focus, tone or place', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A' })), false, ctx())).toEqual(["this world has no promo rules, so a promo can't choose its focus, tone or place"]);
    expect(promoProblems(card({ id: 's', wrestlerId: 'A', targetId: 'B' }), false, ctx())).toEqual([]);
  });
  it('a promo-only speaker is allowed', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'E' })), true, ctx())).toEqual([]);
  });
  it('a speaker who can’t be booked is named', () => {
    const p = promoProblems(card(sg({ wrestlerId: 'E' })), true, ctx(['E']));
    expect(p).toHaveLength(1);
    expect(p[0]).toContain('E');
  });
  it('a target in another division', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A', targetId: 'W' })), true, ctx())).toHaveLength(1);
  });
  it('a target neither wrestling nor speaking', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A', targetId: 'F' })), true, ctx())).toHaveLength(1);
    expect(promoProblems(card(sg({ wrestlerId: 'A', targetId: 'F' }), sg({ wrestlerId: 'F' })), true, ctx())).toEqual([]);
  });
  it('a before anchor must be a match on the card', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A', at: { before: 'm9' } })), true, ctx())).toHaveLength(1);
  });
  it('before a match: the speaker is in it or targets one of its two', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A', at: { before: 'm2' } })), true, ctx())).toHaveLength(1);
    expect(promoProblems(card(sg({ wrestlerId: 'A', targetId: 'C', at: { before: 'm2' } })), true, ctx())).toEqual([]);
    expect(promoProblems(card(sg({ wrestlerId: 'A', at: { before: 'm1' } })), true, ctx())).toEqual([]);
  });
  it('after a match: the speaker worked it', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A', targetId: 'C', at: { after: 'm2' } })), true, ctx())).toHaveLength(1);
    expect(promoProblems(card(sg({ wrestlerId: 'C', at: { after: 'm2' } })), true, ctx())).toEqual([]);
  });
  it('one speaker, one promo a card', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'A' }), { ...sg({ wrestlerId: 'A' }), id: 's2' }), true, ctx())).toHaveLength(1);
  });
  it('a speaker in a bout is a worker, fine', () => {
    expect(promoProblems(card(sg({ wrestlerId: 'C', targetId: 'D' })), true, ctx())).toEqual([]);
  });
});

describe('cardShapeProblems: the new fields', () => {
  const card = (s: Record<string, unknown>) => ({ id: 'k', matches: [{ id: 'm1', wrestlers: ['A', 'B'], plannedWinner: 'A' }], segments: [{ id: 's', wrestlerId: 'A', ...s }] });
  it('accepts them', () => {
    expect(cardShapeProblems(card({ focus: 'self', tone: 'heat', at: { before: 'm1' } }))).toEqual([]);
    expect(cardShapeProblems(card({ focus: 'match', tone: 'over', at: { after: 'm1' } }))).toEqual([]);
  });
  it('rejects bad ones', () => {
    expect(cardShapeProblems(card({ focus: 'loud' }))).toHaveLength(1);
    expect(cardShapeProblems(card({ tone: 1 }))).toHaveLength(1);
    expect(cardShapeProblems(card({ at: { before: 3 } }))).toHaveLength(1);
    expect(cardShapeProblems(card({ at: { before: 'm1', after: 'm1' } }))).toHaveLength(1);
  });
});

describe('promoHeatPart: what one promo adds to its pair’s heat chapter (final review)', () => {
  const matches = [{ id: 'm1', wrestlers: ['a', 'b'] as const, plannedWinner: 'b' }];
  it('a self push at a rival adds nothing and shows him up', () => {
    expect(promoHeatPart({ wrestlerId: 'a', focus: 'self' }, matches, 'face', true)).toEqual({ term: 0, showUp: 1 });
  });
  it('a self push at someone he isn’t feuding with costs no show-up', () => {
    expect(promoHeatPart({ wrestlerId: 'a', focus: 'self' }, matches, 'face', false)).toEqual({ term: 0, showUp: 0 });
  });
  it('a match push counts in full; after his own loss with heat, it sells harder', () => {
    expect(promoHeatPart({ wrestlerId: 'a' }, matches, 'face', true)).toEqual({ term: 1, showUp: 0 });
    expect(promoHeatPart({ wrestlerId: 'a', tone: 'heat', at: { after: 'm1' } }, matches, 'face', true)).toEqual({ term: 1 + PROMO_AFTER_LOSS_TERM, showUp: 0 });
  });
  it('a heat promo after a drawn bout is no loser’s: the stored winner of a draw is ignored', () => {
    const drawn = [{ ...matches[0]!, finish: 'draw' as const }];
    expect(promoHeatPart({ wrestlerId: 'a', tone: 'heat', at: { after: 'm1' } }, drawn, 'face', true)).toEqual({ term: 1, showUp: 0 });
  });
});

describe('the promo ends (D218)', () => {
  const ms = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }];
  it('promoSpot: before the first bout opens the show, after the main event closes it', () => {
    expect(promoSpot({ at: { before: 'm1' } }, ms)).toBe('opens');
    expect(promoSpot({ at: { after: 'm3' } }, ms)).toBe('closes');
    expect(promoSpot({ at: { after: 'm1' } }, ms)).toBeNull();
    expect(promoSpot({ at: { before: 'm3' } }, ms)).toBeNull();
    expect(promoSpot({ at: { before: 'm2' } }, ms)).toBeNull();
    expect(promoSpot({}, ms)).toBeNull();
    expect(promoSpot({ at: { before: 'gone' } }, ms)).toBeNull();
  });
  it('promoSpot: on a one-bout card, before opens and after closes', () => {
    expect(promoSpot({ at: { before: 'm1' } }, [{ id: 'm1' }])).toBe('opens');
    expect(promoSpot({ at: { after: 'm1' } }, [{ id: 'm1' }])).toBe('closes');
    expect(promoSpot({ at: { after: 'm1' } }, [])).toBeNull();
  });
  it('promoLifts: only with both rules; the sweep values when set', () => {
    expect(promoLifts({})).toBeNull();
    expect(promoLifts({ promos: { version: 1 } })).toBeNull();
    expect(promoLifts({ promoEnds: { version: 1 } })).toBeNull();
    expect(promoLifts({ promos: { version: 1 }, promoEnds: { version: 1 } })).toEqual({ opener: PROMO_OPENER_LIFT, closer: PROMO_CLOSER_LIFT });
    expect(promoLifts({ promos: { version: 1 }, promoEnds: { version: 1, opener: 1.1, closer: 0.05 } })).toEqual({ opener: 1.1, closer: 0.05 });
  });
  it('withPromoEnds adds the rules', () => {
    expect(withPromoEnds(withPromos({ week: 1 } as never)).promoEnds).toEqual({ version: 1 });
  });
  it('the sizes are small lifts', () => {
    expect(PROMO_OPENER_LIFT).toBeGreaterThan(1);
    expect(PROMO_OPENER_LIFT).toBeLessThan(PROMO_BEFORE_LIFT_MAX);
    expect(PROMO_CLOSER_LIFT).toBeGreaterThan(0);
    expect(PROMO_CLOSER_LIFT).toBeLessThan(0.1);
  });
  it('the opener is noticeable (the owner, 2026-12-14: "Make it noticeable"): +0.05★ or more on a typical first bout', () => {
    const c = loadPinnedConstants();
    // The median night's first bout reads about 1.5★ (`sim promos --policy ends`, seeds 1–40: at ×1.06, a lift that adds
    // +0.050★ at 1.5★, 49% of 10,400 first bouts gained +0.05★ or more).
    expect(openerStars(1.5, PROMO_OPENER_LIFT, c)).toBeGreaterThanOrEqual(0.05);
    expect(openerStars(2, PROMO_OPENER_LIFT, c)).toBeGreaterThanOrEqual(0.1);
  });
  it('openerStars: what a rating lift adds at a star level', () => {
    const c = loadPinnedConstants();
    expect(openerStars(2.5, 1, c)).toBeCloseTo(0, 12);
    const mid = openerStars(2.5, 1.05, c);
    expect(mid).toBeGreaterThan(0);
    expect(openerStars(0.3, 1.05, c)).toBeLessThan(mid);
    expect(openerStars(4.9, 1.05, c)).toBeLessThan(mid);
    expect(openerStars(5, 1.05, c)).toBe(0);
    expect(openerStars(0, 1.05, c)).toBe(0);
    // Below about 0.82★ the star scale's inverse reads a negative rating, which no bout has: never a negative lift.
    expect(openerStars(0.5, 1.05, c)).toBe(0);
    expect(openerStars(0.8, PROMO_OPENER_LIFT, c)).toBeGreaterThanOrEqual(0);
  });
});
const PROMO_BEFORE_LIFT_MAX = 1.2;

describe('fitPromos: promos follow the bouts they sit beside (the held Cards after an Office change)', () => {
  const div: Record<string, Division> = { A: 'men', B: 'men', C: 'men', D: 'men', E: 'men', F: 'men' };
  const ctx: PromoCtx = { bookable: (id) => id in div, division: (id) => div[id] };
  const sg = (o: Partial<SegmentBooking> & { wrestlerId: string }): SegmentBooking => ({ id: `s-${o.wrestlerId}`, focus: 'match', tone: 'over', ...o });
  const booker = [{ id: 'k-1', wrestlers: ['A', 'B'] }, { id: 'k-2', wrestlers: ['C', 'D'] }] as unknown as Card['matches'];
  // The owner's bouts in the same slots: k-1 is now C vs E, k-2 is A vs F; B and D are off the card.
  const mine = [{ id: 'k-1', wrestlers: ['C', 'E'] }, { id: 'k-2', wrestlers: ['A', 'F'] }] as unknown as Card['matches'];
  it("the booker's promos, placed by his bouts, are legal again on the owner's bouts", () => {
    const segs = [sg({ wrestlerId: 'A', at: { after: 'k-1' } }), sg({ wrestlerId: 'C', at: { after: 'k-2' } })];
    expect(promoProblems({ id: 'k', matches: mine, segments: segs }, true, ctx)).not.toEqual([]);
    const fit = fitPromos(segs, mine);
    expect(promoProblems({ id: 'k', matches: mine, segments: fit }, true, ctx)).toEqual([]);
    // Each moves to the speaker's own bout, the same side of it.
    expect(fit.map((s) => s.at)).toEqual([{ after: 'k-2' }, { after: 'k-1' }]);
  });
  it('a place that still holds is kept, a before-promo aimed at a wrestler in the bout included', () => {
    const segs = [sg({ wrestlerId: 'A', at: { after: 'k-2' } }), sg({ wrestlerId: 'E', targetId: 'F', at: { before: 'k-2' } })];
    expect(fitPromos(segs, mine)).toEqual(segs);
  });
  it('a promo-only speaker keeps his promo and loses only a place that no longer holds', () => {
    const segs = [sg({ wrestlerId: 'B', at: { after: 'k-1' } }), sg({ wrestlerId: 'D' })];
    const fit = fitPromos(segs, mine);
    expect(fit).toEqual([sg({ wrestlerId: 'B' }), sg({ wrestlerId: 'D' })]);
    expect(promoProblems({ id: 'k', matches: mine, segments: fit }, true, ctx)).toEqual([]);
  });
  it('a booker reading the same bouts changes nothing', () => {
    const segs = [sg({ wrestlerId: 'A', at: { after: 'k-1' } }), sg({ wrestlerId: 'D', at: { before: 'k-2' } })];
    expect(fitPromos(segs, booker)).toEqual(segs);
  });
});
