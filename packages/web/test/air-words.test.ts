import { describe, expect, it } from 'vitest';
import type { AirFact, AirForm, AirMeasure, AirOffer, AirOption, AirReason, AirWhy } from '@payoff/engine';
import { aboutText, adviceText, alsoText, doingText, flopWords, hatesText, movedText, oddsText, offerTitle, rangeText, signed, unitText } from '../src/air-words';
import type { Difficulty } from '../src/save';

const NAMES: Record<string, string> = { a: 'Boyle', b: 'Becker' }, TOWNS: Record<string, string> = { 'T-A': 'Port Quinlan', 'T-B': 'Millbrook', 'T-C': 'Fairview' };
const nameOf = (id: string) => NAMES[id]!, townName = (id: string) => TOWNS[id]!;
const REASONS: AirReason[] = ['audience', 'feud', 'star', 'show', 'town'], FORMS: AirForm[] = ['match', 'interview', 'challenge', 'brawl', 'faceoff'];
const LEVELS: Difficulty[] = ['easy', 'standard', 'hard'];
const FACTS: AirFact[] = ['talk', 'presence', 'first', 'forecast', 'known', 'heat', 'taste', 'noWinner', 'sameNames', 'sameReason'];
const option = (x: Partial<AirOption> = {}): AirOption => ({
  id: 'x', form: 'match', names: ['a', 'b'], matchId: 'm', read: { mean: 0, spread: 1, chances: { flop: 1 / 6, fair: 0.5, good: 0.25, fire: 1 / 12 }, range: [0, 1], audience: [17, 24] }, also: {}, why: [], ...x,
});
const offer = (reason: AirReason, x: Partial<AirOffer> = {}): AirOffer => ({ reason, options: [option()], ...x });
const saturday = { week: 8, day: 'Sat', townId: 'T-A', big: true, wanted: 1800, seats: 2000 }, road = { week: 7, day: 'Wed', townId: 'T-B', big: false, wanted: 300, seats: 700 };

describe('the six titles', () => {
  it('name what the show is for', () => {
    expect(offerTitle(offer('audience'), townName)).toBe('Win the audience');
    expect(offerTitle(offer('feud'), townName)).toBe('Heat up a feud');
    expect(offerTitle(offer('star'), townName)).toBe('Make a star');
    expect(offerTitle(offer('show', { show: saturday }), townName)).toBe('Sell Saturday');
    expect(offerTitle(offer('show', { show: road }), townName)).toBe('Sell Millbrook');
    expect(offerTitle(offer('town', { townId: 'T-C' }), townName)).toBe('Win over Fairview');
  });
});

describe('who does what', () => {
  it('says it in a few words', () => {
    expect(doingText(option(), 'clean', nameOf)).toBe('Boyle vs Becker, to a finish');
    expect(doingText(option(), 'dirty', nameOf)).toBe('Boyle vs Becker, to a finish');
    expect(doingText(option(), 'dq', nameOf)).toBe('Boyle vs Becker, to a disqualification');
    expect(doingText(option(), 'draw', nameOf)).toBe('Boyle vs Becker, to a draw');
    expect(doingText(option({ form: 'interview', names: ['a'] }), null, nameOf)).toBe('Boyle talks');
    expect(doingText(option({ form: 'challenge' }), null, nameOf)).toBe('Boyle calls out Becker');
    expect(doingText(option({ form: 'brawl' }), null, nameOf)).toBe('Boyle and Becker get into it');
    expect(doingText(option({ form: 'faceoff' }), null, nameOf)).toBe('Boyle and Becker, face to face');
  });
});

