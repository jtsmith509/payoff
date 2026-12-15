/**
 * Three Saturdays at the Office (D192): the draft becomes the engine's ask only where it changes something, Change
 * reopens it, and the manager's answer and the results say what happened.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { THREE_SATURDAYS, pronouns, type Attraction } from '@payoff/engine';
import { SATURDAYS } from '../src/scenarios';
import { answerFor, counterOpen, managerTerms, satBookerLine, satEndings, satSlip, courierAfterLine, courierVisitorLine, feeFor, settlementRows, lossOpen, movableSaturdays, refusalWords, termsText, visitorAskOf, visitorDateLine, visitorDraftOf, visitorEventLine } from '../src/saturdays';

const C = loadPinnedConstants();
/** The visitor's words in the men's division, and in the women's (backlog 34). */
const HE = pronouns('men'), SHE = pronouns('women');
const { world, scenario } = SATURDAYS.start(2, C, undefined, { economy: { version: 1 } });
const v = scenario.visitor!;
const a = world.wrestlers[v]!.attraction!;

describe('Three Saturdays at the Office', () => {
  it('says his terms and what a gate pays him', () => {
    expect(termsText(THREE_SATURDAYS.deal)).toBe('$1,000 a date, plus 15% of each gate over $7,000');
    expect(feeFor(THREE_SATURDAYS.deal, 1_400_000)).toBe(100_000 + 105_000);
    expect(feeFor(THREE_SATURDAYS.deal, 500_000)).toBe(100_000);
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
    const name = (id: string) => (id === 'p' ? 'Pat' : 'Jo Vane');
    expect(refusalWords('drew_poorly', met(m.house - 1, m.stars), 'p', 'v', name)).toBe(`Pat's first match with Jo Vane drew ${(m.house - 1).toLocaleString('en-US')}; the manager wanted ${m.house.toLocaleString('en-US')}.`);
    expect(managerTerms(m, SHE)).toBe(`He puts a local over once, on the last date, for $${m.fee / 100} on top of the terms: someone whose first match with her drew ${m.house.toLocaleString('en-US')} and rated ${m.stars}★ or better.`);
    expect(refusalWords('never_met', met(m.house, m.stars), 'p', 'v', name)).toBe('Pat never faced Jo Vane.');
    expect(answerFor(met(m.house, m.stars), 'q', 27)).toEqual({ agreed: false, reason: 'never_met' });
  });
  it('tells the results what was done and what his date took', () => {
    const name = (id: string) => (id === v ? 'Vane' : 'Pat');
    expect(visitorEventLine({ wrestlerId: v, towns: [{ week: 27, townIndex: 1 }], counter: true, deal: THREE_SATURDAYS.counter }, name, () => 'Millbrook'))
      .toBe('Week 27\'s Saturday moved to Millbrook. The office took Vane\'s counteroffer: $250 a date, plus 30% of each gate over $7,000.');
    expect(visitorEventLine({ wrestlerId: v, local: 'p', agreed: true, fee: 50_000 }, name, () => '')).toBe('Vane\'s manager agreed to put Pat over, for $500.');
    expect(visitorDateLine('Vane', { townName: 'Harbor City', attendance: 4000, gate: 1_400_000, fee: 205_000, net: -10_000 }, HE))
      .toBe('Vane in Harbor City: 4,000 paid $14,000; his cut $2,050, and the office netted −$100 on the night.');
    expect(visitorDateLine('Vane', { townName: 'Harbor City', attendance: 4000, gate: 1_400_000, fee: 205_000, net: -10_000 }, SHE)).toContain('; her cut $2,050,');
  });
  it('settles his date as the accountant does: in, out, and what the office kept', () => {
    const d = THREE_SATURDAYS.deal;
    const show = { gate: 1_400_000, concessions: 80_000, payoffPool: 420_000, rent: 60_000 };
    const rows = settlementRows(show, d, 0, 'Vane', HE);
    expect(rows.map((r) => r.key)).toEqual(['gate', 'concessions', 'payoff', 'rent', 'guarantee', 'share', 'net']);
    expect(rows.find((r) => r.key === 'share')).toEqual({ key: 'share', label: 'Vane\'s share: 15% of $7,000 over $7,000', cents: -105_000 });
    expect(rows.at(-1)!.cents).toBe(1_400_000 + 80_000 - 420_000 - 60_000 - feeFor(d, 1_400_000));
    const thin = settlementRows({ ...show, gate: 500_000 }, d, 50_000, 'Vane', HE);
    expect(thin.find((r) => r.key === 'share')).toMatchObject({ label: 'Vane\'s share: the gate didn\'t pass $7,000', cents: 0 });
    expect(thin.find((r) => r.key === 'loss')).toMatchObject({ label: 'His manager\'s fee for the finish', cents: -50_000 });
    expect(settlementRows({ ...show, gate: 500_000 }, d, 50_000, 'Vane', SHE).find((r) => r.key === 'loss')!.label).toBe('Her manager\'s fee for the finish');
  });
  it('gives the Courier a line on his dates and on the first house without him', () => {
    expect(courierVisitorLine('Jack Vane', 1, 3, 'Harbor City', 4000, HE)).toBe('Jack Vane drew 4,000 to Harbor City, the second of his three Saturdays here.');
    expect(courierAfterLine('Jack Vane', 'Millbrook', 2310, 3900, HE)).toBe('The first house without Jack Vane: 2,310 in Millbrook, against 3,900 a Saturday while he was here.');
    expect(courierVisitorLine('Jo Vane', 1, 3, 'Harbor City', 4000, SHE)).toBe('Jo Vane drew 4,000 to Harbor City, the second of her three Saturdays here.');
    expect(courierAfterLine('Jo Vane', 'Millbrook', 2310, 3900, SHE)).toBe('The first house without Jo Vane: 2,310 in Millbrook, against 3,900 a Saturday while she was here.');
  });
});

