/** A crowd's taste in words (D158, the style plan's step 4): the desk's line and the venue card's field, by level. */
import { describe, expect, it } from 'vitest';
import { TASTE_READ_NIGHTS, crowdField, crowdLine, finishWords, tasteOf, type TasteNight } from '../src/styles';

const millbrook: TasteNight = { town: 'Millbrook', smart: 75, card: 'Loop', finishes: ['dirty', 'dirty', 'dq'], cost: 0.018, plain: 0.012 };
const harbor: TasteNight = { town: 'Harbor City', smart: 35, card: 'Saturday', finishes: ['dirty'], cost: 0.0021, plain: 0.003 };

describe('a crowd\'s taste', () => {
  it('reads a grade as smart, mark-leaning or ordinary', () => {
    expect([undefined, 50, 53, 75, 35].map(tasteOf)).toEqual(['ordinary', 'ordinary', 'ordinary', 'smart', 'mark']);
  });
  it('says a card\'s screwy finishes in words', () => {
    expect(finishWords(['dirty'])).toBe('a dirty finish');
    expect(finishWords(['dirty', 'dq', 'dirty'])).toBe('two dirty finishes and a DQ');
    expect(finishWords(['dq', 'draw', 'dirty'])).toBe('a dirty finish, a DQ and a draw');
  });
  it('gives Easy the grade and the cost against an ordinary town', () => {
    expect(crowdLine(millbrook, 'easy', 0, 'Vic Wilder')).toBe('Millbrook\'s crowd is smart (Smart 75): two dirty finishes and a DQ on the loop card take roughly 1.8% off its demand, before other changes, against 1.2% in an ordinary town.');
    expect(crowdLine(harbor, 'easy', 0, 'Vic Wilder')).toBe('Harbor City\'s crowd is mark-leaning (Smart 35): a dirty finish on the Saturday card takes roughly 0.2% off its demand, before other changes, against 0.3% in an ordinary town.');
  });
  it('gives Normal what the crowd wants, in words, only once the promotion has run there enough', () => {
    expect(crowdLine(millbrook, 'standard', TASTE_READ_NIGHTS - 1, 'Vic Wilder')).toBeNull();
    expect(crowdLine(millbrook, 'standard', TASTE_READ_NIGHTS, 'Vic Wilder')).toBe('Millbrook wants a decisive finish: two dirty finishes and a DQ on the loop card will cost more there than in an ordinary town.');
  });
  it('gives Hard the booker\'s words', () => {
    expect(crowdLine(millbrook, 'hard', 0, 'Vic Wilder')).toBe('Vic Wilder: "Millbrook won\'t stand for another DQ."');
    expect(crowdLine({ ...millbrook, finishes: ['dirty'] }, 'hard', 0, 'Vic Wilder')).toBe('Vic Wilder: "Millbrook is tired of finishes that settle nothing."');
    expect(crowdLine(harbor, 'hard', 0, 'Vic Wilder')).toBe('Vic Wilder: "Harbor City won\'t mind a screwy finish on the way to the next one."');
  });
  it('says nothing for an ordinary crowd or a clean card', () => {
    expect(crowdLine({ ...millbrook, smart: 50 }, 'easy', 9, 'Vic Wilder')).toBeNull();
    expect(crowdLine({ ...millbrook, finishes: [] }, 'easy', 9, 'Vic Wilder')).toBeNull();
  });
  it('fills the venue card\'s Crowd field by level', () => {
    expect(crowdField(75, 'easy', 0)).toBe('Smart 75: a screwy finish costs 1.5× here');
    expect(crowdField(35, 'easy', 0)).toBe('Smart 35: a screwy finish costs 0.7× here');
    expect(crowdField(undefined, 'easy', 0)).toBe('Smart 50: an ordinary crowd');
    expect(crowdField(75, 'standard', 2)).toBe(`Not read yet (2 of ${TASTE_READ_NIGHTS} nights)`);
    expect(crowdField(75, 'standard', 4)).toBe('Smart B+ · wants results');
    expect(crowdField(35, 'standard', 4)).toBe('Smart D+ · forgives a screwy finish');
    expect(crowdField(35, 'hard', 0)).toBe('Comes for the show; forgives a screwy finish.');
  });
});