describe('ranges and odds', () => {
  it('writes a signed number the way the rest of the game does', () => {
    expect([signed(290), signed(-1), signed(0), signed(0.052, 2), signed(-0.1, 2), signed(-0.004, 2), signed(1200)]).toEqual(['+290', '−1', '0', '+0.05', '−0.10', '0', '+1,200']);
  });

  it('gives each measure its own units, and Champion none', () => {
    const say = (m: AirMeasure, r: readonly [number, number]) => rangeText(m, r, 'standard');
    expect(say('audience', [16.8, 24.2])).toBe('17 to 24');
    expect(say('heat', [-0.049, 0.178])).toBe('−0.05 to +0.18');
    expect(say('power', [-3.6, 22.4])).toBe('−4 to +22');
    expect(say('want', [0, 288])).toBe('0 to +290');
    expect(say('want', [12, 47])).toBe('+12 to +47');
    expect(say('popularity', [-3, 14])).toBe('−3 to +14');
    // Both ends the same is one number.
    expect(say('power', [2.1, 2.4])).toBe('+2');
    for (const m of ['audience', 'heat', 'power', 'want', 'popularity'] as const) { expect(rangeText(m, [0, 3], 'hard')).toBeNull(); expect(rangeText(m, [0, 3], 'easy')).not.toBeNull(); }
  });

  it('says what the number is', () => {
    expect(REASONS.map(unitText)).toEqual(['Audience', 'Feud heat', 'Star Power', 'More who want in', 'More each night']);
  });

  it('gives the chance of a flop as the nearest plain odds', () => {
    expect(oddsText(1 / 6, 'feud')).toBe('1 in 6 it falls flat');
    const odds = (p: number) => oddsText(p, 'feud').replace(' it falls flat', '');
    expect([0.1, 0.19, 0.24, 0.35, 0.41, 0.48, 0.61].map(odds)).toEqual(['1 in 10', '1 in 5', '1 in 4', '1 in 3', '2 in 5', '1 in 2', '3 in 5']);
    // A safe bet and a sure flop aren't dressed up as anything nearer the middle.
    expect([0.02, 0.8, 0.97].map(odds)).toEqual(['1 in 20', '4 in 5', '9 in 10']);
    expect(new Set(REASONS.map(flopWords)).size).toBe(5);
  });
});

describe('why the booker picks it', () => {
  const why = (x: Partial<AirWhy>): AirWhy => ({ kind: 'audience', names: ['a', 'b'], ...x });

  it('puts the station’s number first while it’s in doubt', () => {
    expect(adviceText(why({ kind: 'station', average: 19.6 }), nameOf, townName, 'standard')).toBe('We’re at 19.6 and they want 20.5. Give them Boyle and Becker.');
    expect(adviceText(why({ kind: 'station' }), nameOf, townName, 'easy')).toBe('They’re counting from tonight, and they want 20.5. Give them Boyle and Becker.');
  });

  it('says there’s a lead when he spends it', () => {
    expect(adviceText(why({ kind: 'feud', average: 23.1 }), nameOf, townName, 'standard')).toMatch(/^We’re at 23\.1, so we can spend one\. .*Boyle and Becker/);
    expect(adviceText(why({ kind: 'feud' }), nameOf, townName, 'standard')).not.toMatch(/20\.5|spend/);
    expect(adviceText(why({ kind: 'show', townId: 'T-A' }), nameOf, townName, 'standard')).toContain('Port Quinlan');
    expect(adviceText(why({ kind: 'town', townId: 'T-C', names: ['a'] }), nameOf, townName, 'standard')).toContain('Fairview');
  });

  it('gives Champion the pick and no reason', () => {
    for (const kind of ['station', ...REASONS] as const) {
      const text = adviceText(why({ kind, average: 19.6, townId: 'T-C' }), nameOf, townName, 'hard');
      expect(text).toBe('I’d go with Boyle and Becker.');
    }
    expect(adviceText(why({ kind: 'star', names: ['a'] }), nameOf, townName, 'hard')).toBe('I’d go with Boyle.');
  });
});

