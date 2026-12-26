/**
 * Salary talks on the page (D253, I523): his reasons and his last price in his own words, what an offer comes to at the
 * gates he's worked, what it risks, and the stamp his answer leaves. Pure, so the wording is tested.
 */
import { describe, expect, it } from 'vitest';
import { TALKS, cents, type AskReason, type ReasonKind } from '@payoff/engine';
import { answerWords, askWords, comesTo, lastWords, offerRead, talkAdvice, talkHelp, talkStamp } from '../src/talk-copy';

const he = { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His' }, she = { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her' };
const dollars = (c: number) => `$${Math.round(c / 100)}`, points = (p: number) => p.toFixed(2);
const reason = (kind: ReasonKind, share: number, more: Partial<AskReason> = {}): AskReason => ({ kind, share, ...more });
const facts = { peer: { name: 'Tolliver', pay: '$260', he: 'he' } };
const keys = Array.from({ length: 40 }, (_, i) => `C${i}/2`);
const KINDS: ReadonlyArray<readonly [ReasonKind, number]> = [['belt', 0.05], ['had_belt', 0.03], ['main', 0.04], ['semi', 0.02], ['peer', 0.03], ['beaten', 0.06], ['word', 0.05], ['opener', -0.03], ['tenure', -0.02], ['paid', -0.03]];

describe('what he says for his ask', () => {
  it('has a line for every reason, more than one way to say it, and nothing left to fill in', () => {
    for (const [kind, share] of KINDS) {
      const said = new Set(keys.map((k) => askWords([reason(kind, share, { years: 2, id: 'P' })], facts, k)));
      expect(said.size, kind).toBeGreaterThan(4);
      for (const line of said) {
        expect(line, kind).toMatch(/^[A-Z$].*[.?!]$/);
        expect(line, kind).not.toMatch(/undefined|NaN/);
      }
    }
    expect(new Set(keys.map((k) => askWords([], facts, k))).size).toBeGreaterThan(4);
  });
  it('names the man who makes more, and what he makes', () => {
    for (const k of keys) {
      const line = askWords([reason('peer', 0.03, { id: 'P' })], facts, k);
      expect(line).toContain('Tolliver');
      expect(line).toContain('$260');
    }
  });
  it('counts his years in words', () => {
    for (const k of keys) {
      expect(askWords([reason('tenure', -0.02, { years: 2 })], facts, k)).toMatch(/two years/i);
      expect(askWords([reason('tenure', -0.01, { years: 1 })], facts, k)).toMatch(/a year/i);
    }
  });
  it('gives the three that count most, what raises it before what lowers it', () => {
    const all = [reason('beaten', 0.07), reason('belt', 0.05), reason('main', 0.04), reason('opener', -0.03), reason('tenure', -0.01, { years: 1 })];
    const mixed = [reason('paid', -0.03), reason('semi', 0.02)];
    const each = (rs: AskReason[], k: string) => rs.map((r) => askWords([r], facts, k)).join(' ');
    for (const k of keys.slice(0, 9)) {
      expect(askWords(all, facts, k)).toBe(each(all.slice(0, 3), k));
      expect(askWords(mixed, facts, k)).toBe(each([mixed[1]!, mixed[0]!], k));
    }
  });
});

describe('his last price', () => {
  it('has several ways to be put, by how he feels about the place', () => {
    const said = (mood: 'content' | 'steady' | 'sour') => new Set(keys.map((k) => lastWords({ guarantee: cents(18_100), points: 2.72 }, mood, k, dollars, points)));
    const [a, b, c] = [said('content'), said('steady'), said('sour')];
    for (const x of [a, b, c]) expect(x.size).toBeGreaterThan(3);
    expect(new Set([...a, ...b, ...c]).size).toBe(a.size + b.size + c.size);
  });
  it('gives both figures, and half a year when that was the offer', () => {
    for (const mood of ['content', 'steady', 'sour'] as const) for (const k of keys) {
      expect(lastWords({ guarantee: cents(18_100), points: 2.72 }, mood, k, dollars, points)).toContain('$181 a week and 2.72 points');
      expect(lastWords({ guarantee: cents(18_100), points: 2.72, weeks: 26 }, mood, k, dollars, points)).toContain('$181 a week and 2.72 points for the half year');
    }
  });
});

describe('his answer to an offer', () => {
  it('takes it or walks out in his own words, several ways each', () => {
    const took = new Set(keys.map((k) => answerWords(false, k))), left = new Set(keys.map((k) => answerWords(true, k)));
    expect(took.size).toBeGreaterThan(3);
    expect(left.size).toBeGreaterThan(3);
    for (const w of took) expect(left.has(w)).toBe(false);
  });
});

