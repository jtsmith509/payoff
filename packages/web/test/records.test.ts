/**
 * The record book's facts (D162 part 1): occurrence keys that survive repeat loop bouts, compaction, packing and a
 * reload; wrestler and town IDs kept in archived weeks; Star Power peaks per season; and the run record.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { calendarWeek, DEFAULT_HOOKS, ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, stepWeek, takeProposal, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { weekReport, type WeekReport, type MatchLine } from '../src/report';
import { archiveWeek, compactReports, packWeek, recordWeek, unpackReports, unpackWeek } from '../src/year';
import { checkSave, saveText } from '../src/save';
import { allTimePeaks, bestMatches, biggestCrowds, boutKey, boutsOf, fileBouts, newRecords, occurrenceOf, pairFeuds, peakStars, ratings, RECORD_AFTER, RECORD_RULES, recordSeasons, runWeek, sampleStars, seasonOfWeek, startRun, tally, validRunRecord, validStarBook, type StarBook, reignLine, reignsLine } from '../src/records';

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
  it('keep what a town thought of its night, and its turn, through packing (I418)', () => {
    const r = { ...rep, nights: rep.nights.map((n, i) => (i === 1 ? { ...n, taste: { love: 0.87, hate: 0 }, turn: 'hot' as const } : i === 2 ? { ...n, taste: { love: 0, hate: 0.9 } } : n)) };
    const back = unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(r)))));
    expect(back.nights.map((n) => [n.taste, n.turn])).toEqual(r.nights.map((n) => ['taste' in n ? n.taste : undefined, 'turn' in n ? n.turn : undefined]));
    expect(back.nights[0]).not.toHaveProperty('taste');
  });
  it('keep a falls bout\'s stipulation, score and first fall through packing, and the records board carries them (D207)', () => {
    const n0 = rep.nights[0]!, m0 = n0.matches[0]!;
    const falls = { ...m0, official: 4.5, stip: 'falls' as const, falls: '2-1' as const, firstFall: m0.b };
    const r = { ...rep, nights: [{ ...n0, matches: [falls, ...n0.matches.slice(1)] }, ...rep.nights.slice(1)] };
    const back = unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(r)))));
    const b = back.nights[0]!.matches[0]!;
    expect([b.stip, b.falls, b.firstFall]).toEqual(['falls', '2-1', m0.b]);
    // a plain bout packs as before
    expect(back.nights[0]!.matches[1]!.stip).toBeUndefined();
    const top = bestMatches([back], 'all', 1)[0]!;
    expect([top.stip, top.falls, top.firstFall, top.minutes]).toEqual(['falls', '2-1', m0.b, m0.minutes]);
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

describe('Drawing Power peaks', () => {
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
  it('travels with the save: a reload keeps it and the Drawing Power book; a damaged one is dropped', () => {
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

/** A hand-made week: each night [day, town, attendance, capacity, [official, a, b] per bout]. */
type N = [string, string, number, number, Array<[number | null, string, string]>];
const wk = (week: number, nights: N[]): WeekReport => ({
  week, label: `Week ${week}`, cancelled: [], cashBefore: 0, cashAfter: 0, budget: null, folded: false, items: [], feudsEnded: [],
  nights: nights.map(([day, town, attendance, capacity, bouts]) => ({ day, town, townId: `T-${town}`, kind: day === 'Sat' ? 'big' : 'loop', attendance, capacity, gate: attendance * 100,
    matches: bouts.map(([official, a, b], k) => ({ slot: `s${k}`, a, b, winner: a, finish: 'clean', minutes: 10, blowoff: false, broken: false, critic: official, official, ids: [`id-${a}`, `id-${b}`] as [string, string] })) })),
});

