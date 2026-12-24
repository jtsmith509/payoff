/**
 * The Television Bids' advice on Easy (D201): the plans, the recommendation from the hour's reach, the checkpoints and
 * their switches, the broadcasts each plan airs, and the figures read from a world. Pure: figures in, advice out.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  BIDS_ADVICE, DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, TV_BIDS, barsOf, bidsAdvice, bidsBroadcast, bidsFiguresOf,
  classicNeed, classicStars, dealMoney, recordWeek, faceCandidate, guaranteedAfter, kthKnown, marketNight, marketToday, moneyOnPace, networkDeal, offerTerms, openBids, startTelevisionBids, strongTowns, tick,
  type BidsDecision, type BidsFigures, type BidsState, type Television,
} from '../src';

const C = loadPinnedConstants();
const AWAY = ['T-B', 'T-C', 'T-D', 'T-E'];
const BARS = { money: 2_800_000, faceRecognition: 0.45, faceTowns: 3, marketHouse: 1_300 };
const ROSTER = [
  { id: 'W1', starPower: 900, look: 50, talk: 40 }, { id: 'W2', starPower: 850, look: 60, talk: 30 }, { id: 'W3', starPower: 700, look: 40, talk: 80 },
  { id: 'W4', starPower: 500, look: 45, talk: 50 }, { id: 'W5', starPower: 300, look: 70, talk: 60 }, { id: 'W6', starPower: 200, look: 55, talk: 20 },
];

/** Figures in `week` with the bids as given and, once a network is taken, its deal on the air with `rec` recognition. */
function figures(week: number, bids: BidsState, rec: Television['recognition'] = {}, over: Partial<BidsFigures> = {}): BidsFigures {
  const deal = bids.chosen && bids.chosen.offer !== 'local' ? networkDeal(offerTerms(bids, bids.chosen.offer), bids.chosen.week) : undefined;
  const tv = deal ? { ...deal, recognition: rec } : undefined;
  const freeWeeks = [41, 42, 44, 45, 46, 48, 49, 50].filter((w) => w > week);
  return { week, bids, ...(tv ? { tv } : {}), away: AWAY, market: { id: 'T-M', capacity: 3_000 }, roster: ROSTER, bars: BARS, net: 0, saturdayPrice: 150, pricing: C, freeWeeks, guard: [], ...over };
}
const letters = () => openBids(['T-A', ...AWAY], 'T-M', 40, 41, 51);
const answered = (b: BidsState, counter: 'agreed' | 'refused' | null, offer: 'challenger' | 'network' | 'local' | null, at = 41): BidsState => ({
  ...b,
  ...(counter ? { counter: { offer: offer === 'network' ? 'network' : 'challenger', term: offer === 'network' ? 'slot' : 'station', week: 40, bar: 22.5, score: counter === 'agreed' ? 23 : 20, agreed: counter === 'agreed' } } : {}),
  ...(offer ? { chosen: { offer, week: at, answered: true } } : {}),
});

describe('the plans and their money (D201)', () => {
  it("a deal's money counts its broadcast weeks in the run and its guaranteed weeks after", () => {
    const b = letters(), net = offerTerms(b, 'network');
    expect(dealMoney(net, 41, 51)).toBe(13 * (net.fee - net.production));
    expect(dealMoney({ ...net, weeks: 26 }, 41, 51)).toBe(26 * (net.fee - net.production));
  });

  it("each plan counters in the letters' week: money on the term worth most, a face for the fourth station, the market for the slot", () => {
    const a = bidsAdvice(figures(40, letters()));
    expect(a.plans.money.decision).toEqual({ counter: { offer: 'network', term: 'weeks' } });
    expect(a.plans.face.decision).toEqual({ counter: { offer: 'challenger', term: 'station' } });
    expect(a.plans.market.decision).toEqual({ counter: { offer: 'network', term: 'slot' } });
    expect(a.plans.money.money.countered).toBeGreaterThan(a.plans.money.money.letter);
  });

  it('the record checkpoint reads Channel 6\'s last three episodes against the counter\'s bar', () => {
    const eps = [21, 22, 23].map((audience, k) => ({ week: 37 + k, audience })) as unknown as Television['episodes'];
    const a = bidsAdvice(figures(40, letters(), {}, { tv: { episodes: eps, recognition: {} } as unknown as Television }));
    expect(a.plans.face.checkpoint).toMatchObject({ metric: 'record', target: 22.5, now: 22, state: 'behind' });
  });
});

