/** The Feuds tab in pictures (I532): each week on a feud's road, what the crowd wants, and the one thing to do about it. */
import { describe, expect, it } from 'vitest';
import { bookedSaid, dialArc, heatPlace, lastTime, nextStep, resultSaid, roadFlags, roadPlot, roadWeeks, saidName, settledSaid, snapHeat, straightBefore, trendOf, trendStill, wantSaid, weekSaid, type StepFacts } from '../src/feud-road';
import type { WeekReport } from '../src/report';

const NAMES: Record<string, string> = { A: 'Wade', B: 'Barlow' };
const short = (id: string) => NAMES[id] ?? id;
const TOWNS = ['Port Quinlan', 'Millbrook', 'Fairview', 'Cedar Falls', 'Lone Pine'];
interface M { winner?: string | null; finish?: string; minutes?: number; falls?: string; stip?: string; critic?: number | null; blowoff?: boolean; broken?: boolean; heat?: [number, number]; noIds?: true }
const match = (m: M) => ({ id: 'C-1', slot: 'main', a: 'Otto Wade', b: 'Buster Barlow', winner: m.winner === null ? null : (m.winner ?? 'A') === 'A' ? 'Otto Wade' : 'Buster Barlow', finish: m.finish ?? 'clean', minutes: m.minutes ?? 15, blowoff: m.blowoff ?? false,
  critic: m.critic === undefined ? 3 : m.critic, official: 3, broken: m.broken ?? false, ...(m.noIds ? {} : { ids: ['A', 'B'], ...(m.winner === null ? {} : { winnerId: m.winner ?? 'A' }) }), ...(m.falls ? { falls: m.falls } : {}), ...(m.stip ? { stip: m.stip } : {}), ...(m.heat ? { weekly: { heat: m.heat } } : {}) });
const other = { id: 'C-2', slot: 'semi', a: 'X', b: 'Y', winner: 'X', finish: 'clean', minutes: 9, blowoff: false, critic: 2, official: 2, broken: false, ids: ['X', 'Y'] };
/** A week on the road: `on` says what the pair did in each of the five towns, null for a night they didn't meet. */
const week = (n: number, on: (M | null)[], sat?: M) => ({ week: n, nights: [
  ...on.map((m, i) => ({ day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i], town: TOWNS[i], kind: 'loop', attendance: 500 + i, capacity: 600, gate: 1, matches: m ? [other, match(m)] : [other] })),
  ...(sat ? [{ day: 'Sat', town: 'Port Quinlan', kind: 'big', attendance: 3900, capacity: 4000, gate: 1, matches: [match(sat)] }] : [])] }) as unknown as WeekReport;
const five = (m: M): M[] => [m, m, m, m, m];
const pair = { key: 'A|B', a: 'A', b: 'B', names: ['Otto Wade', 'Buster Barlow'] as const };
const roads = (...rs: WeekReport[]) => roadWeeks(rs, 0, pair);

