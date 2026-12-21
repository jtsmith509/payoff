import { describe, expect, it } from 'vitest';
import { boutGroups, weeklyLine, business, loopLead, majorNews, seriesOf } from '../src/courier';
import type { MatchLine, NightLine } from '../src/report';

const top: MatchLine = { id: 'card-6', slot: 'main', a: 'Lefty Logan', b: 'Otto Rourke', winner: 'Lefty Logan', finish: 'dq', minutes: 15,
  ids: ['L', 'R'], winnerId: 'L', blowoff: false, critic: 2.5, official: 3, broken: false };
const towns = ['Port Quinlan', 'Millbrook', 'Fairview', 'Cedar Falls', 'Lone Pine'];
const nights: NightLine[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => {
  const attendance = [4000, 1308, 800, 398, 142][i]!;
  return { day, kind: 'loop', town: towns[i]!, capacity: [4000, 2400, 1600, 1200, 600][i]!, attendance, gate: 225 * attendance, matches: [{ ...top }] };
});
const changed = (patch: Partial<MatchLine>) => nights.map((n, i) => i === 2 ? { ...n, matches: [{ ...top, ...patch }] } : n);

describe('the Courier reads each night on the bill', () => {
  it('names the disqualified wrestler and contrasts the real houses, with separate business and critic figures', () => {
    expect(loopLead(nights)).toEqual({ headline: 'Rourke disqualified five nights running', lead: 'Lefty Logan took the whole series. All 4,000 seats were full in Port Quinlan, but only 142 fans came out in Lone Pine.' });
    expect(seriesOf(nights)?.critic).toBe('Critic · 2.5 stars on average');
    expect(business(nights, 61600)).toBe('6,648 paid · $14,958 gate · +$616 net');
    expect(business(nights, -1)).toContain('−$0.01 net');
    expect(loopLead(nights.slice(1))?.headline).toBe('Rourke disqualified four nights running');
    expect(loopLead(nights.slice(0, 1))).toBeNull();
    expect(loopLead([{ ...nights[0]!, matches: [top, top, top] }])).toBeNull();
  });
  it('rejects changes in opponents, outcome, finish, a broken result or a gap even when the same card ID ran', () => {
    for (const patch of [{ ids: ['L', 'S'] as [string, string] }, { b: 'Sam Hale' }, { winner: 'Otto Rourke', winnerId: 'R' }, { finish: 'clean' }, { broken: true }]) {
      expect(loopLead(changed(patch))).toBeNull();
    }
    expect(loopLead(nights.filter(n => n.day !== 'Tue'))).toBeNull();
    expect(loopLead(nights.map(n => ({ ...n, matches: [] })))).toBeNull();
    expect(loopLead(changed({ a: top.b, b: top.a, ids: ['R', 'L'] }))).toEqual(loopLead(nights));
    expect(loopLead(nights.map(n => ({ ...n, matches: [{ ...top, finish: 'draw', winner: null }] })))?.headline).toMatch(/draw/i);
    expect(loopLead(nights.map(n => ({ ...n, capacity: 0 })))?.lead).not.toMatch(/seats|only/);
  });
  it('gives a champion, cancelled Saturday, confirmed injury or advertised main event change precedence over the loop', () => {
    const change = { was: ['Logan', 'Rourke'] as [string, string], now: null, id: 'm' };
    const news = { injured: 'Hale', cancelled: [], champ: { kind: 'new' as const, name: 'Boyle', title: 'Belt' } };
    expect(majorNews(news, change)).toBe('Boyle is champion');
    expect(majorNews({ cancelled: ['Sat · Fairview'], injured: 'Hale' }, change)).toMatch(/off in Fairview/);
    expect(majorNews({ cancelled: [], injured: 'Hale' }, change)).toMatch(/Hale.*injured/i);
    expect(majorNews({ cancelled: [] }, change)).toMatch(/Logan.*Rourke/);
    expect(majorNews({ cancelled: [] }, null)).toBeNull();
  });
});

