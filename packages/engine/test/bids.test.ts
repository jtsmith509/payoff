/**
 * The Television Bids (D197): the two offers, the counter answered by the record, a network replacing Channel 6, the
 * hour's second bout, the new market's Saturday, guaranteed weeks, the Classic's memory of what the air gave away, and the
 * scenario's judge.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  COUNTER_BAR, DEFAULT_HOOKS, ENGINE_VERSION, GIVEN_CAP, GIVEN_CLEAN, GIVEN_DIRTY, MARKET, MARKET_INDEX, RULESET_VERSION, STANDARD_SCENARIO, TV_BIDS,
  bidOffers, bidsProblems, calendarWeek, cents, classicFloorGate, freezeTv, givenKey, givenSince, guaranteedAfter, judgeTelevisionBids, marketHouse, networkDeal, networkStation,
  offerTerms, onAir, openBids, startTelevisionBids, stepWeek, takeProposal, tick, townAtIndex, tvAppealMult, weekNights,
  type BidsDecision, type Decision, type WeekAnswers, type SimEvent, type Television, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const TOWNS = ['T-A', 'T-B', 'T-C', 'T-D', 'T-E'];

/** Play from the takeover to `toWeek` with the owner's word on the bids by week; the AI does the rest. */
function play(world: World, plan: Record<number, BidsDecision>, toWeek: number): { world: World; events: SimEvent[]; last: readonly SimEvent[] } {
  const events: SimEvent[] = [];
  let last: readonly SimEvent[] = [];
  while (world.week < toWeek && world.status === 'running') {
    const wk = world.week + 1;
    const hooks = { ...DEFAULT_HOOKS, ownerDecisions: (i: Parameters<typeof DEFAULT_HOOKS.ownerDecisions>[0]) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(plan[wk] ? { bids: plan[wk] } : {}) }) };
    const r = tick(world, { constants: C, hooks });
    world = r.world; last = r.events; events.push(...r.events);
  }
  return { world, events, last };
}

describe('the offers (D197)', () => {
  const [ch, nw] = bidOffers(TOWNS, 'T-M');
  it('the challenger is an hour on three circuit stations; the network a late half-hour reaching the new market', () => {
    expect(ch!.slot).toMatchObject({ minutes: 60, bouts: 2 });
    expect(ch!.stations).toHaveLength(3);
    expect(nw!.slot).toMatchObject({ minutes: 30, bouts: 1 });
    expect(nw!.stations).toHaveLength(12);
    expect(networkStation(ch!).reach['T-M']).toBeUndefined();
    expect(networkStation(nw!).reach['T-M']).toBeGreaterThan(0.9);
    expect(nw!.slot.teach).toBeLessThan(ch!.slot.teach);
  });

  it("a network's reach in a town is the best of its stations there", () => {
    const st = networkStation(ch!);
    for (const t of TOWNS) expect(st.reach[t] ?? 0).toBe(Math.max(0, ...ch!.stations.map((s) => s.reach[t] ?? 0)));
    expect(st.reach['T-B']).toBe(0.85);
  });

  it('a counter changes an offer only when the network agrees', () => {
    const bids = openBids(TOWNS, 'T-M', 40, 41, 51);
    const asked = { ...bids, counter: { offer: 'challenger' as const, term: 'station' as const, week: 40, bar: COUNTER_BAR } };
    expect(offerTerms(asked, 'challenger').stations).toHaveLength(3);
    expect(offerTerms({ ...asked, counter: { ...asked.counter, agreed: false } }, 'challenger').stations).toHaveLength(3);
    expect(offerTerms({ ...asked, counter: { ...asked.counter, agreed: true } }, 'challenger').stations).toHaveLength(4);
    expect(offerTerms({ ...asked, counter: { ...asked.counter, agreed: true } }, 'network')).toBe(bids.offers[1]);
  });
});

