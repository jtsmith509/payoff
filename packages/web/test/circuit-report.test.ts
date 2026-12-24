/** The Circuit Report (I474): what sold a town's tickets, against its last show, from what each week saved. */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, type HouseEffects } from '@payoff/engine';
import { NEW_GAME, PROMOTION } from '../src/scenarios';
import { weekReport, type MatchLine, type NightLine, type WeekReport } from '../src/report';
import { afterBell, roadWeek, tourLine, whyChanged } from '../src/screens/circuit-report';

const bout = (a: string, b: string, critic = 3): MatchLine => ({ slot: 'main', a, b, winner: a, finish: 'clean', critic, official: critic, minutes: 14, blowoff: false, broken: false });
const night = (attendance: number, x: Partial<NightLine> = {}): NightLine => ({
  day: 'Tue', town: 'Millbrook', townId: 'T-B', kind: 'loop', attendance, capacity: 2500, gate: attendance * 125, matches: [bout('Hal Boyle', 'Gus Becker')], ...x });
/** A week of nights with each night's saved reasons, and the matches behind the feuds' part. */
const week = (n: number, nights: Array<[NightLine, HouseEffects?]>, by?: number[]): WeekReport => ({
  week: n, label: '', nights: nights.map((x) => x[0]), cancelled: [], cashBefore: 0, cashAfter: 0,
  forecast: {
    ...(nights.some((x) => x[1]) ? { causes: { nights: nights.map((x) => [x[1] ?? {}]), power: {}, ...(by ? { by: nights.map(() => ({ heat: by })) } : {}) } } : {}),
  } }) as unknown as WeekReport;
const visit = (r: WeekReport, at = 0) => ({ r, n: r.nights[at]! });
const why = (now: WeekReport, was?: WeekReport) => whyChanged(visit(now), was && visit(was));

describe('why a town drew more or fewer than at its last show', () => {
  it('says the feuds did it when they sold more of the house than last time', () => {
    expect(why(week(9, [[night(1500), { heat: 500 }]]), week(8, [[night(1100), { heat: 120 }]]))).toEqual({
      kind: 'reasons', lines: ['The feuds on the bill sold 500 tickets here, against 120 last time.'] });
  });
  it('gives no reason to a change as small as a forecast’s own spread, an eighth either way', () => {
    const fed = week(8, [[night(1100), { heat: 120 }]]);
    expect(why(week(9, [[night(1230), { heat: 300 }]]), fed)).toEqual({ kind: 'even', lines: ['Nothing in it. A house moves that much by itself.'] });
    expect(why(week(9, [[night(1300), { heat: 340 }]]), fed).kind).toBe('reasons');
    const was = week(8, [[night(1000), {}]]);
    expect(why(week(9, [[night(1120), {}]]), was).kind).toBe('even');
    expect(why(week(9, [[night(870), {}]]), was).kind).toBe('unclear');
    expect(why(week(9, [[night(1000), {}]]), was).lines).toEqual(['The same house as last time.']);
  });
  it('says so when nothing on file explains it', () => {
    expect(why(week(9, [[night(780), {}]]), week(8, [[night(1000), {}]]))).toEqual({
      kind: 'unclear', lines: ['Nothing on file explains it. Two nights with the same bill can be a quarter apart by luck.'] });
    expect(why(week(9, [[night(600), {}]]), week(8, [[night(1000), {}]])).lines).toEqual(['Nothing on file explains it, and luck alone seldom moves a house this far.']);
  });
  it('leaves out a reason that pushed the other way, and one that grew only because the house did', () => {
    // Down 400 with the feuds selling more: the dearer ticket is the reason. The roles sold the same share both times.
    const now = week(9, [[night(1000, { gate: 200000 }), { heat: 300, sides: -60, price: -420, gate: 58000 }]]);
    const was = week(8, [[night(1400, { gate: 140000 }), { heat: 200, sides: -84 }]]);
    expect(why(now, was).lines).toEqual(['At $2.00 instead of $1.00, this show sold 420 fewer tickets and took $580 more.']);
  });
  it('a price measured against some other show is no reason for this change', () => {
    // The saved effect works back to $1.50; the road's last ticket was $1.25.
    const now = week(9, [[night(1000, { gate: 200000 }), { price: -300, gate: 5000 }]]);
    expect(why(now, week(8, [[night(1400), {}]])).kind).toBe('unclear');
  });
  it('keeps three, the strongest first', () => {
    const now = week(9, [[night(2000), { heat: 500, sides: 150, returns: 300, special: 200 }]]);
    const lines = why(now, week(8, [[night(900), {}]])).lines;
    expect(lines.slice(0, 3)).toEqual([
      'The feuds on the bill sold 500 tickets here; last time they made no difference to speak of.',
      'Returning wrestlers sold 300 tickets here; last time they made no difference to speak of.',
      'The special matches sold 200 tickets here; last time they made no difference to speak of.']);
    expect(lines.some((l) => l.includes('roles'))).toBe(false);
  });
  it('names what was missing this time, and what turned from a help to a cost', () => {
    expect(why(week(9, [[night(900), {}]]), week(8, [[night(1300), { heat: 380 }]])).lines).toEqual([
      'The feuds on the bill sold 380 tickets last time, and made no difference to speak of here.']);
    expect(why(week(9, [[night(900), { sides: -120 }]]), week(8, [[night(1300), { sides: 180 }]])).lines).toEqual([
      'The wrestlers’ roles cost 120 tickets here; last time they sold 180.']);
  });
  it('says what its reasons leave over', () => {
    const r = why(week(9, [[night(1600), { heat: 200 }]]), week(8, [[night(1000), {}]]));
    expect(r.lines).toEqual(['The feuds on the bill sold 200 tickets here; last time they made no difference to speak of.',
      'That leaves about 460 of the change unexplained.']);
  });
  it('leaves over nothing that luck would cover', () => {
    expect(why(week(9, [[night(1330), { heat: 200 }]]), week(8, [[night(1000), {}]])).lines).toHaveLength(1);
  });
  it('counts the tickets a broadcast sold in this town, and never calls a match given away free a mystery', () => {
    const tv = (offer: object) => ({ tv: { station: 'Channel 6', episode: { day: 'Mon' }, offer } }) as Partial<WeekReport>;
    const was = week(8, [[night(1000), {}]]);
    const sold = { ...week(9, [[night(1300), {}]]), ...tv({ form: 'challenge', show: { big: false, townId: 'T-B', week: 9 }, tickets: { count: 210, cents: 26250 } }) };
    expect(why(sold, was).lines).toEqual(['The broadcast on Channel 6 sold 210 tickets here; last time it made no difference to speak of.']);
    const elsewhere = { ...week(9, [[night(1300), {}]]), ...tv({ form: 'challenge', show: { big: false, townId: 'T-C', week: 9 }, tickets: { count: 210, cents: 26250 } }) };
    expect(why(elsewhere, was).kind).toBe('unclear');
    const free = tv({ form: 'match', tickets: { count: -190, cents: -23750 } });
    expect(why({ ...week(9, [[night(800), {}]]), ...free }, was)).toEqual({ kind: 'reasons', lines: ['The match Channel 6 showed free cost the road 190 tickets in all.'] });
    expect(why({ ...week(9, [[night(800, { day: 'Mon' }), {}]]), ...free }, was).kind).toBe('unclear');
    expect(why(week(9, [[night(1200), {}]]), { ...was, ...free }).lines).toEqual(['Last time, the match Channel 6 showed free cost the road 190 tickets in all.']);
  });
  it('knows a full hall hides how many more wanted in', () => {
    const full = night(2500);
    expect(why(week(9, [[full, { heat: 300 }]]), week(8, [[full, {}]]))).toEqual({ kind: 'full', lines: ['Sold out again. A full hall can’t show how many more wanted in.'] });
    expect(why(week(9, [[full, { heat: 700 }]]), week(8, [[night(1600), {}]])).lines).toEqual([
      'The feuds on the bill sold 700 tickets here; last time they made no difference to speak of.', 'The hall was full, so the bill may have drawn more than this.']);
  });
  it('a first show has nothing to set beside it, and an old week’s reasons are gone', () => {
    expect(why(week(1, [[night(900), {}]]))).toEqual({ kind: 'first', lines: ['The first show here on file. The next one can be set against it.'] });
    const bare = { ...week(8, [[night(1500)]]), forecast: undefined } as WeekReport;
    expect(why(week(9, [[night(1000), {}]]), bare)).toEqual({ kind: 'gone', lines: ['The books no longer keep that week’s reasons.'] });
  });
});