describe('a feud\'s road', () => {
  it('has a stop for each week they met, with the last night\'s result and what the week did to the heat', () => {
    const r = roads(week(9, five({ finish: 'dirty', heat: [1, 1.2] })), week(10, [null, null, null, null, null]), week(11, five({ winner: 'B', heat: [1.1, 1.5] })));
    expect(r.map((x) => [x.week, x.winner, x.from, x.heat, x.nights, x.loops])).toEqual([[9, 'A', 1, 1.2, 5, 5], [11, 'B', 1.1, 1.5, 5, 5]]);
  });

  it('starts where the feud did, and leaves out what came before', () => {
    expect(roadWeeks([week(3, five({})), week(9, five({}))], 5, pair).map((x) => x.week)).toEqual([9]);
  });

  it('takes the big show over the road when they met at both', () => {
    const [r] = roads(week(12, five({ finish: 'dirty' }), { winner: 'B', minutes: 20 }));
    expect(r).toMatchObject({ big: true, winner: 'B', town: 'Port Quinlan', attendance: 3900, day: 'Sat' });
  });

  it('reads an old report by the names it was billed under', () => {
    expect(roads(week(2, five({ winner: 'B', noIds: true })))[0]!.winner).toBe('B');
  });

  it('says a result in a few words, and never claims one the match didn\'t keep', () => {
    const say = (m: M) => resultSaid(roads(week(9, five(m)))[0]!, short);
    expect(say({ falls: '2-1', finish: 'dirty' })).toBe('Wade won two falls to one, the last one dirty');
    expect(say({ falls: '2-0', finish: 'clean' })).toBe('Wade won in straight falls');
    expect(say({ falls: '2-1', finish: 'dq' })).toBe('Wade won two falls to one, the last one by disqualification');
    expect(say({ winner: null, finish: 'draw', minutes: 20 })).toBe('nobody won in 20 minutes');
    expect(say({ winner: null, finish: 'draw', falls: '1-1', minutes: 60 })).toBe('nobody won in 60 minutes, a fall apiece');
    expect(say({ winner: null, finish: 'no_contest' })).toBe('it ended with no winner');
    expect(say({ finish: 'dq' })).toBe('Wade won by disqualification');
    expect(say({ broken: true, falls: '2-1' })).toBe('Wade won, and not the way it was booked');
  });

  it('says where the week was: every town, some of them, one, or the big show', () => {
    const at = (...n: (M | null)[]) => weekSaid(roads(week(9, n))[0]!, short);
    expect(at(...five({}))).toBe('in all five towns: Wade won clean');
    expect(at({}, null, {}, {}, null)).toBe('in three towns: Wade won clean');
    expect(at(null, {}, null, null, null)).toBe('in Millbrook: Wade won clean');
    expect(weekSaid(roads(week(9, [], {}))[0]!, short)).toBe('at the big show in Port Quinlan: Wade won clean');
  });

  it('speaks for the last night alone when the nights didn\'t end the same way', () => {
    expect(weekSaid(roads(week(9, [{}, {}, {}, {}, { winner: 'B' }]))[0]!, short)).toBe('on the last night, in Lone Pine: Barlow won clean');
  });
});

describe('what happened last', () => {
  const say = (now: number, ...rs: WeekReport[]) => lastTime(roads(...rs), now, short);
  it('tells last week as somebody would', () => {
    expect(say(10, week(9, five({ falls: '2-1', finish: 'dirty' })))).toBe('Last week Wade took it two falls to one in all five towns, the third one dirty.');
    expect(say(10, week(9, five({ winner: null, finish: 'draw', minutes: 20 })))).toBe('Last week they went the 20-minute limit in all five towns.');
    expect(say(10, week(9, [null, null, {}, null, null]))).toBe('Last week Wade beat Barlow clean in Fairview.');
    expect(say(10, week(9, [], { winner: 'B', finish: 'dirty' }))).toBe('Last week Barlow beat Wade dirty at the big show.');
    expect(say(10, week(9, five({ falls: '2-0' })))).toBe('Last week Wade took it in straight falls in all five towns.');
  });
  it('says so when they haven\'t met since', () => {
    expect(say(12, week(10, [{}, null, null, null, null]))).toBe('Wade beat Barlow clean two weeks ago in Port Quinlan. They haven\'t met since.');
  });
  it('notices when one of them wins every time, or nobody ever does', () => {
    const w = (n: number, m: M) => week(n, five(m));
    expect(say(12, w(9, {}), w(10, {}), w(11, {}))).toBe('Wade has won every week, and every time clean.');
    expect(say(12, w(9, {}), w(10, { finish: 'dirty' }), w(11, {}))).toBe('Last week Wade beat Barlow clean in all five towns. Wade has won every week.');
    const d = { winner: null, finish: 'draw', minutes: 20 };
    expect(say(12, w(9, d), w(10, d), w(11, d))).toBe('Last week they went the 20-minute limit in all five towns. Nobody has won in three weeks.');
  });
  it('has nothing to say about a feud with no match on file', () => { expect(say(4)).toBe(''); });
});

