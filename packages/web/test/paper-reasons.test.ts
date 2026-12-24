/** The paper's reasons say what a price is compared with, which minutes, which match and which night (I491). */
import { describe, expect, it } from 'vitest';
import { packRating, type MatchLine, type NightLine, type WeekReport } from '../src/report';
import { markedNight, paperPicks, priceWait } from '../src/recap-notes';
import { lastMinutes } from '../src/night-words';
import { loadPinnedConstants } from '@payoff/constants';

const PINNED = loadPinnedConstants();

const bout = (a: string, b: string, x: Partial<MatchLine> = {}): MatchLine => ({ a, b, id: `m-${a}`, ids: [a, b], winner: a, finish: 'clean', minutes: 20, critic: 2, ...x } as unknown as MatchLine);
const night = (x: Partial<NightLine> = {}): NightLine => ({ day: 'Mon', town: 'Lone Pine', townId: 'T-E', kind: 'loop', attendance: 367, capacity: 600, gate: 36700, matches: [bout('Tully', 'Flynn')], ...x } as unknown as NightLine);
type House = Record<string, number>;
const week = (nights: Array<{ n: NightLine; house?: House; by?: Record<string, number[]>; ratings?: Parameters<typeof packRating>[0][] }>): WeekReport => ({
  week: 9, nights: nights.map((x) => x.n),
  forecast: { causes: { nights: nights.map((x) => [x.house ?? {}, ...x.n.matches.map((_, i) => packRating(x.ratings?.[i] ?? {}))]), by: nights.map((x) => x.by ?? {}), power: {} } },
} as unknown as WeekReport);
const top = (r: WeekReport, blind = false) => { const { up, down } = paperPicks(r, [], blind, PINNED); return [...up, ...down]; };

describe('a price says what it is compared with', () => {
  it('names both prices, the tickets and the money, worked back from the books', () => {
    // Lone Pine at $1.00: 367 paid. At last visit's $1.25 the same show would have sold 321, for $401.25.
    expect(top(week([{ n: night(), house: { price: 46, gate: 36700 - 40125 } }]))[0]!.reason)
      .toBe('At $1.00 instead of $1.25, this show sold 46 extra tickets and took $34.25 less.');
    // $1.50 for 300, where $1.25 would have sold 372.
    expect(top(week([{ n: night({ attendance: 300, gate: 45000 }), house: { price: -72, gate: 45000 - 46500 } }]))[0]!.reason)
      .toBe('At $1.50 instead of $1.25, this show sold 72 fewer tickets and took $15 less.');
  });
  it('says so when the money came out the same', () => {
    expect(top(week([{ n: night({ attendance: 500, gate: 50000 }), house: { price: 100, gate: 0 } }]))[0]!.reason)
      .toBe('At $1.00 instead of $1.25, this show sold 100 extra tickets and took the same money.');
  });
  it('says when the price can be changed, when it can’t be yet', () => {
    expect(priceWait('renewal', false)).toBe('You can change the price once the contract on your desk is settled.');
    expect(priceWait('recovery', false)).toBe('You can change the price once the broken finish is settled.');
    expect(priceWait('renewal', true)).toBe('You can change the price after the year’s review.');
    expect(priceWait('owner', false)).toBeNull();
    expect(priceWait(null, false)).toBeNull();
  });
});