describe('what happened after the bell', () => {
  it('gives the best match and how the town’s interest went, never as a reason for the house', () => {
    const n = night(900, { matches: [bout('A Low', 'B Low', 2), bout('Hal Boyle', 'Gus Becker', 3.5)], buzz: { trend: 'up', finishes: false } });
    expect(afterBell(n, 'standard')).toBe('Hal Boyle vs Gus Becker was the best of the night, 3.5★. Interest in Millbrook rose this week.');
    expect(afterBell({ ...n, buzz: undefined, taste: { love: 1, hate: 0 } } as NightLine, 'standard')).toBe('Hal Boyle vs Gus Becker was the best of the night, 3.5★.');
  });
});

describe('the tour as a whole', () => {
  const towns = (...a: Array<[number, HouseEffects]>) => a.map(([k, e], i): [NightLine, HouseEffects] => [night(k, { town: `Town ${i}`, townId: `T${i}` }), e]);
  it('says once what sold every town, with the match that did most of it', () => {
    expect(tourLine(week(9, towns([1000, { heat: 200 }], [500, { heat: 130, sides: -20 }]), [0]))).toBe(
      'The feuds on the bill sold 330 of the road’s 1,500 tickets, Hal Boyle vs Gus Becker most of all.');
  });
  it('gives a cost its own words, and stays quiet under a twentieth of the road', () => {
    expect(tourLine(week(9, towns([1000, { heat: 200, settled: -90 }], [500, { settled: -30 }])))).toBe(
      'The feuds on the bill sold 200 of the road’s 1,500 tickets. Rematches the crowd had seen settled cost 120.');
    expect(tourLine(week(9, towns([1000, { heat: 60 }], [500, {}])))).toBeNull();
  });
});

describe('the road’s money against the Books', () => {
  const C = loadPinnedConstants();
  it('adds up to the saved nights, and the nights to the week, for twelve weeks', () => {
    let w = PROMOTION.start(5, C, undefined, { ...NEW_GAME, economy: { version: 2 } } as never).world;
    for (let k = 0; k < 12; k++) {
      const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }), rep = weekReport(w, r) as WeekReport, road = roadWeek(rep)!;
      const loop = rep.nights.filter((n) => n.kind === 'loop');
      expect(road.paid).toBe(loop.reduce((a, n) => a + n.attendance, 0));
      expect(road.gate).toBe(loop.reduce((a, n) => a + n.gate, 0));
      expect(road.net! + road.rest!).toBe(rep.cashAfter - rep.cashBefore);
      w = r.world;
    }
  });
  it('has no net to give for a week saved before nights kept one', () => {
    expect(roadWeek(week(3, [[night(900)]]))!.net).toBeNull();
    expect(roadWeek({ ...week(3, []), nights: [] })).toBeNull();
  });
});
