import { loadPinnedConstants } from '@payoff/constants';
import type { AirChoice, AirOffer, AirOption, EpisodeOffer } from '@payoff/engine';
import { describe, expect, it } from 'vitest';
import { barSpots } from '../src/range-bar';
import { airRows, airStart, chosenAir, deskAir, gotRows, type AirDraft, type AirRowsInput } from '../src/screens/broadcast-desk';
import { crowdFrom } from '../src/town-tastes';

const C = loadPinnedConstants();
const opt = (id: string, names: string[], x: Partial<AirOption> = {}): AirOption => ({
  id, form: 'match', names, matchId: 'm1', read: { mean: 0, spread: 1, chances: { flop: 0.2, fair: 0.5, good: 0.2, fire: 0.1 }, range: [17, 24], audience: [17, 24] }, also: {}, why: [], ...x,
});
const audience: AirOffer = { reason: 'audience', options: [opt('a1', ['a', 'b']), opt('a2', ['c', 'd'], { matchId: 'm2' })] };
const feud: AirOffer = { reason: 'feud', options: [opt('f1', ['a', 'b'], { form: 'challenge', read: { ...opt('', []).read, range: [-0.05, 0.18] }, also: { power: [1, 4] } })] };
const show: AirOffer = { reason: 'show', show: { week: 8, day: 'Sat', townId: 'T-A', big: true, wanted: 1800, seats: 2000 }, options: [opt('s1', ['a', 'b'], { form: 'faceoff', read: { ...opt('', []).read, range: [0, 0.12] } })] };
const town: AirOffer = { reason: 'town', townId: 'T-C', options: [opt('t1', ['c', 'd'], { read: { ...opt('', []).read, range: [-1, 2.5] } })] };
const offers = [audience, feud, show, town], proposal: AirChoice = { reason: 'feud', option: 'f1' };

describe('what is on the desk', () => {
  it('opens on the booker’s pick', () => {
    const now = deskAir(offers, proposal, airStart(proposal));
    expect([now.offer.reason, now.option.id]).toEqual(['feud', 'f1']);
    expect(chosenAir(offers, proposal, airStart(proposal))).toEqual(proposal);
  });

  it('starts on the match the player marked for television, when it’s offered', () => {
    const at = (id: string | undefined) => chosenAir(offers, proposal, airStart(proposal, offers, id));
    expect(at('m2')).toEqual({ reason: 'audience', option: 'a2' });
    expect(at('m9')).toEqual(proposal);
    expect(at(undefined)).toEqual(proposal);
  });

  it('keeps each offer’s own names while the player looks at another', () => {
    const d: AirDraft = { on: 'feud', names: { audience: 'a2' } };
    expect(chosenAir(offers, proposal, d)).toEqual(proposal);
    expect(chosenAir(offers, proposal, { ...d, on: 'audience' })).toEqual({ reason: 'audience', option: 'a2' });
  });

  it('falls back to what’s there when the cards change under it', () => {
    expect(chosenAir([audience, show], { reason: 'show', option: 's1' }, { on: 'feud', names: { feud: 'f1' } })).toEqual({ reason: 'show', option: 's1' });
    expect(chosenAir(offers, proposal, { on: 'audience', names: { audience: 'gone' } })).toEqual({ reason: 'audience', option: 'a1' });
  });
});

