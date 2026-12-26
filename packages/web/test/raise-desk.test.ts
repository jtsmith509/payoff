import { describe, expect, it } from 'vitest';
import { TALKS, cents, type RaiseAnswer, type RaiseTalk } from '@payoff/engine';
import { answerRaises, everyRaise, raiseCosts, raiseRead, raiseSaid, raiseStamp, raiseWords, settled, signedRaises, takenBack, withoutRelease, type RaiseMark } from '../src/raise-desk';

const usd = (c: number) => `$${Math.round(c / 100)}`, pts = (p: number) => p.toFixed(2);
const him = { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His' };
const last = { guarantee: cents(26_000), points: 3.1 }, cheap = { guarantee: cents(24_000), points: 3 };
const named: RaiseAnswer = { id: 'B', say: 'offer', ...cheap };

describe('how a raise letter stands', () => {
  it('reads each man\'s answer off the Office\'s own list', () => {
    const o = { raises: ['A'], raiseTalks: [named, { id: 'C', say: 'no' }, { id: 'D', say: 'offer', ...last, deal: last }, { id: 'E', say: 'offer', ...cheap, last: 'pay', deal: last }, { id: 'F', say: 'offer', ...cheap, last: 'leave' }, { id: 'G', say: 'offer', ...cheap, torn: true }] as RaiseAnswer[] };
    expect(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id) => raiseSaid(o, id))).toEqual(['paid', 'named', 'no', 'signed', 'signed', 'no', 'torn', null]);
  });
  it('counts a signed offer in the roster at its own terms, never at the ask', () => {
    expect(signedRaises({ raiseTalks: [named, { id: 'D', say: 'offer', ...last, deal: last }] })).toEqual({ D: last });
    expect(signedRaises(undefined)).toEqual({});
  });
  it('puts a letter\'s answers on the list, leaving other letters and signed offers alone', () => {
    const signed: RaiseAnswer = { id: 'D', say: 'offer', ...last, deal: last }, other: RaiseAnswer = { id: 'Z', say: 'no' };
    const marks = new Map<string, RaiseMark>([['A', 'pay'], ['C', 'no']]);
    expect(answerRaises({ raises: ['Q', 'C'], raiseTalks: [signed, other] }, ['A', 'C', 'D'], marks)).toEqual({ raises: ['A', 'Q'], raiseTalks: [{ id: 'C', say: 'no' }, signed, other] });
    // Taken back: neither list keeps him.
    expect(answerRaises({ raises: ['A'], raiseTalks: [{ id: 'C', say: 'no' }] }, ['A', 'C'], new Map())).toEqual({ raises: [], raiseTalks: [] });
  });
  it('takes back a raise, a no and a word on a last price, never an offer he has answered for good', () => {
    const took: RaiseAnswer = { id: 'D', say: 'offer', ...last, deal: last }, torn: RaiseAnswer = { id: 'G', say: 'offer', ...cheap, torn: true };
    expect([took, torn, named].map(settled)).toEqual([true, true, false]);
    const o = { raises: ['A', 'Q'], raiseTalks: [{ id: 'C', say: 'no' }, took, { id: 'E', say: 'offer', ...cheap, last: 'pay', deal: last }, { id: 'F', say: 'offer', ...cheap, last: 'leave' }, torn] as RaiseAnswer[] };
    expect(takenBack(o, ['A', 'C', 'D', 'E', 'F', 'G'])).toEqual({ raises: ['Q'], raiseTalks: [took, { id: 'E', say: 'offer', ...cheap }, { id: 'F', say: 'offer', ...cheap }, torn] });
  });
  it('drops the answers of a man being released', () => {
    expect(withoutRelease([named, { id: 'C', say: 'no' }], ['B'])).toEqual([{ id: 'C', say: 'no' }]);
  });
  it('stamps his letter with his answer', () => {
    expect(raiseStamp('paid', usd)).toBe('RAISED');
    expect(raiseStamp('no', usd)).toBe('NO RAISE');
    expect(raiseStamp('torn', usd)).toBe('TURNED DOWN');
    expect(raiseStamp('signed', usd, last)).toBe('SIGNED · $260');
    expect(raiseStamp(null, usd)).toBeNull();
    expect(raiseStamp('named', usd)).toBeNull();
  });
  it('says both for two raises, and counts from three', () => {
    expect([2, 3, 11].map(everyRaise)).toEqual(['both', 'all three', 'all 11']);
  });
});

describe('what each answer costs, said before it goes', () => {
  const c = { until: 'March 1953', again: 'June', now: '$221', owed: 0 };
  it('says what a raise, an offer and a no come to', () => {
    expect(raiseCosts('pay', him, c)).toMatch(/asks a little less next time/);
    expect(raiseCosts('offer', him, c)).toMatch(/names the least he’d take/);
    expect(raiseCosts('offer', him, c)).toMatch(/counts it as a no/);
    const no = raiseCosts('no', him, c);
    for (const fact of [/\$221/, /March 1953/, /June/, /wants more/]) expect(no).toMatch(fact);
    expect(raiseCosts('no', him, { ...c, again: null })).not.toMatch(/ask again/);
  });
  it('says what leaving it costs, with the dollars once he\'s counting', () => {
    expect(raiseCosts('leave', him, c)).not.toMatch(/\$/);
    expect(raiseCosts('leave', him, { ...c, owed: 41_200 }, usd)).toMatch(/\$412/);
    // A month that couldn't carry the raise isn't held against anybody.
    expect(raiseCosts('leave', him, { ...c, tight: true }, usd)).toMatch(/can’t carry it this month, so none of it/);
    expect(raiseCosts('leave', him, { ...c, tight: true, owed: 41_200 }, usd)).toMatch(/can’t carry it this month.*\$412/);
  });
});

describe('what an offer is', () => {
  const talk = { ask: { guarantee: cents(30_000), points: 3, reasons: [], sure: 0.75, perPoint: 3000 }, now: { guarantee: cents(20_000), points: 2 }, last: () => last, table: TALKS[1] } as RaiseTalk;
  const read = (guarantee: number, points: number, room = 9) => raiseRead(talk, { guarantee, points }, room, him, usd);
  it('says how far under it is, and what that risks', () => {
    expect(read(29_900, 3)).toMatchObject({ problem: null, risk: null, line: expect.stringMatching(/He signs/) });
    expect(read(27_000, 3)).toMatchObject({ problem: null, risk: null, line: expect.stringMatching(/^\$30 a week under what he asked\. He takes it, or names/) });
    expect(read(21_000, 0.1).risk).toMatch(/insult/);
  });
  it('says what is wrong with an offer that can\'t be made', () => {
    expect(read(20_000, 3).problem).toMatch(/more than his deal/);
    expect(read(30_000, 3).problem).toMatch(/give him the raise/);
    expect(read(27_000, 3, 2.5).problem).toBe('only 2.50 points are free');
    expect(read(27_000, 3, 0).problem).toMatch(/no points left/);
  });
});

describe('what he says back', () => {
  it('has his own words for each reply, the price in the ones that name it, and nobody packing a bag over a raise', () => {
    for (const say of ['took', 'torn', 'named'] as const) {
      const all = new Set(Array.from({ length: 60 }, (_, i) => raiseWords(say, `k${i}`, last, usd, pts)));
      expect(all.size).toBeGreaterThanOrEqual(4);
      for (const w of all) { if (say === 'named') expect(w).toMatch(/\$260 a week and 3\.10 points/); expect(w).not.toMatch(/last week|suitcase|leav(e|ing)/i); }
    }
  });
});
