/**
 * The Television Bids at the Office (D197, step 3): the letters' terms in words, the draft becomes the engine's ask only
 * where the bids allow it, Change reopens it, the Classic's memory reads as the engine counts it, and the week's lines.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { TV_BIDS, offerTerms, type Television } from '@payoff/engine';
import { BIDS } from '../src/scenarios';
import { classicPriceWarning, classicLines, counterLabel, marketAnyway, offerSummary, classicLoss, classicRules, afterRun, bidsAskOf, bidsDraftOf, bidsEventLine, bidsOpen, broadcastsBefore, broadcastsWord, counterOpen, givenAway, givenList, marketFloorLine, marketOpen, marketReachText, marketWeeks, moneyText, reachOf, reachText, reachWord } from '../src/bids';

const C = loadPinnedConstants();
const { world, scenario } = BIDS.start(3, C, undefined, { economy: { version: 1 }, style: BIDS.style!, presence: true, moves: true });
const bids = world.bids!, market = world.market!;

describe('The Television Bids at the Office', () => {
  it('starts at the letters, with the Classic\'s line recorded', () => {
    expect(BIDS).toMatchObject({ goals: 'verdict', firstWeek: TV_BIDS.startWeek });
    expect(world.week).toBe(TV_BIDS.startWeek - 1);
    expect(bids.letters).toBe(40);
    expect(scenario.classicLine).toBe(world.towns[0]!.capacity * world.promotion!.ticketPrice);
    expect(BIDS.horizon(scenario, 40)).toBe(TV_BIDS.endWeek);
  });
  it('opens the letters to the deadline and the counter before it', () => {
    expect([bidsOpen(bids, 39), bidsOpen(bids, 40), bidsOpen(bids, 41), bidsOpen(bids, 42)]).toEqual([false, true, true, false]);
    expect([counterOpen(bids, 40), counterOpen(bids, 41)]).toEqual([true, false]);
    expect(counterOpen({ ...bids, counter: { offer: 'network', term: 'slot', week: 40, bar: 22.5, score: 25, agreed: true } }, 40)).toBe(false);
    expect(bidsOpen({ ...bids, chosen: { offer: 'local', week: 40, answered: true } }, 41)).toBe(false);
  });
  it('asks only for what the bids allow, and Change reopens it', () => {
    expect(bidsAskOf(undefined, bids, 40)).toBeNull();
    expect(bidsAskOf({}, bids, 40)).toBeNull();
    expect(bidsAskOf({ accept: 'challenger' }, bids, 40)).toEqual({ accept: 'challenger' });
    // A counter goes out alone, and only before the deadline week.
    expect(bidsAskOf({ counter: { offer: 'network', term: 'slot' } }, bids, 40)).toEqual({ counter: { offer: 'network', term: 'slot' } });
    expect(bidsAskOf({ counter: { offer: 'network', term: 'slot' } }, bids, 41)).toBeNull();
    // The network reaches the new market: its Saturday can ride with the answer; the challenger's can't.
    const opts = { marketId: market.id };
    expect(bidsAskOf({ accept: 'network', market: 45 }, bids, 40, opts)).toEqual({ accept: 'network', market: 45 });
    expect(bidsAskOf({ accept: 'challenger', market: 45 }, bids, 40, opts)).toEqual({ accept: 'challenger' });
    expect(bidsDraftOf({ accept: 'network', market: 45 })).toEqual({ accept: 'network', market: 45 });
    expect(bidsAskOf({ accept: 'local' }, bids, 42)).toBeNull();
  });
  it('opens the new market\'s Saturday on a deal that reaches it, on weeks without a big Saturday', () => {
    expect(marketOpen(bids, { accept: 'network' }, market.id, 40)).toBe(true);
    expect(marketOpen(bids, { accept: 'challenger' }, market.id, 40)).toBe(false);
    expect(marketOpen(bids, undefined, market.id, 40)).toBe(false);
    expect(marketOpen({ ...bids, chosen: { offer: 'network', week: 40, answered: true }, market: { week: 45 } }, undefined, market.id, 42)).toBe(false);
    const weeks = marketWeeks(bids, 40, (wk) => wk === 43 || wk === 47);
    expect(weeks[0]).toBe(41);
    expect(weeks.at(-1)).toBe(TV_BIDS.endWeek - 1);
    expect(weeks).not.toContain(43);
  });
  it('says what the Classic must gross, in dollars and in tickets at the price it has today (I469)', () => {
    const need = { kind: 'made', before: 3_012_340, bar: 2_650_000, gate: 600_000, tickets: 3_000, price: 200, seats: 4_000, market: null } as const;
    expect(classicLines(need, 'Port Adair')).toEqual({
      hand: 'About $30,100 before the Classic sells a ticket; the ending needs $26,500.',
      need: 'So the Classic only has to gross the $6,000 every ending needs.',
      last: 'The money ending needs no more than that.',
    });
    // A house the hall holds.
    const house = classicLines({ ...need, kind: 'house', before: 2_214_900, gate: 743_800, tickets: 3_719 }, 'Port Adair');
    expect(house.need).toBe('After the wrestlers\' share, the Classic has to gross about $7,400: 3,720 tickets at $2.00.');
    expect(house.last).toBe('The money ending needs about $7,400: 3,720 tickets.');
    // More than a full one.
    const beyond = classicLines({ ...need, kind: 'beyond', before: 1_900_000, gate: 980_000, tickets: 4_900 }, 'Port Adair');
    expect(beyond.need).toBe('After the wrestlers\' share, the Classic would have to gross about $9,800, more than a full house pays at $2.00.');
    expect(beyond.last).toBe('The money ending needs about $9,800, more than a full house pays at $2.00.');
    // A Saturday booked in the new market is counted, and said, whichever way it goes.
    expect(classicLines({ ...need, market: 31_000 }, 'Port Adair').hand).toContain('That counts about $300 from the Saturday in Port Adair.');
    expect(classicLines({ ...need, market: -14_900 }, 'Port Adair').hand).toContain('That counts a loss of about $100 on the Saturday in Port Adair.');
    expect(classicLines({ ...need, market: 2_000 }, 'Port Adair').hand).toContain('The Saturday in Port Adair about pays for itself.');
    // Behind before a ticket is sold reads as a loss, not as minus dollars.
    expect(classicLines({ ...need, kind: 'beyond', before: -120_000 }, 'Port Adair').hand).toBe('About $1,200 down before the Classic sells a ticket; the ending needs $26,500.');
  });
  it('distinguishes the fixed minimum from the estimate after pay', () => {
    const need = { kind: 'made', before: 2_700_000, bar: 2_550_000, gate: 850_000, tickets: 3_400, price: 250, seats: 4_000, market: null } as const;
    expect(classicLines(need, 'Port Adair', 850_000).last).toContain('minimum gate of $8,500');
    const more = classicLines({ ...need, kind: 'house', gate: 900_000, tickets: 3_600 }, 'Port Adair', 850_000);
    expect(more.last).toContain('about $9,000 after allowing for pay');
    expect(more.last).not.toContain('$8,500');
  });
  it('gives the figures of booking a weak house anyway, and leaves the choice alone (I469)', () => {
    expect(marketAnyway({ house: 900, gate: 180_000, costs: 189_250, net: 13_250 })).toBe('Booked anyway, it takes in about $2,000 and costs about $1,900: a profit of about $100.');
    expect(marketAnyway({ house: 700, gate: 105_000, costs: 154_120, net: -31_620 })).toBe('Booked anyway, it takes in about $1,200 and costs about $1,500: a loss of about $300.');
    expect(marketAnyway({ house: 800, gate: 120_000, costs: 138_000, net: 2_000 })).toBe('Booked anyway, it takes in about $1,400 and costs about the same.');
    // The three figures add up as printed: $2,560 in and $2,430 out would round to a $200 gap beside a $100 profit.
    expect(marketAnyway({ house: 731, gate: 237_575, costs: 243_000, net: 13_000 })).toBe('Booked anyway, it takes in about $2,600 and costs about $2,500: a profit of about $100.');
  });
  it('counts the broadcasts before each Saturday in the new market, and says what one before the first draws (the 0.54.0 packet)', () => {
    // A deal from week 41 airs after Saturday's show, so week 41's Saturday comes before any broadcast.
    expect([41, 42, 44].map((wk) => broadcastsWord(broadcastsBefore(wk, 41)))).toEqual(['before the first broadcast', 'after 1 broadcast', 'after 3 broadcasts']);
    expect(broadcastsBefore(40, 41)).toBe(0);
    // The screens' run: Port Adair at $1.75 with nobody known drew 394 of 3,000, $689.50 against $810 rent.
    const at175 = marketFloorLine(market.capacity, 175, 81_000, C);
    expect(at175).toEqual({ short: true, text: 'Nobody there knows the faces before the first broadcast: about 394 of 3,000 at $1.75 (15% of the hall at $1.50), a gate of about $690 against the hall\'s $810: a loss before anyone is paid.' });
    expect(marketFloorLine(market.capacity, 150, 81_000, C).text).toContain('about 450 of 3,000 at $1.50');
    // A hall the floor's gate covers isn't marked short.
    expect(marketFloorLine(market.capacity, 150, 50_000, C)).toMatchObject({ short: false });
    expect(marketFloorLine(market.capacity, 150, 50_000, C).text).not.toContain('a loss');
  });

  it('keeps the network and the changed term short enough for a phone picker', () => {
    expect(bids.offers.flatMap(o => o.counters.map(c => counterLabel(o, c)))).toEqual([
      'Keystone · Cedar Falls', 'Keystone · $1,350/week', 'Meridian · 10–10:30 p.m.', 'Meridian · 26 weeks',
    ]);
  });

  it('compares the current offers, changing only an agreed term', () => {
    const h = offerSummary(offerTerms(bids, 'challenger'), market);
    const late = offerSummary(offerTerms(bids, 'network'), market);
    expect(h).toEqual({ name: 'Keystone', slot: '7–8 p.m.', limit: 'Two bouts and one interview', reach: '3 stations', weeks: '26 weeks', fee: '$1,100' });
    expect(late).toEqual({ name: 'Meridian', slot: '11–11:30 p.m.', limit: 'One bout and one interview', reach: '12 stations, including Port Adair', weeks: '13 weeks', fee: '$1,400' });
    const counter = { offer: 'network', term: 'slot', week: 40, bar: 22.5 } as const;
    const yes = { ...bids, counter: { ...counter, agreed: true } };
    expect(offerSummary(offerTerms(yes, 'network'), market)).toEqual({ ...late, slot: '10–10:30 p.m.' });
    expect(offerSummary(offerTerms(yes, 'challenger'), market)).toEqual(h);
    expect(offerSummary(offerTerms({ ...bids, counter: { ...counter, agreed: false } }, 'network'), market)).toEqual(late);
    expect(offerSummary(offerTerms({ ...bids, counter: { ...counter, offer: 'challenger', term: 'station', agreed: true } }, 'challenger'), market)).toEqual({ ...h, reach: '4 stations' });
  });
  it('shows the affected pairing’s cumulative loss at home, capped before the station’s reach', () => {
    expect(classicLoss(0, 'dirty', 0.85)).toBe('6.375% less draw at the Classic');
    expect(classicLoss(0.15, 'clean', 0.9)).toBe('13.5% → 27% less draw at the Classic');
    expect(classicLoss(0.525, 'clean', 0.9)).toBe('47.25% → 54% less draw at the Classic');
    expect(classicLoss(0.60, 'dirty', 0.9)).toBe('54% less draw at the Classic (at the cap)');
    expect(classicLoss(0, 'dq', 0.9)).toBeNull();
    expect(classicLoss(0.15, 'draw', 0.9)).toBeNull();
    expect(classicLoss(0, 'clean', 0)).toBeNull();
    expect(classicRules(0.9)).toMatch(/15%.*7.5%.*60%.*90%.*54%/);
  });
  it('says each letter\'s reach and money', () => {
    const ch = offerTerms(bids, 'challenger'), nw = offerTerms(bids, 'network');
    expect(reachWord(0.9)).toBe('strong');
    expect(reachText(reachOf(ch), world.towns)).toMatch(/^Port Quinlan strong, Millbrook strong, Fairview strong/);
    expect(reachText(reachOf(nw), [...world.towns, market])).toContain(`${market.name} strong`);
    // The new market apart from the circuit (backlog 67): the late half-hour reaches it, so its Saturday; the hour doesn't.
    expect(reachText(reachOf(nw), world.towns)).not.toContain(market.name);
    expect(marketReachText(reachOf(nw), market, false)).toBe(`${market.name}, strong: its Saturday can be booked once you sign`);
    expect(marketReachText(reachOf(ch), market, false)).toBe(`${market.name} not reached: no Saturday there on this deal`);
    expect(marketReachText(reachOf(nw), undefined, false)).toBeNull();
    expect(moneyText(ch)).toBe('$1,100 a week from the network against $750 to produce it: $350 a week to the office');
    // The challenger's 26 weeks from week 41 run past the Classic; the network's 13 don't.
    expect(afterRun(ch, 40, TV_BIDS.endWeek)).toEqual({ weeks: 15, net: 15 * 35_000 });
    expect(afterRun(nw, 40, TV_BIDS.endWeek)).toEqual({ weeks: 2, net: 2 * 80_000 });
  });
  it('reads what the air gave away as the engine counts it', () => {
    const ep = (week: number, a: string, b: string, finish: string) => ({ week, bout: { wrestlers: [a, b], finish } }) as unknown as Television['episodes'][number];
    const tv = { ...world.tv!, episodes: [ep(39, 'A', 'B', 'clean'), ep(40, 'B', 'A', 'clean'), ep(41, 'A', 'B', 'dirty'), ep(41, 'C', 'D', 'dq')] } as Television;
    expect(givenAway(tv, 40, 42, 'A', 'B')).toBeCloseTo(0.225);
    expect(givenAway(tv, 40, 41, 'A', 'B')).toBeCloseTo(0.15);
    expect(givenList(tv, 40, 42)).toEqual([{ a: 'A', b: 'B', share: expect.closeTo(0.225) }]);
  });
  it('tells the week\'s word on the bids', () => {
    const name = (id: string) => (id === 'network' ? 'the Meridian Broadcasting Company' : id);
    const term = () => 'the earlier slot';
    const wk = (n: number) => `week ${n}`;
    expect(bidsEventLine('tv_bid_counter', { offer: 'network', term: 'slot' }, name, term, 'Port Adair', wk)).toBe('The office countered the Meridian Broadcasting Company, asking for the earlier slot.');
    expect(bidsEventLine('tv_bid_counter', { offer: 'network', term: 'slot' }, name, () => 'the earlier slot, Saturday 10:00–10:30 p.m.', 'Port Adair', wk)).toBe('The office countered the Meridian Broadcasting Company, asking for the earlier slot, Saturday 10:00–10:30 p.m.');
    expect(bidsEventLine('tv_bid_answer', { offer: 'network', term: 'slot', score: 22.5, bar: 22.5, agreed: true }, name, term, 'Port Adair', wk)).toContain('22.50, matching the 22.5');
    expect(bidsEventLine('tv_bid_answer', { offer: 'network', term: 'slot', score: 23.1, bar: 22.5, agreed: true }, name, term, 'Port Adair', wk)).toMatch(/^The Meridian Broadcasting Company agreed to the earlier slot: .* averaged 23\.10, over the 22\.5/);
    expect(bidsEventLine('tv_bid_answer', { offer: 'network', term: 'slot', score: 22, bar: 22.5, agreed: false }, name, term, 'Port Adair', wk, 41)).toContain('The original offer stands through Week 41.');
    expect(bidsEventLine('tv_bid_choice', { offer: 'local', answered: false }, name, term, 'Port Adair', wk)).toBe('The deadline passed without an answer: the office stays with Channel 6.');
    expect(bidsEventLine('tv_bid_choice', { offer: 'network', answered: true, from: 42 }, name, term, 'Port Adair', wk)).toContain('its first broadcast is week 42');
    expect(bidsEventLine('tv_bid_market', { week: 46 }, name, term, 'Port Adair', wk)).toBe('The office booked a Saturday in Port Adair, week 46.');
  });
});

describe('Classic price warning', () => {
  it('rounds the price up to the first playable step in territory 235', () => {
    expect(classicPriceWarning(4000, 200, 850000, 25)).toBe('A full house at $2.00 brings in $8,000. The money ending asks for $8,500 at the Classic. $2.25 is the lowest price that can reach it.');
    expect(classicPriceWarning(4000, 225, 850000, 25)).toBeNull();
  });
  it('says when no price can reach the gate', () => {
    expect(classicPriceWarning(0, 200, 850000, 25)).toContain('No price');
  });
});
