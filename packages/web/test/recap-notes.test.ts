import { packRating, type WeekReport } from '../src/report';
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { restingCauses, paperPicks, firstCause, audienceText, stationTerms, recapNotes, type RecapWeek } from '../src/recap-notes';

const PINNED = loadPinnedConstants();

/** A played week with nothing in it but what a test gives it. */
const week = (x: Partial<RecapWeek> = {}): RecapWeek => ({ nights: [], feudsEnded: [], cancelled: [], ...x });
const bout = (a: string, b: string) => ({ a, b, winner: a, finish: 'clean', stars: 2.5, decisive: true });
const ep = (x: Partial<NonNullable<NonNullable<RecapWeek['tv']>['episode']>> = {}) => ({
  day: 'Mon', town: 'Port Quinlan', pickedBy: 'booker' as const, bout: bout('Sid Tully', 'The Midnight Condor'), interview: null, audience: 18, production: 60000, rights: 140000, ...x });

describe('Play Ahead\'s notes for a skipped week (Version 225: it said nothing of the TV market)', () => {
  it('keeps the notes it gave before: broken finishes, ended feuds, cancellations, titles, plans', () => {
    const r = week({
      nights: [{ day: 'Tue', matches: [{ a: 'A', b: 'B', broken: true }, { a: 'C', b: 'D', broken: false }] }],
      feudsEnded: [{ a: 'A', b: 'B', how: 'blowoff' }, { a: 'E', b: 'F', how: 'apart' }],
      cancelled: ['Fri · Lone Pine'], title: ['The Weasel is champion'], plans: [{ met: true, why: 'a clean win' }],
    });
    expect(recapNotes(r, 20.5)).toEqual(['Friday’s show in Lone Pine was called off, for want of wrestlers', 'Tue: A vs B, broken finish', 'A vs B blown off', 'E vs F ended', 'The Weasel is champion', 'your plan kept: a clean win']);
  });
  it('says what a station aired and how it drew against the station\'s bar', () => {
    expect(recapNotes(week({ tv: { station: 'Channel 6', episode: ep() } }), 20.5)).toEqual(['Channel 6 aired Sid Tully vs The Midnight Condor: audience 18.0, under the 20.50 it wants']);
    expect(recapNotes(week({ tv: { station: 'Channel 6', episode: ep({ audience: 21, bout: null, interview: { name: 'Red Gil Boyle', talk: 0.6 } }) } }), 20.5))
      .toEqual(['Channel 6 aired an interview with Red Gil Boyle: audience 21.0, over the 20.50 it wants']);
  });
  it('says what a broadcast was for and how it went, when it had an offer (I439)', () => {
    const offer = { reason: 'feud' as const, form: 'challenge' as const, names: ['C1', 'C2'], result: 'fire' as const, hoped: [0, 0.2] as const, flopChance: 0.2, did: { heat: 0.3 } };
    const names: Record<string, string> = { C1: 'Boyle', C2: 'Becker' };
    expect(recapNotes(week({ tv: { station: 'Channel 6', offer, episode: ep({ audience: 21, bout: null }) } }), 20.5, {}, (id) => names[id]!))
      .toEqual(['Channel 6, Boyle calls out Becker: caught fire, audience 21.0, over the 20.50 it wants']);
  });
  it('a network hour has no bar and can carry two bouts', () => {
    expect(recapNotes(week({ tv: { station: 'The Meridian Broadcasting Company', network: true, episode: ep({ second: bout('Rocky Oakes', 'Abe Slade') }) } }), 20.5))
      .toEqual(['The Meridian Broadcasting Company aired Sid Tully vs The Midnight Condor and Rocky Oakes vs Abe Slade: audience 18.0']);
  });
  it('gives the station\'s review or renewal', () => {
    const review = { kind: 'renewal' as const, score: 19.8, bar: 20.5, ok: false, episodes: 6, early: 0, late: 0 };
    expect(recapNotes(week({ tv: { station: 'Channel 6', review } }), 20.5)).toEqual(['Channel 6 isn’t renewing. The audience averaged 19.80 against the 20.50 it asked for, and this week’s broadcast was the last']);
    expect(recapNotes(week({ tv: { station: 'Channel 6', review: { ...review, score: 21, ok: true } } }), 20.5)).toEqual(['Channel 6\'s renewal: 21.00 against the 20.50 it wants, met']);
    expect(recapNotes(week({ tv: { station: 'Channel 6', review: { ...review, kind: 'review', score: 21, ok: true } } }), 20.5)).toEqual(['Channel 6\'s review: 21.00 against the 20.50 it wants, met']);
  });
  it('carries the networks\', the visitor\'s and the town\'s lines, without their full stops', () => {
    expect(recapNotes(week({ bids: ['The Meridian Broadcasting Company wrote back: no counter.'], visitor: ['Vane drew 2,400 in Port Adair.'], town: ['Abe Slade left town until week 30'] }), 20.5))
      .toEqual(['The Meridian Broadcasting Company wrote back: no counter', 'Vane drew 2,400 in Port Adair', 'Abe Slade left town until week 30']);
  });
  it('keeps a line\'s closing p.m. (Version 225 review)', () => {
    expect(recapNotes(week({ bids: ['The office countered for the earlier slot, Saturday 10:00–10:30 p.m.'] }), 20.5))
      .toEqual(['The office countered for the earlier slot, Saturday 10:00–10:30 p.m.']);
  });
  it('shows the audience precisely enough to agree with over or under (Version 225 review: 20.5, under the 20.50)', () => {
    expect(audienceText(18, 20.5)).toBe('18.0');
    expect(audienceText(20.5, 20.5)).toBe('20.5');
    expect(audienceText(20.46, 20.5)).toBe('20.46');
    expect(audienceText(20.497, 20.5)).toBe('20.497');
    expect(recapNotes(week({ tv: { station: 'Channel 6', episode: ep({ audience: 20.46 }) } }), 20.5)).toEqual(['Channel 6 aired Sid Tully vs The Midnight Condor: audience 20.46, under the 20.50 it wants']);
  });
  it('uses none of the era\'s wrong words', () => {
    const all = recapNotes(week({ tv: { station: 'Channel 6', episode: ep(), review: { kind: 'review', score: 21, bar: 20.5, ok: true, episodes: 3, early: 0, late: 0 } } }), 20.5).join(' ');
    expect(all).not.toMatch(/episode|taped|pilot fee|audition/i);
  });
});