describe('the boards (D162 part 2)', () => {
  // Week 1: the same pairing at 3★ on Monday and Friday; Week 2: a 4★ bout and an unrated one; Week 53: next season.
  const reports = [
    wk(1, [['Mon', 'A', 500, 600, [[3, 'Ace', 'Bo'], [2, 'Cy', 'Di']]], ['Fri', 'B', 600, 600, [[3, 'Ace', 'Bo']]]]),
    wk(2, [['Mon', 'A', 600, 600, [[4, 'Cy', 'Bo'], [null, 'Di', 'Ed']]], ['Sat', 'C', 4000, 4000, [[2.5, 'Ed', 'Ace']]]]),
    wk(53, [['Mon', 'A', 450, 600, [[3.5, 'Bo', 'Di']]]]),
  ];
  it('rank Best Matches by the official rating; the same pairing on two nights is two entries sharing a rank, earliest first', () => {
    const b = bestMatches(reports);
    expect(b.map((x) => [x.rank, x.official, x.week, x.day])).toEqual([[1, 4, 2, 'Mon'], [2, 3.5, 53, 'Mon'], [3, 3, 1, 'Mon'], [3, 3, 1, 'Fri'], [5, 2.5, 2, 'Sat']]);
    expect(b[0]).toMatchObject({ key: boutKey(2, 'Mon', 0), a: 'Cy', b: 'Bo', ids: ['id-Cy', 'id-Bo'], townId: 'T-A', finish: 'clean' });
    // an unrated bout never qualifies
    expect(bestMatches(reports, 'all', 99).some((x) => x.a === 'Di' && x.b === 'Ed')).toBe(false);
  });
  it('rank Biggest Crowds by paid attendance with capacity beside it, a tie keeping the earlier show first', () => {
    expect(biggestCrowds(reports).map((x) => [x.rank, x.attendance, x.capacity, x.key])).toEqual([[1, 4000, 4000, '2.Sat'], [2, 600, 600, '1.Fri'], [2, 600, 600, '2.Mon'], [4, 500, 600, '1.Mon'], [5, 450, 600, '53.Mon']]);
  });
  it('split This Season from All Time by the calendar year', () => {
    const season2 = calendarYear(53);
    expect(calendarYear(1)).not.toBe(season2);
    expect(bestMatches(reports, { season: season2 }).map((x) => x.week)).toEqual([53]);
    expect(bestMatches(reports, { season: calendarYear(1) }).map((x) => x.official)).toEqual([4, 3, 3, 2.5, 2]);
    expect(recordSeasons(reports, undefined)).toEqual([calendarYear(1), season2]);
  });
  it('agree with the year review on the season\'s best match and biggest crowd', () => {
    let f;
    for (const r of reports.slice(0, 2)) f = recordWeek(f, r);
    const best = bestMatches(reports, { season: calendarYear(1) })[0]!, crowd = biggestCrowds(reports, { season: calendarYear(1) })[0]!;
    expect(f!.best).toMatchObject({ week: best.week, a: best.a, b: best.b, official: best.official });
    expect(f!.crowd).toMatchObject({ week: crowd.week, town: crowd.town, attendance: crowd.attendance });
  });
  it('open the same entries after compaction, packing and a reload', () => {
    const many = [...reports, ...Array.from({ length: 10 }, (_, k) => wk(60 + k, [['Mon', 'A', 300, 600, [[1, 'Ace', 'Cy']]]]))];
    const back = unpackReports(JSON.parse(saveText({ reports: compactReports(many) } as never)).reports) as WeekReport[];
    expect(back[0]!.archived).toBe(true);
    expect(bestMatches(back)).toEqual(bestMatches(many));
    expect(biggestCrowds(back)).toEqual(biggestCrowds(many));
  });
  it('keep a cancelled show off the board, and a result whose IDs weren\'t kept still lists', () => {
    const cancelled = { ...wk(3, [['Mon', 'A', 0, 600, []]]), cancelled: ['A'] };
    expect(biggestCrowds([cancelled])).toEqual([]);
    const old = wk(4, [['Mon', 'A', 300, 600, [[2, 'Ace', 'Bo']]]]);
    delete (old.nights[0]!.matches[0] as { ids?: unknown }).ids;
    expect(bestMatches([old])[0]!.ids).toBeUndefined();
  });
  it('list Peak Drawing Power once a wrestler, kept after he leaves, by season or all time', () => {
    const book: StarBook = { v: 1, since: 0, seasons: {
      1: { w1: { sp: 60, week: 3, name: 'Ace' }, w2: { sp: 70, week: 5, name: 'Bo' }, w3: { sp: 60, week: 1, name: 'Cy' } },
      2: { w1: { sp: 80, week: 60, name: 'The Ace' }, w2: { sp: 40, week: 53, name: 'Bo' } } } };
    expect(peakStars(book).map((x) => [x.rank, x.id, x.sp, x.name])).toEqual([[1, 'w1', 80, 'The Ace'], [2, 'w2', 70, 'Bo'], [3, 'w3', 60, 'Cy']]);
    expect(peakStars(book, { season: 1 }).map((x) => [x.rank, x.id])).toEqual([[1, 'w2'], [2, 'w3'], [2, 'w1']]);
    expect(peakStars(book, { season: 7 })).toEqual([]);
    expect(peakStars(undefined)).toEqual([]);
  });
  it('announce a new promotion record only when a week takes first place outright, after the run\'s first weeks', () => {
    const quiet = Array.from({ length: RECORD_AFTER }, (_, k) => wk(k + 1, [['Mon', 'A', 400, 600, [[2, 'Ace', 'Bo']]]]));
    expect(newRecords(quiet.slice(0, 2), 2)).toEqual([]);
    const big = wk(RECORD_AFTER + 1, [['Sat', 'C', 3000, 4000, [[3.75, 'Cy', 'Di']]]]);
    const set = newRecords([...quiet, big], big.week);
    expect(set.map((x) => x.board)).toEqual(['match', 'crowd']);
    expect(set[0]).toMatchObject({ now: { official: 3.75, week: big.week }, was: { official: 2, week: 1 } });
    const tie = wk(RECORD_AFTER + 2, [['Sat', 'C', 3000, 4000, [[3.75, 'Ed', 'Ace']]]]);
    expect(newRecords([...quiet, big, tie], tie.week)).toEqual([]);
  });
});
const calendarYear = (week: number) => calendarWeek(week).year;

