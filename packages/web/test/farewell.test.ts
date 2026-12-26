import { describe, expect, it } from 'vitest';
import { farewell, money } from '../src/farewell';
import { ordinal } from '../src/paper-tell';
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

/** A career of road nights in one hall, one match a night: who won, or null for a draw. A week holds five of them. */
const NAMES: Record<string, string> = { a: '"Dutch" Ted Reed', b: 'The Golden Quinn', c: 'Al Holt', d: 'Gus Marsh', e: 'Len Pike', f: 'Cy Wade' };
const nightly = (results: { ids: [string, string]; win: string | null; dq?: true; kind?: 'tentpole'; belt?: string | null }[], folded = false) => {
  const weeks: WeekReport[] = [];
  results.forEach((r, i) => {
    const week = Math.floor(i / 5) + 1, big = r.kind === 'tentpole';
    if (!weeks[week - 1]) weeks.push({ ...bill(0), week, nights: [] });
    weeks[week - 1]!.nights.push({ day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i % 5]!, town: 'Millbrook', townId: 'T-B', kind: big ? 'tentpole' : 'loop', capacity: 2500, attendance: 900, gate: 90000,
      matches: [{ slot: 'main', a: NAMES[r.ids[0]]!, b: NAMES[r.ids[1]]!, winner: r.win && NAMES[r.win]!, ids: r.ids, ...(r.win ? { winnerId: r.win } : {}), finish: r.dq ? 'dq' : r.win ? 'clean' : 'draw',
        minutes: 14, critic: 3, official: 3, broken: false, blowoff: false, ...(r.belt !== undefined ? { belt: { from: r.belt, to: r.win, holder: r.win } } : {}) }] } as never);
  });
  const g = career(weeks), belts = results.flatMap((r, i) => r.belt !== undefined && r.win ? [{ holder: r.win, won: Math.floor(i / 5) + 1, day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i % 5] }] : []);
  return { ...g, world: { ...g.world, status: folded ? 'folded' : 'running', wrestlers: {}, characters: Object.fromEntries(Object.entries(NAMES).map(([id, name]) => [id, { name }])),
    promotion: { ...g.world.promotion, title: belts.length ? { holder: belts.at(-1)!.holder, lineage: belts } : null } } } as unknown as Save;
};
const many = <T>(n: number, x: (i: number) => T) => Array.from({ length: n }, (_, i) => x(i));

describe('a big count in order', () => {
  it('has its comma: the last show is the 2,079th', () => {
    expect([2079, 1002, 212, 201].map(ordinal)).toEqual(['2,079th', '1,002nd', '212th', '201st']);
  });
});

describe('what the last paper leads with', () => {
  it('is the oddest thing in the record: a champion who mostly lost', () => {
    const f = farewell(nightly([...many(150, i => ({ ids: ['a', 'bcdef'[i % 5]!] as [string, string], win: i % 5 ? 'bcdef'[i % 5]! : 'a' })), { ids: ['a', 'b'], win: 'a', belt: 'b' }], true));
    expect(f.headline).toBe('He won 31 of 151, and he’s the champion');
    expect(f.lead!.text[0]).toContain('Reed worked 151 matches here and won 31 of them.');
    expect(f.lead!.text[0]).toContain('beat The Golden Quinn, and took the belt off him.');
  });
  it('says a name in full once and then the way a paper would', () => {
    const f = farewell(nightly([...many(60, i => ({ ids: ['a', 'bcdef'[i % 5]!] as [string, string], win: 'bcdef'[i % 5]! })), { ids: ['a', 'c'], win: 'a' }], true));
    const run = [f.lead, ...f.side].find(s => s?.form === 'losing run')!;
    expect(run.head).toBe('"Dutch" Ted Reed lost sixty in a row and kept turning up');
    expect(run.text[0]).toContain('he beat Al Holt in Millbrook. Holt has never explained it.');
  });
  it('never puts two stories about the same two people side by side', () => {
    const f = farewell(nightly(many(120, i => ({ ids: ['a', 'b'] as [string, string], win: i % 3 ? 'a' : 'b' })), true));
    const said = [f.lead!, ...f.side];
    expect(new Set(said.map(s => s.form)).size).toBe(said.length);
    said.forEach((s, i) => said.slice(i + 1).forEach(t => expect(s.about.some(id => t.about.includes(id))).toBe(false)));
  });
});

