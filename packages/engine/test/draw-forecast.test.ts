/**
 * The booker's read of a card's draw (D125 E2 card level): the same card draws the same; a weaker main event draws
 * less; and the price forecast scales with it, capped by each hall. It draws nothing, so asking changes nothing.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, boutDrawEstimate, cardDrawEstimate, drawFactor, cents, fHype, matchTypeLift, priceForecast, startRoadToDecember, stepWeek, takeProposal, type Card, type OwnerView, type BookerView, type WeekAnswers, type World, type WeekCards } from '../src';

const C = loadPinnedConstants();

/** Territory 2, played two weeks on the office's proposals, then stopped at week 42's owner and cards decisions. */
function week42(): { world: World; owner: OwnerView; booker: BookerView; loop: Card } {
  let w = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;
  for (let wk = 0; wk < 2; wk++) {
    let a: WeekAnswers = {};
    for (let g = 0; g < 20; g++) {
      const s = stepWeek(w, C, a);
      if (s.kind === 'done') { w = s.result.world; break; }
      if (s.kind !== 'decision') throw new Error(s.kind);
      const d = s.decision;
      a = takeProposal(a, d);
    }
  }
  const o = stepWeek(w, C, {});
  if (o.kind !== 'decision' || o.decision.kind !== 'owner') throw new Error('no owner decision');
  const k = stepWeek(w, C, { owner: o.decision.proposal });
  if (k.kind !== 'decision' || k.decision.kind !== 'cards') throw new Error('no cards decision');
  return { world: w, owner: o.decision.view as OwnerView, booker: k.decision.view, loop: k.decision.proposal.loop };
}