describe('what the crowd wants', () => {
  it('names the man who\'s owed, or says that anybody\'s clean win will do', () => {
    expect(wantSaid({ kind: 'size', favoured: 'B' }, short, 'him')).toBe('The crowd wants to see Barlow beat him clean.');
    expect(wantSaid({ kind: 'oldGuard', favoured: 'A' }, short, 'her')).toBe('The crowd wants to see Wade beat her clean.');
    expect(wantSaid({ kind: 'lastWord', favoured: 'A' }, short, 'him')).toBe('A clean finish settles it, whoever wins.');
    expect(wantSaid(null, short, 'him')).toBe('');
  });
});

describe('where they\'re booked', () => {
  it('says it in one line', () => {
    expect(bookedSaid(['Loop main', 'Sat main'], 'open')).toBe('Main event all week and on Saturday');
    expect(bookedSaid(['Loop semi', 'Sat main'], 'open')).toBe('Semi-final all week, main event on Saturday');
    expect(bookedSaid(['Loop 3rd'], 'open')).toBe('Third match all week');
    expect(bookedSaid(['Sat opener'], 'open')).toBe('Opener on Saturday');
    expect(bookedSaid([], 'before')).toBe('Not booked yet this week');
    expect(bookedSaid([], 'open')).toBe('Not booked this week');
  });
});

