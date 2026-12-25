/**
 * The booker under the promo rules (D211): his promos name their focus, tone and place, he books one self push for a
 * top-slot wrestler with no feud who is well behind the others there, and a world without the rules books as before.
 * The promo forecast reads the booker's estimates: a self push pays the speaker, a match push the feud.
 */
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { constantsHash } from '@payoff/constants';
import {
  ENGINE_VERSION, PROMO_BEFORE_LIFT, PROMO_CLOSER_LIFT, PROMO_OPENER_LIFT, PROMO_SHOWUP_SP, RULESET_VERSION, STANDARD_SCENARIO, BOOKER_SELF_PUSH_GAP,
  bookerPromoCall, calendarWeek, completeCard, generateWorld, greedyBooker, keptSegments, openStreams, pairKey, promoForecast, promoProblems,
  openingWorth, promoPlan, promoSpot, syntheticBookerView,
  type BookerView, type MatchBooking, type BoutPlan, type Card, type SegmentBooking, type WeekCards, type World,
} from '../src/index';
import { C } from './fixtures/territory';

const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
type Roster = Parameters<typeof syntheticBookerView>[0]['roster'];
const eight: Roster = [
  ['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
];
const close: Roster = [
  ['face', 40, 60, 70], ['heel', 38, 60, 65], ['face', 36, 60, 60], ['heel', 34, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
];
const BIG = [...Array(12).keys()].map((k) => k + 1).find((wk) => calendarWeek(wk).isBigShowWeek)!;
const viewOf = (o: { week?: number; roster?: Roster; programs?: Array<readonly [number, number, number, number]>; promos?: boolean; cool?: readonly [string, string] } = {}): BookerView => {
  const v = syntheticBookerView({ week: o.week ?? 2, roster: o.roster ?? eight, programs: o.programs ?? [[0, 1, 2, 1.6], [2, 3, 2, 1.3]] });
  const pairs = new Map(v.pairs);
  if (o.cool) { const k = pairKey(o.cool[0], o.cool[1]); pairs.set(k, { ...pairs.get(k)!, cooling: true }); }
  return { ...v, pairs, feuds: true, ...(o.promos ? { promos: true as const } : {}) };
};
/** W12–W13 can't start a feud (cooling), so they wrestle the semi-main with none: W13 is far behind the top three. */
const lonely = (roster: Roster = eight) => viewOf({ promos: true, roster, programs: [[0, 1, 2, 1.6], [6, 7, 2, 1.05]], cool: ['W12', 'W13'] });
const book = (v: BookerView): WeekCards => greedyBooker(v, C, openStreams(gen(1).rng).ai);
const hash = (wc: WeekCards) => createHash('sha256').update(JSON.stringify(wc)).digest('hex');
const ctx = (v: BookerView) => ({ bookable: (id: string) => v.roster.some((r) => r.id === id), division: (id: string) => v.roster.find((r) => r.id === id)?.division });
const top = (cd: Card) => cd.matches.slice(-2).flatMap((m) => [...m.wrestlers]);

describe('the booker without the rules', () => {
  it('books the same cards as before, byte for byte', () => {
    expect(hash(book(viewOf()))).toBe('1cb53374fbd66ac46ea0083cd76bded11f9fab1e7fde30d83a3a39d26dbc4878');
    expect(hash(book(viewOf({ week: BIG })))).toBe('d222034456493f496f2392e0577f96c5d0628078d0d6a4a304c6bc55c5d071a4');
  });
});

describe('the booker under the rules', () => {
  it('names each promo\'s focus, tone and place, and his cards pass the promo check', () => {
    const v = viewOf({ promos: true });
    const wc = book(v);
    const segs = wc.loop.segments ?? [];
    expect(segs.length).toBeGreaterThan(0);
    for (const s of segs) {
      expect(s.focus).toBeDefined();
      expect(s.tone).toBe(v.roster.find((r) => r.id === s.wrestlerId)!.alignment === 'face' ? 'over' : 'heat');
      expect(s.at).toBeDefined();
    }
    // A feud's promo comes after the pair's bout.
    for (const s of segs.filter((x) => x.focus === 'match')) {
      const m = wc.loop.matches.find((x) => 'after' in s.at! && x.id === s.at.after)!;
      expect([...m.wrestlers].sort()).toEqual([s.wrestlerId, s.targetId!].sort());
    }
    expect(promoProblems(wc.loop, true, ctx(v))).toEqual([]);
  });

  it('puts no promo on a big card', () => {
    const wc = book(viewOf({ week: BIG, promos: true }));
    expect(wc.big?.segments).toBeUndefined();
  });

  it('books a self push for a top-slot wrestler with no feud, well behind the others there', () => {
    const v = lonely();
    const wc = book(v);
    const sp = (wc.loop.segments ?? []).filter((s) => s.focus === 'self');
    expect(sp).toHaveLength(1);
    const s = sp[0]!;
    expect(top(wc.loop)).toContain(s.wrestlerId);
    const others = top(wc.loop).filter((x) => x !== s.wrestlerId).map((x) => v.roster.find((r) => r.id === x)!.starPower);
    const mine = v.roster.find((r) => r.id === s.wrestlerId)!.starPower;
    expect(mine).toBeLessThanOrEqual(others.reduce((a, b) => a + b, 0) / others.length - BOOKER_SELF_PUSH_GAP);
    expect(s.targetId).toBeUndefined();
    const bout = wc.loop.matches.find((m) => m.wrestlers.includes(s.wrestlerId))!;
    expect(s.at).toEqual({ before: bout.id });
    expect(promoProblems(wc.loop, true, ctx(v))).toEqual([]);
  });

  it('books no self push when the top-slot wrestlers are all feuding or close', () => {
    expect((book(viewOf({ promos: true })).loop.segments ?? []).filter((s) => s.focus === 'self')).toEqual([]);
    expect((book(lonely(close)).loop.segments ?? []).filter((s) => s.focus === 'self')).toEqual([]);
    // The semi-main's W15 is far behind too, but feuding.
    expect((book(viewOf({ promos: true, programs: [[0, 1, 2, 1.6], [4, 5, 2, 1.05]], cool: ['W12', 'W13'] })).loop.segments ?? []).filter((s) => s.focus === 'self')).toEqual([]);
  });
});

describe('the promo forecast', () => {
  const v = viewOf({ promos: true });
  const loop = book(v).loop;
  const s2 = loop.segments!.find((s) => s.targetId !== undefined && v.pairs.get(pairKey(s.wrestlerId, s.targetId))?.program)
    ?? loop.segments!.find((s) => s.targetId !== undefined)!;
  const as = (seg: Partial<SegmentBooking>): Card => ({ ...loop, segments: loop.segments!.map((s) => (s.id === s2.id ? { ...s, ...seg } : s)) });

  it('a self push pays the speaker more; a match push builds the feud more', () => {
    const self = promoForecast(v, as({ focus: 'self' }), s2.id, C), match = promoForecast(v, as({ focus: 'match' }), s2.id, C);
    expect(self.starPower).toBeGreaterThan(match.starPower);
    expect(match.heatAfter!).toBeGreaterThan(self.heatAfter!);
    expect(match.heatAfter!).toBeGreaterThan(match.heatWithout!);
    expect(self.ranges.starPower[0]).toBeLessThan(self.starPower);
    expect(self.ranges.starPower[1]).toBeGreaterThan(self.starPower);
  });

  it('counts the repeat it clears: without the promo the towns would charge for the same finish', () => {
    const plain = promoForecast(v, as({ focus: 'match' }), s2.id, C), again = promoForecast(v, as({ focus: 'match' }), s2.id, C, { repeats: 4 });
    expect(again.heatAfter).toBe(plain.heatAfter);
    expect(again.heatWithout!).toBeLessThan(plain.heatWithout! - 0.02);
  });

  it('a self push at a feud rival shows him up', () => {
    const self = promoForecast(v, as({ focus: 'self' }), s2.id, C);
    expect(self.targetStarPower).toBeCloseTo(-PROMO_SHOWUP_SP * self.starPower, 9);
    expect(promoForecast(v, as({ focus: 'match' }), s2.id, C).targetStarPower).toBe(0);
  });

  it('the wrong tone costs his own side', () => {
    const side = v.roster.find((r) => r.id === s2.wrestlerId)!.alignment;
    const f = promoForecast(v, as({ tone: side === 'face' ? 'heat' : 'over' }), s2.id, C);
    expect(side === 'face' ? f.face : f.heel).toBeLessThan(0);
    const g = promoForecast(v, as({ tone: side === 'face' ? 'over' : 'heat' }), s2.id, C);
    expect(side === 'face' ? g.face : g.heel).toBeGreaterThan(0);
  });

  it('a self push after a drawn bout earns no winner’s bonus, whoever the draw stored as winner', () => {
    const who = s2.wrestlerId;
    const bout = loop.matches.find((m) => m.wrestlers.includes(who))!;
    const other = bout.wrestlers.find((x) => x !== who)!;
    const after = (winner: string, finish: MatchBooking['finish']): Card => ({
      ...loop,
      matches: loop.matches.map((m) => (m.id === bout.id ? { ...m, plannedWinner: winner, finish } : m)),
      segments: loop.segments!.map((s) => (s.id === s2.id ? { ...s, focus: 'self', at: { after: bout.id } } : s)),
    });
    const won = promoForecast(v, after(who, 'clean'), s2.id, C).starPower;
    const lost = promoForecast(v, after(other, 'clean'), s2.id, C).starPower;
    expect(won).toBeGreaterThan(lost);
    expect(promoForecast(v, after(who, 'draw'), s2.id, C).starPower).toBeCloseTo(lost, 12);
  });

  it('counts the self-push streak', () => {
    const roster = v.roster.map((r) => (r.id === s2.wrestlerId ? { ...r, selfPromos: 2 } : r));
    const f = promoForecast({ ...v, roster }, as({ focus: 'self' }), s2.id, C);
    expect(f.streak).toBe(3);
    expect(f.starPower).toBeLessThan(promoForecast(v, as({ focus: 'self' }), s2.id, C).starPower);
  });

  it("the booker's call: a feud's promo sells the match in his side's tone, with a reason", () => {
    const call = bookerPromoCall(v, loop, s2.id);
    expect(call.focus).toBe('match');
    expect(call.tone).toBe(v.roster.find((r) => r.id === s2.wrestlerId)!.alignment === 'face' ? 'over' : 'heat');
    expect(call.why.length).toBeGreaterThan(0);
  });
});

describe('the assistant keeps a promo placed', () => {
  it('re-anchors a promo whose bout moved or was dropped to the speaker\'s bout on the card as completed', () => {
    const v = viewOf({ promos: true });
    const cardId = 'C2-L';
    const segs: SegmentBooking[] = [
      { id: `${cardId}-S1`, wrestlerId: 'W13', targetId: 'W12', focus: 'match', tone: 'heat', at: { after: `${cardId}-3` } },
      { id: `${cardId}-S2`, wrestlerId: 'W11', targetId: 'W10', focus: 'match', tone: 'heat', at: { after: `${cardId}-4` } },
    ];
    // The owner puts W12–W13 on top and W10–W11 second: the old anchors name the wrong bouts.
    const slots: Array<BoutPlan | null> = [{ wrestlers: ['W12', 'W13'], locked: true }, { wrestlers: ['W10', 'W11'], locked: true }, null, null];
    const done = completeCard({ view: v, kind: 'loop', segments: segs }, slots, C, false);
    expect(done.problems).toEqual([]);
    const kept = keptSegments(segs, done.slots, cardId);
    const n = done.slots.length;
    expect(kept.find((s) => s.wrestlerId === 'W13')!.at).toEqual({ after: `${cardId}-${n}` });
    expect(kept.find((s) => s.wrestlerId === 'W11')!.at).toEqual({ after: `${cardId}-${n - 1}` });
    // Without the card's ID nothing is re-anchored (the old callers).
    expect(keptSegments(segs, done.slots)).toEqual(segs);
  });

  it('leaves a promo that still fits its bout where it is', () => {
    const segs: SegmentBooking[] = [{ id: 'X-S1', wrestlerId: 'W13', focus: 'self', tone: 'heat', at: { before: 'X-1' } }];
    const slots: BoutPlan[] = [{ wrestlers: ['W10', 'W11'] }, { wrestlers: ['W12', 'W13'] }];
    expect(keptSegments(segs, slots, 'X')).toEqual(segs);
  });
});

describe('the booker at the ends of the card (D218)', () => {
  const ends = { opener: PROMO_OPENER_LIFT, closer: PROMO_CLOSER_LIFT };
  const v = (o: { ends?: typeof ends | null } = {}): BookerView => ({ ...viewOf({ promos: true }), ...(o.ends === null ? {} : { promoEnds: o.ends ?? ends }) });
  /** A loop card with the W10–W11 feud in the slot `k` (0: the opener, 4: the main event), the speaker winning or losing. */
  const card = (k: number, speakerWins: boolean): MatchBooking[] => {
    const others = [['W12', 'W13'], ['W14', 'W15'], ['W16', 'W17'], ['W12', 'W14']] as const;
    const out: MatchBooking[] = [];
    let o = 0;
    for (let j = 0; j < 5; j++) {
      const ws = j === k ? (['W10', 'W11'] as const) : others[o++]!;
      out.push({ id: `C2-L-${j + 1}`, wrestlers: [ws[0], ws[1]], plannedWinner: j === k ? (speakerWins ? 'W11' : 'W10') : ws[0], finish: 'clean', minutes: 10 });
    }
    return out;
  };
  const seg: SegmentBooking = { id: 'C2-L-S1', wrestlerId: 'W11', targetId: 'W10' };
  const feudPromo = (vv: BookerView, ms: MatchBooking[]) => promoPlan(vv, ms, [seg], ['W10', 'W11'], C).find((s) => s.id === seg.id)!;

  it('openingWorth: the opening spot reads as tonight\'s lift; after the bout only the loser\'s heat promo reads anything', () => {
    const ms = card(0, true);
    const won = openingWorth(v(), ms, { ...seg, tone: 'heat' }, C);
    expect(won.opening).toBeCloseTo(PROMO_BEFORE_LIFT * PROMO_OPENER_LIFT - 1, 12);
    expect(won.after).toBe(0);
    const lost = openingWorth(v(), card(0, false), { ...seg, tone: 'heat' }, C);
    expect(lost.after).toBeGreaterThan(0);
    expect(openingWorth(v(), card(0, false), { ...seg, tone: 'over' }, C).after).toBe(0);
  });

  it('openingWorth: a heat promo after a drawn opener reads nothing after the bout, whoever the draw stored as winner', () => {
    const drawn = card(0, false).map((m, j) => (j === 0 ? { ...m, finish: 'draw' as const, minutes: 20 } : m));
    expect(openingWorth(v(), drawn, { ...seg, tone: 'heat' }, C).after).toBe(0);
  });

  it('a feud in the opener opens the show when the spot reads worth more', () => {
    const s = feudPromo(v(), card(0, true));
    expect(s.at).toEqual({ before: 'C2-L-1' });
    expect(promoSpot(s, card(0, true))).toBe('opens');
  });

  it('it stays after the bout when the after-bout place reads worth more', () => {
    // A lift under nothing (the harness's sweep) makes the opening spot worth less than the loser's heat promo after it.
    const s = feudPromo(v({ ends: { opener: 0.9, closer: PROMO_CLOSER_LIFT } }), card(0, false));
    expect(s.at).toEqual({ after: 'C2-L-1' });
  });

  it('a feud in the main event closes the show; one in the middle keeps its place', () => {
    expect(promoSpot(feudPromo(v(), card(4, true)), card(4, true))).toBe('closes');
    expect(feudPromo(v(), card(2, true)).at).toEqual({ after: 'C2-L-3' });
  });

  it('without the ends, an opener feud\'s promo stays after its bout', () => {
    expect(feudPromo(v({ ends: null }), card(0, true)).at).toEqual({ after: 'C2-L-1' });
  });
});
