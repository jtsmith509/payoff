import { describe, expect, it } from 'vitest';
import { business, loopLead, majorNews, seriesOf } from '../src/courier';
import type { MatchLine, NightLine } from '../src/report';

const top: MatchLine = { id: 'card-6', slot: 'main', a: 'Lefty Logan', b: 'Otto Rourke', winner: 'Lefty Logan', finish: 'dq', minutes: 15,
  ids: ['L', 'R'], winnerId: 'L', blowoff: false, critic: 2.5, official: 3, broken: false };
const towns = ['Harbor City', 'Millbrook', 'Fairview', 'Cedar Falls', 'Lone Pine'];
const nights: NightLine[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, i) => {
  const attendance = [4000, 1308, 800, 398, 142][i]!;
  return { day, kind: 'loop', town: towns[i]!, capacity: [4000, 2400, 1600, 1200, 600][i]!, attendance, gate: 225 * attendance, matches: [{ ...top }] };
});
const changed = (patch: Partial<MatchLine>) => nights.map((n, i) => i === 2 ? { ...n, matches: [{ ...top, ...patch }] } : n);

describe('the Courier reads each night on the bill', () => {
  it('names the disqualified wrestler and contrasts the real houses, with separate business and critic figures', () => {
    expect(loopLead(nights)).toEqual({ headline: 'Rourke disqualified five nights running', lead: 'Lefty Logan took the whole series. All 4,000 seats were full in Harbor City, but only 142 fans came out in Lone Pine.' });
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
