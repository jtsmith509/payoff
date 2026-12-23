import { describe, expect, it } from 'vitest';
import { compareReplay } from './fixtures/replay';

describe('field comparisons on replay', () => {
  const expected = {
    week: 22, promotion: { ticketPrice: 150, cash: 12535, roster: ['a', 'b'] },
    rng: { match: [12, 55] }, nextEventSeq: 4,
    estimates: [{ e: 1.451102514438104 }], history: [{ week: 19, winner: 'b' }],
  };
  it('allows the observed estimate error only outside the exact check', () => {
    const mac = { ...expected, estimates: [{ e: 1.4511025144381038 }] };
    compareReplay(mac, expected, false);
    expect(() => compareReplay(mac, expected, true)).toThrow(/week 22.*estimates\[0\]\.e/);
    expect(() => compareReplay({ ...mac, estimates: [{ e: 1.451102514438105 }] }, expected, false))
      .toThrow(/week 22.*estimates\[0\]\.e/);
  });
  it.each([true, false])('rejects the first wrong field, including order and missing keys (exact %s)', exact => {
    const bad = (patch: object, path: RegExp) =>
      expect(() => compareReplay({ ...expected, ...patch }, expected, exact)).toThrow(path);
    const p = expected.promotion;
    bad({ promotion: { ...p, ticketPrice: 151, cash: 12536 } }, /week 22.*promotion\.ticketPrice.*150.*151/);
    bad({ promotion: { ...p, cash: 12536 } }, /week 22.*promotion\.cash/);
    bad({ promotion: { ...p, roster: ['b', 'a'] } }, /week 22.*roster\[0\]/);
    bad({ rng: { match: [12, 54] } }, /week 22.*rng\.match\[1\]/);
    bad({ nextEventSeq: 5 }, /week 22.*nextEventSeq/);
    bad({ history: [{ week: 19, winner: 'a' }] }, /week 19.*history\[0\]\.winner/);
    bad({ history: [{ week: 20, winner: 'b' }] }, /week 19.*history\[0\]\.week/);
    bad({ estimates: [{}] }, /week 22.*estimates\[0\]\.e/);
    bad({ promotion: { ...p, extra: 0 } }, /week 22.*promotion\.extra/);
    bad({ promotion: { cash: p.cash, ticketPrice: p.ticketPrice, roster: p.roster } }, /week 22.*promotion\.ticketPrice/);
    bad({ estimates: [{ e: null }] }, /week 22.*estimates\[0\]\.e/);
    bad({ estimates: [{ e: 1.451102514438104, other: 1 }] }, /week 22.*estimates\[0\]\.other/);
  });
  it('tells the week and match of a changed raw rating and keeps minutes and roster values exact', () => {
    const first = [[[18, 2.75]], [34, 22]];
    const history = [first, [[[21, 2.6737141903616917]], [39, 20]]];
    const trial = (at: number, stars: number, power: number) => compareReplay([first, [[[at, stars]], [power, 20]]], history, false);
    trial(21, 2.6737141903616912, 39);
    expect(() => trial(20, 2.6737141903616917, 39)).toThrow(/week 2.*\[0\]\[0\]\[0\]/);
    expect(() => trial(21, 2.674, 39)).toThrow(/week 2.*\[0\]\[0\]\[1\]/);
    expect(() => trial(21, 2.6737141903616917, 38)).toThrow(/week 2.*\[1\]\[0\]/);
  });
  it('rejects tiny differences outside the measured paths', () => {
    expect(() => compareReplay({ week: 7, rng: { e: 1 + Number.EPSILON } }, { week: 7, rng: { e: 1 } }, false))
      .toThrow(/week 7.*rng\.e/);
  });
});