describe('a timing reason says the minutes it means', () => {
  const one = (m: Partial<MatchLine>, rating: Parameters<typeof packRating>[0]) => top(week([{ n: night({ matches: [bout('Tully', 'Flynn', m)] }), ratings: [rating] }]))[0]!.reason;
  it('gives the booking the rating judged, not the minutes the night ran', () => {
    expect(one({ minutes: 27, booked: 30 }, { time: -178 })).toBe('The length, booked for 30 minutes, cost 1.78★.');
    expect(one({ minutes: 30, booked: 30, finish: 'draw' }, { pace: 186 })).toBe('The pace over 30 minutes added 1.86★.');
    expect(one({ minutes: 24 }, { time: -40 })).toBe('The length, 24 minutes, cost 0.40★.');
  });
  it('gives both numbers when the show ran out of time, whatever the night did to the match after that', () => {
    // A road show is 100 minutes: 80 worked and two promos leave 14 of the main event's 20. It ran 12 of them.
    const show = (m: Partial<MatchLine>, rating: Parameters<typeof packRating>[0], before = 80) =>
      top(week([{ n: night({ matches: [bout('Archer', 'Boyle', { minutes: before }), bout('Tully', 'Flynn', { minutes: 12, booked: 20, ...m })], promos: [{}, {}] as never }), ratings: [{}, rating] }]))[0]!.reason;
    expect(show({}, { cut: -80 })).toBe('The card ran long: only 14 of its 20 minutes were left, and that cost 0.80★.');
    expect(show({}, { time: -60 })).toBe('Its length, with only 14 of its 20 minutes left, cost 0.60★.');
    // It always gets half its booking.
    expect(show({ minutes: 10 }, { time: -32 }, 95)).toBe('Its length, with only 10 of its 20 minutes left, cost 0.32★.');
    // Nothing was cut: the night ran it short of its booking.
    expect(show({}, { time: -60 }, 60)).toBe('The length, booked for 20 minutes, cost 0.60★.');
    // Only the last match can run out of time, and a draw goes its full limit.
    expect(top(week([{ n: night({ matches: [bout('Tully', 'Flynn', { minutes: 12, booked: 20 }), bout('Archer', 'Boyle', { minutes: 90 })] }), ratings: [{ time: -60 }, {}] }]))[0]!.reason).toBe('The length, booked for 20 minutes, cost 0.60★.');
    expect(show({ minutes: 20, finish: 'draw' }, { pace: 90 }, 95)).toBe('The pace over 20 minutes added 0.90★.');
  });
});

describe('a hall’s reason names the match behind it', () => {
  const card = [bout('Archer', 'Boyle'), bout('Kruger', 'Mullins'), bout('Tully', 'Flynn')];
  const hall = (house: House, by: Record<string, number[]>, blind = false) => top(week([{ n: night({ matches: card }), house, by }]), blind)[0]!;
  it('names it, and points the button at that match on that night', () => {
    const several = hall({ sides: -17 * 5 }, { sides: [2, 0] });
    expect(several.reason).toBe('The wrestlers’ roles meant 85 fewer paid, Tully vs Flynn most of all.');
    expect(several.behind).toBe(card[2]);
    expect(hall({ sides: -85 }, { sides: [1] }).reason).toBe('The wrestlers’ roles meant 85 fewer paid, because of Kruger vs Mullins.');
  });
  it('reads naturally for a rematch, a comeback and a special match', () => {
    expect(hall({ settled: -60 }, { settled: [2] }).reason).toBe('A rematch the crowd had seen settled, Tully vs Flynn, meant 60 fewer paid.');
    expect(hall({ settled: -60 }, { settled: [2, 1] }).reason).toBe('Rematches the crowd had seen settled meant 60 fewer paid, Tully vs Flynn most of all.');
    expect(hall({ returns: 60 }, { returns: [0] }).reason).toBe('A returning wrestler in Archer vs Boyle meant 60 more paid.');
    expect(hall({ special: 60 }, { special: [2] }).reason).toBe('The special match, Tully vs Flynn, meant 60 more paid.');
    expect(hall({ heat: 60 }, { heat: [1, 2] }).reason).toBe('With Kruger vs Mullins on the bill, the feuds meant 60 more paid.');
  });
  it('keeps its words and its hall on an older paper, and for the closing speech', () => {
    const old = hall({ sides: -85 }, {});
    expect(old.reason).toBe('The wrestlers’ roles meant 85 fewer paid.');
    expect(old.behind).toBeUndefined();
    expect(hall({ closer: 60 }, {}).reason).toBe('The last closing speech meant 60 more paid.');
  });
});