describe('the text pilot: the opening and the slip', () => {
  it('writes the three endings once, for the opening and for Goals', () => {
    const facts = { money: 450000, hall: 'Harbor City', without3: 994300, endDate: 'July 12', starGain: 10, starHouse: 3000, town: 'Millbrook', townHouse: 2350 };
    expect(satEndings(facts, SHE).map((e) => e.text)).toEqual(['$4,500 over three full Harbor City houses without her ($9,943)', 'a local who faced her headlines July 12, Star Power +10, before 3,000', 'one of her dates there, then July 12 there, 2,350 or more']);
    expect(satEndings(facts, HE)).toEqual([
      { id: 'money', title: 'The money', text: '$4,500 over three full Harbor City houses without him ($9,943)' },
      { id: 'star', title: 'A local star', text: 'a local who faced him headlines July 12, Star Power +10, before 3,000' },
      { id: 'town', title: 'Millbrook', text: 'one of his dates there, then July 12 there, 2,350 or more' },
    ]);
  });
  it('gives the booker the hedge only on Easy while the star plan is shown, and judgment otherwise', () => {
    expect(satBookerLine({ easy: true, prospect: 'Johnny Landry', hedgeTown: 'Millbrook', p: HE })).toBe("Put Johnny Landry across from him, and send his second date to Millbrook: if his manager won't put Johnny Landry over, we can still make a Saturday there.");
    const judgment = 'Put Johnny Landry across from him. Whoever stands with him on the poster comes out a bigger name.';
    expect(satBookerLine({ easy: false, prospect: 'Johnny Landry', hedgeTown: 'Millbrook', p: HE })).toBe(judgment);
    expect(satBookerLine({ easy: true, prospect: 'Johnny Landry', hedgeTown: null, p: HE })).toBe(judgment);
    expect(satBookerLine({ easy: true, prospect: 'Johnny Landry', hedgeTown: 'Millbrook', p: SHE })).toBe("Put Johnny Landry across from her, and send her second date to Millbrook: if her manager won't put Johnny Landry over, we can still make a Saturday there.");
    expect(satBookerLine({ easy: true, prospect: null, hedgeTown: 'Millbrook', p: HE })).toBeNull();
  });
  it('the booking slip: an action and a deadline in each state, none after him', () => {
    const words = (wk: number) => ({ 25: 'June 21', 26: 'June 28', 27: 'July 5' } as Record<number, string>)[wk]!;
    const base = { dates: [25, 26, 27] as const, counterOpen: false, townsMovable: false, lossOpen: false, words, p: HE };
    expect(satSlip({ ...base, now: 23, counterOpen: true })).toEqual({ action: 'Review terms', when: 'Counter closes Sat. June 21' });
    expect(satSlip({ ...base, now: 24, townsMovable: true })).toEqual({ action: 'Review his dates', when: 'Towns set by Sat. June 21' });
    expect(satSlip({ ...base, now: 24 })).toBeNull();
    expect(satSlip({ ...base, now: 26 })).toEqual({ action: 'Review his dates', when: 'He works Sat. June 28' });
    expect(satSlip({ ...base, now: 27, lossOpen: true })).toEqual({ action: 'Review his dates', when: 'His manager hears a loss ask this week' });
    expect(satSlip({ ...base, now: 27, p: SHE })).toEqual({ action: 'Review her dates', when: 'She works Sat. July 5' });
    expect(satSlip({ ...base, now: 28 })).toBeNull();
  });
});
