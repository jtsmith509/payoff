/**
 * The booker's read of a card's draw (D125 E2 card level): the same card draws the same; a weaker main event draws
 * less; and the price forecast scales with it, capped by each hall. It draws nothing, so asking changes nothing.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, cardDrawEstimate, drawFactor, priceForecast, startRoadToDecember, stepWeek, type Card, type OwnerView, type BookerView, type WeekAnswers, type World } from '../src';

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
      a = d.kind === 'owner' ? { ...a, owner: d.proposal } : d.kind === 'cards' ? { ...a, cards: d.proposal } : d.kind === 'refusal' ? { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } } : { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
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
  it('scales the price forecast\'s crowd, capped by each hall', () => {
    const price = world.promotion!.ticketPrice;
    const base = priceForecast(owner, price, C)!, up = priceForecast(owner, price, C, undefined, 1.2)!, down = priceForecast(owner, price, C, undefined, 0.8)!;
    expect(down.crowd.mid).toBeLessThan(base.crowd.mid);
    expect(up.crowd.mid).toBeGreaterThanOrEqual(base.crowd.mid);
    for (const t of up.towns) expect(t.high).toBeLessThanOrEqual(t.capacity);
    for (const t of down.towns) if (!t.floorOnly && base.towns.find((x) => x.townId === t.townId)!.mid < t.capacity) expect(t.mid).toBeLessThan(base.towns.find((x) => x.townId === t.townId)!.mid);
  });
});
