import { describe, expect, it } from 'vitest';
import { MOMENTS, pronouns, type AirFact, type AirForm, type AirMeasure, type AirOffer, type AirOption, type AirReason, type AirResult, type AirWhy, type Cents, type EpisodeOffer, type FinishType } from '@payoff/engine';
import { MOMENT_WORDS, aboutText, adviceText, alsoText, doingText, flopWords, hatesText, heldText, hotText, leanText, learnedOf, lessonLine, momentResult, momentText, movedText, oddsText, offerTitle, promiseText, rangeText, signed, soldLine, stampText, ticketText, unitText, wentText } from '../src/air-words';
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
    expect(REASONS.map(unitText)).toEqual(['Audience', 'Feud heat', 'Drawing Power', 'More who want in', 'More each night']);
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
  const moved = (facts: readonly { fact: AirFact; up: boolean }[], level: Difficulty, known = true, x: Partial<AirOption> = {}) => movedText(option({ why: facts, ...x }), nameOf, level, known ? 'Millbrook' : null, 'draw');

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

  it('never says nobody wins a match that ends in a disqualification', () => {
    const why = [{ fact: 'noWinner' as const, up: false }];
    expect(movedText(option({ why }), nameOf, 'standard', null, 'draw')).toEqual(['Nobody wins, and people like to see somebody win.']);
    expect(movedText(option({ why }), nameOf, 'standard', null, 'dq')).toEqual(['People don’t like to see one end in a disqualification.']);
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

describe('a feud with no room left', () => {
  const chances = { flop: 0.1, fair: 0.4, good: 0.38, fire: 0.12 };
  const hot = (high: number, reason: AirReason = 'feud', level: Difficulty = 'standard', p = chances) =>
    hotText(offer(reason), option({ form: 'brawl', read: { mean: 0, spread: 1, chances: p, range: [-0.07, high], audience: [17, 24] } }), level);
  it('is said before it goes on the air, when the best it can do is held down', () => {
    expect(hot(0.29)).toBeNull();
    expect(hot(0.19)).toBe('There isn’t much further this one can go.');
    // Only a good night was ever likely: that top is what it looks like.
    expect(hot(0.17, 'feud', 'standard', { flop: 0.3, fair: 0.5, good: 0.17, fire: 0.03 })).toBeNull();
    expect(hot(0.05, 'feud', 'standard', { flop: 0.3, fair: 0.5, good: 0.17, fire: 0.03 })).not.toBeNull();
    // Nothing else has a ceiling, and Champion isn't shown the number it would explain.
    expect(hot(0.19, 'show')).toBeNull();
    expect(hot(0.19, 'feud', 'hard')).toBeNull();
  });
});

describe('what it does besides', () => {
  it('lists it with its units, and gives Champion none', () => {
    const o = option({ also: { heat: [-0.18, -0.12], power: [0.4, 3.2], want: [-0.08, -0.08] } });
    expect(alsoText('audience', o, 'standard')).toBe('Also: feud heat −0.18 to −0.12, Drawing Power 0 to +3, tickets to see them again this week −8%.');
    expect(alsoText('audience', option({ also: { want: [-0.12, -0.12], saturday: [-0.15, -0.15] } }), 'standard')).toBe('Also: tickets to see them again this week −12%, and at the next big Saturday −15%.');
    expect(alsoText('audience', option({ also: { saturday: [-0.2, -0.2] } }), 'standard')).toBe('Also: tickets to see them at the next big Saturday −20%.');
    expect(alsoText('feud', option({ also: { want: [0, 0.03] } }), 'standard')).toBe('Also: tickets to see them on Saturday 0% to +3%.');
    expect(alsoText('audience', o, 'hard')).toBeNull();
    expect(alsoText('audience', option(), 'standard')).toBeNull();
    // A town's popularity isn't a number the page shows: who hates it says so.
    expect(alsoText('town', option({ also: { popularity: [-1, 0] } }), 'standard')).toBeNull();
  });
});

describe('every line', () => {
  it('is plain: no em dash, no blank, no missing name, and no guess at anybody’s pronouns', () => {
    const lines: (string | null)[] = [];
    for (const reason of REASONS) for (const form of FORMS) for (const level of LEVELS) for (const finish of ['clean', 'dirty', 'dq', 'draw'] as const) {
      const o = offer(reason, reason === 'show' ? { show: level === 'easy' ? saturday : road } : reason === 'town' ? { townId: 'T-C' } : {}), x = option({ form, names: form === 'interview' ? ['a'] : ['a', 'b'], also: { heat: [0, 0.1], power: [1, 2], want: [0.01, 0.05] }, hates: ['T-B'], why: FACTS.flatMap((fact) => [{ fact, up: true }, { fact, up: false }]) });
      lines.push(offerTitle(o, townName), doingText(x, finish, nameOf), aboutText(o, x, { finish, week: 7, townName, nameOf }), oddsText(0.3, reason), alsoText(reason, x, level), unitText(reason), ...movedText(x, nameOf, level, 'Fairview', finish));
      for (const average of [undefined, 19.6]) for (const kind of ['station', reason] as const) lines.push(adviceText({ kind, names: x.names, townId: 'T-C', ...(average ? { average } : {}) }, nameOf, townName, level));
    }
    for (const line of lines) if (line !== null) expect(line).not.toMatch(/—|undefined|null|NaN|\b(he|him|his|she|her|hers)\b|^\s*$/i);
  });

  it('says what the offer is about to do to the match', () => {
    const say = (reason: AirReason, x: Partial<AirOption>, more: Partial<AirOffer> = {}, finish: FinishType | null = 'clean') => aboutText(offer(reason, more), option(x), { finish, week: 7, townName, nameOf });
    expect(say('audience', {})).toMatch(/free/);
    expect(say('audience', {}, {}, 'draw')).toBe('Nobody wins it, so people will still pay to see it settled.');
    // A disqualification has a winner: what it hasn't done is settle anything.
    expect(say('audience', {}, {}, 'dq')).toBe('It ends in a disqualification, so people will still pay to see it settled.');
    // Sold a week ahead, it only pays if they main event that night; this week's cards are already booked.
    expect(say('show', { form: 'faceoff' }, { show: saturday })).toMatch(/main event/);
    // A full hall has nowhere to put more people: what's for sale is the price.
    expect(say('show', { form: 'faceoff' }, { show: { ...saturday, wanted: saturday.seats } })).toBe('Saturday’s full already, but you can charge more. Give them the main event, or you’ve sold it for nothing.');
    expect(say('show', { form: 'faceoff' }, { show: { ...saturday, wanted: saturday.seats - 1 } })).toBe('The camera’s off before anybody throws a punch. To see that, they buy a ticket for Saturday. Give them the main event, or you’ve sold it for nothing.');
    // The same card runs every road night, so they do fight in the television town. The camera isn't there for it.
    expect(say('show', { form: 'faceoff' }, { show: road })).toBe('The camera’s off before anybody throws a punch. To see that, Millbrook buys a ticket.');
  });
});

const pro = (id: string) => pronouns(id === 'b' ? 'women' : 'men'), say = { nameOf, townName, pro };
const RESULTS: AirResult[] = ['flop', 'fair', 'good', 'fire'];
const did = (reason: AirReason, x: Partial<EpisodeOffer> = {}): EpisodeOffer => ({
  reason, form: 'match', names: ['a', 'b'], result: 'good', hoped: [0, 1], flopChance: 1 / 6, did: {}, ...(reason === 'town' ? { townId: 'T-C' } : {}), ...(reason === 'show' ? { show: road } : {}), ...x,
});

describe('the live moment', () => {
  const formsOf: Record<AirReason, AirForm[]> = { audience: ['match'], feud: ['challenge', 'brawl'], star: ['match', 'interview'], show: ['faceoff'], town: ['match'] };
  const all = REASONS.flatMap((reason) => MOMENTS[reason].flatMap((id) => formsOf[reason].map((form) => ({
    id, form, words: momentText(id, offer(reason, { ...(reason === 'show' ? { show: road } : {}), ...(reason === 'town' ? { townId: 'T-C' } : {}) }), option({ form, names: form === 'interview' ? ['a'] : ['a', 'b'] }), say),
  }))));

  it('has words for every question, with everybody and every town filled in', () => {
    for (const ids of Object.values(MOMENTS)) for (const id of ids) expect(MOMENT_WORDS[id], id).toBeDefined();
    for (const { id, form, words } of all) for (const line of [words.head, words.text, ...words.bold, ...words.safe]) {
      expect(line, `${id} ${form}`).not.toMatch(/[{}]|undefined|'/);
      expect(line, `${id} ${form}`).toMatch(/^\S.*\S$/);
    }
  });

  it('reports what reached the set for each call, with the match and microphone kept distinct', () => {
    for (const { id, form } of all) {
      const line = (answer: 'bold' | 'safe', result: AirResult) => momentResult(did('star', { form, result, moment: { id, answer } }));
      const ends = [line('bold', 'fire'), line('bold', 'flop'), line('safe', 'fair')];
      expect(new Set(ends).size, id).toBe(3);
      for (const text of ends) expect(text).toMatch(/^[^{}.!?]+[.]$/);
      expect(line('bold', 'good')).toBe(ends[0]);
      expect(line('safe', 'flop')).toBe(ends[2]);
    }
    const long = { id: 'running-long', answer: 'bold' as const };
    expect(momentResult(did('audience', { moment: long, result: 'fire' }))).toMatch(/saw the finish/);
    expect(momentResult(did('audience', { moment: long, result: 'flop' }))).toMatch(/cut.*before/);
    expect(momentResult(did('audience', { moment: long, missing: 'a' }))).toBeNull();
    expect(momentResult(did('star'))).toBeNull();
    const frozen = { id: 'frozen', answer: 'safe' as const };
    expect(momentResult(did('star', { form: 'interview', moment: frozen }))).toMatch(/ring/);
    expect(momentResult(did('star', { form: 'match', moment: frozen }))).toMatch(/crowd/);
  });

  it('never has two buttons that read alike', () => {
    const buttons = Object.values(MOMENT_WORDS).flatMap((w) => [w.bold[0], w.safe[0]]);
    expect(new Set(buttons).size).toBe(buttons.length);
  });

  it('uses the approved words when somebody freezes, and says it of a woman too', () => {
    const at = (names: string[]) => momentText('frozen', offer('star'), option({ form: 'interview', names }), say);
    expect(at(['a'])).toEqual({
      head: 'Boyle has frozen', text: 'Nine seconds of dead air. The crowd’s starting to laugh.',
      bold: ['Stay on him', 'He finds his voice, or he never lives it down.'], safe: ['Cut to the ring', 'Nobody remembers this by Thursday.'],
    });
    expect(at(['b']).bold).toEqual(['Stay on her', 'She finds her voice, or she never lives it down.']);
  });

  it('says which day, or which town, the show is', () => {
    const at = (show: typeof road) => momentText('off-script', offer('show', { show }), option({ form: 'faceoff' }), say).text;
    expect(at(road)).toContain('what happens in Millbrook');
    expect(at(saturday)).toContain('what happens Saturday');
  });

  it('gives something to go on: how they talk, and how the hall is taking it', () => {
    const i = { ...say, talk: () => 'B' }, talks = option({ form: 'interview', names: ['a'] });
    expect(leanText('bold', talks, i)).toBe('His Talk is a B. The crowd is with him.');
    expect(leanText('safe', talks, { ...i, talk: () => 'F' })).toBe('His Talk is an F. The crowd’s getting restless.');
    expect(leanText(null, option({ form: 'faceoff' }), i)).toBe('Boyle’s Talk is a B. The crowd hasn’t made up its mind.');
    expect(leanText('bold', option(), i)).toBe('The crowd is with them.');
  });
});

describe('what it did', () => {
  it('stamps every result its own way', () => {
    const stamps = REASONS.flatMap((reason) => RESULTS.map((result) => stampText(did(reason, { result }))));
    expect(new Set(stamps).size).toBe(stamps.length);
    expect(stampText(did('star', { missing: 'a' }))).toBe('Never happened');
  });

  it('has a line from the station for every result', () => {
    const lines = REASONS.flatMap((reason) => RESULTS.map((result) => lessonLine(did(reason, { result }), null, undefined, say)));
    expect(new Set(lines).size).toBe(lines.length);
    for (const line of lines) expect(line).not.toMatch(/[{}]|undefined|'/);
    expect(lessonLine(did('star', { result: 'fire', names: ['a'], form: 'interview' }), null, undefined, say)).toBe('We had ninety calls asking who that was.');
  });

  it('says how the match came out, when it was a match', () => {
    expect(lessonLine(did('audience', { result: 'fair' }), 3.25, undefined, say)).toBe('They tuned in, and they stayed. The match came in at 3.25★.');
  });

  it('says what anybody learned by it', () => {
    const talks = did('star', { result: 'fire', names: ['a'], form: 'interview' });
    expect(lessonLine(talks, null, { id: 'a', talk: 'B' }, say)).toBe('We had ninety calls asking who that was. Now we know. His Talk is a B.');
    expect(lessonLine(talks, null, { id: 'a', talk: 'A', presence: 'C' }, say)).toMatch(/ Now we know\. His Talk is an A, and his TV Presence is a C\.$/);
    expect(lessonLine(talks, null, { id: 'a', presence: 'C–C+' }, say)).toMatch(/ Now we know a little more\. His TV Presence is a C or a C\+\.$/);
    expect(lessonLine(talks, null, { id: 'a', presence: 'A-–A' }, say)).toMatch(/ is an A- or an A\.$/);
    expect(lessonLine(talks, null, { id: 'a', presence: 'D–C' }, say)).toMatch(/ is somewhere from a D to a C\.$/);
    expect(lessonLine(did('feud', { form: 'challenge' }), null, { id: 'b', presence: 'D–B' }, say)).toMatch(/ Becker’s TV Presence is somewhere from a D to a B\.$/);
  });

  it('says why a feud that caught fire is hardly any hotter', () => {
    const at = (result: AirResult, heat?: number, reason: AirReason = 'feud') => heldText(did(reason, { form: 'brawl', result, did: heat === undefined ? {} : { heat } }));
    expect(at('fire', 0.01)).toBe('It caught fire, but that feud was already about as hot as it gets.');
    expect(at('good', 0.02)).toBe('It hit home, but that feud was already about as hot as it gets.');
    expect(at('fire', 0.28)).toBeNull();
    expect(at('good', 0.16)).toBeNull();
    expect(at('fair', 0)).toBeNull();
    expect(at('flop', -0.05)).toBeNull();
    expect(at('fire')).toBeNull();
    expect(at('fire', 0.01, 'show')).toBeNull();
  });

  it('says who wasn’t there', () => {
    expect(lessonLine(did('feud', { result: 'flop', missing: 'b' }), null, undefined, say)).toBe('Becker wasn’t there, so we filled the time. We’d rather not do that again.');
  });

  it('knows a letter from a guess at one', () => {
    const at = (talk: string | null, presence: string | null, exact = false) => ({ talk, presence, exact });
    expect(learnedOf('a', at('C', 'D–B'), at('C', 'D–B'))).toBeUndefined();
    expect(learnedOf('a', at('C', 'D–B'), at('B', 'D–B'))).toEqual({ id: 'a', talk: 'B' });
    expect(learnedOf('a', at('C', 'D–B'), at('C', 'C–B'))).toEqual({ id: 'a', presence: 'C–B' });
    expect(learnedOf('a', at('C', 'B'), at('C', 'B', true))).toEqual({ id: 'a', presence: 'B' });
    expect(learnedOf('a', at('C', 'B', true), at('C', 'B', true))).toBeUndefined();
    expect(learnedOf('a', at(null, null), at('B', null))).toBeUndefined();
  });
});

describe('the tickets', () => {
  const ran: NonNullable<EpisodeOffer['tickets']> = { count: 84, cents: 12_600 as Cents };
  const at = (o: EpisodeOffer, week = 7) => ticketText(o, { ...say, week });
  it('come once the show has run', () => {
    expect(at(did('show', { tickets: ran }))).toBe('It sold 84 tickets in Millbrook, worth $126.');
    expect(at(did('show', { show: saturday, tickets: ran }), 8)).toBe('It sold 84 tickets for Saturday, worth $126.');
    expect(at(did('show', { tickets: { count: -1, cents: -150 as Cents } }))).toBe('It cost you 1 ticket in Millbrook, about $2.');
  });
  it('are still to come for a Saturday that hasn’t been', () => {
    expect(at(did('show', { show: saturday, did: { want: 0.1 } }))).toBe('Saturday’s still to come. Give them the match, or it’s sold for nothing.');
    expect(at(did('show', { show: saturday, result: 'flop' }))).toBeNull();
  });
  it('are none when the hall would have filled anyway', () => {
    const none: NonNullable<EpisodeOffer['tickets']> = { count: 0, cents: 0 as Cents };
    expect(at(did('show', { show: saturday, tickets: none, did: { want: 0.1 } }), 8)).toBe('It sold no extra tickets for Saturday. The hall would have filled without it.');
    expect(at(did('show', { tickets: none, did: { want: 0.1 } }))).toBe('It sold no extra tickets in Millbrook. The hall would have filled without it.');
    expect(at(did('show', { show: saturday, tickets: none, result: 'flop' }), 8)).toBeNull();
  });
  it('are dearer when the office charged more for it', () => {
    const more = (count: number, dearer: number, dollars: number): NonNullable<EpisodeOffer['tickets']> => ({ count, cents: (dollars * 100) as Cents, dearer: dearer as Cents });
    expect(at(did('show', { show: saturday, tickets: more(0, 25, 1000), did: { want: 0.12 } }), 8)).toBe('It let us charge 25¢ more a seat on Saturday. Price and tickets together, the broadcast was worth $1,000.');
    expect(at(did('show', { show: saturday, tickets: more(-30, 100, 3800), did: { want: 0.25 } }), 8)).toBe('It let us charge $1.00 more a seat on Saturday. Price and tickets together, the broadcast was worth $3,800.');
    // 3,333 at 25¢ more is $833.25. The other $35 is seats it filled, so the sum is never the price's alone (I488).
    expect(at(did('show', { show: saturday, tickets: more(12, 25, 868), did: { want: 0.12 } }), 8)).not.toMatch(/seat[^.]*, worth/);
    expect(at(did('show', { show: saturday, tickets: more(-400, 25, -90), did: { want: 0.02 } }), 8)).toBe('It let us charge 25¢ more a seat on Saturday. Price and tickets together, the broadcast cost us $90.');
  });
  it('stay home when the match never came off', () => {
    expect(at(did('show', { show: saturday, lost: true }), 8)).toBe('Boyle and Becker never met on Saturday, so the extra crowd stayed home.');
    expect(at(did('show', { lost: true }))).toBe('Boyle and Becker never met in Millbrook, so the extra crowd stayed home.');
  });
  it('were lost to a match already seen free, once that Saturday has been', () => {
    const cost = (count: number, dollars: number): NonNullable<EpisodeOffer['tickets']> => ({ count, cents: (dollars * 100) as Cents }), late = (o: EpisodeOffer) => ticketText(o, { ...say, week: 8, late: true });
    expect(late(did('audience', { tickets: cost(-881, -1762) }))).toBe('People had already seen Boyle and Becker for free on television. It cost you 881 tickets on Saturday, about $1,762.');
    expect(late(did('star', { tickets: cost(-1, -2) }))).toBe('People had already seen Boyle and Becker for free on television. It cost you 1 ticket on Saturday, about $2.');
    // A hall that filled anyway lost nothing.
    expect(late(did('audience', { tickets: cost(0, 0) }))).toBeNull();
  });
  it('aren’t mentioned when nobody was selling any', () => {
    expect(at(did('feud'))).toBeNull();
    // A broadcast that wasn't selling a show counts its tickets with the rest of what it did.
    expect(at(did('feud', { tickets: ran }))).toBeNull();
    expect(at(did('show', { show: saturday, missing: 'a' }))).toBeNull();
  });
});

describe('a Saturday sold on the air', () => {
  it('says at the price how many more want in, and only that they do on Champion', () => {
    expect(soldLine(296)).toBe('About 300 more want in since the broadcast.');
    expect(soldLine(1_234)).toBe('About 1,230 more want in since the broadcast.');
    expect(soldLine(45.2)).toBe('About 45 more want in since the broadcast.');
    expect(soldLine(3)).toBe('A few more want in since the broadcast.');
    expect(soldLine(null)).toBe('More want in since the broadcast.');
  });
  it('says what a broken promise costs before the card is approved', () => {
    expect(promiseText(['a', 'b'], nameOf)).toBe('You told them Boyle and Becker would settle it. Without that match, the extra crowd stays home.');
    expect(promiseText(['a', 'b'], nameOf, true)).toBe('You told them Boyle and Becker would settle it in the main event. Anywhere else, the extra crowd stays home.');
    // The office raised Saturday's price for it, and that stands.
    expect(promiseText(['a', 'b'], nameOf, true, 25)).toBe('You told them Boyle and Becker would settle it in the main event. Anywhere else, the extra crowd stays home, and Saturday still costs 25¢ more.');
    expect(promiseText(['a', 'b'], nameOf, false, 100)).toBe('You told them Boyle and Becker would settle it. Without that match, the extra crowd stays home, and Saturday still costs $1.00 more.');
  });
});

describe('how somebody caught fire', () => {
  it('is told from their side of it', () => {
    const at = (form: AirForm, id = 'a', reason: AirReason = 'feud') => wentText(did(reason, { form, names: form === 'interview' ? ['a'] : ['a', 'b'], result: 'fire' }), id, 'Channel 6', nameOf);
    expect(at('match')).toBe('Caught fire on Channel 6, in a match with Becker.');
    expect(at('match', 'b')).toBe('Caught fire on Channel 6, in a match with Boyle.');
    expect(at('interview', 'a', 'star')).toBe('Broke out on Channel 6, on the microphone.');
    expect(at('challenge')).toBe('Caught fire on Channel 6, calling out Becker.');
    expect(at('challenge', 'b')).toBe('Caught fire on Channel 6, called out by Boyle.');
    expect(at('brawl')).toBe('Caught fire on Channel 6, in a brawl with Becker.');
    expect(at('faceoff', 'b', 'show')).toBe('Caught fire on Channel 6, face to face with Boyle.');
  });
  it('is nobody’s unless it caught fire, and only the star’s when it was for one', () => {
    expect(wentText(did('feud'), 'a', 'Channel 6', nameOf)).toBeNull();
    expect(wentText(did('feud', { result: 'fire' }), 'x', 'Channel 6', nameOf)).toBeNull();
    expect(wentText(did('star', { result: 'fire' }), 'b', 'Channel 6', nameOf)).toBeNull();
  });
});
