/**
 * The promo ends in the week (D218): a promo before the night's first bout lifts that bout's rating; a promo after the
 * main event lifts its town's next show's crowd; a world without the ends plays as before.
 */
import { expectReplay } from './fixtures/replay';
import { describe, expect, it } from 'vitest';
import { earlierWorldJSON } from './fixtures/earlier-world';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, PROMO_CLOSER_LIFT, PROMO_OPENER_LIFT, RULESET_VERSION, STANDARD_SCENARIO,
  cardMinutes, createDraftWorld, generateDraftPool, greedyBooker, officeDraft, showMinutes, tick, weekNights, calendarWeek,
  withPromoEnds, withPromos,
  type AttendanceContext, type Card, type MatchContext, type PromoEffect, type SegmentBooking, type SimHooks, type TickResult,
  type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (seed = 7): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true });
};
const step = (world: World, hooks: SimHooks = DEFAULT_HOOKS) => tick(world, { constants: c, hooks });
const hooksWith = (add: (cards: WeekCards) => WeekCards): SimHooks => ({
  ...DEFAULT_HOOKS,
  bookCards: (input) => add(greedyBooker(input.view, input.constants, input.rng)),
});
const withSegs = (card: Card, segments: SegmentBooking[]): Card => {
  const matches = card.matches.map((m) => ({ ...m }));
  const over = () => cardMinutes({ matches, segments }, c) - showMinutes(card.kind, c);
  for (let k = matches.length - 1; over() > 0 && k >= 0; k--) matches[k] = { ...matches[k]!, minutes: Math.max(5, matches[k]!.minutes - over()) };
  const { segments: _s, ...rest } = card;
  return { ...rest, matches, ...(segments.length ? { segments } : {}) };
};
const effects = (r: TickResult): PromoEffect[] => r.events.filter((e) => e.type === 'promo_effect').map((e) => e.payload as unknown as PromoEffect);
const tone = (world: World, x: string) => (world.wrestlers[x]!.alignment === 'face' ? 'over' : 'heat') as 'over' | 'heat';
const booked = (cards: WeekCards) => new Set([cards.loop, cards.big].flatMap((cd) => (cd ? cd.matches.flatMap((m) => [...m.wrestlers]) : [])));
const men = (world: World) => world.promotion!.roster.filter((x) => world.wrestlers[x]!.status === 'active' && world.characters[x]!.division !== 'women');
/** The loop towns of the week a world is about to play. */
const loopTowns = (world: World) => weekNights(calendarWeek(world.week + 1)).filter((n) => n.card === 'loop').map((n) => world.towns[n.townIndex]!.id);

const W0 = (() => { let w = withPromos(draft()); for (let k = 0; k < 3; k++) w = step(w).world; return w; })();
const W = withPromoEnds(W0);

/** One week with these loop promos in place of the booker's, watching each bout's opener lift and each show's crowd lift. */
const weekWith = (world: World, mk: (cards: WeekCards) => SegmentBooking[], more: Partial<SimHooks> = {}) => {
  let cards0: WeekCards | undefined;
  const lifts: Array<{ day: string; matchId: string; lift: number | undefined; ws: readonly string[] }> = [];
  const crowds: Array<{ townId: string; lift: number | undefined }> = [];
  const r = step(world, {
    ...hooksWith((cards) => { cards0 = cards; return { ...cards, loop: withSegs(cards.loop, mk(cards)) }; }),
    resolveMatch: (ctx: MatchContext) => { lifts.push({ day: ctx.night.day, matchId: ctx.match.id, lift: ctx.openerLift, ws: ctx.match.wrestlers }); return DEFAULT_HOOKS.resolveMatch(ctx); },
    attendance: (ctx: AttendanceContext) => { crowds.push({ townId: ctx.town.id, lift: ctx.crowdLift }); return DEFAULT_HOOKS.attendance(ctx); },
    ...more,
  });
  return { r, cards: cards0!, lifts, crowds };
};
const opener = (cards: WeekCards) => cards.loop.matches[0]!;
const main = (cards: WeekCards) => cards.loop.matches[cards.loop.matches.length - 1]!;

describe('a world without the ends', () => {
  it('a world with the promo rules and no ends hashes as before', () => {
    let w: World = withPromos({ ...draft(7), feuds: { version: 1 } });
    for (let k = 0; k < 12; k++) w = step(w).world;
    const { identity: _i, ...x } = w;
    expectReplay(earlierWorldJSON(x), '28827eb00fb8a4435e6c9d186c9d969062af31823634a7287badc9036d62ac32');
  });
  it('the same promos lift nothing', () => {
    const o = weekWith(W0, (cards) => [
      { id: 'p1', wrestlerId: opener(cards).wrestlers[0], focus: 'match', tone: tone(W0, opener(cards).wrestlers[0]), at: { before: opener(cards).id } },
      { id: 'p2', wrestlerId: main(cards).wrestlers[0], focus: 'match', tone: tone(W0, main(cards).wrestlers[0]), at: { after: main(cards).id } },
    ]);
    expect(o.lifts.every((x) => x.lift === undefined)).toBe(true);
    expect(o.r.world.towns.every((t) => t.closerLift === undefined)).toBe(true);
    for (const e of effects(o.r)) { expect(e.opened).toBeUndefined(); expect(e.closed).toBeUndefined(); }
    expect(o.r.events.filter((e) => e.type === 'show').every((e) => !('closerLift' in e.payload))).toBe(true);
  });
});

