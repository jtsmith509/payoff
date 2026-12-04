/**
 * The record book's facts (D162 part 1): occurrence keys that survive repeat loop bouts, compaction, packing and a
 * reload; wrestler and town IDs kept in archived weeks; Star Power peaks per season; and the run record.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, stepWeek, takeProposal, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { weekReport, type WeekReport } from '../src/report';
import { archiveWeek, compactReports, packWeek, unpackReports, unpackWeek } from '../src/year';
import { checkSave, saveText } from '../src/save';
import { allTimePeaks, boutKey, boutsOf, occurrenceOf, RECORD_RULES, runWeek, sampleStars, startRun, validRunRecord, validStarBook } from '../src/records';

const C = loadPinnedConstants();
const ident = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const { world: start, scenario } = startRoadToDecember(ident(2), C);

function play(world: World): TickResult {
  let a: WeekAnswers = {};
  for (let guard = 0; guard < 30; guard++) {
    const s = stepWeek(world, C, a, DEFAULT_HOOKS);
    if (s.kind === 'done') return s.result;
    if (s.kind !== 'decision') throw new Error(s.message);
    a = s.decision.kind === 'owner' ? { ...a, owner: s.decision.proposal } : takeProposal(a, s.decision);
  }
  throw new Error('too many decisions');
}
const week1 = play(start);
const rep = weekReport(start, week1);

describe('occurrence keys', () => {
  it('give every bout of a week its own key, though a loop card\'s match IDs repeat night after night', () => {
    const bouts = boutsOf(rep);
    const loopIds = rep.nights.filter((n) => n.kind === 'loop').flatMap((n) => n.matches.map((m) => m.id));
    expect(new Set(loopIds).size).toBeLessThan(loopIds.length);
    expect(new Set(bouts.map((b) => b.key)).size).toBe(bouts.length);
    expect(bouts[0]!.key).toBe(boutKey(rep.week, rep.nights[0]!.day, 0));
    expect(occurrenceOf('ab', rep.week, 'Mon', 2)).toBe(`ab/${rep.week}.Mon.2`);
  });
  it('read the same from a full week, an archived one, a packed one and a reloaded save', () => {
    const keys = boutsOf(rep).map((b) => [b.key, b.match.a, b.match.official, b.match.ids]);
    const archived = archiveWeek(rep);
    const packed = unpackWeek(JSON.parse(JSON.stringify(packWeek(archived))));
    for (const r of [archived, packed]) expect(boutsOf(r).map((b) => [b.key, b.match.a, b.match.official, b.match.ids])).toEqual(keys);
    // a run of many weeks: the oldest compacted, then stored and read back
    const reports = compactReports(Array.from({ length: 10 }, (_, k) => ({ ...rep, week: rep.week + k })));
    expect(reports[0]!.archived).toBe(true);
    const back = unpackReports(JSON.parse(saveText({ reports } as never)).reports) as WeekReport[];
    expect(back.map((r) => boutsOf(r).map((b) => b.key))).toEqual(reports.map((r) => boutsOf(r).map((b) => b.key)));
    expect(back[0]).toEqual(reports[0]);
  });
  it('keep each bout\'s wrestler IDs and each night\'s town ID in an archived week; a week packed before them still reads', () => {
    expect(rep.nights.every((n) => typeof n.townId === 'string' && n.matches.every((m) => m.ids?.length === 2))).toBe(true);
    const a = archiveWeek(rep);
    expect(a.nights.map((n) => n.townId)).toEqual(rep.nights.map((n) => n.townId));
    expect(a.nights.flatMap((n) => n.matches.map((m) => m.ids))).toEqual(rep.nights.flatMap((n) => n.matches.map((m) => m.ids)));
    // a week packed before D162: no IDs, no towns
    const old = packWeek(archiveWeek({ ...rep, nights: rep.nights.map(({ townId: _t, ...n }) => ({ ...n, matches: n.matches.map(({ ids: _i, ...m }) => m) })) }));
    expect(old.ids).toBeUndefined();
    const u = unpackWeek(JSON.parse(JSON.stringify(old)));
    expect(u.nights.every((n) => n.townId === undefined && n.matches.every((m) => m.ids === undefined))).toBe(true);
    expect(boutsOf(u).map((b) => b.key)).toEqual(boutsOf(rep).map((b) => b.key));
  });
  it('leave a cancelled show out: only the nights that ran have bouts', () => {
    const cut = { ...rep, nights: rep.nights.slice(1), cancelled: [`${rep.nights[0]!.day} · ${rep.nights[0]!.town}`] };
    expect(boutsOf(cut).every((b) => b.day !== rep.nights[0]!.day)).toBe(true);
    expect(boutsOf(cut).map((b) => b.key)).toEqual(boutsOf(rep).filter((b) => b.day !== rep.nights[0]!.day).map((b) => b.key));
  });
});

describe('Star Power peaks', () => {
  const book0 = sampleStars(undefined, start, start.week);
  it('sample the whole roster at the takeover, a peak per wrestler in its season', () => {
    expect(book0.since).toBe(start.week);
    const season = Object.values(book0.seasons)[0]!;
    expect(Object.keys(season).sort()).toEqual([...start.promotion!.roster].sort());
    for (const [id, p] of Object.entries(season)) expect(p).toMatchObject({ sp: Math.round(start.wrestlers[id]!.starPower), week: start.week });
  });
  it('move only on a higher score: a tie keeps the earlier week, and the same checkpoint twice changes nothing', () => {
    const after = sampleStars(book0, week1.world, week1.world.week);
    expect(sampleStars(after, week1.world, week1.world.week)).toEqual(after);
    const season = after.seasons[Object.keys(after.seasons)[0]!]!;
    for (const id of start.promotion!.roster) {
      const was = Math.round(start.wrestlers[id]!.starPower), now = Math.round(week1.world.wrestlers[id]?.starPower ?? -1);
      expect(season[id]!.week).toBe(now > was && week1.world.promotion!.roster.includes(id) ? week1.world.week : start.week);
    }
  });
  it('keep a wrestler\'s peak after he leaves, and start a new season\'s peaks in a new year', () => {
    const gone = start.promotion!.roster[0]!;
    const without: World = { ...start, promotion: { ...start.promotion!, roster: start.promotion!.roster.slice(1) } };
    const b = sampleStars(book0, without, start.week + 1);
    expect(b.seasons[Object.keys(b.seasons)[0]!]![gone]).toEqual(book0.seasons[Object.keys(book0.seasons)[0]!]![gone]);
    const nextYear = sampleStars(book0, start, start.week + 52);
    expect(Object.keys(nextYear.seasons)).toHaveLength(2);
    const all = allTimePeaks(nextYear);
    expect(all[gone]!.week).toBe(start.week);
  });
  it('take nothing from a folded promotion, and are checked whole on load', () => {
    expect(sampleStars(book0, { ...start, status: 'folded', promotion: null } as unknown as World, start.week + 1)).toEqual(book0);
    expect(validStarBook(JSON.parse(JSON.stringify(book0)))).toBe(true);
    expect(validStarBook({ ...book0, seasons: { 1: { x: { sp: 'a', week: 1, name: 'n' } } } })).toBe(false);
  });
});

describe('the run record', () => {
  const base = { world: start, scenarioId: ROAD_TO_DECEMBER.id, opening: 3, difficulty: 'standard' as const, engine: ENGINE_VERSION, pinnedConstants: constantsHash(C), origin: 'new' as const };
  it('says what the run started from, under which rules', () => {
    const r = startRun(base);
    expect(r).toMatchObject({ v: 1, scenario: ROAD_TO_DECEMBER.id, seed: 2, opening: 3, difficulty: 'standard', engine: ENGINE_VERSION, economy: null, custom: false, rules: RECORD_RULES, first: null, last: null, origin: 'new' });
    expect(r.id).toMatch(/^[0-9a-f]{32}$/);
    expect(runWeek(runWeek(r, 40), 41)).toMatchObject({ first: 40, last: 41 });
    expect(validRunRecord(JSON.parse(JSON.stringify(r)))).toBe(true);
    expect(validRunRecord({ ...r, id: 'x' })).toBe(false);
  });
  it('is a new run for a new game on the same seed', () => {
    expect(startRun(base).id).not.toBe(startRun(base).id);
  });
  it('travels with the save: a reload keeps it and the Star Power book; a damaged one is dropped', () => {
    const id = { engine: ENGINE_VERSION, compatible: [] as string[], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: [ROAD_TO_DECEMBER.id as string] };
    const run = startRun(base), stars = sampleStars(undefined, start, start.week);
    const save = { v: 2, engine: ENGINE_VERSION, world: start, scenario, answers: {}, answersWeek: start.week + 1, reports: [rep], verdict: null, draft: null, run, stars };
    const back = checkSave(JSON.parse(JSON.stringify(save)), id);
    expect(typeof back).toBe('object');
    expect((back as { run?: unknown }).run).toEqual(run);
    expect((back as { stars?: unknown }).stars).toEqual(stars);
    const bad = checkSave(JSON.parse(JSON.stringify({ ...save, run: { ...run, origin: 'x' }, stars: { v: 2 } })), id);
    expect((bad as { run?: unknown }).run).toBeUndefined();
    expect((bad as { stars?: unknown }).stars).toBeUndefined();
  });
});
