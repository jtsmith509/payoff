import { describe, expect, it } from 'vitest';
import type { Listing, MarketView, Stretch, StretchCause } from '@payoff/engine';
import { emptyList, leavingLine, partedIn, reasonLine, sinceLastWeek, stretchClipping, stretchLine } from '../src/free-agents';

describe('I428 · a week on the free agents list', () => {
  const high = { age: 30, office: 'High Desert', month: null, him: 'him' };
  const l = (until: number): Listing => ({ why: 'between', until });
  const ordinary: Stretch = { kind: 'ordinary', from: 4, until: 16 };
  it('says why a wrestler is here, including the last parting with this office', () => {
    expect(reasonLine({ why: 'between', until: 9, officeId: 'X2' }, high)).toBe('Between territories, from High Desert');
    expect(reasonLine({ why: 'fading', until: 9 }, { ...high, age: 41 })).toBe('On the way down, age 41');
    expect(reasonLine({ why: 'school', until: 9 }, high)).toBe('New from a wrestling school');
    expect(reasonLine({ why: 'new', until: 9 }, high)).toBe('New to the business');
    expect(reasonLine({ why: 'undrafted', until: 9 }, high)).toBe('Not drafted');
    expect(reasonLine({ why: 'released', until: 9 }, { ...high, month: 'March' })).toBe('You let him go in March');
    expect(reasonLine({ why: 'released', until: 9 }, { ...high, him: 'her', month: 'May' })).toBe('You let her go in May');
    expect(reasonLine({ why: 'back', until: 9 }, { ...high, month: 'March' })).toBe('Left you in March');
  });
  it('names the month they left, with the year once it could be mistaken for a later one', () => {
    const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
    expect(partedIn(at('1952-03-10'), at('1952-08-04'))).toBe('March');
    expect(partedIn(at('1952-11-10'), at('1953-02-02'))).toBe('November');
    expect(partedIn(at('1952-03-10'), at('1953-02-23'))).toBe('March');
    expect(partedIn(at('1952-03-31'), at('1953-03-02'))).toBe('March 1952');
    expect(partedIn(at('1952-03-10'), at('1955-01-03'))).toBe('March 1952');
  });
  it('only gives the time allowed by the level, including the last chance to sign', () => {
    expect([leavingLine(l(9), 6, 'easy'), leavingLine(l(7), 6, 'easy')]).toEqual(['Leaves within 3 weeks', 'Leaves after this week']);
    expect([leavingLine(l(9), 6, 'normal'), leavingLine(l(10), 6, 'normal'), leavingLine(l(7), 6, 'hard')]).toEqual(['Leaving soon', null, null]);
    expect(leavingLine(l(9), 6, 'standard')).toBe('Leaving soon');
  });
  it('names the same office in six distinct stretches without revealing their length', () => {
    expect(stretchLine(ordinary, high.office)).toBeNull();
    expect(stretchLine({ kind: 'rich', cause: 'cuts', officeId: 'X2', from: 4, until: 16 }, 'High Desert')).toBe('Rich stretch: the High Desert office cut its roster.');
    const causes: StretchCause[] = ['cuts', 'hall', 'television_lost', 'hot', 'town', 'television'];
    const lines = new Set(), heads = new Set();
    for (const [i, cause] of causes.entries()) {
      const s: Stretch = { ...ordinary, kind: i < 3 ? 'rich' : 'thin', cause, officeId: 'X2' };
      const line = stretchLine(s, high.office), { headline, body } = stretchClipping(s, high.office);
      expect(line).toContain(high.office);
      expect(headline).toContain(high.office);
      expect([line, headline, body].join(' ')).not.toMatch(/\d|weeks|months|until/i);
      lines.add(line); heads.add(headline);
    }
    expect([lines.size, heads.size]).toEqual([6, 6]);
  });
  it('uses the departed name even after the file goes and keeps the last signing through quiet weeks', () => {
    const m: MarketView = { offices: { X2: 'High Desert' }, stretch: ordinary, joined: [], gone: [] };
    const last = { name: 'Buck Farrow', officeId: 'X2', week: 5 };
    expect(sinceLastWeek({ ...m, last }, () => '?')).toBeNull();
    expect(sinceLastWeek({ ...m, joined: ['P1'], gone: [{ id: 'P2', ...last }] }, () => 'Rose Tully'))
      .toBe('Since last week: + Rose Tully · − Buck Farrow, signed with High Desert');
    expect(emptyList({ ...m, last })).toContain('Buck Farrow signed with High Desert');
    expect(emptyList(m)).toBe('Nobody is free this week.');
  });
  it('names a shared destination once and starts a career without a previous week', () => {
    const m: MarketView = { offices: { X2: 'the Gulf Plains office' }, stretch: ordinary, joined: ['P3'], gone: [
      { id: 'P1', name: 'The Crimson Mangler', officeId: 'X2' }, { id: 'P2', name: 'The Masked Stranger', officeId: 'X2' },
    ] };
    expect(sinceLastWeek(m, () => 'Rose Tully')).toBe('Since last week: + Rose Tully · − The Crimson Mangler and The Masked Stranger signed with Gulf Plains');
    expect(sinceLastWeek({ ...m, gone: [] }, () => 'Rose Tully', true)).toBe('New this week: + Rose Tully');
  });
});