describe('the recommendation', () => {
  it("in the letters' week: the face plan, since the hour with the fourth station reaches three towns strongly (two without)", () => {
    const b = letters();
    expect(strongTowns(offerTerms(b, 'challenger'), AWAY)).toBe(2);
    const a = bidsAdvice(figures(40, b));
    expect(a.recommended).toBe('face');
    expect(a.why).toEqual({ kind: 'reach', strong: 3, need: 3, countered: true });
  });

  it('after the counter: the face plan when the station was agreed, the new market when it was refused', () => {
    const agreed = bidsAdvice(figures(41, answered(letters(), 'agreed', null)));
    expect(agreed.recommended).toBe('face');
    expect(agreed.plans.face.decision).toEqual({ accept: 'challenger' });
    const refused = bidsAdvice(figures(41, answered(letters(), 'refused', null)));
    expect(refused.recommended).toBe('market');
    expect(refused.why).toEqual({ kind: 'reach', strong: 2, need: 3, countered: false });
    expect(refused.plans.market.decision).toEqual({ accept: 'network' });
  });

  it('after the answer it keeps to the plan followed, and the plans on the other deal close', () => {
    const a = bidsAdvice(figures(44, answered(letters(), 'refused', 'network')), { following: 'market' });
    expect(a).toMatchObject({ recommended: 'market', why: { kind: 'kept', plan: 'market' } });
    expect(a.plans.face.open).toBe(false);
    expect(a.plans.face.decision).toBeNull();
  });

  it('with no plan chosen after the answer, recommends a plan the deal taken leaves open (the 0.57.0 review)', () => {
    // The hour taken by hand, its reach short of the face's need: the market plan is closed on it, so not "reach".
    const a = bidsAdvice(figures(44, answered(letters(), null, 'challenger')));
    expect(a.plans.market.open).toBe(false);
    expect(a).toMatchObject({ recommended: 'money', why: { kind: 'deal', plan: 'money' } });
  });

  it('a plan chosen for one deal with the other taken by hand points to the deal taken, never "kept"', () => {
    const a = bidsAdvice(figures(44, answered(letters(), null, 'network')), { following: 'face', face: 'W6' });
    expect(a.plans.face.open).toBe(false);
    expect(a.why.kind).toBe('deal');
    expect(a.plans[a.recommended].open).toBe(true);
  });

  it('staying local leaves no ending open: "none" with no plan chosen, "lost" with one', () => {
    const local = figures(44, answered(letters(), null, 'local'));
    expect(bidsAdvice(local).why).toEqual({ kind: 'none' });
    expect(bidsAdvice(local, { following: 'market' })).toMatchObject({ recommended: 'market', why: { kind: 'lost', plan: 'market' } });
  });
});