describe('the career record on file', () => {
  // The long career includes people who have left, returns and eight calendar years. Supplement
  // the fixture (which predates saved title decisions) with known results, packed the same way.
  const g = JSON.parse(readFileSync(new URL('../test-browser/fixtures/promo-w415.json', import.meta.url), 'utf8'));
  const reports = unpackReports(g.reports) as WeekReport[];
  const people = [...new Set(reports.flatMap(r => r.nights.flatMap(n => n.matches.flatMap(m => m.ids!))))].slice(0, 20);
  const a = people[0]!, b = people[1]!, sub = people[2]!;
  const base = reports[0]!.nights[0]!;
  const tour = (week: number, finish: string, from?: string | null, to?: string | null): WeekReport => {
    const nights = (from === undefined ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] : ['Sat']).map((day, i) => {
      const x = i === 2 ? sub : a, win = finish === 'draw' || finish === 'no_contest' ? null : finish === 'dq' || to === b ? b : x;
      const m: MatchLine = { id: 'same-bill', a: 'Ace', b: 'Bell', ids: [x, b], winner: win ? win === b ? 'Bell' : 'Ace' : null,
        winnerId: win ?? undefined, finish, slot: 'main', minutes: 16, critic: i === 0 ? null : 5, official: i === 1 ? null : 4.25,
        broken: false, blowoff: false, ...(finish === 'clean' ? { stip: 'falls', falls: '2-1' } : {}),
        ...(from !== undefined ? { belt: { id: 't', title: 'Town title', from, to: to!, holder: to === b ? 'Bell' : 'Ace', first: !from } } : {}) };
      return { ...base, kind: m.belt ? 'big' : 'loop', crew: 1 as const, day, matches: [m], attendance: base.capacity };
    });
    return { ...rep, week, nights, feudsEnded: [] };
  };
  const extra = [tour(417, 'clean'), tour(418, 'draw'), tour(419, 'clean', null, a), tour(420, 'dq', a, a),
    tour(421, 'no_contest', a, a), tour(422, 'dirty', a, b)];
  const saved = [...reports, ...extra.map(r => unpackWeek(JSON.parse(JSON.stringify(packWeek(archiveWeek(r))))))];

  it('counts the five performances, a stand-in and two of three falls by actual identity', () => {
    const loop = saved.slice(-6, -5);
    expect([a, sub, b].map(id => fileBouts(loop, id).length)).toEqual([4, 1, 5]);
    expect(fileBouts(loop, b).every(x => x.m.falls === '2-1')).toBe(true);
    const unknown = structuredClone(loop);
    delete unknown[0]!.nights[0]!.matches[0]!.ids;
    expect(fileBouts(unknown, a)).toHaveLength(3);
    const namesakes = unknown[0]!.nights[1]!.matches[0]!;
    namesakes.b = namesakes.a;
    expect(fileBouts(unknown, b)[0]!.winner).toBe(a);
    delete namesakes.winnerId;
    expect(fileBouts(unknown, b)[0]!.winner).toBeUndefined();
  });

  it('recounts every figure directly from the saved nights in twenty files, all time and by season', () => {
    expect(people).toHaveLength(20);
    for (const id of people) {
      const file = fileBouts(saved, id);
      for (let year = 0; year <= 9; year++) {
        const results = file.filter(x => !year || seasonOfWeek(x.week) === year);
        const actual = tally(results, id);
        const lines: MatchLine[] = [];
        let house = 0, sold = 0, high = 0;
        for (const r of saved) {
          if (year && calendarWeek(r.week).year !== year) continue;
          for (const n of r.nights) for (const m of n.matches) {
            if (m.ids?.[0] !== id && m.ids?.[1] !== id) continue;
            lines.push(m);
            high = Math.max(high, n.attendance);
            if (m.slot !== 'main') continue;
            house = Math.max(house, n.attendance);
            if (n.attendance === n.capacity) sold++;
          }
        }
        const winners = lines.filter(m => m.winnerId ? m.winnerId === id : m.winner === (m.ids![0] === id ? m.a : m.b));
        const titles = lines.filter(m => m.belt);
        const draws = lines.filter(m => m.finish === 'draw').length;
        const nc = lines.filter(m => m.finish === 'no_contest').length;
        const times = lines.map(m => m.minutes);
        expect(results).toHaveLength(lines.length);
        expect(actual.challenges - actual.reigns).toBe(titles.filter(m => m.belt!.from !== id && m.belt!.to !== id).length);
        if (times.length) expect(actual.minutes / results.length).toBe(times.reduce((sum, minutes) => sum + minutes) / times.length);
        expect(results.map(x => x.m)).toEqual(lines);
        expect(actual).toMatchObject({
          wins: winners.length, losses: lines.length - draws - nc - winners.length, draws, nc,
          clean: winners.filter(m => m.finish === 'clean').length, dirty: winners.filter(m => m.finish === 'dirty').length,
          dq: winners.filter(m => m.finish === 'dq').length, disqualified: lines.filter(m => m.finish === 'dq' && !winners.includes(m)).length,
          main: lines.filter(m => m.slot === 'main').length, sold, house, high,
          titles: titles.length, defenses: titles.filter(m => m.belt!.from === id && m.belt!.to === id).length,
          challenges: titles.filter(m => m.belt!.from !== id).length, reigns: titles.filter(m => m.belt!.from !== id && m.belt!.to === id).length,
          longest: Math.max(0, ...times), minutes: times.reduce((sum, n) => sum + n, 0),
        });
        for (const by of ['official', 'critic'] as const) {
          const scores = lines.map(m => m[by]).filter(x => x !== null);
          const top = lines.find(m => m[by] === Math.max(...scores));
          const rating = ratings(results, by);
          expect(rating.best?.m).toBe(top);
          expect([rating.count, rating.average, rating.four, rating.five]).toEqual([scores.length,
            scores.length ? scores.reduce((sum, x) => sum + x, 0) / scores.length : null,
            scores.filter(x => x >= 4).length, scores.filter(x => x === 5).length]);
        }
        const sample = Object.entries(g.stars.seasons as StarBook['seasons']).filter(([k]) => !year || Number(k) === year)
          .flatMap(([, map]) => map[id] ?? []).sort((x, y) => y.sp - x.sp || x.week - y.week)[0];
        const peak = peakStars(g.stars, year ? { season: year } : 'all', Infinity).find(p => p.id === id);
        expect([peak?.sp, peak?.week]).toEqual([sample?.sp, sample?.week]);
      }
    }
  });
});