it('calls a practice review an early look, then judges the deciding episode against its own target', () => {
  const review = { kind: 'review' as const, score: 18.99, bar: 20.5, ok: false, episodes: 7, early: 0, late: 0 };
  const trial = recapNotes(week({ tv: { station: 'Channel 6', episode: ep(), review } }), 20.5, { trial: true }).join(' ');
  expect(trial).toMatch(/early look.*18.99.*no effect on renewal/i);
  expect(trial).not.toMatch(/missed|under the/);
  const last = recapNotes(week({ tv: { station: 'Channel 6', episode: ep({ audience: 19.84 }),
    review: { ...review, kind: 'renewal', score: 20.51, ok: true } } }), 20.5, { needed: 19.78 }).join(' ');
  expect(last).toMatch(/19.8.*19.78.*needed/);
  expect(last).not.toMatch(/under the 20.50/);
});

it('uses the station’s own counting window, even after later broadcasts', () => {
  const reviews = [
    { week: 20, kind: 'review' as const, counted: 0, bar: 20.5 },
    { week: 26, first: 21, kind: 'renewal' as const, counted: 6, bar: 20.5 },
  ];
  const episodes = [20, 21, 22, 23, 24, 25, 26, 27].map(week => ({ week, audience: week > 20 && week < 26 ? 20.7 : 19.6 }));
  expect(stationTerms({ reviews, episodes }, 20)).toEqual({ trial: true });
  expect(stationTerms({ reviews, episodes }, 26)).toEqual({ needed: 19.5 });
  expect(stationTerms({ reviews, episodes }, 25)).toEqual({});
});

describe('the first takeaway (I481)', () => {
  it('keeps gate and crowd together, and gives a quarter-star loss to luck only in the absence of a booking cause', () => {
    const night = { town: 'Millbrook', day: 'Tue', attendance: 500, capacity: 2500, gate: 55000, matches: [bout('Sid Tully', 'The Midnight Condor')] };
    const read = (house: {price?: number; gate?: number}, ratings: { luck: number; heat?: number }[]) =>
      firstCause({ week: 1, nights: [night], forecast: { causes: { nights: [[house, ...ratings.map(packRating)]], power: {} } } } as unknown as WeekReport, [], PINNED);
    expect(read({ price: 100, gate: -20000 }, [{ luck: -40 }])).toBe('Millbrook. At $1.10 instead of $1.88, this show sold 100 extra tickets and took $200 less.');
    expect(read({}, [{ luck: -40 }])).toMatch(/Tully.*Condor.*luck.*0.40/);
    expect(read({}, [{ luck: -40, heat: 28 }])).toMatch(/feud.*0.28/);
  });
});