describe("the owner's word on the bids", () => {
  const bids = openBids(TOWNS, 'T-M', 40, 41, 51);
  const opts = { marketId: 'T-M', endWeek: 51 };
  it('a counter goes out once, before the deadline week, on a term its offer takes', () => {
    expect(bidsProblems({ counter: { offer: 'network', term: 'slot' } }, bids, 40, opts)).toEqual([]);
    expect(bidsProblems({ counter: { offer: 'network', term: 'slot' } }, bids, 41, opts)).not.toEqual([]);
    expect(bidsProblems({ counter: { offer: 'network', term: 'fee' } }, bids, 40, opts)).not.toEqual([]);
    expect(bidsProblems({ counter: { offer: 'network', term: 'weeks' } }, { ...bids, counter: { offer: 'network', term: 'slot', week: 40, bar: 21 } }, 40, opts)).not.toEqual([]);
  });

  it('an answer comes by the deadline, not while the counter is out', () => {
    expect(bidsProblems({ accept: 'local' }, bids, 41, opts)).toEqual([]);
    expect(bidsProblems({ accept: 'local' }, bids, 42, opts)).not.toEqual([]);
    expect(bidsProblems({ accept: 'network' }, { ...bids, counter: { offer: 'network', term: 'slot', week: 40, bar: 21 } }, 40, opts)).not.toEqual([]);
    expect(bidsProblems({ accept: 'challenger' }, { ...bids, chosen: { offer: 'local', week: 40, answered: true } }, 41, opts)).not.toEqual([]);
  });

  it("the new market's Saturday needs a deal that reaches it, on a later week without a big show", () => {
    expect(bidsProblems({ accept: 'network', market: 46 }, bids, 40, opts)).toEqual([]);
    expect(bidsProblems({ accept: 'challenger', market: 46 }, bids, 40, opts)).not.toEqual([]);
    expect(calendarWeek(47).isBigShowWeek).toBe(true);
    expect(bidsProblems({ accept: 'network', market: 47 }, bids, 40, opts)).not.toEqual([]);
    expect(bidsProblems({ accept: 'network', market: 51 }, bids, 40, opts)).not.toEqual([]);
    expect(bidsProblems({ accept: 'network', market: 40 }, bids, 40, opts)).not.toEqual([]);
  });
});

describe('the deal and the money', () => {
  const [, nw] = bidOffers(TOWNS, 'T-M');
  it('a network deal starts the next week at its fee, for its guaranteed weeks, keeping what the signal taught', () => {
    const before = { recognition: { W1: { 'T-A': 0.4 } } } as unknown as Television;
    const tv = networkDeal(nw!, 41, before);
    expect(tv).toMatchObject({ status: 'renewed', from: 42, until: 54, fee: nw!.fee, production: nw!.production, network: { id: 'network', weeks: 13 } });
    expect(tv.recognition).toEqual(before.recognition);
    expect(onAir(tv, 41)).toBe(false);
    expect(onAir(tv, 42)).toBe(true);
    expect(onAir(tv, 54)).toBe(true);
    expect(onAir(tv, 55)).toBe(false);
  });

  it('guaranteed weeks after the run count at fee less production', () => {
    const tv = networkDeal(nw!, 40, undefined);
    expect(guaranteedAfter(tv, 51)).toEqual({ weeks: 2, net: (nw!.fee - nw!.production) * 2 });
    expect(guaranteedAfter(tv, 60)).toEqual({ weeks: 0, net: 0 });
    expect(guaranteedAfter(undefined, 51).weeks).toBe(0);
  });

  it("the new market's house is what its viewers know of the main event, and half the semi-main", () => {
    const card = [{ wrestlers: ['a', 'b'] as const }, { wrestlers: ['c', 'd'] as const }, { wrestlers: ['e', 'f'] as const }];
    const rec: Record<string, number> = { c: 0.4, d: 0.2, e: 0.5, f: 0.3 };
    expect(marketHouse(3_000, card, (id) => rec[id] ?? 0)).toBe(Math.round(3_000 * (MARKET.floor + MARKET.perKnown * (0.8 + 0.5 * 0.6))));
    expect(marketHouse(3_000, card, () => 0)).toBe(Math.round(3_000 * MARKET.floor));
    expect(marketHouse(3_000, card, () => 1)).toBe(3_000);
  });
});

