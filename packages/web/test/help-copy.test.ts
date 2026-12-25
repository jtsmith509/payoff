/**
 * The help layer's words (D208): the rules of a screen live in its help card, apart from the game's own words, so the
 * screen shows facts and the card says how they work. Pure, so each section's wording is pinned.
 */
import { describe, expect, it } from 'vitest';
import { airHelp, feudsHelp, fileHelp, forecastHelp, talentHelp, townsHelp } from '../src/help-copy';
import { ALLOWANCE_RULE } from '../src/allowance-copy';

const turn = { start: 0.5, ramp: 4, cooldown: 8 };
const titles = (s: ReadonlyArray<{ title: string }>) => s.map((x) => x.title);

describe('the Talent help card', () => {
  it('while the allowance is open, explains signing, the allowance and its departures rule, the grades, turns and the record', () => {
    const s = talentHelp({ allowanceUntil: 'week 8', room: false, turn });
    expect(titles(s)).toEqual(['Signing and releasing', 'The hiring allowance', 'The grades', 'Turns', 'Record']);
    expect(s[0]!.text).toBe('One signing and one release a week. They take effect when you confirm the office. A wrestler can\'t be turned and released in the same week.');
    expect(s[1]!.text).toBe(`Through week 8 a signing's charge comes out of the opening allowance, not the bank, and nobody can be signed for more than is left. ${ALLOWANCE_RULE}`);
    expect(s[3]!.text).toBe('A turn counts on this week\'s cards. A turned wrestler starts the new side at 50% of it, comes round over 4 weeks, and can\'t turn again for 8 weeks.');
  });
  it('after the allowance, explains what the weeks kept instead (I517)', () => {
    const s = talentHelp({ allowanceUntil: null, room: true, turn });
    expect(titles(s)).toEqual(['Signing and releasing', 'What you kept', 'The grades', 'Turns', 'Record']);
    expect(s[1]!.text).toBe('The last 4 weeks\' average after pay, rent, travel and every other weekly cost. A new guarantee comes out of it from the first week.');
  });
  it('with neither, says nothing about money', () => {
    expect(titles(talentHelp({ allowanceUntil: null, room: false, turn }))).toEqual(['Signing and releasing', 'The grades', 'Turns', 'Record']);
  });
  it('says what a ? and the bold side mean, and what the record words are', () => {
    const s = talentHelp({ allowanceUntil: null, room: false, turn });
    expect(s[1]!.text).toBe('Ring work, talk and look are your office\'s estimates. Face and Heel are the booker\'s read of each side. The current side is in bold. A ? is a grade nobody has read yet.');
    expect(s[3]!.text).toBe('A wrestler\'s reputation for doing business as booked: Reliable, Mixed or Trouble.');
  });
  it('names the wrestler whose Drawing Power the file shows', () => {
    expect(fileHelp('The Weasel')[0]?.text).toBe('Drawing Power shows how well The Weasel’s name sells tickets.');
  });
});

describe('the Feuds help card (audit pass 2)', () => {
  it('says when a feud is eligible and when it goes stale, without a wrestler\'s pronoun', () => {
    const s = feudsHelp({ minWeeks: 3, staleWeeks: 10 });
    const text = s.map((x) => `${x.title} ${x.text}`).join(' ');
    expect(text).toContain('Heat helps sell tickets. Stars measure the match. A payoff needs 3 completed weeks.');
    expect(text).toContain('next big show');
    expect(text).toMatch(/stale past 10 weeks/);
    expect(text).toMatch(/Heat is the booker's estimate/);
    expect(text).not.toMatch(/\b(his|her|him|He|She)\b/);
  });
});

describe('the rotate loop in the help cards (I410)', () => {
  const said = (s: ReadonlyArray<{ title: string; text: string }>, title: string) => s.find((x) => x.title === title)?.text;
  it('adds the weeknight matches a payoff needs, only in a career with the rule', () => {
    expect(said(feudsHelp({ minWeeks: 4, staleWeeks: 10, minMatches: 2 }), 'Heat, stars and payoffs')).toBe('Heat helps sell tickets. Stars measure the match. A payoff needs 4 completed weeks and two weeknight matches.');
    expect(said(feudsHelp({ minWeeks: 4, staleWeeks: 10 }), 'Heat, stars and payoffs')).toBe('Heat helps sell tickets. Stars measure the match. A payoff needs 4 completed weeks.');
  });
  it('explains the repeat cost and the fresh lift beside the forecast, only in a career with the rule', () => {
    expect(said(forecastHelp('Stan', false, true), 'Repeats and fresh matches')).toBe('On weeknights, a pairing that met last week rates lower, and lower again for each week running, up to three. One that didn\'t meet rates higher. Big shows aren\'t affected.');
    expect(titles(forecastHelp('Stan', false))).toEqual(['The forecast']);
    expect(titles(forecastHelp('Stan', false, true, true))).toEqual(['The forecast', 'Repeats and fresh matches', 'How long a match runs']);
    expect(said(forecastHelp('Stan', false, false, true), 'How long a match runs')).toBe('The time you book is a plan. A good night can run longer and a flat one shorter. No DQ and cage matches swing the most.');
  });
});

describe('the forecast help card (the copy deck §5)', () => {
  const text = (s: ReadonlyArray<{ text: string }>) => s.map((x) => x.text).join(' ');
  it('says whose estimate it is, and that official stars decide a star goal', () => {
    expect(text(forecastHelp('Stan', true))).toBe('Stan estimates the match. The critic\'s score can differ. Official stars decide the goal.');
  });
  it('leaves the goal out of a run without a star goal', () => {
    expect(text(forecastHelp('Stan', false))).toBe('Stan estimates the match. The critic\'s score can differ.');
  });
});

describe('the towns help card (I418)', () => {
  it('says what a town loves, what it counts, how it cools and what naming one costs', () => {
    const s = townsHelp({ give: 0.97 });
    expect(titles(s)).toEqual(['Loves and hates', 'What a town counts', 'Warm and cold', 'Local appetite', 'Winning a town over']);
    expect(s[1]!.text).toBe('It judges the whole night, and the main event counts most. Talk is the number of promos.');
    expect(s[3]!.text).toBe('The same feeling as a letter: A is hot, B warm, C fair, D cool and F cold.');
    expect(s[4]!.text).toBe('Name a town and the booker leans its cards that way. He\'ll give up at most 3% of the crowd he expects to do it. The road towns all see the same card, so what pleases one can cool another.');
  });
});

describe('the broadcast help card (I439)', () => {
  const s = airHelp({ station: 'Channel 6', counts: 6, need: 20.5, towns: true });
  it('says what each of the five reasons is for, then what a free match costs', () => {
    expect(titles(s)).toEqual(['Win the audience', 'Heat up a feud', 'Make a star', 'Sell a show', 'Win over a town', 'Giving a match away', 'When it’s live']);
    expect(s[0]!.text).toBe('Channel 6 looks at your last six broadcasts before it renews, and wants them to average 20.5. In the other weeks you can spend the time on something else.');
    expect(s[5]!.text).toBe('A clean win on television settles things, so the feud cools and fewer people pay to see it again. A dirty win costs half as much. A draw or a disqualification costs nothing.');
  });
  it('leaves out the towns where they want nothing in particular', () => {
    expect(titles(airHelp({ station: 'Channel 6', counts: 6, need: 20.5, towns: false }))).not.toContain('Win over a town');
  });
});