describe('what moves the chances', () => {
  const moved = (facts: readonly { fact: AirFact; up: boolean }[], level: Difficulty, known = true, x: Partial<AirOption> = {}) => movedText(option({ why: facts, ...x }), nameOf, level, known ? 'Millbrook' : null);

  it('names the biggest things first', () => {
    const lines = moved([{ fact: 'forecast', up: true }, { fact: 'heat', up: true }, { fact: 'sameNames', up: false }], 'standard');
    expect(lines).toHaveLength(3);
    expect(lines[2]).toBe('Boyle and Becker were on last week.');
    expect(moved([{ fact: 'talk', up: false }], 'easy', true, { form: 'interview', names: ['a'] })).toEqual(['Boyle isn’t much of a talker.']);
    expect(moved([{ fact: 'talk', up: true }], 'easy', true, { form: 'faceoff' })).toEqual(['They can both talk.']);
  });

  it('tells Champion only what anybody would know', () => {
    const all = FACTS.map((fact) => ({ fact, up: fact === 'first' }));
    expect(moved(all, 'hard')).toEqual(moved([{ fact: 'first', up: true }, { fact: 'sameNames', up: false }, { fact: 'sameReason', up: false }], 'standard'));
    expect(moved(all, 'hard')).toHaveLength(3);
  });

  it('keeps a town’s taste to itself until it’s known', () => {
    expect(moved([{ fact: 'taste', up: true }], 'standard')[0]).toContain('Millbrook');
    expect(moved([{ fact: 'taste', up: true }], 'standard', false)).toEqual([]);
    expect(hatesText(option({ hates: ['T-B', 'T-C'] }), townName, () => true)).toBe('Millbrook and Fairview will hate it.');
    expect(hatesText(option({ hates: ['T-B', 'T-C'] }), townName, (id) => id === 'T-C')).toBe('Fairview will hate it.');
    expect(hatesText(option({ hates: ['T-B'] }), townName, () => false)).toBeNull();
    expect(hatesText(option(), townName, () => true)).toBeNull();
  });
});

describe('what it does besides', () => {
  it('lists it with its units, and gives Champion none', () => {
    const o = option({ also: { heat: [-0.18, -0.12], power: [0.4, 3.2], want: [-0.08, -0.08] } });
    expect(alsoText('audience', o, 'standard')).toBe('Also: feud heat −0.18 to −0.12, Star Power 0 to +3, tickets to see them again this week −8%.');
    expect(alsoText('audience', o, 'hard')).toBeNull();
    expect(alsoText('audience', option(), 'standard')).toBeNull();
    // A town's popularity isn't a number the page shows: who hates it says so.
    expect(alsoText('town', option({ also: { popularity: [-1, 0] } }), 'standard')).toBeNull();
  });
});

describe('every line', () => {
  it('is plain: no em dash, no blank, no missing name, and no guess at anybody’s pronouns', () => {
    const lines: (string | null)[] = [];
    for (const reason of REASONS) for (const form of FORMS) for (const level of LEVELS) for (const winner of [true, false]) {
      const o = offer(reason, reason === 'show' ? { show: level === 'easy' ? saturday : road } : reason === 'town' ? { townId: 'T-C' } : {}), x = option({ form, names: form === 'interview' ? ['a'] : ['a', 'b'], also: { heat: [0, 0.1], power: [1, 2], want: [0.01, 0.05] }, hates: ['T-B'], why: FACTS.flatMap((fact) => [{ fact, up: true }, { fact, up: false }]) });
      lines.push(offerTitle(o, townName), doingText(x, winner ? 'clean' : 'dq', nameOf), aboutText(o, x, { winner, week: 7, townName, nameOf }), oddsText(0.3, reason), alsoText(reason, x, level), unitText(reason), ...movedText(x, nameOf, level, 'Fairview'));
      for (const average of [undefined, 19.6]) for (const kind of ['station', reason] as const) lines.push(adviceText({ kind, names: x.names, townId: 'T-C', ...(average ? { average } : {}) }, nameOf, townName, level));
    }
    for (const line of lines) if (line !== null) expect(line).not.toMatch(/—|undefined|null|NaN|\b(he|him|his|she|her|hers)\b|^\s*$/i);
  });

  it('says what the offer is about to do to the match', () => {
    const say = (reason: AirReason, x: Partial<AirOption>, more: Partial<AirOffer> = {}, winner = true) => aboutText(offer(reason, more), option(x), { winner, week: 7, townName, nameOf });
    expect(say('audience', {})).toMatch(/free/);
    expect(say('audience', {}, {}, false)).toMatch(/[Nn]obody wins/);
    // Sold a week ahead, it only pays if they main event that night; this week's cards are already booked.
    expect(say('show', { form: 'faceoff' }, { show: saturday })).toMatch(/main event/);
    expect(say('show', { form: 'faceoff' }, { show: road })).not.toMatch(/main event/);
  });
});
