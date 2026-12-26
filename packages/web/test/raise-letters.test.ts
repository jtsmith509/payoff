import { describe, expect, it } from 'vitest';
import { factsOf, orderAsking, letterNight, raiseLetters, type AskFacts, type AskNight } from '../src/raise-letters';

const none: AskFacts = { champ: false, nights: 0, mains: 0, thrown: 0, since: '' };
const man = (id: string, f: Partial<AskFacts> = {}, name = `Man ${id}`) => ({ id, name, facts: { ...none, ...f } });
const night = (x: Partial<AskNight> = {}): AskNight => ({ week: 9, when: 'on Thursday', town: 'Fairview', attendance: 900, capacity: 1800, main: false, minutes: 12, won: false, lost: true, thrown: false, foe: { id: 'z', name: 'Ernie Kowalski' }, ...x });

describe('when a night was, in a letter dated Monday', () => {
  it('never says a bare Monday for the one a week ago', () => {
    expect(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'].map((d) => letterNight(d, 'March 3', 1))).toEqual(['last Monday', 'last Tuesday', 'last Wednesday', 'on Thursday', 'on Saturday']);
    expect(letterNight('Monday', 'February 11', 3)).toBe('on February 11');
  });
});
describe('what a wrestler points to when he asks for a raise (backlog 243)', () => {
  it('writes each man his own letter, and no two the same in one week', () => {
    const men = Array.from({ length: 12 }, (_, k) => man(`w${k}`, { nights: 10, since: 'July' }));
    const out = raiseLetters(men, 10);
    expect(out.size).toBe(12);
    const reasons = [...out.values()].slice(0, 5);
    expect(new Set(reasons).size).toBe(5);
    // the month he fell behind is said three ways, then left out
    expect([...out.values()].filter((t) => /July/.test(t))).toHaveLength(3);
    expect(new Set([...out.values()].map((t) => /[^.]*July[^.]*\./.exec(t)?.[0]).filter(Boolean)).size).toBe(3);
  });
  it('says the same thing all week, whoever has been answered', () => {
    const men = [man('a', { nights: 9 }), man('b', { mains: 5, nights: 9 })];
    expect(raiseLetters(men, 10)).toEqual(raiseLetters(men, 10));
  });
  it('starts with the strongest fact he has, and lets the next man use another', () => {
    const full = { town: 'Lone Pine', when: 'on Friday' }, a = man('a', { champ: true, full, mains: 6, nights: 12 }), b = man('b', { full, mains: 6, nights: 12 }), c = man('c', { full, mains: 6, nights: 12 });
    const out = raiseLetters([a, b, c], 10);
    expect(out.get('a')).toMatch(/belt/);
    expect(out.get('b')).toMatch(/Lone Pine on Friday/);
    expect(out.get('c')).not.toMatch(/Lone Pine/);
    expect(out.get('c')).toMatch(/six nights/);
  });
  it('prints its numbers in words and never uses a pronoun for another wrestler', () => {
    const foe = { name: 'Ernie Kowalski', nights: 9, paidMore: true };
    for (let week = 1; week < 40; week++) for (const f of [{ foe }, { lost: 9 }, { won: 7 }, { thrown: 5 }, { long: { foe: 'Sam Wade', minutes: 30, town: 'Fairview', when: 'on Wednesday' } }, { nights: 14 }, { nights: 2 }, {}] as Partial<AskFacts>[]) {
      const [text] = raiseLetters([man('a', f)], week).values();
      expect(text).not.toMatch(/\d|\{|undefined|\b(his|her|him|He|She|he|she)\b/);
      expect(text!.length).toBeLessThan(170);
    }
  });
  it('says what the other man makes only when he makes more', () => {
    const said = (paidMore: boolean) => Array.from({ length: 30 }, (_, w) => [...raiseLetters([man('a', { foe: { name: 'Ernie Kowalski', nights: 9, paidMore } })], w + 1).values()][0]!);
    expect(said(true).some((t) => /what Ernie Kowalski makes/.test(t))).toBe(true);
    expect(said(false).some((t) => /what Ernie Kowalski makes/.test(t))).toBe(false);
  });
  it('doesn\'t send you the same letter again while he has another, and says since when only once', () => {
    const facts = { champ: true, mains: 8, nights: 14, since: 'July' }, wrote: string[] = [];
    for (let week = 10; week < 18; week++) wrote.unshift(raiseLetters([{ ...man('a', { ...facts, nights: 14 + (week % 3) }), before: [...wrote] }], week).get('a')!);
    const line = (t: string) => t.replace(/ (I've been|It's been|I've been patient)[^.]*July\./, '').replace(/\b(fourteen|fifteen|sixteen)\b/gi, 'N');
    expect(new Set(wrote.map(line)).size).toBe(8);
    expect(wrote.filter((t) => /July/.test(t))).toHaveLength(1);
    // With nothing to point to he has five ways to ask, and the sixth letter is the one he sent longest ago.
    const plain: string[] = [];
    for (let week = 10; week < 16; week++) plain.unshift(raiseLetters([{ ...man('b'), before: [...plain] }], week).get('b')!);
    expect(new Set(plain).size).toBe(5);
    expect(plain[0]).toBe(plain[5]);
  });
  it('counts a run only when it began inside the four weeks', () => {
    const all = (f: Partial<AskFacts>) => Array.from({ length: 30 }, (_, w) => raiseLetters([man('a', { nights: 20, before: true, ...f })], w + 1).get('a')!);
    for (const f of [{ won: 20 }, { lost: 20 }, { foe: { name: 'Ernie Kowalski', nights: 20, paidMore: true } }]) {
      expect(all(f).every((t) => /four weeks/i.test(t) && !/twenty/i.test(t))).toBe(true);
      expect(all({ ...f, nights: 21 }).every((t) => /twenty/i.test(t))).toBe(true);
    }
    expect(factsOf([night()], { champ: false, since: '', pay: 1, payOf: () => 1, before: true }).before).toBe(true);
    expect(factsOf([night()], { champ: false, since: '', pay: 1, payOf: () => 1 }).before).toBeUndefined();
  });
  it('lets the Weasel write the way he always has', () => {
    expect(raiseLetters([man('C0004', { nights: 12 }, 'The Weasel')], 10).get('C0004')).toBe('You know what I draw. I want a raise.');
  });
});

describe('the facts, from the matches he worked', () => {
  it('counts nights, main events and the times he was thrown out over four weeks', () => {
    const f = factsOf([night(), night({ main: true, won: true, lost: false }), night({ thrown: true })], { champ: false, since: 'May', pay: 9_000, payOf: () => 5_000 });
    expect(f).toMatchObject({ nights: 3, mains: 1, thrown: 1, since: 'May', champ: false });
    expect(f.full).toBeUndefined();
  });
  it('takes the last hall he filled from the top of the card', () => {
    const f = factsOf([night({ main: true, attendance: 1800, town: 'Fairview', when: 'on Wednesday' }), night({ attendance: 600, capacity: 600, town: 'Lone Pine', when: 'on Friday' })], { champ: false, since: '', pay: 1, payOf: () => 1 });
    expect(f.full).toEqual({ town: 'Fairview', when: 'on Wednesday' });
  });
  it('counts a run from his last match back, and a draw ends it', () => {
    const lost = Array.from({ length: 6 }, () => night()), draw = night({ lost: false });
    expect(factsOf(lost, { champ: false, since: '', pay: 1, payOf: () => 1 })).toMatchObject({ lost: 6 });
    expect(factsOf([...lost, draw], { champ: false, since: '', pay: 1, payOf: () => 1 }).lost).toBeUndefined();
    expect(factsOf([draw, ...lost], { champ: false, since: '', pay: 1, payOf: () => 1 })).toMatchObject({ lost: 6 });
    expect(factsOf(Array.from({ length: 7 }, () => night({ won: true, lost: false })), { champ: false, since: '', pay: 1, payOf: () => 1 })).toMatchObject({ won: 7 });
  });
  it('names the man he keeps wrestling, and knows whether that man is paid more', () => {
    const same = Array.from({ length: 6 }, () => night()), f = (pay: number) => factsOf(same, { champ: false, since: '', pay, payOf: () => 10_000 }).foe;
    expect(f(9_000)).toEqual({ name: 'Ernie Kowalski', nights: 6, paidMore: true });
    expect(f(12_000)).toEqual({ name: 'Ernie Kowalski', nights: 6, paidMore: false });
    expect(factsOf([...same, night({ foe: { id: 'y', name: 'Sam Wade' } })], { champ: false, since: '', pay: 1, payOf: () => 1 }).foe).toBeUndefined();
  });
  it('remembers a match that went twenty-five minutes', () => {
    expect(factsOf([night({ minutes: 24 })], { champ: false, since: '', pay: 1, payOf: () => 1 }).long).toBeUndefined();
    expect(factsOf([night({ minutes: 30 }), night({ minutes: 12 })], { champ: false, since: '', pay: 1, payOf: () => 1 }).long).toEqual({ foe: 'Ernie Kowalski', minutes: 30, town: 'Fairview', when: 'on Thursday' });
  });
});

describe('whose letter comes first', () => {
  it('puts the champion on top, then the sore, then the rest as they stand', () => {
    const p = (id: string, champ: boolean, sore: boolean) => ({ id, champ, sore });
    expect(orderAsking([p('a', false, false), p('b', false, true), p('c', true, false), p('d', false, true)]).map((x) => x.id)).toEqual(['c', 'b', 'd', 'a']);
  });
});