describe('the five measures', () => {
  const fairview = { name: 'Fairview', popularity: 50, population: 30_000, capacity: 900, usual: 400 };
  const input = (x: Partial<AirRowsInput> = {}): AirRowsInput => ({ level: 'standard', station: 'Channel 6', need: 20.5, now: { heat: () => '0.63', power: () => 45 }, town: fairview, nameOf: (id) => id.toUpperCase(), c: C, ...x });
  const row = (o: AirOffer, label: string, x: Partial<AirRowsInput> = {}) => airRows(o, o.options[0]!, input(x)).find((r) => r.label === label)!;

  it('shows all five for every offer, with one made large', () => {
    for (const o of offers) {
      const rows = airRows(o, o.options[0]!, input());
      expect(rows.map((r) => r.label)).toEqual(['Audience', 'Drawing Power', 'Feud heat', expect.stringMatching(/^(Tickets|People)/), o === town ? 'Fairview' : 'Towns']);
      expect(rows.filter((r) => r.main)).toHaveLength(1);
      for (const r of rows) if (r.range) { expect(r.range[0]).toBeGreaterThanOrEqual(r.scale[0]); expect(r.range[1]).toBeLessThanOrEqual(r.scale[1]); }
    }
  });

  it('measures the audience against the station’s number', () => {
    expect(row(audience, 'Audience')).toMatchObject({ main: true, note: 'Channel 6 wants 20.5', zero: 20.5, range: [17, 24], value: '17 to 24' });
    expect(row(feud, 'Audience')).toMatchObject({ main: false, value: '17 to 24' });
  });

  it('shows a sold show in people, with the hall’s seats marked', () => {
    const r = row(show, 'People who want in');
    expect(r).toMatchObject({ main: true, note: '1,800 now, 2,000 seats', zero: 1800, mark: 2000, value: '0 to +220' });
    expect(r.range).toEqual([1800, 2016]);
    expect(r.scale[1]).toBeGreaterThan(2016);
  });

  it('tells a town in people a night, by the town page’s rule', () => {
    const more = crowdFrom(fairview, 400, 2.5, C);
    expect(more).toBeGreaterThan(5);
    expect(crowdFrom(fairview, 400, 0, C)).toBe(0);
    expect(row(town, 'Fairview')).toMatchObject({ main: true, note: 'More each night' });
    expect(row(town, 'Fairview').range![1]).toBeCloseTo(more, 6);
  });

  it('says what doesn’t move', () => {
    expect(row(audience, 'Feud heat')).toMatchObject({ value: 'No change' });
    expect(row(audience, 'Feud heat').range).toBeUndefined();
  });

  it('gives Champion no range', () => {
    for (const o of offers) for (const r of airRows(o, o.options[0]!, input({ level: 'hard' }))) { expect(r.range).toBeUndefined(); expect(`${r.value} ${r.note ?? ''}`).not.toMatch(/ to |\+|−/); }
  });
});