describe('Champion’s halls', () => {
  const lost = night({ attendance: 95, gate: 9500, money: { net: -27900 } as never });
  it('give the seats and the night’s result, with no reason and nothing in green for a loss', () => {
    const [x] = top(week([{ n: lost, house: { heat: 19 }, by: { heat: [0] } }]), true);
    expect(x).toMatchObject({ fact: 'Lone Pine drew 95 of 600 and lost $279', reason: '', lost: true });
    expect(x!.behind).toBeUndefined();
    expect(top(week([{ n: night({ money: { net: 124000 } as never }), house: { heat: 90 } }]), true)[0]).toMatchObject({ fact: 'Lone Pine drew 367 of 600 and made $1,240', lost: false });
    expect(top(week([{ n: night({ money: { net: 20 } as never }), house: { heat: 90 } }]), true)[0]!.fact).toBe('Lone Pine drew 367 of 600 and broke even');
  });
  it('leave the money to the hall’s own line at the other levels, and a loss still isn’t green', () => {
    expect(top(week([{ n: lost, house: { heat: 19 } }]))[0]).toMatchObject({ fact: 'Lone Pine drew 95 of 600', lost: true });
  });
});

describe('the night a reason means', () => {
  it('is said above the match’s nights', () => {
    const n = night({ day: 'Thu', town: 'Cedar Falls' }), m = bout('Tully', 'Flynn', { minutes: 27, booked: 30 });
    expect(markedNight(n, m, 'The length, booked for 30 minutes, cost 1.78★.')).toBe('Thursday, Cedar Falls: 2★ in 27 minutes. The length, booked for 30 minutes, cost 1.78★.');
    expect(markedNight(n, { ...m, critic: null, minutes: 1 } as MatchLine, '')).toBe('Thursday, Cedar Falls: 1 minute.');
  });
});

describe('last week’s minutes beside the box', () => {
  const r = (nights: NightLine[]): WeekReport => ({ week: 9, nights } as unknown as WeekReport);
  const ran = (day: string, minutes: number, critic: number | null, x: Partial<MatchLine> = {}, kind = 'loop') => night({ day, kind, matches: [bout('Tully', 'Flynn', { minutes, critic, booked: 30, ...x })] });
  it('gives the booking, the range and the best night', () => {
    expect(lastMinutes(r([ran('Mon', 28, 2), ran('Tue', 26, 4.25), ran('Thu', 27, 2.5)]), ['Flynn', 'Tully'], 'loop'))
      .toBe('Last week they were booked for 30 minutes and ran 26 to 28. Best night: Tuesday, 26 minutes, 4.25★.');
  });
  it('is one line for one night, and quiet for a pair that didn’t meet', () => {
    expect(lastMinutes(r([ran('Mon', 27, 2)]), ['Tully', 'Flynn'], 'loop')).toBe('Last week they were booked for 30 minutes and ran 27, for 2★.');
    expect(lastMinutes(r([ran('Mon', 27, 2, { booked: undefined })]), ['Tully', 'Flynn'], 'loop')).toBe('Last week they ran 27 minutes, for 2★.');
    expect(lastMinutes(r([ran('Mon', 27, null)]), ['Tully', 'Flynn'], 'loop')).toBe('Last week they were booked for 30 minutes and ran 27.');
    expect(lastMinutes(r([ran('Mon', 27, 2)]), ['Tully', 'Boyle'], 'loop')).toBeNull();
  });
  it('reads the same kind of show when the pair worked both', () => {
    const both = r([ran('Mon', 12, 2, { booked: 12 }), ran('Sat', 24, 3, { booked: 22 }, 'big')]);
    expect(lastMinutes(both, ['Tully', 'Flynn'], 'big')).toBe('Last week they were booked for 22 minutes and ran 24, for 3★.');
    expect(lastMinutes(both, ['Tully', 'Flynn'], 'loop')).toBe('Last week they were booked for 12 minutes and ran 12, for 2★.');
    expect(lastMinutes(r([ran('Sat', 24, 3, { booked: 22 }, 'big')]), ['Tully', 'Flynn'], 'loop')).toBe('Last week they were booked for 22 minutes and ran 24, for 3★.');
  });
});