describe('the checkpoints, their fixes and the switches', () => {
  const onNetwork = answered(letters(), 'refused', 'network');
  const known = (v: number): Television['recognition'] => ({ W1: { 'T-M': v }, W2: { 'T-M': v }, W3: { 'T-M': v / 2 }, W4: { 'T-M': v / 2 } });

  it("the market plan books the new market's last free week at the last call, and only once its estimate clears the bar", () => {
    const low = figures(49, onNetwork, known(0.1)), high = figures(49, onNetwork, known(0.9));
    expect(marketToday(low)).toBeLessThan(BARS.marketHouse);
    expect(marketToday(high)).toBeGreaterThanOrEqual(BARS.marketHouse);
    expect(bidsAdvice(high, { following: 'market' }).plans.market.decision).toEqual({ market: 50 });
    expect(bidsAdvice(figures(45, onNetwork, known(0.9)), { following: 'market' }).plans.market.decision).toBeNull();
  });

  it('a market estimate short at its week-46 checkpoint warns; at the last call it is behind, past it lost and the advice switches to money', () => {
    const at46 = bidsAdvice(figures(BIDS_ADVICE.marketCheck.week, onNetwork, known(0.1)), { following: 'market' });
    expect(at46.plans.market.checkpoint).toMatchObject({ metric: 'market', target: BIDS_ADVICE.marketCheck.house, state: 'behind' });
    // The last call (0.58.0 review): still bookable at another price, so behind and kept, not lost.
    const call = bidsAdvice(figures(49, onNetwork, known(0.1)), { following: 'market' });
    expect(call.plans.market.checkpoint).toMatchObject({ week: 49, state: 'behind' });
    expect(call).toMatchObject({ recommended: 'market', why: { kind: 'kept', plan: 'market' } });
    const late = bidsAdvice(figures(50, onNetwork, known(0.1)), { following: 'market' });
    expect(late.plans.market.checkpoint?.state).toBe('lost');
    expect(late).toMatchObject({ recommended: 'money', why: { kind: 'switch', from: 'market', to: 'money' } });
  });

  it("the money plan books the new market only with a margin over the bar", () => {
    const f = figures(49, onNetwork, known(0.26));
    const est = marketToday(f);
    expect(est).toBeGreaterThanOrEqual(BARS.marketHouse);
    expect(est < BARS.marketHouse * BIDS_ADVICE.moneyMarketMargin).toBe(true);
    expect(bidsAdvice(f, { following: 'money' }).plans.money.decision).toBeNull();
  });

  it("the face plan's wrestler under its checkpoint at week 46 warns; still under it in the last loop week, it switches to money", () => {
    const onHour = answered(letters(), 'agreed', 'challenger');
    const rec = { W6: { 'T-B': 0.3, 'T-C': 0.25, 'T-D': 0.2 } };
    const at46 = bidsAdvice(figures(46, onHour, rec), { following: 'face', face: 'W6' });
    expect(at46.plans.face.checkpoint).toMatchObject({ metric: 'face', target: 0.3, now: 0.2, state: 'behind' });
    const last = bidsAdvice(figures(50, onHour, rec), { following: 'face', face: 'W6' });
    expect(last).toMatchObject({ recommended: 'money', why: { kind: 'switch', from: 'face', to: 'money' } });
  });

  it("the face plan's wrestler: the best Look of the bottom third by Star Power, then whoever is nearer the face ending", () => {
    expect(faceCandidate(figures(40, letters()))).toBe('W5');
    const onHour = answered(letters(), 'agreed', 'challenger');
    const rec = { W5: { 'T-B': 0.2, 'T-C': 0.2, 'T-D': 0.1 }, W4: { 'T-B': 0.4, 'T-C': 0.35, 'T-D': 0.3 } };
    expect(kthKnown({ recognition: rec } as unknown as Television, AWAY, 'W4', 3)).toBe(0.3);
    expect(faceCandidate(figures(44, onHour, rec), 'W5')).toBe('W4');
  });
});