describe('the one thing to do this week', () => {
  const day = (w: number) => ({ 8: 'Feb. 23', 12: 'March 22', 17: 'April 26', 21: 'May 24' })[w] ?? `week ${w}`, monday = (w: number) => `the ${w}th`;
  const base: StepFacts = { now: 14, bigNow: false, hold: null, dropped: false, off: null, limit: null, story: 'size', stories: true, canDrop: true, weeks: 4, minWeeks: 4, owed: 0, next: 17, after: 21, date: 17, heat: 3.18, mine: false, stale: 20, booked: 'road', cards: 'open', rested: false, owedTo: 'Barlow', booker: 'Karl', opening: false };
  const step = (x: Partial<StepFacts>) => nextStep({ ...base, ...x }, day, monday);
  it('says so when the booker is resting them, not that they were forgotten', () => {
    const s = nextStep({ ...base, booked: null, rested: true }, String, String);
    expect([s.head, s.act]).toEqual([`${base.booker} is resting them`, 'book']);
    expect(s.body).toContain('promo');
  });
  it('saves a feud that\'s ready and still climbing', () => {
    expect(step({})).toEqual({ head: 'Save it for April 26', body: 'It\'s ready now, and still climbing. Until that night, nobody wins clean.', more: 'Karl has it at about 3.18 by then.', act: 'match' });
  });
  it('settles it on the night that\'s the last good one', () => {
    expect(step({ now: 8, bigNow: true, next: 8, after: 12, date: 8, stale: 11, booked: 'both' })).toMatchObject({ head: 'Settle it Saturday', body: 'The crowd tires of it the week of the 11th. The big show after this one is March 22.', act: 'big' });
    expect(step({ now: 8, bigNow: true, next: 8, after: 12, date: 8, stale: 8, booked: 'both' })).toMatchObject({ head: 'Settle it Saturday', body: 'It\'s past its peak, and it cools every week it runs.' });
    expect(step({ now: 8, bigNow: true, next: 8, after: 12, date: 8, stale: 20, mine: true, booked: 'both' })).toMatchObject({ head: 'Settle it Saturday', body: 'It\'s the night you picked.' });
    expect(step({ now: 8, bigNow: true, next: 8, after: 12, date: 8, stale: 20, booked: 'both' })).toMatchObject({ head: 'Settle it Saturday', body: 'It won\'t be any hotter by the next one.' });
  });
  it('holds a ready feud past a big show when a later one is hotter', () => {
    expect(step({ now: 8, bigNow: true, next: 8, after: 12, date: 12, stale: 14, booked: 'both' })).toMatchObject({ head: 'Save it for March 22', body: 'It\'s still climbing. Until that night, nobody wins clean.' });
  });
  it('wants a story before anything but a last good night', () => {
    expect(step({ story: null })).toEqual({ head: 'Say what it\'s about', body: 'It has heat and no story. Give it one, or let it go.', act: 'story', alt: 'drop' });
    expect(step({ story: null, canDrop: false })).toEqual({ head: 'Say what it\'s about', body: 'It has heat and no story yet.', act: 'story' });
    expect(step({ story: null, stories: false })).toMatchObject({ head: 'Save it for April 26' });
    expect(step({ story: null, now: 8, bigNow: true, next: 8, after: 12, date: 8, stale: 11, booked: 'both' })).toMatchObject({ head: 'Settle it Saturday' });
  });
  it('puts an idle one back on the card', () => {
    expect(step({ booked: null, story: 'lastWord' })).toEqual({ head: 'Put them back on the card', body: 'They aren\'t booked this week. An argument needs a promo between them most weeks.', act: 'book' });
    expect(step({ booked: null })).toMatchObject({ head: 'Put them back on the card', body: 'They aren\'t booked this week, and a feud cools when nobody\'s fighting it.', act: 'book' });
    expect(step({ booked: null, cards: 'past' })).toMatchObject({ head: 'They have the week off', act: null });
  });
  it('gives a young one time, and says how long', () => {
    expect(step({ weeks: 3, date: 21, next: 17 })).toMatchObject({ head: 'Give it one more week', body: 'Four weeks together and it\'s ready to settle. This one has had three.' });
    expect(step({ weeks: 1, date: 21, next: 17 })).toMatchObject({ head: 'Give it three more weeks', body: 'Four weeks together and it\'s ready to settle. This one has had one.' });
    expect(step({ weeks: 5, owed: 1, date: 21, next: 17 })).toMatchObject({ head: 'Give them one more match', body: 'It\'s had its weeks. They have to meet once more before it can be settled.' });
  });
  it('keeps the old guard\'s challenger waiting', () => {
    expect(step({ story: 'oldGuard', owedTo: 'Bruno', weeks: 2, next: 17 })).toMatchObject({ head: 'Keep Bruno waiting', body: 'A clean win for Bruno is the finish. The first night it could come is April 26.' });
    expect(step({ story: 'oldGuard', owedTo: 'Bruno' })).toMatchObject({ head: 'Keep Bruno waiting', body: 'A clean win for Bruno is the finish. Save it for April 26.', more: 'Karl has it at about 3.18 by then.' });
  });
  it('says when it\'s past its best, or has nowhere to go', () => {
    expect(step({ stale: 14 })).toMatchObject({ head: 'Settle it April 26', body: 'It\'s past its peak, and it cools every week it runs. That\'s the next big show.' });
    expect(step({ next: null, date: null })).toEqual({ head: 'There\'s no night left for it', body: 'No big show is left that it could be settled at.', act: 'drop' });
    expect(step({ next: null, date: null, limit: 'Wade leaves in week 15.' })).toMatchObject({ body: 'Wade leaves in week 15.' });
  });
  it('puts what stops it first', () => {
    expect(step({ hold: 'Barlow' })).toEqual({ head: 'Wait for Barlow', body: 'It can\'t build until they can both work.', act: null });
    expect(step({ dropped: true, hold: 'Barlow' })).toEqual({ head: 'It\'s over', body: 'It ends when the week runs.', act: 'undo' });
    expect(step({ off: 'They missed week 13.' })).toEqual({ head: 'Get it back on track', body: 'They missed week 13. Nothing more is booked for it until you do.', act: 'reschedule', alt: 'drop' });
  });
  it('sends you to the Office while the cards are still closed', () => {
    expect(step({ booked: null, cards: 'before' })).toMatchObject({ head: 'Save it for April 26', act: 'office' });
  });
  it('speaks of your own date as yours', () => {
    expect(step({ mine: true, date: 21, heat: 3.4 })).toEqual({ head: 'Save it for May 24', body: 'That\'s the night you picked. Until then, nobody wins clean.', more: 'Karl has it at about 3.40 by then.', act: 'match' });
  });
  it('lets a story picked this week stand', () => {
    expect(step({ opening: true, weeks: 2 })).toMatchObject({ head: 'Give it two more weeks' });
  });
});

