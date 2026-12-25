import { describe, expect, it } from 'vitest';
import { bookingBrief, readIntroductions, type IntroContext } from '../src/booking-intros';

const a = { id: 'a', name: 'Kit', background: 'Brawler from Dover', careerMatches: 24, starPower: 125 };
const b = { id: 'b', name: 'Ace', background: 'Technical from Dover', careerMatches: 1802, starPower: 342 };
const c = { ...b, id: 'c', name: 'Jo' };
const visit = (changes: Partial<IntroContext> = {}) => bookingBrief({ pair: [a, b], week: 12, reports: [], ...changes });
const seen = { a: { week: 10, power: 125 }, b: { week: 10, power: 342 } };
const win = { ids: ['a', 'b'] as [string, string], a: 'Kid', b: 'Ace', winnerId: 'a', winner: 'Kid', finish: 'clean', blowoff: false };
const report = (week: number, match: IntroContext['reports'][number]['nights'][number]['matches'][number] = win) => ({ week, nights: [{ matches: [match] }] });

describe('meeting the wrestlers in a booking', () => {
  it('introduces just the new names, with a new slate in another career', () => {
    const first = visit()!;
    expect(first.lines.map(x => x.id)).toEqual(['a', 'b']);
    expect(first.lines[0]!.text).toMatch(/Brawler from Dover.*24 bouts.*Drawing Power 125/);
    expect(first.stan).toMatch(/Ace.*Kit|Kit.*Ace/);
    expect(visit({ seen: first.marks, pair: [b, a] })).toBeNull();
    expect(visit({ seen, pair: [a, c] })?.lines.map(x => x.id)).toEqual(['c']);
    expect(visit()).toEqual(first);
  });
  it('keeps the record without repeating Drawing Power already shown beside each portrait', () => {
    const intro = visit({ powerOnBill: true })!;
    expect(intro.lines[0]!.text).toContain('24 bouts');
    expect(intro.lines.every(line => !line.text.includes('Drawing Power'))).toBe(true);
    expect(intro.marks).toEqual(visit()!.marks);
  });
  it('contrasts an untested newcomer with a veteran and respects a reigning champion', () => {
    expect(visit()?.stan).toMatch(/veteran/);
    expect(visit({ title: { holder: 'a', lineage: [{ won: 9, holder: 'a' }] } })?.stan).toMatch(/champion/);
    const rematch = visit({ premise: { kind: 'lastWord', favoured: 'a' }, reports: [report(11)] });
    expect(rematch?.stan).toMatch(/Kit won.*last word/);
  });
  it('uses the billed results even after a rename and gives a premise its own stakes', () => {
    const reports = [report(11)];
    const brief = visit({ reports, premise: { kind: 'oldGuard', favoured: 'a' } })!;
    expect(brief.lines[0]!.text).toContain('beat Ace');
    expect(brief.stan).toMatch(/Kit.*last.*Ace/);
    expect(brief.stan).toContain('old guard');
    expect(visit({ reports, seen })).toBeNull();
    expect(visit({ reports: [report(12, { ...win, winner: null, winnerId: undefined, finish: 'draw' })] })?.stan).toContain('draw');
    expect(visit({ reports: [report(11, { ...win, ids: ['x', 'y'] })] })).toEqual(visit());
  });
  it('handles older reports without IDs and keeps the public finish straight', () => {
    const brief = visit({ reports: [report(11, { ...win, ids: undefined, winnerId: undefined, a: 'Kit', winner: 'Kit', finish: 'dq' })] })!;
    expect(brief.lines[0]!.text).toContain('beat Ace by DQ');
    expect(brief.stan).toContain('DQ');
  });
  it('updates once after a clean breakthrough, even when the loop repeats it', () => {
    const upset = { ...win, upset: true as const };
    const reports = [report(11, upset), report(12, upset)];
    const now = visit({ reports, pair: [a, c], seen: { ...seen, c: seen.b } })!;
    expect(now.lines).toHaveLength(1);
    expect(now.lines[0]!.text).toMatch(/upset over Ace/);
    expect(now.stan).toContain('Jo');
    expect(visit({ seen: { ...seen, ...now.marks }, reports })).toBeNull();
    expect(visit({ seen: { ...seen, a: { ...seen.a, week: 11 } }, reports })).toBeNull();
    expect(visit({ seen, reports: [report(11, { ...upset, finish: 'dirty' })] })).toBeNull();
  });
  it('saves a rivalry update for a reunion and does not repeat it for the other side', () => {
    const reports = [report(11, { ...win, blowoff: true })];
    expect(visit({ seen: { ...seen, c: seen.b }, reports, pair: [a, c] })).toBeNull();
    const reunion = visit({ seen, reports })!;
    expect(reunion.lines).toHaveLength(1);
    expect(reunion.stan).toContain('Ace');
    expect(visit({ seen: reunion.marks, reports, pair: [b, a] })).toBeNull();
  });
  it('revisits a new reign and a large gain or loss, leaving routine defenses and small shifts alone', () => {
    const title = { holder: 'b', lineage: [{ won: 11, holder: 'b' }] };
    const belt = visit({ seen, title })!;
    expect(belt.lines[0]!.text).toMatch(/champion/);
    expect(belt.stan).toMatch(/champion/);
    expect(visit({ seen: { ...seen, ...belt.marks }, title })).toBeNull();
    for (const change of [-50, 50]) {
      const pair = [{ ...a, starPower: a.starPower + change }, b] as const;
      const note = visit({ seen, pair })!;
      expect(note.lines[0]!.text).toContain('125');
      expect(visit({ seen: { ...seen, ...note.marks }, pair })).toBeNull();
    }
    expect(visit({ seen, pair: [{ ...a, starPower: 174 }, b] })).toBeNull();
  });
  it('has no shine to take until one of them has some (I517)', () => {
    const old = { careerMatches: 1802 };
    const small = visit({ pair: [{ ...a, ...old, starPower: 73 }, { ...b, starPower: 49 }] })!.stan;
    expect(small).not.toMatch(/shine|bigger draw/);
    expect(small).toMatch(/Kit.*Ace|Ace.*Kit/);
    expect(visit({ pair: [{ ...a, ...old, starPower: 125 }, b] })!.stan).toMatch(/Ace is the bigger draw/);
  });
  it('only restores valid checkpoints belonging to wrestlers in this world', () => {
    const world = { week: 12, wrestlers: { a, b } };
    expect(readIntroductions(undefined, world)).toBeUndefined();
    expect(readIntroductions({ ...seen, c: seen.a, b: { week: 13, power: 52 } }, world)).toEqual({ a: seen.a });
    for (const bad of [null, [], { week: 9, power: '12' }, { week: 1.5, power: 45 }, { week: 0, power: -7 }]) {
      expect(readIntroductions({ a: bad }, world)).toBeUndefined();
    }
  });
});