describe('the wall', () => {
  it('says “he” only of whoever the line above is about', () => {
    // The Golden Quinn loses two Classics running, the second to a man who hardly ever wins.
    const year = (win: string) => [...many(255, i => ({ ids: ['c', 'b'] as [string, string], win: i % 5 ? 'b' : 'c' })), { ids: [win, 'b'] as [string, string], win, kind: 'tentpole' as const }];
    const f = farewell(nightly([...year('a'), ...year('c'), ...many(60, () => ({ ids: ['d', 'e'] as [string, string], win: 'd' }))]));
    const lost = f.wall.find(w => w.kind === 'Classic lost again')!;
    expect(lost.text).toBe('The Golden Quinn loses the Classic again.');
    expect(lost.sub).toBe('Al Holt won 103 of 511 here.');
  });
  it('names the other wrestler when the line above names only one', () => {
    const f = farewell(nightly([...many(10, i => ({ ids: ['a', 'b'] as [string, string], win: i % 2 ? 'a' : 'b' })), { ids: ['a', 'b'], win: 'b', kind: 'tentpole', belt: null }, ...many(60, i => ({ ids: ['d', 'e'] as [string, string], win: i % 2 ? 'd' : 'e' }))], true));
    const first = f.wall.find(w => w.text.includes('first champion'))!;
    expect(first.text).toBe('The Golden Quinn is the first champion.');
    expect(first.sub).toBe('He met "Dutch" Ted Reed eleven times. This was the last.');
  });
  it('hangs a different picture each year, and never repeats a kind of line', () => {
    const reports = many(8, y => ({ ...bill(y), nights: [{ ...bill(y).nights[0]!, matches: [{ ...bill(y).nights[0]!.matches[0]!, a: 'Reed ' + y, b: 'Quinn ' + y, winner: 'Quinn ' + y, ids: ['a' + y, 'b' + y] as [string, string], winnerId: 'b' + y }] }] }));
    const hung = farewell(career(reports)).wall.filter(w => w.bout);
    expect(hung.length).toBeGreaterThanOrEqual(3);
    expect(new Set(hung.map(w => w.shot)).size).toBe(hung.length);
    expect(new Set(hung.map(w => w.kind)).size).toBe(hung.length);
  });
});

describe('the last edition of a promotion that closed', () => {
  it('says each thing once: the price, the losing weeks and the money it opened with', () => {
    const g = nightly(many(120, i => ({ ids: ['a', 'b'] as [string, string], win: i % 3 ? 'a' : 'b' })), true);
    g.reports.forEach((r, i) => { r.cashBefore = 50000_00 - i * 1000_00; r.cashAfter = r.cashBefore - 1000_00 - (i % 4) * 500_00; });
    const f = farewell(g), all = [f.loss, ...[f.lead!, ...f.side].flatMap(s => [s.head, ...s.text])].join(' ');
    expect(f.side.map(s => s.form)).toContain('money');
    for (const once of [/most nights/g, /lost money/g, /\$50,000/g]) expect(all.match(once) ?? []).toHaveLength(1);
    expect(all).toMatch(/The worst week lost \$2,500\./);
  });
});

describe('a promotion that closed in its first week', () => {
  const f = farewell(nightly(many(5, i => i < 4 ? { ids: ['a', 'b'] as [string, string], win: 'a' } : { ids: ['c', 'd'] as [string, string], win: 'c' }), true)), said = [f.lead!, ...f.side], words = [...said.flatMap(s => [s.head, ...s.text]), f.loss].join('\n');
  it('still has three stories beside the lead, none told twice', () => {
    expect(f.side).toHaveLength(3);
    expect(new Set(said.map(s => s.form)).size).toBe(4);
  });
  it('counts one week as one', () => {
    expect(words).toContain('four times in one week');
    expect(words).not.toMatch(/one weeks|every week|won 0|The worst week/);
    expect(words).toContain('won them all');
  });
});

describe('the biggest house of a promotion that closed', () => {
  it('is told once, though it was also the nearest to a full one', () => {
    const g = nightly(many(120, i => ({ ids: ['a', 'b'] as [string, string], win: i % 3 ? 'a' : 'b' })), true);
    g.reports.at(-1)!.nights.at(-1)!.attendance = 61;
    const f = farewell(g), said = [f.lead!, ...f.side];
    expect(said.map(s => s.form)).toContain('first and last house');
    expect(said.filter(s => /\b900\b/.test([s.head, ...s.text].join(' ')))).toHaveLength(1);
  });
});

describe('the last edition', () => {
  it('counts both sides and changes subjects even when the same two worked eight Classics', () => {
    const f = farewell(career(Array.from({ length: 8 }, (_, i) => unpackWeek(packWeek(bill(i))))));
    expect(f.wall).toHaveLength(8);
    expect(f.wall.filter(w => w.bout)).toHaveLength(3);
    expect(f.wall.every((w, i) => w.kind !== f.wall[i - 1]?.kind)).toBe(true);
    expect(f.people[0]).toMatchObject({ id: 'b', nights: 8, wins: 8 });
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