describe('settled feuds', () => {
  const end = (m: M, ...before: M[]) => { const r = roads(...before.map((x, i) => week(4 + i, five(x))), week(12, [], { blowoff: true, ...m })); return settledSaid(r.at(-1)!, r.slice(0, -1), { a: 'A', b: 'B' }, short); };
  it('says how it ended, each from its own facts', () => {
    expect(end({ stip: 'llt', minutes: 19 })).toBe('Ran Barlow out of town in 19 minutes.');
    expect(end({ minutes: 31 })).toBe('Beat Barlow clean in 31 minutes.');
    expect(end({ minutes: 12 })).toBe('Beat Barlow clean.');
    expect(end({ minutes: 20, stip: 'cage' })).toBe('Beat Barlow clean in the cage.');
    expect(end({ falls: '2-1', minutes: 40 })).toBe('Beat Barlow two falls to one.');
    expect(end({ finish: 'dirty' })).toBe('Beat Barlow dirty.');
    expect(end({ finish: 'dq' })).toBe('Beat Barlow by disqualification.');
    expect(end({ winner: null, finish: 'draw', minutes: 30 })).toBe('Went 30 minutes with Barlow, and nobody won.');
  });
  it('remembers what came before when it was all draws, or all the other man\'s', () => {
    const d = { winner: null, finish: 'draw' };
    expect(end({}, d, d, d)).toBe('Beat Barlow clean after three weeks of draws.');
    expect(end({}, { winner: 'B' }, { winner: 'B' }, { winner: 'B', finish: 'dirty' })).toBe('Beat Barlow clean after losing for three weeks.');
  });
});

