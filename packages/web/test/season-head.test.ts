/**
 * The finale's headline from the whole season (the 0.64.0 playtest): what went right first (a record night, the house,
 * the money), then the miss, so a record match on a short night doesn't read as plain failure.
 */
import { describe, expect, it } from 'vitest';
import { seasonHead, type SeasonFacts } from '../src/season-head';

const all: SeasonFacts = { recordNight: false, sellout: false, blowoff: 'met', house: true, cash: true };

describe('the season headline', () => {
  it('leads with the record night, then names the unfinished score', () => {
    expect(seasonHead({ ...all, recordNight: true, blowoff: 'short', house: false, cash: false })).toBe('A record night, an unfinished score');
  });
  it('joins two things that went right with "and", then "but" the miss', () => {
    expect(seasonHead({ ...all, recordNight: true, sellout: true, blowoff: 'short' })).toBe('A record night and a full house, but an unfinished score');
  });
  it('orders the good news record, house, score, money; a goal house short of a sellout is a strong house', () => {
    expect(seasonHead({ ...all, blowoff: 'short', cash: false })).toBe('A strong house, an unfinished score');
    expect(seasonHead({ ...all, house: false, blowoff: 'met' })).toBe('The score settled and money in the bank, but empty seats');
  });
  it('names the worst miss first: the payoff, then the house, then the money', () => {
    expect(seasonHead({ ...all, house: false, cash: false, blowoff: 'none' })).toBe('No payoff and empty seats');
    expect(seasonHead({ ...all, house: false, cash: false, blowoff: 'met' })).toBe('The score settled, empty seats');
    expect(seasonHead({ ...all, cash: false, house: false, blowoff: 'short' })).toBe('An unfinished score and empty seats');
  });
  it('with every goal met, names the two best things', () => {
    expect(seasonHead({ ...all, sellout: true })).toBe('A full house and the score settled');
    expect(seasonHead({ ...all, recordNight: true, sellout: true })).toBe('A record night and a full house');
  });
  it('red ink comes last, after the good news', () => {
    expect(seasonHead({ ...all, cash: false })).toBe('A strong house and the score settled, but red ink');
    expect(seasonHead({ recordNight: false, sellout: false, blowoff: 'none', house: true, cash: false })).toBe('A strong house, no payoff');
  });
});