describe("each plan's broadcast", () => {
  const card = [
    { id: 'm1', wrestlers: ['W5', 'W6'] as const, finish: 'clean' },
    { id: 'm2', wrestlers: ['W3', 'W4'] as const, finish: 'clean' },
    { id: 'm3', wrestlers: ['W1', 'W2'] as const, finish: 'clean' },
  ];
  const onNetwork = answered(letters(), 'refused', 'network');

  it("in the record's week every plan airs the biggest stars' bout that settles no likely headliner, and the best talker", () => {
    for (const plan of ['money', 'face', 'market'] as const) expect(bidsBroadcast(plan, figures(40, letters()), card, 1)).toEqual({ matchId: 'm3', interview: 'W3' });
    expect(bidsBroadcast('face', figures(40, letters(), {}, { guard: [['W2', 'W1']] }), card, 1)).toEqual({ matchId: 'm2', interview: 'W3' });
    expect(recordWeek(figures(40, letters()))).toBe(true);
    // The counter out: still the record until it's answered; answered, Channel 6's air is the booker's again.
    const out: BidsState = { ...letters(), counter: { offer: 'challenger', term: 'station', week: 40, bar: 22.5 } };
    expect(recordWeek(figures(40, out))).toBe(true);
    const back = answered(letters(), 'agreed', null);
    expect(recordWeek(figures(41, back))).toBe(false);
    expect(bidsBroadcast('face', figures(41, back), card, 1)).toBeNull();
    // No counter sent by the deadline week: none can go out, so there's no record to make.
    expect(recordWeek(figures(41, letters()))).toBe(false);
  });

  it('the money plan leaves the broadcast to the booker', () => {
    expect(bidsBroadcast('money', figures(44, onNetwork), card, 1)).toBeNull();
  });

  it("the market plan airs the main event with the card's biggest star talking; behind, the main event's less known man talks", () => {
    expect(bidsBroadcast('market', figures(44, onNetwork), card, 1)).toEqual({ matchId: 'm3', interview: 'W1' });
    const f = figures(47, onNetwork, { W1: { 'T-M': 0.5 }, W2: { 'T-M': 0.1 } });
    expect(bidsBroadcast('market', f, card, 1, { behind: true })).toEqual({ matchId: 'm3', interview: 'W2' });
  });

  it("the face plan airs its wrestler's bout and interview, never the main event nor a decisive result between the Classic's stars", () => {
    const onHour = answered(letters(), 'agreed', 'challenger');
    expect([...classicStars({ roster: ROSTER })].sort()).toEqual(['W1', 'W2']);
    expect(bidsBroadcast('face', figures(44, onHour), card, 2, { face: 'W5' })).toEqual({ matchId: 'm1', interview: 'W5', second: 'm2' });
    // Its wrestler only in the main event: the bout below it airs, and he still talks.
    expect(bidsBroadcast('face', figures(44, onHour), card, 2, { face: 'W1' })).toEqual({ matchId: 'm2', interview: 'W1', second: 'm1' });
  });
});

