import { describe, expect, it } from 'vitest';
import { farewell, money } from '../src/farewell';
import type { Save } from '../src/save';
import { packWeek, unpackWeek, recordWeek, reviewClippings, type YearReview } from '../src/year';
import type { WeekReport } from '../src/report';

const bill = (year: number): WeekReport => ({
  week: 51 + year * 52, label: '', cancelled: [], cashBefore: 10000, cashAfter: 9000, folded: false,
  items: [], budget: null, feudsEnded: [{ a: 'Reed', b: 'Quinn', how: 'blowoff' }],
  nights: [{ day: 'Sat', town: 'Lone Pine', townId: 'T-E', kind: 'tentpole', capacity: 600, attendance: 523, gate: 52300,
    matches: [{ slot: 'main', a: 'Reed', b: 'Quinn', winner: 'Quinn', ids: ['a', 'b'], winnerId: 'b', finish: 'clean',
      minutes: 20, critic: 4.5, official: 4, broken: false, blowoff: true }] }],
});
const career = (reports: WeekReport[]) => ({
  world: { identity: { seed: 1 }, towns: [], status: 'running', week: reports.at(-1)!.week, promotion: { staff: { booker: { id: 's' } } }, characters: {} },
  reports,
} as unknown as Save);

describe('the last edition', () => {
  it('counts both sides and changes subjects even when the same two worked eight Classics', () => {
    const f = farewell(career(Array.from({ length: 8 }, (_, i) => unpackWeek(packWeek(bill(i))))));
    expect(f.wall).toHaveLength(8);
    expect(f.wall.filter(w => w.bout)).toHaveLength(3);
    expect(f.wall.every((w, i) => w.kind !== f.wall[i - 1]?.kind)).toBe(true);
    expect(f.people[0]).toMatchObject({ id: 'b', nights: 8, wins: 8 });
    expect(f.feud).toHaveLength(1);
    expect(f.tickets).toBe(4184);
    expect(f.settled).toBe(8);
    expect(f.rows[0]).toMatchObject({ profit: -1000, gate: 52300, champion: '—' });
    expect(money(-1000)).toBe('−$10');
  });
  it('keeps the earliest official result and a partial year with no title or portrait IDs', () => {
    const r = bill(0);
    const m = r.nights[0]!.matches[0]!;
    delete m.ids;
    delete m.winnerId;
    r.nights[0]!.matches.push({ ...m, a: 'Holt', critic: 5 });
    const g = career([r]);
    const f = farewell({ ...g, world: { ...g.world, status: 'folded' } });
    expect(f.best?.m.a).toBe('Reed');
    expect(f.people[0]).toMatchObject({ name: 'Quinn', nights: 1, matches: 2, wins: 2 });
    expect(f.wall).toHaveLength(1);
    expect(f.champion).toBeNull();
    expect(f.headline).not.toMatch(/undefined|null/);
  });
  it('compares the same score at both ends of a pending review and drops it after play resumes', () => {
    const { world } = career([bill(0)]);
    const closing = { ...world, promotion: { ...world.promotion!, roster: ['b'] },
      wrestlers: { b: { name: 'Quinn' } as typeof world.wrestlers[string] } };
    const review: YearReview = { ...recordWeek(undefined, bill(0)), profit: null, prestige: null,
      improved: { name: 'Quinn', to: 58, bouts: 21 }, growthTrue: { b: [41.5, 1] } };
    expect(reviewClippings(review, closing, [], () => 50, () => [])).toEqual([
      ['Most improved · before and after', 'Quinn · 41.5 → 50.0'],
    ]);
    expect(reviewClippings(review, { ...closing, week: 52 }, [], () => 80, () => [])).toEqual([]);
  });
  it('takes the December clipping and lineage from this year and ignores the obsolete estimated start', () => {
    const r = { ...bill(0), champ: { kind: 'new' as const, name: 'Quinn', title: 'Belt' } };
    const g = career([r]);
    const review: YearReview = { ...recordWeek(undefined, bill(0)), profit: null, prestige: null,
      improved: { name: 'Quinn', from: 2, to: 4, bouts: 21 } };
    const clipping = reviewClippings(review, g.world, [r, bill(1)], () => 99, x => ['The bill for ' + x.week]);
    expect(clipping).toEqual([['The title', 'Dec. 20 · Quinn'], ['December’s clipping', 'The bill for 51']]);
  });
});