describe('the opener warms the house', () => {
  it('a promo before the first bout lifts that bout every night, and no other', () => {
    const o = weekWith(W, (cards) => [{ id: 'p1', wrestlerId: opener(cards).wrestlers[0], focus: 'match', tone: tone(W, opener(cards).wrestlers[0]), at: { before: opener(cards).id } }]);
    const first = o.lifts.filter((x) => x.matchId === opener(o.cards).id);
    expect(first.length).toBe(loopTowns(W).length);
    for (const x of first) expect(x.lift).toBe(PROMO_OPENER_LIFT);
    expect(o.lifts.filter((x) => x.matchId !== opener(o.cards).id).every((x) => x.lift === undefined)).toBe(true);
    const e = effects(o.r).find((x) => x.segmentId === 'p1')!;
    expect(e.opened).toBeGreaterThan(0);
    expect(e.opened).toBeLessThan(0.5);
    expect(e.closed).toBeUndefined();
  });
  it('the same promo after the first bout lifts nothing', () => {
    const o = weekWith(W, (cards) => [{ id: 'p1', wrestlerId: opener(cards).wrestlers[0], focus: 'match', tone: tone(W, opener(cards).wrestlers[0]), at: { after: opener(cards).id } }]);
    expect(o.lifts.every((x) => x.lift === undefined)).toBe(true);
    expect(effects(o.r).find((x) => x.segmentId === 'p1')!.opened).toBeUndefined();
  });
  it('a first bout pulled tonight keeps the promo and drops the lift', () => {
    // A promo-only speaker aims at one of the opener's two, who is hurt on the first night: from then on the lift goes
    // only to a night the speaker or his target is in that bout.
    let first: string | undefined;
    let anchor = '', target = '', x = '';
    const o = weekWith(W, (cards) => {
      const m = opener(cards);
      anchor = m.id; target = m.wrestlers[1];
      x = men(W).find((y) => !booked(cards).has(y) && W.characters[y]!.division === W.characters[target]!.division)!;
      return [{ id: 'p1', wrestlerId: x, targetId: target, focus: 'match', tone: tone(W, x), at: { before: m.id } }];
    }, { rollInjuries: ({ match, night }) => (match.id === anchor && (first ??= night.day) === night.day ? [{ wrestlerId: target, drop: 12 }] : []) });
    const nights = o.lifts.filter((n) => n.matchId === anchor);
    expect(nights.length).toBeGreaterThan(1);
    expect(nights[0]!.lift).toBe(PROMO_OPENER_LIFT);
    for (const n of nights.slice(1)) expect(n.lift !== undefined).toBe(n.ws.includes(x) || n.ws.includes(target));
  });
});

describe('the closer sells the next show', () => {
  const o = weekWith(W, (cards) => [{ id: 'p1', wrestlerId: main(cards).wrestlers[0], focus: 'match', tone: tone(W, main(cards).wrestlers[0]), at: { after: main(cards).id } }]);
  it('each town it closed carries the lift to its next show', () => {
    const towns = loopTowns(W);
    for (const t of o.r.world.towns) expect(t.closerLift).toBe(towns.includes(t.id) ? PROMO_CLOSER_LIFT : undefined);
    const e = effects(o.r).find((x) => x.segmentId === 'p1')!;
    expect(e.closed).toEqual({ lift: PROMO_CLOSER_LIFT, towns });
    expect(e.opened).toBeUndefined();
    // This week's crowds had nothing waiting.
    expect(o.crowds.every((x) => x.lift === undefined)).toBe(true);
  });
  it('the next show in each town spends it, and the town is clear after', () => {
    const next = weekWith(o.r.world, () => []);
    const towns = loopTowns(W);
    for (const x of next.crowds) expect(x.lift).toBe(towns.includes(x.townId) ? PROMO_CLOSER_LIFT : undefined);
    const spent = next.r.events.filter((e) => e.type === 'show' && e.payload.closerLift !== undefined).map((e) => e.payload.townId);
    expect(spent.sort()).toEqual(next.crowds.filter((x) => x.lift !== undefined).map((x) => x.townId).sort());
    expect(next.r.world.towns.every((t) => t.closerLift === undefined)).toBe(true);
  });
  it('a newer closer replaces the one waiting', () => {
    const swept = withPromoEnds(W0);
    const w1 = { ...swept, promoEnds: { version: 1 as const, closer: 0.05 } };
    const a = weekWith(w1, (cards) => [{ id: 'p1', wrestlerId: main(cards).wrestlers[0], focus: 'match', tone: tone(W, main(cards).wrestlers[0]), at: { after: main(cards).id } }]);
    expect(a.r.world.towns.some((t) => t.closerLift === 0.05)).toBe(true);
    const b = weekWith({ ...a.r.world, promoEnds: { version: 1, closer: 0.02 } }, (cards) => [{ id: 'p1', wrestlerId: main(cards).wrestlers[0], focus: 'match', tone: tone(W, main(cards).wrestlers[0]), at: { after: main(cards).id } }]);
    expect(b.crowds.filter((x) => x.lift !== undefined).every((x) => x.lift === 0.05)).toBe(true);
    for (const t of b.r.world.towns) if (t.closerLift !== undefined) expect(t.closerLift).toBe(0.02);
  });
});

describe('the booker\'s view in the week', () => {
  it('carries the two lifts with the ends, and nothing without them', () => {
    const seen: unknown[] = [];
    const spy: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { seen.push(input.view.promoEnds); return DEFAULT_HOOKS.bookCards(input); } };
    step(W, spy);
    step(W0, spy);
    expect(seen).toEqual([{ opener: PROMO_OPENER_LIFT, closer: PROMO_CLOSER_LIFT }, undefined]);
  });
});
