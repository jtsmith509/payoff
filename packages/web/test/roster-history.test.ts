import { describe, expect, it } from 'vitest';
import type { OwnerView, World } from '@payoff/engine';
import { choices } from '../src/contracts';
import { averages, changeText, readingText, officeReading, startHistory, readRosterHistory, recordRosterWeek, featuredReading } from '../src/roster-history';

const pyotr = { star: 668, ring: 57, talk: 83, look: 56, age: 38 };
const jake = { star: 644, ring: 61, talk: 52, look: 56, age: 31 };
describe('Draft and Office readings', () => {
  it('averages the figures on the two lines in territory 19688, regardless of order', () => {
    const a = averages([pyotr, jake], 'easy');
    expect(a).toEqual({ count: 2, star: 656, ring: 59, talk: 67.5, look: 56, age: 34.5 });
    expect(averages([jake, pyotr], 'easy')).toEqual(a);
    expect(readingText(a, 'talk', 'easy')).toBe('B 67.5');
    expect(changeText(a, averages([jake], 'easy'), 'star', 'easy')).toBe('−12.0');
  });
  it('leaves an empty selection and an unknown age blank', () => {
    const empty = averages([], 'standard');
    expect(readingText(empty, 'ring', 'standard')).toBe('—');
    expect(changeText(empty, empty, 'age', 'easy')).toBe('—');
    expect(averages([{ ...jake, age: null }, pyotr], 'easy').age).toBeNull();
  });
  it.each(['standard', 'hard'] as const)('uses only the visible bands on %s', level => {
    const a = averages([pyotr, jake], level);
    expect(a).toEqual(averages([{ ...pyotr, ring: 54 }, { ...jake, ring: 66 }], level));
    expect(readingText(a, 'ring', level)).toBe('B−');
    expect(readingText(a, 'star', level)).toBe('656.0');
    expect(changeText(a, averages([pyotr], level), 'ring', level)).toBe('↓');
  });
});

const entry = (id: string, starPower: number) => ({
  id, starPower, status: id === 'b' ? 'suspended' : 'active', age: 30,
  est: { physicality: 60, storytelling: 50, persona: 40 },
});
const view = { calendar: { week: 1 }, roster: [entry('a', 400), entry('b', 200), entry('visitor', 900)],
  pool: [entry('c', 600), entry('d', 700), entry('other', 100)] } as unknown as OwnerView;
const world = (week: number) => ({
  week, promotion: { roster: ['a', 'b', 'visitor'], staff: { owner: { id: 'office', grades: { talentEvaluation: 70 } } } },
  wrestlers: Object.fromEntries([...view.roster, ...view.pool].map(row => [row.id, { ...row, attraction: row.id === 'visitor' ? {} : undefined,
    grades: { physicality: { value: 40 }, storytelling: { value: 50 }, persona: { value: 50 } } }])),
  characters: {}, estimates: ['a', 'b', 'c', 'd'].map(id => ({ key: `office|${id}|physicality`, e: 1, nObs: 0 })),
}) as unknown as World;
const night = (day: string, a: string, b: string) => ({ day, kind: day === 'Sat' ? 'big' : 'loop',
  matches: [{ slot: 'main', a, b, ids: [a, b] as [string, string] }] });
const first = () => startHistory(view, world(0), 'easy');

describe('The promotion’s record', () => {
  it('counts the suspended wrestler, excludes a visitor, and previews every signing and release once', () => {
    expect(officeReading(view, world(0), 'easy')).toMatchObject({ count: 2, star: 300, ring: 60 });
    expect(officeReading(view, world(0), 'easy', choices(['c', 'c', 'd'], ['a']))).toMatchObject({ count: 3, star: 500 });
  });
  it('takes 96 monthly readings in eight years, using existing Office estimates only', () => {
    let h = first();
    for (let w = 1; w <= 416; w++) h = recordRosterWeek(h, world(w), []);
    expect(h.months.map(x => x.week).slice(0, 4)).toEqual([4, 8, 13, 17]);
    expect(h.months).toHaveLength(96);
    expect(h.months.at(-1)).toMatchObject({ week: 416, reading: { star: 300, ring: 50, look: null } });
    expect(recordRosterWeek(h, world(416), [])).toEqual(h);
    expect(readRosterHistory(JSON.parse(JSON.stringify(h)), 416, 1, 'easy')).toEqual(h);
  });
  it('preserves a sandbox history past eight years', () => {
    let history = first();
    for (let week = 1; week <= 420; week++) history = recordRosterWeek(history, world(week), []);
    expect(readRosterHistory(history, 420, 1, 'easy')?.months).toHaveLength(97);
  });
  it('counts a road replacement, the last repeat and Saturday, dropping the oldest event after four', () => {
    let h = recordRosterWeek(first(), world(1), [night('Tue', 'a', 'b'), night('Wed', 'c', 'b'), night('Fri', 'b', 'a'),
      { day: 'Thu', kind: 'loop', matches: [] }, night('Sat', 'b', 'a')]);
    expect(h.featured.map(x => x.day)).toEqual(['Wed', 'Fri', 'Sat']);
    expect(featuredReading(h)).toMatchObject({ star: 333.3, count: 6 });
    h = recordRosterWeek(h, world(2), [night('Tue', 'a', 'd'), night('Sat', 'a', 'c')]);
    expect(h.featured.map(x => x.a)).toEqual(['b', 'b', 'a', 'a']);
    expect(recordRosterWeek(h, world(2), [night('Sat', 'a', 'c')])).toEqual(h);
    expect(readRosterHistory(h, 2, 1, 'easy')).toEqual(h);
  });
  it('keeps the first known week and discards malformed, mismatched or future readings safely', () => {
    const h = recordRosterWeek(startHistory({ ...view, calendar: { ...view.calendar, week: 10 } }, world(9), 'easy'), world(13), []);
    expect(h.first.week).toBe(10);
    for (const bad of [undefined, {}, { ...h, featured: [null] }, { ...h, months: [h.first] }, { ...h, months: [...h.months, ...h.months] }])
      expect(readRosterHistory(bad, 14, 1, 'easy')).toBeUndefined();
    expect(readRosterHistory(h, 12, 1, 'easy')).toBeUndefined();
    expect(readRosterHistory(h, 13, 1, 'hard')).toBeUndefined();
    expect(readRosterHistory(h, 13, 1, 'easy')).toEqual(h);
  });
});
