import { expect, it } from 'vitest';
import { archiveWeek, packWeek, unpackWeek } from '../src/year';
import type { MatchLine, WeekReport } from '../src/report';
import { officialResult, sceneFor, ringside, crewLine } from '../src/official';

const clean: MatchLine = { id: 'S6', slot: 'main', ids: ['h', 'b'], a: 'Hale', b: 'Boyle', winner: 'Hale', winnerId: 'h',
  minutes: 17, finish: 'clean', critic: 2.75, official: 3, broken: false, blowoff: false };
const dq = { ...clean, finish: 'dq' };

it('names only the method supported by the deciding fall', () => {
  expect(officialResult(clean)).toMatch(/Hale.*Boyle.*17 min/);
  expect(officialResult(clean)).not.toMatch(/pin|submission|stoppage/);
  expect(officialResult({ ...clean, fall: 'slam_and_press' })).toMatch(/pinfall/);
  expect(officialResult({ ...clean, fall: 'boston_crab' })).toMatch(/submission/);
  expect(officialResult({ ...clean, fall: 'sleeper' })).toMatch(/stoppage/);
  expect(officialResult({ ...clean, broken: true, winner: 'Boyle', winnerId: 'b' })).toMatch(/^Boyle beat Hale/);
});

it('keeps falls, a draw at time and a no contest distinct', () => {
  for (const falls of ['2-0', '2-1'] as const) expect(officialResult({ ...clean, stip: 'falls', falls })).toContain(falls.replace('-', '–'));
  expect(officialResult({ ...clean, winner: null, stip: 'falls', finish: 'draw', falls: '1-1' })).toMatch(/draw.*1–1.*17 min/i);
  expect(officialResult({ ...clean, winner: null, finish: 'no_contest', broken: true })).toMatch(/no contest/i);
  expect(officialResult({ ...clean, winner: null, finish: 'no_contest', broken: true })).not.toMatch(/won|beat|broke|called/);
});

it('records the witnessed offense only for a new, compatible ruling', () => {
  expect(officialResult(dq)).not.toMatch(/break|hold/);
  expect(sceneFor({ ...dq, stip: 'nodq' })).toBeUndefined();
  expect(sceneFor({ ...dq, stip: 'cage' })).toBeUndefined();
  expect(sceneFor({ ...dq, broken: true })).toBeUndefined();
  expect(officialResult({ ...dq, scene: sceneFor(dq) })).toMatch(/Boyle.*refus.*break/i);
  const dirty = { ...clean, finish: 'dirty' };
  expect(officialResult({ ...dirty, scene: sceneFor(dirty) })).not.toMatch(/choke|ropes|dirty|missed/);
});

it('keeps the belt with the champion on a challenger DQ win and preserves vacancy', () => {
  const title = { titleId: 'hc', title: 'Harbor Belt', holder: 'b', winnerId: 'h', matchId: 'S6', finish: 'dq' };
  const event = { type: 'title_defense', day: 'Sat', payload: title };
  const names = (id: string) => id === 'b' ? 'Boyle' : 'Hale';
  const result = ringside(dq, event, names, false);
  expect(officialResult(result)).toMatch(/Hale.*disqualification.*Boyle.*still champion/i);
  expect(officialResult(ringside(dq, { ...event, payload: { ...title, holder: null } }, names, false))).toContain('vacant');
  const crown = { ...event, type: 'title_change', payload: { ...title, from: null, to: 'h', finish: 'clean' } };
  expect(officialResult(ringside(clean, crown, names, true))).toContain('first champion');
  expect(officialResult(ringside(clean, crown, names, false))).not.toContain('first champion');
  expect(officialResult(ringside(dq, undefined, names, false))).not.toContain('champion');
});

it('the crew and incident survive a packed archive while an old night stays uncredited', () => {
  const m = ringside(dq, undefined, String, false);
  const rep: WeekReport = { week: 43, label: 'Oct. 25', cashBefore: 1, cashAfter: 2, folded: false, budget: null, cancelled: [], items: [], feudsEnded: [],
    nights: [{ day: 'Sat', town: 'Port Quinlan', townId: 'T-A', kind: 'big', attendance: 4000, capacity: 4000, gate: 900000, crew: 1, matches: [m] }] };
  const night = unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(rep))))).nights[0]!;
  expect(crewLine(night.crew)).toMatch(/Lou Mercer.*Ed Keene.*Ruth Bell/);
  expect(crewLine(undefined)).toBeNull();
  expect(night.matches[0]).toMatchObject({ id: 'S6', scene: 'break-1' });
  expect(officialResult(night.matches[0]!)).toBe(officialResult(m));
});
