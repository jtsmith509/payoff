/** A crowd's taste in words (D158, the style plan's step 4): the desk's line and the venue card's field, by level. */
import { describe, expect, it } from 'vitest';
import { TASTE_READ_NIGHTS, crowdField, crowdHeard, crowdLine, crowdSay, finishWords, tasteOf, type TasteNight } from '../src/styles';

const millbrook: TasteNight = { town: 'Millbrook', smart: 75, card: 'Loop', finishes: ['dirty', 'dirty', 'dq'], cost: 0.018, plain: 0.012 };
const harbor: TasteNight = { town: 'Port Quinlan', smart: 35, card: 'Saturday', finishes: ['dirty'], cost: 0.0021, plain: 0.003 };

describe('a crowd\'s taste', () => {
  it('reads a grade as smart, mark-leaning or ordinary', () => {
    expect([undefined, 50, 53, 75, 35].map(tasteOf)).toEqual(['ordinary', 'ordinary', 'ordinary', 'smart', 'mark']);
  });
  it('says a card\'s screwy finishes in words', () => {
    expect(finishWords(['dirty'])).toBe('a dirty finish');
    expect(finishWords(['dirty', 'dq', 'dirty'])).toBe('two dirty finishes and a DQ');
    expect(finishWords(['dq', 'draw', 'dirty'])).toBe('a dirty finish, a DQ and a draw');
  });
  it('gives Easy the grade and what the finishes do to demand against an ordinary town', () => {
    expect(crowdLine(millbrook, 'easy', 0)).toBe('Millbrook (Smart B+, smart): two dirty finishes and a DQ on the loop card lower demand there by about 1.8%, against 1.2% in an ordinary town.');
    expect(crowdLine(harbor, 'easy', 0)).toBe('Port Quinlan (Smart D+, mark-leaning): a dirty finish on the Saturday card lowers demand there by about 0.2%, against 0.3% in an ordinary town.');
  });
  it('gives Normal what the crowd wants, in words, only once the promotion has run there enough', () => {
    expect(crowdLine(millbrook, 'standard', TASTE_READ_NIGHTS - 1)).toBeNull();
    expect(crowdHeard('standard', TASTE_READ_NIGHTS - 1)).toBe(false);
    expect(crowdLine(millbrook, 'standard', TASTE_READ_NIGHTS)).toBe('Millbrook wants a decisive finish: two dirty finishes and a DQ on the loop card will cost more there than in an ordinary town.');
  });
  it('gives Hard no figures, only the booker\'s note', () => {
    expect(crowdLine(millbrook, 'hard', 9)).toBeNull();
    expect(crowdHeard('hard', 0)).toBe(true);
  });
  it('puts the booker\'s judgment in a short line a town', () => {
    // The copy deck §5 and audit A05: a mark town takes one screwy finish by name, two or more on its patience.
    expect(crowdSay('Port Quinlan', 35, ['dq'])).toBe('They\'ll take a DQ in Port Quinlan.');
    expect(crowdSay('Port Quinlan', 35, ['dirty'])).toBe('They\'ll take a dirty finish in Port Quinlan.');
    expect(crowdSay('Port Quinlan', 35, ['draw'])).toBe('They\'ll take a draw in Port Quinlan.');
    expect(crowdSay('Port Quinlan', 35, ['dirty', 'dq'])).toBe('We get some leeway in Port Quinlan.');
    expect(crowdSay('Port Quinlan', 35, ['dirty', 'dirty'])).toBe('We get some leeway in Port Quinlan.');
    expect(crowdSay('Millbrook', 75, ['dirty', 'dq'])).toBe('They want a decision in Millbrook.');
    expect(crowdSay('Millbrook', 75, ['dirty'])).toBe('They want a decision in Millbrook.');
    expect(crowdSay('Ashford', 50, ['dq'])).toBeNull();
    expect(crowdSay('Millbrook', 75, [])).toBeNull();
  });
  it('says nothing for an ordinary crowd or a clean card', () => {
    expect(crowdLine({ ...millbrook, smart: 50 }, 'easy', 9)).toBeNull();
    expect(crowdLine({ ...millbrook, finishes: [] }, 'easy', 9)).toBeNull();
  });
  it('fills the venue card\'s Crowd field by level', () => {
    expect(crowdField(75, 'easy', 0)).toBe('Smart B+ (74–79): a screwy finish costs 1.5× here');
    expect(crowdField(35, 'easy', 0)).toBe('Smart D+ (34–39): a screwy finish costs 0.7× here');
    expect(crowdField(undefined, 'easy', 0)).toBe('Smart C (47–53): an ordinary crowd');
    expect(crowdField(75, 'standard', 2)).toBe(`Not read yet (2 of ${TASTE_READ_NIGHTS} nights)`);
    expect(crowdField(75, 'standard', 4)).toBe('Smart B+ · wants results');
    expect(crowdField(35, 'standard', 4)).toBe('Smart D+ · forgives a screwy finish');
    expect(crowdField(35, 'hard', 0)).toBe('Comes for the show; forgives a screwy finish.');
  });
});

