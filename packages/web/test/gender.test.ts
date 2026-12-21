/**
 * Backlog 34: a wrestler of the women's division reads she/her wherever a wrestler is described, from the one helper
 * (`pronouns`, by division). A man's words, and an undivided world's, are exactly the ones the page always had.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { bookerRecoveryAdvice, bookerRefusalAdvice, divisionOf, pronouns, type Character, type Incident, type InboxItem, type RefusalSituation } from '@payoff/engine';
import { paperText, renderItem as renderPaper, type Directory } from '@payoff/media';
import { potentialText, type Potential } from '../src/potential';
import { settlePlans, type Plan } from '../src/plans';
import { QUOTES } from '../src/promo-slip';

const C = loadPinnedConstants();
/** A mixed world's characters by ID: W is a woman, M a man, and U was signed before divisions (none on file). */
const characters: Record<string, Pick<Character, 'division'>> = { W: { division: 'women' }, M: { division: 'men' }, U: {} };
const of = (id: string) => pronouns(divisionOf(characters[id]));

describe('the pronoun helper', () => {
  it('gives she/her for a woman\'s ID', () => {
    expect(of('W')).toEqual({ he: 'she', him: 'her', his: 'her', himself: 'herself', He: 'She', His: 'Her' });
  });
  it('gives the words the page always had for a man\'s ID, an undivided one, and an unknown one', () => {
    const he = { he: 'he', him: 'him', his: 'his', himself: 'himself', He: 'He', His: 'His' };
    expect(of('M')).toEqual(he);
    expect(of('U')).toEqual(he);
    expect(of('nobody')).toEqual(he);
    expect(pronouns(undefined)).toEqual(he);
  });
});

describe('where a wrestler is described', () => {
  it('potential: "near her peak" for a woman, "near his peak" otherwise', () => {
    const p: Potential = { peak: 60, low: 50, high: 70, progress: 90, progressLow: 80, progressHigh: 100, past: false, near: true, word: 'near his peak', pace: 'little development ahead' };
    expect(potentialText(p, 'hard', 'women').progress).toBe('near her peak');
    expect(potentialText(p, 'standard', 'women').progress).toBe('near her peak');
    expect(potentialText(p, 'hard', 'men').progress).toBe('near his peak');
    expect(potentialText(p, 'easy').progress).toBe('near his peak');
  });

  it('the booker\'s advice on a refusal and a broken finish', () => {
    const s: RefusalSituation = { wrestlerId: 'W', opponentId: 'W2', matchId: 'M1', cardKind: 'loop', finish: 'clean', stakes: 1, doBusiness: 50, reliability: 'reliable', starPower: 50, payoffCost: 100_000, expectedGate: 100_000 };
    expect(bookerRefusalAdvice(s, C, 'women').reason).toBe('She\'s always done business before. I\'d call her bluff.');
    expect(bookerRefusalAdvice(s, C).reason).toBe('He\'s always done business before. I\'d call his bluff.');
    expect(bookerRefusalAdvice({ ...s, reliability: 'doubts' }, C, 'women').reason).toBe('She\'s had her moments. Lean on her; she\'ll likely fold if you push.');
    const inc = { id: 'W3-Mon/M1', phase: 'first', week: 3, matchId: 'M1', offenders: ['W'], victim: 'W2', townId: 'T', townPopulation: 1, loopMedianPopulation: 2, reliability: { W: 'trouble' }, accounts: { W: 'unreliable' }, findings: { W: 'unreliable' }, bookerAccuracy: 0.9, canVerify: false, available: 10, activeOffenders: 1, legal: { fire: true, suspendWeeks: [2, 8], storyAngle: true, verify: false } } as unknown as Incident;
    expect(bookerRecoveryAdvice(inc, C, (id) => id, (id) => divisionOf(characters[id])).reason).toMatch(/likely she did it on purpose\. Sit her down/);
    expect(bookerRecoveryAdvice(inc, C).reason).toMatch(/likely he did it on purpose\. Sit him down/);
  });

  it('the booker\'s memos and the dressing room, in a mixed world only', () => {
    const base: Directory = { townName: (id) => id, officeOf: () => undefined, office: { name: 'Port Quinlan Wrestling', town: 'Port Quinlan', building: 'the Armory' }, taken: new Set() };
    const renderItem = (it: Parameters<typeof renderPaper>[0], d: Directory) => paperText(renderPaper(it, d));
    const mixed: Directory = { ...base, divisionOf: (id) => divisionOf(characters[id]) };
    const item = (o: Partial<InboxItem>): InboxItem => ({
      id: 'I', seq: 1, channel: 'office_memo', recipient: 'O', sender: 'B', factRef: 'F', eventRef: 'E', correctsRef: null, claim: 'booker_finding', subjects: [], incident: 'W3-Mon/M1',
      occurredWeek: 3, occurredDay: 'Mon', publishedWeek: 3, publishedDay: 'Mon', deliveredWeek: 4, deliveredDay: null, deliveredPhase: 'start_of_week',
      names: { W: 'Rose Kane', M: 'Al Dolan', B: 'Bob Booker' }, content: {}, ...o,
    });
    const finding = item({ content: { about: 'W', account: 'reliable', incident: 'W3-Mon/M1' } });
    expect(renderItem(finding, mixed).body).toBe('I asked around. My read: she\'s reliable. Whatever happened Monday night isn\'t her habit.');
    expect(renderItem(item({ content: { about: 'M', account: 'unreliable', incident: 'W3-Mon/M1' } }), mixed).body).toBe('I asked around. My read: he\'s trouble.');
    expect(renderItem(item({ claim: 'locker_room_reaction', content: { wrestlerId: 'W' } }), mixed).body).toBe('Plenty in the dressing room think Rose Kane got a raw deal.');
    expect(renderItem(item({ claim: 'locker_room_reaction', content: { wrestlerId: 'M' } }), base).body).toBe('A lot of the boys think Al Dolan got a raw deal.');
  });

  it('a pinned plan that missed', () => {
    const plan: Plan = { id: 'P1', kind: 'clean-win', who: ['W'], made: 1, until: 2 };
    const ctx = { name: (id: string) => id, pronouns: (id: string) => pronouns(divisionOf(characters[id])) };
    expect(settlePlans([plan], 2, [], [], () => true, ctx).settled[0]!.result!.why).toBe('W didn\'t get her clean win.');
    expect(settlePlans([{ ...plan, who: ['M'] }], 2, [], [], () => true, ctx).settled[0]!.result!.why).toBe('M didn\'t get his clean win.');
  });
});

describe('the promo slip\'s lines (audit pass 3)', () => {
  it('quote a speaker of either division without he, she, his or her', () => {
    const lines = Object.values(QUOTES).flatMap((byTone) => Object.values(byTone).flatMap((byAim) => Object.values(byAim).flat()));
    expect(lines.length).toBeGreaterThanOrEqual(48);
    for (const line of lines) expect(line).not.toMatch(/\b(his|her|him|himself|herself|she|he)\b/i);
  });
});