describe('the gauge and the road', () => {
  it('sets heat on the letters\' own scale, 1 at the bottom and 6 at the top', () => {
    expect(heatPlace(1)).toBe(0);
    expect(heatPlace(6)).toBe(100);
    expect(heatPlace(9)).toBe(100);
    expect(heatPlace(2.68)).toBeCloseTo(55, 0);
  });
  it('tells Champion no more than the letter does', () => {
    expect(snapHeat(2.68)).toBe(snapHeat(2.7));
    expect(snapHeat(1)).toBeGreaterThan(1);
    expect(heatPlace(snapHeat(5.99))).toBeLessThanOrEqual(100);
  });
  it('draws an arc between two points on the dial', () => {
    expect(dialArc(0, 100, 46)).toMatch(/^M[\d.-]+ [\d.-]+ A46 46 0 1 1 [\d.-]+ [\d.-]+$/);
    expect(dialArc(50, 60, 46)).toContain(' 0 0 1 ');
  });
  it('says which way it\'s going', () => {
    expect(trendOf(2.68, 2.51)).toEqual({ dir: 'up', by: 0.17 });
    expect(trendOf(1.12, 1.21).dir).toBe('down');
    expect(trendOf(2, 2.001).dir).toBe('flat');
    expect(trendOf(2, null)).toEqual({ dir: 'flat', by: 0 });
  });
  it('names a man with a title the way a sentence would', () => {
    expect([saidName('The Iron Cobra', 'Iron Cobra'), saidName('"Mad Dog" Otto Wade', 'Wade')]).toEqual(['the Iron Cobra', 'Wade']);
    const masked = (id: string) => (id === 'A' ? 'the Gladiator' : 'Wade');
    expect(lastTime(roads(week(9, five({})), week(10, five({})), week(11, five({}))), 12, masked)).toBe('The Gladiator has won every week, and every time clean.');
  });
  it('counts only the weeks straight before the end as what led to it', () => {
    const r = roads(week(3, five({})), week(6, five({})), week(7, five({})), week(8, five({}), { winner: 'B' }));
    expect(straightBefore(r).map((x) => x.week)).toEqual([6, 7]);
    expect(straightBefore([])).toEqual([]);
  });
  it('keeps every stop, show and date inside the plot, in order', () => {
    const p = roadPlot({ weeks: [{ week: 9, heat: 1.2, from: 1 }, { week: 10, heat: 1.5, from: 1.2 }, { week: 13, heat: 2.6, from: 1.4 }], now: 14, stale: 20, shows: [8, 12, 17, 21, 25], date: { week: 17, heat: 3.2 } });
    expect(p.shows).toEqual([17, 21]);
    const xs = [9, 10, 13, 14, 17, 20, 21].map(p.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(xs[0]).toBeGreaterThan(0);
    expect(xs.at(-1)).toBeLessThanOrEqual(100);
    for (const h of [1, 1.2, 2.6, 3.2]) { expect(p.y(h)).toBeGreaterThanOrEqual(0); expect(p.y(h)).toBeLessThanOrEqual(100); }
    expect(p.y(3.2)).toBeLessThan(p.y(1.2));
    // A gap in the road is drawn where the heat went, not as a straight line over it.
    expect(p.points).toContainEqual([12, 1.4]);
  });
  it('still has a scale for a feud with a single week and nothing ahead', () => {
    const p = roadPlot({ weeks: [{ week: 51, heat: 1.05, from: 1 }], now: 52, stale: null, shows: [], date: null });
    expect(p.x(51)).toBeGreaterThan(0);
    expect(p.x(52)).toBeLessThanOrEqual(100);
  });
  it('a feud is new in its first week only: with no figure for last week, an older one says nothing', () => {
    expect(trendStill(null, 0)).toBe('new');
    expect(trendStill(null, 1)).toBe('new');
    expect(trendStill(null, 3)).toBeNull();
    expect(trendStill(1.5, 3)).toBe('holding');
  });
  it('a career begun before heat was kept week by week stands its faces at tonight\'s heat, and draws no past it never saw', () => {
    const p = roadPlot({ weeks: [{ week: 9, heat: null, from: null }, { week: 10, heat: null, from: null }], now: 11, stale: 20, shows: [12], date: { week: 12, heat: 2 }, today: 1.9 });
    expect(p.kept).toBe(false);
    expect(p.points).toEqual([[9, 1.9], [10, 1.9]]);
    expect(roadPlot({ weeks: [{ week: 9, heat: null, from: null }, { week: 10, heat: 1.5, from: 1.2 }], now: 11, stale: 20, shows: [12], date: null, today: 1.9 }).kept).toBe(true);
  });
  it('carries a week with no estimate on at the level beside it', () => {
    const p = roadPlot({ weeks: [{ week: 9, heat: null, from: null }, { week: 10, heat: 1.5, from: 1.2 }], now: 11, stale: 20, shows: [12], date: null });
    expect(p.points[0]).toEqual([9, 1.2]);
  });
});

describe('the dates under a feud\'s road', () => {
  const shows = [17, 21, 25, 30, 34, 38, 43, 47, 51], x = (w: number) => 10 + (85 * (w - 14)) / 37;
  it('always says the night it ends, and drops the dates that would run into another', () => {
    const f = roadFlags(shows, 51, x);
    expect(f.find((q) => q.week === 51)).toEqual({ week: 51, wide: false });
    f.forEach((a, i) => f.slice(i + 1).forEach((b) => expect(Math.abs(x(a.week) - x(b.week))).toBeGreaterThanOrEqual(13)));
    const phone = f.filter((q) => !q.wide);
    phone.forEach((a, i) => phone.slice(i + 1).forEach((b) => expect(Math.abs(x(a.week) - x(b.week))).toBeGreaterThanOrEqual(30)));
    expect(phone.length).toBeGreaterThan(1);
  });
  it('keeps every date on a short road, and the soonest when nothing is picked', () => {
    expect(roadFlags([17, 21, 25], 21, (w) => 4 * (w - 10)).map((q) => q.week)).toEqual([17, 21, 25]);
    expect(roadFlags([17, 18], null, (w) => w).map((q) => q.week)).toEqual([17]);
    expect(roadFlags([], null, (w) => w)).toEqual([]);
  });
});