describe('what it did', () => {
  const fairview = { name: 'Fairview', popularity: 50, population: 30_000, usual: 400 };
  const input = (x: Partial<Parameters<typeof gotRows>[1]> = {}): Parameters<typeof gotRows>[1] => ({ level: 'standard', station: 'Channel 6', need: 20.5, audience: 23.44, town: fairview, nameOf: (id) => id.toUpperCase(), c: C, ...x });
  const did = (o: AirOffer, x: Partial<EpisodeOffer> = {}): EpisodeOffer => ({
    reason: o.reason, form: 'match', names: ['a', 'b'], result: 'good', hoped: o.options[0]!.read.range, flopChance: 0.2, did: { audience: 23.44 }, ...(o.show ? { show: o.show } : {}), ...(o.townId ? { townId: o.townId } : {}), ...x,
  });
  const labels = (o: EpisodeOffer, x: Partial<Parameters<typeof gotRows>[1]> = {}) => gotRows(o, input(x)).map((r) => `${r.main ? '*' : ''}${r.label} ${r.value}`);

  it('leads with what it was for: what was hoped, and where it landed', () => {
    const [first] = gotRows(did(audience), input());
    expect(first).toMatchObject({ label: 'Audience', main: true, note: 'Hoped for 17 to 24', range: [17, 24], got: 23.44, value: '23.4', zero: 20.5 });
    expect(labels(did(feud, { form: 'challenge', did: { audience: 17.9, heat: 0.171, power: 3.2 } }), { audience: 17.9 })).toEqual(['*Feud heat +0.17', 'Audience 17.9', 'Drawing Power +3']);
  });

  it('counts a sold show in people, against the seats', () => {
    const [first] = gotRows(did(show, { form: 'faceoff', did: { audience: 20, want: 0.1 } }), input());
    expect(first).toMatchObject({ label: 'People who want in', main: true, note: 'Hoped for 0 to +220', range: [1800, 2016], got: 1980, mark: 2000, zero: 1800, value: '+180' });
  });

  it('counts a town in people a night', () => {
    const [first] = gotRows(did(town, { did: { audience: 20, popularity: 1.2 } }), input());
    expect(first).toMatchObject({ label: 'Fairview', main: true, value: `+${Math.round(crowdFrom(fairview, 400, 1.2, C))}` });
    expect(first!.got).toBeCloseTo(crowdFrom(fairview, 400, 1.2, C), 6);
  });

  it('leaves out what didn’t move, and tells the tickets apart', () => {
    expect(labels(did(audience, { did: { audience: 23.44, heat: -0.001, power: 0 } }))).toEqual(['*Audience 23.4']);
    expect(labels(did(audience, { tickets: { count: -31, cents: -4650 as never } }))).toEqual(['*Audience 23.4', 'Tickets −31']);
    expect(gotRows(did(audience, { tickets: { count: -31, cents: -4650 as never } }), input())[1]!.note).toBe('−$47 the rest of the week');
  });

  it('still shows a miss, and a night that never happened', () => {
    expect(labels(did(feud, { result: 'flop', did: { audience: 16 } }), { audience: 16 })).toEqual(['*Feud heat 0', 'Audience 16.0']);
    expect(labels(did(show, { result: 'flop', lost: true, did: { audience: 19 } }), { audience: 19 })).toEqual(['*People who want in 0', 'Audience 19.0']);
  });

  it('tells Champion what happened, without the office’s guess or a number the level keeps', () => {
    const [heat] = gotRows(did(feud, { form: 'challenge', did: { audience: 20, heat: 0.17 } }), input({ level: 'hard' }));
    expect(heat).toMatchObject({ value: 'Hotter' });
    expect(heat!.range).toBeUndefined(); expect(heat!.got).toBeUndefined(); expect(heat!.note).toBeUndefined();
    expect(gotRows(did(feud, { did: { audience: 20, heat: -0.08 } }), input({ level: 'hard' }))[0]!.value).toBe('Cooler');
    const [t] = gotRows(did(town, { did: { audience: 20, popularity: 1.2 } }), input({ level: 'hard' }));
    expect(t).toMatchObject({ label: 'Fairview', value: 'Warmer' });
    expect(gotRows(did(town, { result: 'flop', did: { audience: 20, popularity: -1 } }), input({ level: 'hard' }))[0]!.value).toBe('Colder');
    expect(gotRows(did(audience), input({ level: 'hard' }))[0]).toMatchObject({ value: '23.4', got: 23.44 });
  });
});

describe('the bar', () => {
  it('puts everything in its place, and never off the end', () => {
    expect(barSpots({ label: '', scale: [10, 30], zero: 20, range: [15, 25], mark: 30, value: '' })).toEqual({ zero: 50, mark: 100, low: 25, width: 50 });
    expect(barSpots({ label: '', scale: [0, 10], zero: 0, range: [8, 14], got: -3, value: '' })).toEqual({ zero: 0, low: 80, width: 20, got: 0 });
    // A range with nothing in it still shows.
    expect(barSpots({ label: '', scale: [0, 10], zero: 0, range: [5, 5], value: '' }).width).toBeGreaterThan(0);
    // ... even at the very end.
    const end = barSpots({ label: '', scale: [0, 10], zero: 0, range: [10, 10], value: '' });
    expect(end.low! + end.width!).toBeLessThanOrEqual(100);
  });
});