describe('what the Classic must gross for the money ending (I469)', () => {
  // A road week clears $3,000; the last big week lost $1,000 before its Saturday took in a cent; of a gate 60% stays,
  // and each ticket sells another quarter's worth inside.
  const BOOKS = { week: 300_000, bigWeek: -100_000, keep: 0.6, perHead: 25, seats: 4_000, marketCosts: 110_000 };
  const signed = () => answered(letters(), 'agreed', 'network');
  const at = (week: number, net: number, over: Partial<BidsFigures> = {}) => {
    const f = figures(week, signed(), {}, { saturdayPrice: 200, books: BOOKS, ...over });
    // The net that leaves the deal's money out of the sums below.
    return { ...f, net: net - (moneyOnPace(f) - f.net) };
  };

  it('has nothing to say before the books can answer it', () => {
    expect(classicNeed(figures(48, signed()), 600_000)).toBeNull();
  });

  it('asks only the line every ending needs once the money is made', () => {
    // Two road weeks ($6,000) and the Classic's own week (−$1,000) on top of $25,000: $30,000, over the $28,000 bar.
    expect(classicNeed(at(49, 2_500_000), 600_000)).toEqual({ kind: 'made', before: 3_000_000, bar: 2_800_000, gate: 600_000, tickets: 3_000, price: 200, seats: 4_000, market: null });
  });

  it('gives the house that gets there at the Saturday price, each ticket worth what stays of it', () => {
    // $4,350 to find; a ticket leaves $1.20 of its $2.00 and a quarter: 3,000 tickets, $6,000.
    const n = classicNeed(at(51, 2_800_000 + 100_000 - 435_000), 400_000)!;
    expect(n).toMatchObject({ kind: 'house', gate: 600_000, tickets: 3_000 });
    // The line every ending needs still stands under a smaller sum.
    expect(classicNeed(at(51, 2_800_000 + 100_000 - 435_000), 700_000)).toMatchObject({ kind: 'made', gate: 700_000, tickets: 3_500 });
  });

  it('says when not even a full house gets there', () => {
    // $7,250 to find: 5,000 tickets, $10,000, in a hall that sells $8,000.
    expect(classicNeed(at(51, 2_800_000 + 100_000 - 725_000), 600_000)).toMatchObject({ kind: 'beyond', gate: 1_000_000, tickets: 5_000 });
  });

  it("the line itself can be more than the hall sells at today's price", () => {
    expect(classicNeed(at(51, 4_000_000, { saturdayPrice: 125 }), 600_000)).toMatchObject({ kind: 'made', gate: 600_000, tickets: 4_800 });
  });

  it("counts a Saturday booked in the new market while it's still to come, and not after", () => {
    const b = { ...signed(), market: { week: 50, town: 'T-M' } } as unknown as BidsState, known = { W1: { 'T-M': 0.4 }, W2: { 'T-M': 0.3 } };
    const f = { ...figures(49, b, known, { saturdayPrice: 200, books: BOOKS }), net: 0 };
    const night = marketNight(f)!, house = marketToday(f);
    expect(night.house).toBe(house);
    expect(night.gate).toBe(house * 200);
    expect(night.net).toBe(Math.round(house * 200 * 0.6 + house * 25 - 110_000));
    expect(classicNeed(f, 0)!.market).toBe(night.net);
    expect(classicNeed({ ...f, week: 51 }, 0)!.market).toBeNull();
    expect(marketNight(figures(49, b, known))).toBeNull();
  });

  it("sets the money plan's checkpoint by what the Classic can still bring, once the books can say", () => {
    const state = (net: number) => bidsAdvice(at(51, net), { following: 'money' }).plans.money.checkpoint!.state;
    expect(state(2_800_000 + 100_000)).toBe('ahead');
    expect(state(2_800_000 + 100_000 - 435_000)).toBe('on');
    expect(state(2_800_000 + 100_000 - 725_000)).toBe('behind');
    // Without the books, the pace alone, as before.
    expect(bidsAdvice(figures(47, signed()), { following: 'money' }).plans.money.checkpoint).toMatchObject({ metric: 'money', state: 'behind' });
  });

  it("reads the books of a real run: silent until November's big Saturday, then right about the money ending (territory 2)", () => {
    const identity = { seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    const st = startTelevisionBids(identity, C, { economy: { version: 1 }, presence: true }), sc = st.scenario;
    let world = st.world, need: ReturnType<typeof classicNeed> = null;
    const bars = barsOf(TV_BIDS, world), said: number[] = [];
    while (world.week < 51 && world.status === 'running') {
      const f = bidsFiguresOf(world, C, sc.startCash, bars)!, p = bidsAdvice(f, { following: 'money' }).plans.money;
      need = classicNeed(f, 0);
      if (need) said.push(f.week);
      world = tick(world, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(p.decision ? { bids: p.decision } : {}) }) } }).world;
    }
    expect(said).toEqual([48, 49, 50, 51]);
    const classic = world.history.at(-1)!.shows.find((s) => s.week === 51 && s.townId === world.towns[0]!.id && s.kind !== 'loop')!;
    const final = world.promotion!.cash - sc.startCash + guaranteedAfter(world.tv!, 51).net;
    expect(final >= bars.money).toBe(classic.gate >= need!.gate);
  });
});

describe('figures from a world', () => {
  const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

  it("read the page's figures in the letters' week, and the advice on them is the same each time", () => {
    const { world, scenario } = startTelevisionBids(identity(3), C, { economy: { version: 1 }, presence: true });
    const f = bidsFiguresOf(world, C, scenario.startCash, barsOf(TV_BIDS, world))!;
    expect(f.week).toBe(40);
    expect(f.away).toHaveLength(4);
    expect(f.freeWeeks.every((w) => w > 40 && w < 51)).toBe(true);
    expect(f.roster.length).toBeGreaterThan(5);
    expect(bidsAdvice(f)).toEqual(bidsAdvice(f));
    expect(bidsAdvice(f).recommended).toBe('face');
  });

  it("a broken finish at the new market's Saturday is answered the next week without a fault (seed 5)", () => {
    let world = startTelevisionBids(identity(5), C, { economy: { version: 1 }, presence: true }).world;
    const plan: Record<number, BidsDecision> = { 40: { counter: { offer: 'network', term: 'slot' } }, 41: { accept: 'network' }, 49: { market: 50 } };
    let pending = false;
    while (world.week < 51 && world.status === 'running') {
      const wk = world.week + 1;
      world = tick(world, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(plan[wk] ? { bids: plan[wk] } : {}) }) } }).world;
      pending ||= world.pendingRecoveries.some((p) => p.townId === world.market?.id);
    }
    expect(pending).toBe(true);
    expect(world.week).toBe(51);
  });
});