describe('every pairing in the Courier', () => {
  const opener: MatchLine = { ...top, slot: 'opener', id: 'o', a: 'Pyotr Zaitsev', b: 'Jake Zane', ids: ['Z', 'J'], winnerId: 'Z', winner: 'Pyotr Zaitsev', finish: 'clean', critic: 3.5 };
  const road = nights.slice(1).map(n => ({ ...n, matches: [{ ...opener }, { ...top }] }));
  it('prints the undercard once, includes mixed finishes and counts only rated nights', () => {
    const stops = road.map((n, i) => i ? n : { ...n, matches: [{ ...opener, a: opener.b, b: opener.a, ids: ['J', 'Z'] as [string, string], finish: 'dq', critic: null }, top] });
    const groups = boutGroups(stops);
    expect(groups.map(g => g.runs.length)).toEqual([4, 4]);
    expect(groups[0]!.decision).toContain('by DQ');
    expect(groups[0]!.decision).toContain('clean three times');
    expect(groups[0]!.critic).toBe('Critic · 3.5 stars on average (3 of 4 rated)');
    expect(groups[1]!.decision).toBe('Lefty Logan won by DQ four times');
    expect(boutGroups([{ ...road[0]!, matches: [{ ...opener, critic: null }] }])[0]!.critic).toBe('Critic · unrated');
  });
  it('keeps a replacement separate and reports a different winner even under one match number', () => {
    const stops = changed({ b: 'Hale', ids: ['L', 'H'] });
    stops[1]!.matches[0] = { ...top, winnerId: 'R', winner: top.b };
    const [pair, sub] = boutGroups(stops);
    expect(pair!.runs.map(x => x.n.day)).toEqual(['Mon', 'Tue', 'Thu', 'Fri']);
    expect(pair!.decision).toContain('Otto Rourke won by DQ');
    expect(sub!.runs.map(x => x.m.b)).toEqual(['Hale']);
    const old = { ...opener };
    delete old.id;
    expect(boutGroups([{ ...road[0]!, matches: [old, top] }])).toHaveLength(2);
  });
  it('keeps a substitute opener beside the original, ahead of the main event', () => {
    const stops = road.map((n, i) => i !== 1 ? n : { ...n, matches: [{ ...opener, b: 'Hale', ids: ['Z', 'H'] as [string, string] }, top] });
    expect(boutGroups(stops).map(g => g.runs[0]!.m.b)).toEqual([opener.b, 'Hale', top.b]);
  });
  it('counts repeated draws and falls matches without mistaking the count for the finish', () => {
    const stops = road.map(n => ({ ...n, matches: [
      { ...opener, finish: 'draw', winner: null },
      { ...top, stip: 'falls' as const, falls: '2-1' as const },
    ] }));
    expect(boutGroups(stops).map(g => g.decision)).toEqual([
      'Four nights · Time-limit draw · 15 min', 'Four nights · Lefty Logan won two falls to one · by DQ',
    ]);
  });
  it('retains the fall score, draws, broken results and no contests without guessing a winner', () => {
    const bouts = [{ ...opener, stip: 'falls' as const, falls: '2-1' as const }, { ...top, winner: null, finish: 'draw' },
      { ...top, broken: true, finish: 'no_contest', winner: null, falls: '2-1' as const }];
    const rows = boutGroups([{ ...road[0]!, kind: 'big', matches: bouts }]);
    expect(rows[0]!.decision).toContain('two falls to one');
    expect(rows[1]!.decision).toContain('draw');
    expect(rows[2]!.decision).toBe('No contest · Broken finish');
  });
});

it('separates the critic from the weekly estimates, respecting Hard and missing reports', () => {
  expect(weeklyLine(undefined, 'easy')).toBeNull();
  expect(weeklyLine({ heat: [1.1, 1.25] }, 'standard')).toBe('Heat this week 1.10 → 1.25');
  expect(weeklyLine({ heat: [1.1, 1.25] }, 'hard')).toBe('Heat rose this week.');
  expect(weeklyLine({ heat: [1.25, 1.1] }, 'hard')).toBe('Heat fell this week.');
  expect(weeklyLine({ heat: [1.1, 1.1] }, 'hard')).toBe('Heat held steady this week.');
  expect(weeklyLine({ ended: true, note: 'The crowd got the finish it wanted.' }, 'easy')).toBe('Feud settled. The crowd got the finish it wanted.');
  expect(weeklyLine({ note: 'This feud is wearing thin.' }, 'hard')).toBe('This feud is wearing thin.');
});