describe('The Television Bids in play', () => {
  const start = startTelevisionBids(identity(3), C, { economy: { version: 1 }, moves: true });

  it('opens with Channel 6 renewed past the Classic, the letters on the desk and the new market off the circuit', () => {
    const w = start.world;
    expect(w.week).toBe(TV_BIDS.startWeek - 1);
    expect(w.tv).toMatchObject({ status: 'renewed', rolling: true, until: TV_BIDS.localUntil });
    expect(w.tv!.network).toBeUndefined();
    expect(w.bids).toMatchObject({ letters: 40, deadline: 41, endWeek: 51 });
    expect(w.towns).toHaveLength(5);
    expect(w.market).toMatchObject({ capacity: 3_000 });
    expect(townAtIndex(w, MARKET_INDEX)).toBe(w.market);
    expect(start.scenario).toMatchObject({ id: TV_BIDS.id, startWeek: 40, endWeek: 51 });
  });

  it('a counter is answered at its week\'s end by Channel 6\'s audience since the letters', () => {
    const { world, events } = play(start.world, { 40: { counter: { offer: 'network', term: 'slot' } } }, 40);
    const ep = world.tv!.episodes.filter((e) => e.week === 40);
    const ans = events.find((e) => e.type === 'tv_bid_answer')!;
    expect(ans.payload).toMatchObject({ offer: 'network', term: 'slot', bar: COUNTER_BAR, score: ep[0]!.audience, agreed: ep[0]!.audience >= COUNTER_BAR });
    expect(world.bids!.counter).toMatchObject({ week: 40, agreed: ans.payload.agreed });
  });

  it('no answer by the deadline stays with Channel 6', () => {
    const { world, events } = play(start.world, {}, 42);
    expect(world.bids!.chosen).toEqual({ offer: 'local', week: 41, answered: false });
    expect(events.filter((e) => e.type === 'tv_bid_choice')).toHaveLength(1);
    expect(world.tv!.station.name).toBe('Channel 6');
    expect(world.tv!.network).toBeUndefined();
  });

  it("the challenger's hour replaces Channel 6 the next week and airs two bouts", () => {
    const { world } = play(start.world, { 40: { accept: 'challenger' } }, 42);
    const tv = world.tv!;
    expect(tv.network).toMatchObject({ id: 'challenger', slot: { bouts: 2 } });
    expect(tv.from).toBe(41);
    expect(world.bids!.left?.station.name).toBe('Channel 6');
    const eps = tv.episodes;
    expect(eps.map((e) => e.week)).toEqual([41, 42]);
    for (const e of eps) {
      expect(e.second).not.toBeUndefined();
      if (e.bout && e.second) expect(e.second.matchId).not.toBe(e.bout.matchId);
    }
    expect(eps.some((e) => e.second)).toBe(true);
  });

  it("the player's broadcast decision on the hour proposes the booker's second bout, and a kept pick airs as his", () => {
    const { world } = play(start.world, { 40: { accept: 'challenger' } }, 40);
    // Week 41: the hour's first broadcast. Every other decision is the AI's; the broadcast is the player's.
    const base = { ...DEFAULT_HOOKS };
    let d = stepWeek(world, C, {}, base);
    let answers: WeekAnswers = {};
    while (d.kind === 'decision' && d.decision.kind !== 'broadcast') { answers = takeProposal(answers, d.decision); d = stepWeek(world, C, answers, base); }
    expect(d.kind).toBe('decision');
    const dec = (d as Extract<typeof d, { kind: 'decision' }>).decision as Extract<Decision, { kind: 'broadcast' }>;
    expect(dec.proposal.second).not.toBeUndefined();
    if (dec.proposal.second) expect(dec.proposal.second).not.toBe(dec.proposal.matchId);
    const kept = stepWeek(world, C, takeProposal(answers, dec), base);
    expect(kept.kind).toBe('done');
    const ep = (kept as Extract<typeof kept, { kind: 'done' }>).result.world.tv!.episodes.at(-1)!;
    expect(ep.pickedBy).toBe('booker');
    expect(ep.second?.matchId ?? null).toBe(dec.proposal.second ?? null);
  });

  it("the network's Saturday in the new market draws on what its viewers know", () => {
    const { world, events } = play(start.world, { 40: { accept: 'network', market: 46 } }, 46);
    expect(world.saturdays).toEqual([{ week: 46, townIndex: MARKET_INDEX }]);
    expect(weekNights(calendarWeek(46, world.saturdays)).map((n) => n.townIndex)).toEqual([0, 1, 2, 3, 4, MARKET_INDEX]);
    const show = events.find((e) => e.type === 'show' && e.week === 46 && e.payload.townId === world.market!.id)!;
    expect(show.payload).toMatchObject({ kind: 'big', capacity: 3_000 });
    const before = play(start.world, { 40: { accept: 'network', market: 46 } }, 45).world.tv!;
    const card = events.filter((e) => e.type === 'match_result' && e.week === 46 && e.payload.cardId === show.payload.cardId)
      .sort((a, b) => (a.payload.index as number) - (b.payload.index as number)).map((e) => ({ wrestlers: e.participants as unknown as readonly [string, string] }));
    expect(show.payload.attendance).toBe(marketHouse(3_000, card, (id) => before.recognition[id]?.[world.market!.id] ?? 0));
    expect(world.towns.map((t) => t.id)).not.toContain(world.market!.id);
  });

  it('requires both money targets at equality and leaves the common floor alone', () => {
    const { world, last } = play(start.world, { 40: { accept: 'network' } }, TV_BIDS.endWeek);
    const sc = start.scenario;
    expect(sc.moneyGate).toBe(classicFloorGate(sc) + 50_000);
    const after = guaranteedAfter(world.tv, sc.endWeek).net;
    const judge = (net: number, gate: number) => judgeTelevisionBids(
      { ...sc, startCash: cents(world.promotion!.cash + after - net) }, world,
      last.map(e => e.type === 'show' && e.payload.kind === 'tentpole'
        ? { ...e, payload: { ...e.payload, price: 250, attendance: gate / 250 } } : e)).goals;
    expect(judge(2_550_000, sc.moneyGate!).find(g => g.id === 'money')!.met).toBe(true);
    expect(judge(2_549_999, sc.moneyGate!).find(g => g.id === 'money')!.met).toBe(false);
    const short = judge(2_650_000, sc.moneyGate! - 20_000);
    expect(short.find(g => g.id === 'money')!.met).toBe(false);
    expect(short.find(g => g.id === 'house')!.met).toBe(true);
  });

  it('the judge names the endings met and holds each to the Classic floor', () => {
    const { world, last } = play(start.world, { 40: { accept: 'network', market: 46 } }, TV_BIDS.endWeek);
    const v = judgeTelevisionBids(start.scenario, world, last);
    expect(v.finished).toBe(true);
    expect(v.goals.map((g) => g.id).sort()).toEqual(['face', 'house', 'market', 'money']);
    expect(v.goals.at(-1)!.id).toBe('house');
    const floor = v.goals.at(-1)!.met;
    for (const g of v.goals.slice(0, -1)) if (g.met) expect(floor).toBe(true);
    expect(v.won).toBe(floor && v.goals.slice(0, -1).some((g) => g.met));
    const money = v.goals.find((g) => g.id === 'money')!;
    expect(money.detail).toMatch(/guaranteed week/);
    // The floor is the Classic's gate against a full house at week 40's price, recorded at the start.
    const show = last.find((e) => e.type === 'show' && e.payload.kind === 'tentpole')!;
    const gate = Math.round((show.payload.attendance as number) * (show.payload.price as number));
    expect(start.scenario.classicLine).toBe(start.world.towns[0]!.capacity * start.world.promotion!.ticketPrice);
    expect(classicFloorGate(start.scenario)).toBe(Math.round(TV_BIDS.classicFloor * start.scenario.classicLine!));
    expect(floor).toBe(gate >= classicFloorGate(start.scenario));
    expect(v.goals.at(-1)!.detail).toMatch(/a full house at week 40's price was \$/);
  });

  it('the Classic remembers what the air settled since the letters, and only at the tentpole', () => {
    const ep = (week: number, a: string, b: string, finish: 'clean' | 'dirty' | 'dq') => ({
      week, day: 'Tue', townId: 'T-A', pickedBy: 'owner' as const, interview: null, audience: 20,
      bout: { matchId: `m${week}`, wrestlers: [a, b] as const, winnerId: a, finish, starsRaw: 3, decisive: finish !== 'dq' },
    });
    const tv0 = start.world.tv!;
    const tv = { ...tv0, episodes: [...tv0.episodes, ep(40, 'W-1', 'W-2', 'clean'), ep(41, 'W-2', 'W-1', 'dirty'), ep(42, 'W-1', 'W-3', 'dq'), ep(43, 'W-1', 'W-2', 'clean')] } as Television;
    // Before the letters nothing counts; a disqualification settles nothing; this week's episode isn't in yet.
    expect(givenSince(tv, 40, 43)).toEqual({ [givenKey('W-1', 'W-2')]: GIVEN_CLEAN + GIVEN_DIRTY });
    const many = { ...tv, episodes: Array.from({ length: 10 }, (_, k) => ep(40 + k, 'W-1', 'W-2', 'clean')) } as Television;
    expect(givenSince(many, 40, 51)[givenKey('W-2', 'W-1')]).toBe(GIVEN_CAP);
    // Applied at the tentpole only, at the deal's reach in the town; without the letters, no memory at all.
    const frozen = freezeTv(tv, 44, [], 40), home = start.world.towns[0]!.id;
    const r = tv.station.reach[home] ?? 0;
    expect(r).toBeGreaterThan(0);
    const plain = tvAppealMult(frozen, 'W-1', 'W-2', home);
    expect(tvAppealMult(frozen, 'W-1', 'W-2', home, true)).toBeCloseTo(plain * (1 - (GIVEN_CLEAN * 2 + GIVEN_DIRTY) * r), 12);
    expect(freezeTv(tv, 44, []).given).toBeUndefined();
    expect(tvAppealMult(freezeTv(tv, 44, []), 'W-1', 'W-2', home, true)).toBe(plain);
  });
});
