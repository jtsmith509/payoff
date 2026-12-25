/** What the ring announcer says over a match (backlog 170), read from its settled result. He never says a name. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { MatchLine } from '../src/report';
import { callsFor, openingFor, soundTakes, type Ending } from '../src/show-cues';
import type { ShowBout, ShowPlan } from '../src/show-plan';
import { SHOW_SOUNDS } from '../src/show-sound';

const index = JSON.parse(readFileSync(join(__dirname, '../art/sounds/show/index.json'), 'utf8')) as { id: string; seconds: number }[];

const line = (o: Partial<MatchLine> = {}): MatchLine => ({
  slot: 'opener', a: 'A', b: 'B', winner: 'A', finish: 'clean', minutes: 10, blowoff: false, critic: 3, official: 3, broken: false, ids: ['a', 'b'], winnerId: 'a', ...o,
});
const belt = (from: string | null, to: string | null) => ({ id: 'm', title: 'Heavyweight Championship', from, to, holder: to && 'A', first: from === null });

describe('the calls before the bell', () => {
  it('names the kind of match, and gives the main event its own call', () => {
    expect(callsFor(line(), false).before).toEqual(['say-one-fall']);
    expect(callsFor(line(), true).before).toEqual(['say-main']);
    for (const [stip, id] of [['falls', 'say-falls'], ['nodq', 'say-nodq'], ['cage', 'say-cage'], ['llt', 'say-llt']] as const) {
      expect(callsFor(line({ stip }), false).before).toEqual([id]);
      expect(callsFor(line({ stip }), true).before).toEqual(['say-main', id]);
    }
  });
  it('puts the belt before the kind of match, and never says more than two things', () => {
    expect(callsFor(line({ belt: belt('a', 'a') }), false).before).toEqual(['say-title']);
    expect(callsFor(line({ belt: belt('a', 'a'), stip: 'cage' }), true).before).toEqual(['say-main', 'say-title']);
  });
});

describe('the call at the finish', () => {
  it('gives the winner, a disqualification and a draw their own words', () => {
    expect(callsFor(line(), false).after).toEqual(['say-winner']);
    expect(callsFor(line({ finish: 'dirty' }), false).after).toEqual(['say-winner']);
    expect(callsFor(line({ finish: 'dq' }), false).after).toEqual(['say-dq']);
    expect(callsFor(line({ finish: 'draw', winner: null, winnerId: undefined }), false).after).toEqual(['say-draw']);
  });
  it('says nothing over a match nobody finished', () => {
    expect(callsFor(line({ finish: 'no_contest', winner: null, winnerId: undefined }), false).after).toEqual([]);
  });
  it('says who holds the belt after a title match, without a name', () => {
    expect(callsFor(line({ belt: belt('a', 'a') }), true).after).toEqual(['say-winner', 'say-still']);
    expect(callsFor(line({ belt: belt('b', 'a') }), true)).toMatchObject({ after: ['say-winner', 'say-new'], crowned: true });
    expect(callsFor(line({ belt: belt(null, 'a') }), true)).toMatchObject({ after: ['say-winner', 'say-new'], crowned: true });
    // The challenger wins by disqualification and the belt stays put.
    expect(callsFor(line({ finish: 'dq', belt: belt('b', 'b') }), true).after).toEqual(['say-dq', 'say-still']);
    expect(callsFor(line({ finish: 'draw', winner: null, winnerId: undefined, belt: belt('a', 'a') }), true).after).toEqual(['say-draw', 'say-still']);
    // A vacant belt that stays vacant.
    expect(callsFor(line({ finish: 'draw', winner: null, winnerId: undefined, belt: belt(null, null) }), true)).toEqual({ before: ['say-main', 'say-title'], after: ['say-draw'] });
  });
});

describe('before the first bell', () => {
  it('welcomes each of the five towns, and any other house politely', () => {
    expect(openingFor('Port Quinlan', false)).toMatchObject({ music: 'band', says: [{ id: 'say-port-quinlan' }] });
    expect(openingFor('Lone Pine', false).says.map(x => x.id)).toEqual(['say-lone-pine']);
    expect(openingFor('Port Adair', false).says.map(x => x.id)).toEqual(['say-ladies']);
  });
  it('gives the Classic its own music and its own call', () => {
    expect(openingFor('Port Quinlan', true)).toMatchObject({ music: 'classic', says: [{ id: 'say-ladies' }, { id: 'say-classic' }] });
  });
  it('leaves room for every call, and ends the Classic\'s on its last chord', () => {
    const long = (id: string) => index.find(x => x.id === id)!.seconds * 1000;
    for (const o of [openingFor('Cedar Falls', false), openingFor('Port Quinlan', true)]) {
      o.says.forEach((x, i) => expect(x.at + long(x.id), x.id).toBeLessThan(o.says[i + 1]?.at ?? o.ms));
      expect(o.ms).toBeLessThanOrEqual(long(o.music));
    }
    const last = openingFor('Port Quinlan', true).says.at(-1)!;
    expect(last.at + long(last.id)).toBeGreaterThan(7800);
    expect(last.at + long(last.id)).toBeLessThan(8130);
  });
  it('asks only for calls that are on file', () => {
    const files: ReadonlySet<string> = new Set(SHOW_SOUNDS);
    for (const town of ['Port Quinlan', 'Millbrook', 'Fairview', 'Cedar Falls', 'Lone Pine', 'Port Adair']) for (const big of [true, false]) {
      const o = openingFor(town, big);
      for (const id of [o.music, ...o.says.map(x => x.id)]) expect(files.has(id), id).toBe(true);
    }
  });
});

describe('the crowd recordings', () => {
  const bout = (index: number, reaction: Ending['reaction'], o: Partial<ShowBout> = {}): ShowBout => ({
    ending: { pin: false, reaction }, index, ids: ['a', 'b'], title: '', frames: [], finish: false, result: '', slip: null, ...o,
  });
  const take = (plan: ShowPlan) => plan.bouts.map(b => soundTakes(plan).get(b));
  it('saves the packed hall for the main event and a new champion', () => {
    expect(take({ bouts: [bout(0, 'pop'), bout(1, 'boos'), bout(2, 'pop', { big: true })] })).toEqual(['pop', 'boos', 'cheer']);
    expect(take({ bouts: [bout(0, 'boos', { big: true })] })).toEqual(['boo']);
    expect(take({ bouts: [bout(0, 'protest', { big: true })] })).toEqual(['gasp']);
  });
  it('keeps the smaller crowd in a thin house', () => {
    expect(take({ thin: true, bouts: [bout(0, 'pop', { big: true })] })).toEqual(['pop']);
  });
});