describe('the booker\'s read of a card\'s draw', () => {
  const { world, owner, booker, loop } = week42();
  it('is the same for the same card, and lower with a weaker main event', () => {
    expect(cardDrawEstimate(booker, loop, C)).toBeGreaterThan(0);
    expect(drawFactor(booker, loop, loop, C)).toBe(1);
    // Swap the main event's pairing for the pair with the least Star Power left on the card's lower bouts.
    const sp = new Map(booker.roster.map((r) => [r.id, r.starPower]));
    const main = loop.matches.at(-1)!, opener = loop.matches[0]!;
    const weaker: Card = { ...loop, matches: loop.matches.map((m, k) => (k === loop.matches.length - 1 ? { ...m, wrestlers: opener.wrestlers, plannedWinner: opener.plannedWinner } : k === 0 ? { ...m, wrestlers: main.wrestlers, plannedWinner: main.plannedWinner } : m)) };
    expect((sp.get(opener.wrestlers[0])! + sp.get(opener.wrestlers[1])!)).toBeLessThan(sp.get(main.wrestlers[0])! + sp.get(main.wrestlers[1])!);
    expect(drawFactor(booker, weaker, loop, C)).toBeLessThan(1);
    // asking twice gives the same answer, and nothing in the world changed
    const before = JSON.stringify(world);
    expect(cardDrawEstimate(booker, loop, C)).toBe(cardDrawEstimate(booker, loop, C));
    expect(JSON.stringify(world)).toBe(before);
  });
  it('rates one bout the same way, with a projected heat when given and a story angle\'s hype when one runs', () => {
    const main = loop.matches.at(-1)!;
    const now = boutDrawEstimate(booker, main.wrestlers, 'main', fHype(0.3, 6, false), C);
    expect(now).toBeGreaterThan(0);
    const pair = [...booker.pairs.values()].find((p) => [p.a, p.b].sort().join() === [...main.wrestlers].sort().join());
    // more heat going in draws more; a story angle's hype draws more
    expect(boutDrawEstimate(booker, main.wrestlers, 'main', fHype(0.3, 6, false), C, (pair?.estHeat ?? 1) + 1)).toBeGreaterThan(now);
    expect(boutDrawEstimate(booker, main.wrestlers, 'main', fHype(0.3, 6, true), C)).toBeGreaterThan(now);
    expect(boutDrawEstimate(booker, ['nobody', main.wrestlers[1]], 'main', 1, C)).toBe(0);
  });
  it('counts a match\'s type when asked, and only what it adds to the house (I501)', () => {
    const top = loop.matches.length - 1, cage: Card = { ...loop, matches: loop.matches.map((m, k) => (k === top ? { ...m, stip: 'cage' as const, finish: 'clean' as const } : m)) };
    // the booker's own comparisons are by who's on the card, as before
    expect(drawFactor(booker, cage, loop, C)).toBe(1);
    const up = drawFactor(booker, cage, loop, C, true);
    // a cage lifts its own match by 25%, but it's one of the three that sell the night
    expect(up).toBeGreaterThan(1.03);
    expect(up).toBeLessThan(1.2);
    expect(matchTypeLift(booker, loop, top, 'cage', C)).toBeCloseTo(up - 1, 10);
    expect(matchTypeLift(booker, cage, top, 'cage', C)).toBeCloseTo(up - 1, 10);
    expect(matchTypeLift(booker, loop, top, null, C)).toBe(0);
  });
  it('and the house gains what that says', () => {
    // Week 43's Saturday both ways, at a price that leaves seats empty.
    let w = world;
    const play = (from: World, set: (a: WeekAnswers, d: { kind: string; proposal: unknown; view?: unknown }) => WeekAnswers) => {
      let a: WeekAnswers = {};
      for (let g = 0; g < 20; g++) { const s = stepWeek(from, C, a); if (s.kind === 'done') return s.result.world; if (s.kind !== 'decision') throw new Error(JSON.stringify(s)); a = set(takeProposal(a, s.decision), s.decision); }
      throw new Error('no end');
    };
    w = play(w, (a) => a);
    let view: BookerView | null = null, big: Card | null = null;
    const night = (stip: 'cage' | null) => play(w, (a, d) => {
      if (d.kind === 'owner') return { ...a, owner: { ...a.owner!, ticketPrice: cents(400) } };
      if (d.kind !== 'cards') return a;
      const his = d.proposal as WeekCards, main = his.big!.matches.at(-1)!;
      const { stip: _s, falls: _f, ...plain } = main;
      const card: Card = { ...his.big!, matches: [...his.big!.matches.slice(0, -1), { ...plain, finish: 'clean', ...(stip ? { stip } : {}) }] };
      if (!stip) { view = d.view as BookerView; big = card; }
      return { ...a, cards: { ...his, big: card } };
    }).history.at(-1)!.shows.find((s) => s.kind !== 'loop')!;
    const plain = night(null), cage = night('cage');
    expect(plain.attendance).toBeLessThan(plain.capacity);
    expect(cage.attendance).toBeLessThan(cage.capacity);
    const said = matchTypeLift(view!, big!, big!.matches.length - 1, 'cage', C);
    expect(Math.abs(cage.attendance / plain.attendance - 1 - said)).toBeLessThan(0.03);
  });
  it('scales the price forecast\'s crowd, capped by each hall', () => {
    const price = world.promotion!.ticketPrice;
    const base = priceForecast(owner, price, C)!, up = priceForecast(owner, price, C, undefined, 1.2)!, down = priceForecast(owner, price, C, undefined, 0.8)!;
    expect(down.crowd.mid).toBeLessThan(base.crowd.mid);
    expect(up.crowd.mid).toBeGreaterThanOrEqual(base.crowd.mid);
    for (const t of up.towns) expect(t.high).toBeLessThanOrEqual(t.capacity);
    for (const t of down.towns) if (!t.floorOnly && base.towns.find((x) => x.townId === t.townId)!.mid < t.capacity) expect(t.mid).toBeLessThan(base.towns.find((x) => x.townId === t.townId)!.mid);
  });
});