describe('the two-week rest (I481)', () => {
  const reported = (week: number, house: Record<string, number>, rows: Parameters<typeof packRating>[0][]) => ({
    week, nights: [{ day: 'Tue', town: 'Fairview', attendance: 500, capacity: 800, gate: 50000,
      matches: rows.map((_, i) => ({ ...bout('Sid Tully', 'Rival ' + i), minutes: 20, critic: 2.5, ids: ['A', 'B' + i] })) }],
    forecast: { causes: { nights: [[house, ...rows.map(packRating)]], power: {} } },
  } as unknown as WeekReport);
  it('takes one cause and one subject per side, rests the lead in both columns and never totals lifts', () => {
    const a = reported(4, { price: 100, gate: -22500, sides: 30 }, [{ heat: 85, sides: 40 }, { heat: 70, pace: 35 }]);
    const b = reported(5, { price: 100, gate: -22500, sides: 30 }, [{ heat: 85, sides: 40 }]);
    const top = paperPicks(a, [], false, PINNED);
    expect(top.up.map(x => x.key)).toEqual(['heat', 'pace']);
    // A cut that sold more seats for less money didn't work (I516).
    expect(top.down.map(x => x.key)).toEqual(['price']);
    expect(top.down[0]!.reason).toMatch(/100 extra tickets and took \$225 less/);
    expect(paperPicks(b, [a], false, PINNED).up.map(x => x.key)).toEqual(['sides']);
    expect(paperPicks({ ...b, week: 7 }, [a], false, PINNED).up[0]?.key).toBe('heat');
  });
  it('says a match or a hall once, in the list that matters more, with the other reason beside it (I502)', () => {
    const a = reported(1, { price: -60, gate: -3000, heat: 90 }, [{ pace: 150, sides: -38 }, { partner: -110, heat: 40 }]);
    const { up, down } = paperPicks(a, [], false, PINNED);
    const names = (xs: typeof up) => xs.map((x) => x.fact);
    expect(names(up).filter((x) => names(down).includes(x))).toEqual([]);
    expect(up[0]).toMatchObject({ key: 'pace', reason: 'The pace over 20 minutes added 1.50★. But the wrestlers’ roles cost 0.38★.' });
    expect(down[0]).toMatchObject({ key: 'partner', reason: 'The gap between the two wrestlers cost 1.10★. But the feud added 0.40★.' });
    expect(up[1]!.reason).toMatch(/90 more paid\. But at \$1\.00 instead of \$0\.95, this show sold 60 fewer tickets and took \$30 less\./);
    expect(paperPicks(a, [], true, PINNED).up.every((x) => x.reason === '')).toBe(true);
  });
  it('gives bad luck no remedy, hides all explanations on Champion and never invents one on an old paper', () => {
    const a = reported(1, {}, [{ luck: -95, time: -40 }, { luck: -36 }]);
    expect(paperPicks(a, [], false, PINNED).down.map(x => x.action)).toEqual(['time', null]);
    expect(paperPicks(a, [], true, PINNED).down.every(x => !x.reason && !/heat|luck/i.test(x.fact))).toBe(true);
    expect(paperPicks({ ...a, forecast: undefined }, [], false, PINNED)).toEqual({ up: [], down: [] });
  });
});

it('rests both leads across the circuit even if every pairing changes, and falls back when nothing else qualifies', () => {
  const make = (week: number) => ({
    week, nights: [{ town: 'Town ' + week, attendance: 500, capacity: 800, matches: [
      { a: 'First ' + week, b: 'Second', weekly: { heat: [1.5, 1.8] } }] }],
    forecast: { causes: { nights: [[{ heat: 120 }, packRating({ time: -75 })]], power: {} } },
  } as unknown as WeekReport);
  const g = [1, 2, 3, 4].map(make);
  for (const r of g) r.forecast!.causes!.rest = restingCauses(r.week, g);
  expect(firstCause(g[2]!, [g[1]!], PINNED)).toBeNull(); // The first report is now archived.
  expect(firstCause(g[0]!, [], PINNED)).toMatch(/Town 1.*First 1.*Second.*120 more paid/);
  expect(firstCause(g[1]!, g, PINNED)).toBeNull();
  expect(firstCause(g[2]!, g, PINNED)).toBeNull();
  expect(firstCause(g[3]!, g, PINNED)).toMatch(/Town 4.*First 4.*Second/);
  expect(paperPicks(g[1]!, g, false, PINNED)).toEqual({ up: [], down: [] });
});