it('keeps two feuds apart and leaves the intervening meeting in the full series', () => {
  const match = rep.nights[0]!.matches[0]!, [a, b] = match.ids!;
  const reports = [1, 2, 3, 4, 5].map(week => ({
    ...rep, week, nights: [{ ...rep.nights[0]!, matches: [match] }],
    feudsEnded: week === 2 ? [{ a: match.b, b: match.a, how: 'blowoff' as const }] : [],
    premises: week === 1 ? [{ a: match.a, b: match.b, ids: match.ids!, kind: 'size' as const, opened: true as const, verdict: 'stall' as const }] : [],
  }));
  for (const [id, other] of [[a, b], [b, a]] as const) {
    const bouts = fileBouts(reports, id).filter(x => x.opp === other);
    expect(bouts).toHaveLength(5);
    const feuds = pairFeuds({ reports }, bouts, 4);
    expect(feuds.map(f => f.bouts.map(x => x.week))).toEqual([[1, 2], [4, 5]]);
  }
});

describe('a championship on a wrestler\'s file', () => {
  it('counts the reigns in words, and names the longest only when it adds something', () => {
    expect(reignsLine([0])).toBe('Held once, for less than a week.');
    expect(reignsLine([1])).toBe('Held once, for 1 week.');
    expect(reignsLine([2, 0])).toBe('Held twice, for 2 weeks in all.');
    expect(reignsLine([12, 22, 6])).toBe('Held 3 times, for 40 weeks in all. The longest reign ran 22 weeks.');
  });
  it('says how each reign ended', () => {
    const row = { weeks: 2, defenses: 1 };
    expect(reignLine('Jan. 5, 1952', { ...row, end: 'released' }, 'he')).toBe('Won Jan. 5, 1952 · 2 weeks · 1 defense · vacant after he was released');
    expect(reignLine('Jan. 5, 1952', { ...row, defenses: 0, end: 'lost', to: 'Bob Tully' }, 'he')).toBe('Won Jan. 5, 1952 · 2 weeks · no defenses · lost to Bob Tully');
    expect(reignLine('Jan. 5, 1952', { ...row, end: 'retired' }, 'she')).toBe('Won Jan. 5, 1952 · 2 weeks · 1 defense · vacant after she retired');
    expect(reignLine('Jan. 26, 1952', { weeks: 0, defenses: 0 }, 'he')).toBe('Won Jan. 26, 1952 · less than a week · no defenses · still champion');
  });
});