describe('a crowd in a career where towns have tastes (I418)', () => {
  it('gives Jobber the taste behind it in place of the grade', () => {
    expect(crowdLine({ ...millbrook, taste: { love: 'wrestling', hate: 'talk' } }, 'easy', 0)).toBe('Millbrook (loves a wrestling match): two dirty finishes and a DQ on the loop card lower demand there by about 1.8%, against 1.2% in an ordinary town.');
    expect(crowdLine({ ...millbrook, taste: { love: 'talk', hate: 'fight' } }, 'easy', 0)).toMatch(/^Millbrook \(hates a fight\): /);
    expect(crowdLine({ ...harbor, taste: { love: 'fight', hate: 'talk' } }, 'easy', 0)).toMatch(/^Port Quinlan \(loves a fight\): /);
    expect(crowdLine({ ...harbor, taste: { love: 'talk', hate: 'wrestling' } }, 'easy', 0)).toMatch(/^Port Quinlan \(hates a wrestling match\): /);
  });
  it('has the booker wait for four shows on Champion too', () => {
    expect([3, 4].map((n) => crowdHeard('hard', n, true))).toEqual([false, true]);
    expect([3, 4].map((n) => crowdHeard('standard', n, true))).toEqual([false, true]);
    expect(crowdHeard('easy', 0, true)).toBe(true);
  });
});

it('gives a full house the benefit of the doubt even in a smaller hall', () => {
  const house = (attendance: number) => ({ attendance, capacity: 900 });
  for (let week = 1; week <= 9; week++) {
    expect(crowdSay('Millbrook', 75, ['dq'], 1, week, house(900), house(1100)) ?? '').not.toMatch(/had enough/);
    expect(crowdSay('Millbrook', 75, ['dq'], 1, week, house(700), house(680)) ?? '').not.toMatch(/had enough/);
  }
});
it('never repeats a town warning inside eight weeks', () => {
  for (const smart of [35, 75]) {
    const lines = Array.from({ length: 18 }, (_, i) => crowdSay('Hill', smart, ['dq'], 17, 48 + i));
    for (let i = 0; i < 10; i++) expect(new Set(lines.slice(i, i + 9)).size).toBe(9);
  }
});

it('answers an objection only for the booker’s own disputed finish and counts actual road stops', async () => {
  const { crowdReply } = await import('../src/styles');
  const replies = new Set<string>();
  for (let week = 1; week <= 9; week++) {
    for (const f of ['dirty', 'dq', 'draw'] as const) {
      replies.add(crowdReply(8, week, f, true, true, 5));
      expect(crowdReply(8, week, f, true, false, 5)).toBe('');
      expect(crowdReply(8, week, f, false, true, 5)).toBe('');
    }
    expect(crowdReply(8, week, 'clean', true, true, 5)).toBe('');
  }
  expect(replies.size).toBe(9);
  expect(replies.has("That's five nights and one match. I'll live with it.")).toBe(true);
  for (const stops of [0, 1, 4]) expect(crowdReply(7, 1, 'dirty', true, true, stops)).toBe("I'll live with it.");
});
