import { describe, expect, it } from 'vitest';
import { type Championship, type SimEvent } from '@payoff/engine';
import { type MatchLine, type WeekReport } from '../src/report';
import { archiveWeek, packWeek, unpackWeek } from '../src/year';
import { careerFile, rosterEvents } from '../src/career-file';

const bout: MatchLine = { ids: ['a', 'b'], a: 'Kit', b: 'Dale', slot: 'main', finish: 'clean', winner: 'Dale', winnerId: 'b',
  blowoff: false, minutes: 18, broken: false, critic: 3, official: 3 };
const week = (n: number, m = bout, kind = 'loop'): WeekReport => ({
  week: n, label: 'Bill', nights: [{ crew: 1, day: 'Sat', town: 'Millbrook', kind, attendance: 850, capacity: 1000, gate: 100000, matches: [m] }],
  cashBefore: 1, cashAfter: 1, folded: false, budget: null, items: [], cancelled: [], feudsEnded: [],
});
const file = (reports: WeekReport[], title?: Championship, level: 'easy' | 'standard' | 'hard' = 'standard') =>
  careerFile({ id: 'a', name: 'Kit', reports, title, level, classic: 'Spring Classic' });
const text = (reports: WeekReport[], title?: Championship) => file(reports, title).history.map(x => x.text).join(' ');
describe('the private assessment and dated record', () => {
  it('reserves judgment with no evidence and does not credit a scratched wrestler or a namesake', () => {
    expect(file([]).history).toEqual([]);
    expect(file([]).assessment).toMatch(/see|wait|book|watch/i);
    expect(file([week(1, { ...bout, ids: ['x', 'b'] })])).toEqual(file([]));
    expect(text([week(1, { ...bout, ids: undefined, winnerId: undefined })])).toContain('Dale');
  });
  it('lets the booker use an established rivalry without pretending to have seen the earlier bouts', () => {
    const old = careerFile({ id: 'a', name: 'Kit', reports: [], level: 'standard', classic: 'Spring Classic', rival: 'Jess', careerMatches: 1900 });
    expect(old.assessment).toMatch(/Jess/);
    expect(old.history).toEqual([]);
  });
  it('records the first appearance, main event, rivalry, standout match and big night from the real results', () => {
    const reports = [week(40, { ...bout, slot: 'third' }), week(51, { ...bout, blowoff: true, official: 4.5 }, 'tentpole')];
    const result = file(reports);
    const all = text(reports);
    expect(all).toMatch(/first appearance/i);
    expect(all).toMatch(/first main event/i);
    expect(all).toMatch(/feud/i);
    expect(all).toContain('Spring Classic');
    expect(all).toContain('4.5');
    expect(result.history.map(x => x.date)).toContain('Dec. 20, 1952');
    expect(result.assessment).not.toBe(file([]).assessment);
    expect(file(reports, undefined, 'hard').assessment).not.toMatch(/\d|forecast|odds/i);
  });
  it('connects a lost challenge to a later win over the same champion without conflating two opponents', () => {
    const belt = { id: 'belt', title: 'Circuit title', from: 'b', to: 'b', holder: 'Dale', first: false };
    const challenge = week(40, { ...bout, belt }, 'big');
    const win = week(44, { ...bout, winner: 'Kit', winnerId: 'a', belt: { ...belt, to: 'a', holder: 'Kit' } }, 'big');
    const title: Championship = { name: 'Circuit title', holder: 'a', prestige: 1, lineage: [
      { holder: 'a', won: 44, day: 'Sat', townId: 'mb', from: 'b', finish: 'clean', starsRaw: 3, defenses: 2 }] };
    const story = text([challenge, win], title);
    expect(story.match(/won the Circuit title/gi)).toHaveLength(1);
    expect(story).toContain('2 defenses');
    expect(story).toMatch(/earlier|first challenge|first try/i);
    const other = week(40, { ...bout, ids: ['a', 'c'], belt: { ...belt, from: 'c', to: 'c' } }, 'big');
    expect(text([other, win], title)).not.toMatch(/earlier|first challenge|first try/i);
    const older = week(40, { ...bout, belt: undefined }, 'big');
    expect(text([older, win], title)).not.toMatch(/earlier|first challenge|first try/i);
    expect(text([challenge, win].map(r => unpackWeek(packWeek(archiveWeek(r)))), title)).toBe(story);
  });
  it('stops recommending another booking after retirement', () => {
    const retirement = { ...week(2), nights: [], rosterEvents: [{ kind: 'retirement' as const, id: 'a' }] };
    expect(file([week(1), retirement], undefined, 'easy').assessment).toMatch(/retired/i);
  });
  it('follows a reign in the title book despite a missing night, including the end of the reign', () => {
    const title: Championship = { name: 'Circuit title', holder: 'b', prestige: 1, lineage: [
      { holder: 'a', won: 4, day: 'Sat', townId: 'mb', from: null, finish: 'clean', starsRaw: 3, defenses: 1, ended: 8, endedBy: 'lost' }] };
    expect(text([], title)).toMatch(/Lost the title.*Won the Circuit title · 1 defense/);
    expect(file([], title).distinction).toBe('Former holder of the Circuit title');
    expect(file([], title).history.every(x => x.date.includes('1952'))).toBe(true);
  });
  it('preserves office events in older packed weeks without carrying private reasons or a hidden grade', () => {
    const event = (type: string) => ({ type, participants: ['a'], payload: { wrestlerId: 'a', longevity: 6 } }) as unknown as SimEvent;
    const reports = ['release', 'hire', 'left_town', 'returned', 'departure', 'retirement'].map((type, i) => {
      const r = { ...week(40 + i), nights: [], rosterEvents: rosterEvents([event(type)]) };
      return unpackWeek(packWeek(archiveWeek(r)));
    });
    expect(JSON.stringify(reports)).not.toContain('longevity');
    expect(text(reports)).toMatch(/retired.*departed.*returned.*left town.*rejoined.*released/i);
    expect(rosterEvents([event('injury')])).toEqual([]);
  });
});

describe('a broadcast that caught fire', () => {
  const tv = (result: 'good' | 'fire') => ({ station: 'Channel 6', offer: { reason: 'feud', form: 'challenge', names: ['a', 'b'], result, hoped: [0, 1], flopChance: 0.1, did: {} } }) as unknown as WeekReport['tv'];
  const kept = (result: 'good' | 'fire', id = 'a') => careerFile({ id, name: id === 'a' ? 'Kit' : 'Dale', reports: [{ ...week(3), nights: [{ ...week(3).nights[0]!, day: 'Mon' }], tv: tv(result) }], level: 'standard', classic: 'Spring Classic', nameOf: (x) => (x === 'a' ? 'Kit' : 'Dale') }).history.filter((x) => /Channel 6/.test(x.text));
  it('is kept with its date and how, by both of them', () => {
    expect(kept('fire')).toMatchObject([{ date: 'Jan. 14, 1952', text: 'Caught fire on Channel 6, calling out Dale.' }]);
    expect(kept('fire', 'b').map((x) => x.text)).toEqual(['Caught fire on Channel 6, called out by Kit.']);
    expect(kept('good')).toEqual([]);
  });
});
