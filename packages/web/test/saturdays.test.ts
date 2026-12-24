/**
 * Three Saturdays at the Office (D192): the draft becomes the engine's ask only where it changes something, Change
 * reopens it, and the manager's answer and the results say what happened.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { THREE_SATURDAYS, type Attraction } from '@payoff/engine';
import { SATURDAYS } from '../src/scenarios';
import { answerFor, cardManagerProblems, counterOpen, gainWords, leadingLocal, tourSurplus, satBookerLine, satEndings, satSlip, courierAfterLine, courierVisitorLine, feeFor, fullHouseLine, settlementRows, managerTerms, bookingTerms, lossOpen, movableSaturdays, refusalWords, termsText, visitorAskOf, visitorDateLine, visitorDraftOf, visitorEventLine } from '../src/saturdays';

const C = loadPinnedConstants();
const { world, scenario } = SATURDAYS.start(2, C, undefined, { economy: { version: 1 } });
const v = scenario.visitor!;
const a = world.wrestlers[v]!.attraction!;

describe('Three Saturdays at the Office', () => {
  it('says his terms and what a gate pays him', () => {
    expect(termsText(THREE_SATURDAYS.deal)).toBe('$1,000 a date plus 15% of each gate above $7,000');
    expect(feeFor(THREE_SATURDAYS.deal, 1_400_000)).toBe(100_000 + 105_000);
    expect(feeFor(THREE_SATURDAYS.deal, 500_000)).toBe(100_000);
  });
  it('prices the booking on the agreed split, even before a first-date counter is run', () => {
    expect(bookingTerms(a, false)).toBe('$1,000 a date plus 15% of each gate above $7,000');
    expect(bookingTerms(a, true)).toBe('$250 a date plus 30% above $7,000');
    expect(bookingTerms({ ...a, countered: true, deal: a.counter! }, false)).toBe('$250 a date plus 30% above $7,000');
    expect(bookingTerms({ ...a, worked: [25] }, true)).toBe(bookingTerms(a, false));
    expect(managerTerms(a.manager!)).toMatch(/last date.*\$500.*3,500.*1\.6★/);
    expect(feeFor(a.counter!, 1_400_000)).toBe(235_000);
  });
  it('asks only for what the draft changes, and Change reopens it', () => {
    const sats = world.saturdays!;
    expect(movableSaturdays(sats, 23).map((s) => s.week)).toEqual([25, 26, 27, 28]);
    expect(visitorAskOf(v, undefined, a, sats, 23)).toBeNull();
    expect(visitorAskOf(v, { towns: { 27: 0 } }, a, sats, 23)).toBeNull();
    const ask = visitorAskOf(v, { towns: { 27: 1, 28: 1 }, counter: true, loss: 'x' }, a, sats, 23)!;
    // The loss isn't open before his last date.
    expect(ask).toEqual({ id: v, towns: [{ week: 27, townIndex: 1 }, { week: 28, townIndex: 1 }], counter: true });
    expect(visitorDraftOf(ask)).toEqual({ towns: { 27: 1, 28: 1 }, counter: true });
    // A date this week or past can't move.
    expect(visitorAskOf(v, { towns: { 25: 1 } }, a, sats, 25)).toBeNull();
  });
  it('opens the counter before his first date and the loss on his last', () => {
    expect(counterOpen(a)).toBe(true);
    expect(counterOpen({ ...a, worked: [25] })).toBe(false);
    expect(counterOpen({ ...a, countered: true })).toBe(false);
    expect(lossOpen(a, 23)).toBe(false);
    const last: Attraction = { ...a, worked: [25, 26] };
    expect(lossOpen(last, 27)).toBe(true);
    expect(lossOpen({ ...last, lossAsked: true }, 27)).toBe(false);
  });
  it('works out the manager\'s answer from the first meeting he reads', () => {
    const m = THREE_SATURDAYS.manager;
    const met = (house: number, stars: number): Attraction => ({ ...a, worked: [25, 26], met: [{ id: 'p', week: 25, house, stars }] });
    expect(answerFor(met(m.house, m.stars), 'p', 27)).toEqual({ agreed: true, fee: m.fee });
    const poor = answerFor(met(m.house - 1, m.stars), 'p', 27)!;
    expect(poor).toEqual({ agreed: false, reason: 'drew_poorly' });
    expect(refusalWords('drew_poorly', met(m.house - 1, m.stars), 'p', () => 'Pat')).toBe(`Pat's first match with the star drew ${(m.house - 1).toLocaleString('en-US')}; the manager wanted ${m.house.toLocaleString('en-US')}.`);
    expect(answerFor(met(m.house, m.stars), 'q', 27)).toEqual({ agreed: false, reason: 'never_met' });
  });
  it('tells the results what was done and what his date took', () => {
    const name = (id: string) => (id === v ? 'Vane' : 'Pat');
    expect(visitorEventLine({ wrestlerId: v, towns: [{ week: 27, townIndex: 1 }], counter: true, deal: THREE_SATURDAYS.counter }, name, () => 'Millbrook'))
      .toBe('Week 27\'s Saturday moved to Millbrook. The office took Vane\'s counteroffer: $250 a date plus 30% above $7,000.');
    expect(visitorEventLine({ wrestlerId: v, local: 'p', agreed: true, fee: 50_000 }, name, () => '')).toBe('Vane\'s manager agreed to put Pat over, for $500.');
    expect(visitorDateLine('Vane', { townName: 'Port Quinlan', attendance: 4000, gate: 1_400_000, fee: 205_000, net: -10_000 }, 'her'))
      .toBe('Vane in Port Quinlan: 4,000 paid $14,000; her cut $2,050, and the office kept −$100 before production and travel.');
  });
  it('says a Drawing Power gain in whole points, signed (the 0.66.0 playtest: −16.471518930457194 so far)', () => {
    expect(gainWords(-16.471518930457194)).toBe('−16');
    expect(gainWords(3.5)).toBe('+4');
    expect(gainWords(-0.2)).toBe('+0');
  });
  it('ranks the locals on unrounded gains, then their IDs, and never rounds a miss up to the bar', () => {
    const gains: Record<string, number> = { a: 9.9, b: 10.1, c: 10.1 };
    expect(leadingLocal(['a', 'c', 'b'], (id) => gains[id]!)).toEqual({ id: 'b', gain: 10.1 });
    expect(leadingLocal([], () => 0)).toBeUndefined();
    expect(gainWords(9.9, 10)).toBe('+9.9');
    expect(gainWords(9.999, 10)).toBe('under +10');
    expect(gainWords(10, 10)).toBe('+10');
    expect(gainWords(11.95, 12)).toBe('under +12');
  });
  it('keeps cents on the tour surplus, the original net and the required margin', () => {
    expect(tourSurplus(1_449_999, 1_000_000)).toBe('+$4,499.99');
    expect(tourSurplus(1_450_000, 1_000_000)).toBe('+$4,500');
    expect(tourSurplus(999_999, 1_000_000)).toBe('−$0.01');
    const [money] = satEndings({ money: 450001, hall: 'Port Quinlan', without3: 994299, originalPrice: 175, starGain: 10, starHouse: 3000, town: 'Millbrook', townHouse: 2350 });
    expect(money?.text).toContain('at least $4,500.01. Three full houses at $1.75 net $9,942.99.');
  });
  it('settles his date as the accountant does: in, out, and what the office kept', () => {
    const d = THREE_SATURDAYS.deal;
    const show = { gate: 1_400_000, concessions: 80_000, payoffPool: 420_000, rent: 60_000 };
    const rows = settlementRows(show, d, 0, 'Vane', 'his');
    expect(rows.map((r) => r.key)).toEqual(['gate', 'concessions', 'payoff', 'rent', 'guarantee', 'share', 'net']);
    // The night's own result takes production and travel too; the settlement says it stops short of them (the 0.66.0 playtest).
    expect(rows.at(-1)!.label).toBe('The office kept, before production and travel');
    expect(rows.find((r) => r.key === 'share')).toEqual({ key: 'share', label: 'Vane\'s share: 15% of $7,000 over $7,000', cents: -105_000 });
    expect(rows.at(-1)!.cents).toBe(1_400_000 + 80_000 - 420_000 - 60_000 - feeFor(d, 1_400_000));
    const thin = settlementRows({ ...show, gate: 500_000 }, d, 50_000, 'Vane', 'her');
    expect(thin.find((r) => r.key === 'share')).toMatchObject({ label: 'Vane\'s share: the gate didn\'t pass $7,000', cents: 0 });
    expect(thin.find((r) => r.key === 'loss')).toEqual({ key: 'loss', label: 'Her manager\'s fee for the finish', cents: -50_000 });
  });
  it("prices a full house at the next date's hall, and says nothing once the dates are done (BACKLOG 95)", () => {
    expect(fullHouseLine({ left: 2, hall: 'Millbrook', price: '$2.00', fee: '$1,400' })).toBe(' A full Millbrook house at $2.00 pays the star $1,400.');
    expect(fullHouseLine({ left: 0, hall: 'Port Quinlan', price: '$2.00', fee: '$2,100' })).toBe('');
  });
  it('gives the Courier a line on his dates and on the first house without him', () => {
    expect(courierVisitorLine('Jack Vane', 1, 3, 'Port Quinlan', 4000)).toBe('Jack Vane drew 4,000 to Port Quinlan, the second of three Saturdays on the tour.');
    // The playtest (BACKLOG 95): his third date was his first in Millbrook, not the third of three there.
    expect(courierVisitorLine('Jack Vane', 2, 3, 'Millbrook', 2900)).toBe('Jack Vane drew 2,900 to Millbrook, the third of three Saturdays on the tour.');
    expect(courierAfterLine('Jack Vane', 'Millbrook', 2310, 3900)).toBe('The first house without Jack Vane: 2,310 in Millbrook, against 3,900 a Saturday during the tour.');
  });
});

describe('the text pilot: the opening and the slip', () => {
  it('writes the three endings once, for the opening and for Goals', () => {
    expect(satEndings({ money: 450000, hall: 'Port Quinlan', without3: 994300, originalPrice: 175, starGain: 10, starHouse: 3000, town: 'Millbrook', townHouse: 2350 })).toEqual([
      { id: 'money', title: 'The money', text: 'After the visitor’s cut, beat three full Port Quinlan houses at the original price by at least $4,500. Three full houses at $1.75 net $9,943.' },
      { id: 'star', title: 'A local star', text: 'Have a local who faced the visitor gain at least 10 Drawing Power since takeover and headline the return before 3,000 or more.' },
      { id: 'town', title: 'Millbrook', text: 'Run one of the visitor’s dates in Millbrook and draw at least 2,350 there on the return.' },
    ]);
  });
  it('gives the booker the hedge only on Easy while the star plan is shown, and judgment otherwise', () => {
    expect(satBookerLine({ easy: true, prospect: 'Johnny Landry', hedgeTown: 'Millbrook' })).toBe("Put Johnny Landry across from the star, and send the second date to Millbrook: if the manager won't put Johnny Landry over, we can still make a Saturday there.");
    const judgment = 'Put Johnny Landry across from the star. Whoever shares that poster comes out bigger for it.';
    expect(satBookerLine({ easy: false, prospect: 'Johnny Landry', hedgeTown: 'Millbrook' })).toBe(judgment);
    expect(satBookerLine({ easy: true, prospect: 'Johnny Landry', hedgeTown: null })).toBe(judgment);
    expect(satBookerLine({ easy: true, prospect: null, hedgeTown: 'Millbrook' })).toBeNull();
  });
  it('the booking slip: an action and a deadline in each state, none after him', () => {
    const words = (wk: number) => ({ 25: 'June 21', 26: 'June 28', 27: 'July 5' } as Record<number, string>)[wk]!;
    const base = { dates: [25, 26, 27] as const, counterOpen: false, townsMovable: false, lossOpen: false, words };
    expect(satSlip({ ...base, now: 23, counterOpen: true })).toEqual({ action: 'Review terms', when: 'Counter closes Sat. June 21' });
    expect(satSlip({ ...base, now: 24, townsMovable: true })).toEqual({ action: 'Review the dates', when: 'Towns set by Sat. June 21' });
    expect(satSlip({ ...base, now: 24 })).toBeNull();
    expect(satSlip({ ...base, now: 26 })).toEqual({ action: 'Review the dates', when: 'The star works Sat. June 28' });
    expect(satSlip({ ...base, now: 27, lossOpen: true })).toEqual({ action: 'Review the dates', when: 'The manager hears a loss ask this week' });
    expect(satSlip({ ...base, now: 28 })).toBeNull();
  });
});

describe('the card\'s manager rule, read before the week runs', () => {
  // Check 129's star approach: at his last date the Office asked the loss and his manager agreed, but the card still said
  // "hasn't agreed to a loss" and the week couldn't run. The committed world gets the answer only when the week runs; the
  // cards decision's view (the engine's own, after the Office's word) already carries it.
  const local = scenario.prospect!;
  const name = (id: string) => world.wrestlers[id]?.name ?? id;
  const card = (winner: string, finish: 'clean' | 'dq') => ({ id: 'C27-B', kind: 'big', matches: [{ id: 'C27-B-6', wrestlers: [local, v] as [string, string], plannedWinner: winner, finish }] });
  const at = (id: string) => world.wrestlers[id]?.attraction;
  const view = (agreed: boolean) => ({ roster: [{ id: local }, { id: v, attraction: agreed ? { lossAgreed: true as const } : {} }] });
  it('refuses a loss his manager hasn\'t agreed', () => {
    expect(a.lossAgreed).toBeUndefined();
    expect(cardManagerProblems([card(local, 'clean')], at, view(false), 27, true, name)).toEqual([`C27-B-6: ${name(v)}'s manager hasn't agreed to a loss`]);
  });
  it('allows the loss his manager agreed at this week\'s Office, before the world has it', () => {
    expect(cardManagerProblems([card(local, 'clean')], at, view(true), 27, true, name)).toEqual([]);
  });
  it('still allows what protects him either way, and still keeps him off the loop on a Saturday week', () => {
    expect(cardManagerProblems([card(v, 'clean'), card(local, 'dq')], at, view(false), 27, true, name)).toEqual([]);
    const loop = { ...card(local, 'clean'), id: 'C27-L', kind: 'loop' };
    expect(cardManagerProblems([loop], at, view(true), 27, true, name)).toEqual([`C27-B-6: ${name(v)} works the Saturday only on a Saturday week`]);
  });
});