describe('what an offer comes to', () => {
  const ask = { guarantee: cents(20_000), points: 3 }, talk = { reasons: [], sure: 0.45, perPoint: 9_000, short: false };
  const read = (guarantee: number, pts: number, more: { weeks?: 26 } = {}) => offerRead(ask, talk, { guarantee: cents(guarantee), points: pts, ...more }, he, dollars);
  it('is the guarantee and the points at the gates he has worked', () => {
    expect(comesTo(ask, 9_000)).toBe(47_000);
    expect(comesTo({ guarantee: 18_100, points: 2.72 }, 9_000)).toBe(42_580);
  });
  it('says he signs when it is as good as his ask to him, or near enough', () => {
    expect(read(20_000, 3)).toEqual({ line: "That's his ask, and he signs.", risk: null });
    expect(read(19_900, 3)).toEqual({ line: 'Near enough to his ask. He signs.', risk: null });
    expect(read(30_000, 2.9).line).toBe("That's as good as his ask to him. He signs.");
  });
  it('says what it is under his ask, and that he takes it or names a price', () => {
    expect(read(18_000, 2.7)).toEqual({ line: "$47 a week under his ask. He takes it, or he names the least he'll sign for.", risk: null });
    expect(offerRead(ask, talk, { guarantee: cents(18_000), points: 2.7 }, she, dollars).line).toBe("$47 a week under her ask. She takes it, or she names the least she'll sign for.");
    expect(read(20_000, 3, { weeks: 26 }).line).toBe("Half a year is worth less to him than a year. He takes it, or he names the least he'll sign for.");
  });
  it('warns before an insult, and only then', () => {
    // The furthest offer that is never one, whoever he is; and one nobody would sit still for.
    const edge = Math.exp(-(TALKS[1].INSULT + TALKS[1].GIVE_MIN)), sure = Math.exp(-(TALKS[1].INSULT + TALKS[1].GIVE_MAX));
    expect(read(Math.ceil(200 * edge) * 100, Math.ceil(300 * edge) / 100).risk).toBeNull();
    expect(read(Math.floor(200 * edge - 1) * 100, Math.floor(300 * edge - 1) / 100).risk).toBe("That's low enough to insult him. He may walk out without naming a price.");
    expect(read(Math.floor(200 * sure - 1) * 100, Math.floor(300 * sure - 1) / 100).risk).toBe("That's an insult. He'll walk out.");
  });
});

describe("the booker's advice in the talks", () => {
  it("gives the office's own reason", () => {
    expect(talkAdvice({ kind: 'accept' }, false, he, dollars, points)).toBe('Sign him. We can carry it.');
    expect(talkAdvice({ kind: 'accept' }, true, he, dollars, points)).toBe("Pay it. He's worth that to us.");
    expect(talkAdvice({ kind: 'let_go' }, true, he, dollars, points)).toBe('Let him go. At that price the money does more somewhere else.');
    expect(talkAdvice({ kind: 'let_go' }, false, he, dollars, points)).toBe("Let him go. We're short, and what he asks would buy somebody better.");
    expect(talkAdvice({ kind: 'counter', guarantee: 7_100, points: 1.65 }, false, she, dollars, points)).toBe("Offer her $71 a week and 1.65 points. She'll name her price if it isn't enough.");
    expect(talkAdvice({ kind: 'counter', guarantee: 7_100, points: 1.65, weeks: 26 }, false, he, dollars, points)).toBe("He's slowing down. Offer half a year, at $71 a week and 1.65 points.");
    expect(talkAdvice({ kind: 'let_go' }, false, he, dollars, points, 'cap')).toBe("There's no room for him under your cap. Raise it, or let him go.");
  });
});

describe('the stamp on an answered letter', () => {
  const offer = { kind: 'counter', guarantee: cents(17_000), points: 2.5 } as const;
  it('says how the talks ended', () => {
    expect(talkStamp({ kind: 'accept' }, { left: false }, dollars, points)).toBe('RENEWED');
    expect(talkStamp({ kind: 'let_go' }, { left: true }, dollars, points)).toBe('LET GO');
    expect(talkStamp(offer, { left: false, deal: offer }, dollars, points)).toBe('SIGNED AT $170 · 2.50 points');
    expect(talkStamp({ ...offer, last: 'pay' }, { left: false, deal: { guarantee: 18_100, points: 2.72 } }, dollars, points)).toBe('SIGNED AT $181 · 2.72 points');
    expect(talkStamp({ ...offer, last: 'let_go' }, { left: true }, dollars, points)).toBe('LET GO');
    expect(talkStamp(offer, { left: true }, dollars, points)).toBe('WALKED OUT');
  });
});

describe('How the talks work', () => {
  it('says how he bargains, what haggling costs, and when half a year is open', () => {
    const s = talkHelp({ term: 52, short: false });
    expect(s.map((x) => x.title)).toEqual(['Points', 'Offering less', 'The last price', 'An insult', 'What a wrestler remembers', 'Letting a wrestler go', 'The term']);
    expect(s.map((x) => x.text).join(' ')).not.toMatch(/chance|% of the time/);
    expect(s.at(-1)!.text).toBe('A new deal runs 52 weeks.');
    expect(talkHelp({ term: 52, short: true }).at(-1)!.text).toMatch(/half a year/);
  });
});
