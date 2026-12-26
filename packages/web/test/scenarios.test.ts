/**
 * D135 S1: the scenario registry, event dates from the calendar, the save identity (any registered scenario, declared
 * compatible engine versions, a real 0.17.1 save loading unchanged), and the year's facts closing into a review at
 * week 52, recorded as each week commits.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { weeklyReactions, barsOf, ROAD_TO_DECEMBER, CHANNEL_SIX, TV_BIDS, THREE_SATURDAYS, DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, createDraftWorld, hallFee, rent, seedSaturdayHouses, tick, draftFingerprint, officeDraft, generateDraftPool, stepWeek, takeProposal, worldHash, type TickResult, type WeekAnswers, type World } from '@payoff/engine';
import { PROMOTION, BIDS, CHANNEL6, VACANT, SATURDAYS, FIRST, ROAD, SANDBOX, NEW_GAME, ROAD_RULES, coverLine, savedDraftProblem, draftOpeningPay, womenWarning, runIdentity, nextTentpole, scenarioDef, scenarioIds, yearEnd, yearOf } from '../src/scenarios';
import { checkSave, COMPATIBLE_ENGINES, hallRateOf, rulesProblem, saveInfo, saveText, settledTuneOf, type Save } from '../src/save';
import { weekReport, type WeekReport } from '../src/report';
import { archiveWeek, closeYear, compactReports, packWeek, unpackReports, unpackWeek, closesYear, recordWeek, reviewDue, validFacts, validReviews, type YearFacts } from '../src/year';

const C = loadPinnedConstants();
const when = (w: number) => ({ year: Math.floor((w - 1) / 52) + 1, weekOfYear: ((w - 1) % 52) + 1 });

describe('the scenario registry and the calendar dates', () => {
  it('registers Road to December, which starts in week 40 and runs to the Classic', () => {
    expect(scenarioIds()).toEqual([PROMOTION.id, ROAD.id, FIRST.id, CHANNEL6.id, VACANT.id, SATURDAYS.id, BIDS.id, SANDBOX.id]);
    expect(scenarioDef(ROAD.id)).toBe(ROAD);
    expect(scenarioDef('nope')).toBeUndefined();
    expect(ROAD).toMatchObject({ goals: 'verdict', firstWeek: 40, guide: true });
  });
  it('keeps a feud for the Classic in a new Road to December, and nowhere else (I489)', () => {
    expect(ROAD.start(2, C, undefined, { decemberRules: 'feud-v1' }).world.decemberRules).toBe('feud-v1');
    expect(ROAD.start(2, C, undefined, { decemberRules: ROAD_RULES.decemberRules }).world.decemberRules).toBe('feud-v2');
    expect(ROAD.start(2, C).world.decemberRules).toBeUndefined();
    expect(NEW_GAME).not.toHaveProperty('decemberRules');
    for (const def of [FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS]) {
      expect(def.start(2, C, undefined, { ...NEW_GAME, decemberRules: 'feud-v2' }).world.decemberRules, def.id).toBeUndefined();
    }
    expect(ROAD.victory.join(' ')).toContain('at least 3.75 official stars');
  });
  it('registers the Vacant Belt (D177): Port Quinlan in April with its belt vacant, the style the player\'s, Port Quinlan\'s to start', () => {
    const a = VACANT.start(2, C, undefined, { economy: { version: 1 }, style: VACANT.defaultStyle! });
    expect(a.world.week).toBe(13);
    expect(a.world.promotion!.title!.holder).toBeNull();
    expect(a.world.promotion!.featureStyle).toBe('feud');
    expect(VACANT).toMatchObject({ goals: 'verdict', firstWeek: 14, guide: true });
    expect(VACANT.style).toBeUndefined();
    expect(VACANT.horizon(a.scenario, 14)).toBe(21);
    expect(VACANT.over(a.scenario, { ...a.world, week: 21 })).toBe(true);
  });
  it('registers Three Saturdays (D192): Port Quinlan before week 23 with the visiting star, judged the Saturday after his last date', () => {
    const a = SATURDAYS.start(2, C, undefined, { economy: { version: 1 }, style: SATURDAYS.defaultStyle! });
    expect(a.world.week).toBe(22);
    expect(a.scenario).toMatchObject({ id: 'three-saturdays', startWeek: 23, endWeek: 28 });
    expect(a.world.wrestlers[a.scenario.visitor!]!.attraction!.deal).toBeDefined();
    expect(SATURDAYS).toMatchObject({ goals: 'verdict', firstWeek: 23 });
    expect(SATURDAYS.horizon(a.scenario, 23)).toBe(28);
    expect([SATURDAYS.over(a.scenario, a.world), SATURDAYS.over(a.scenario, { ...a.world, week: 28 } as World)]).toEqual([false, true]);
    expect(scenarioDef(SATURDAYS.id)).toBe(SATURDAYS);
  });
  it('registers the First Champion (D168): Road\'s territory in April with no belt, judged by a verdict at its third Saturday', () => {
    const a = FIRST.start(2, C);
    expect(a.world.week).toBe(13);
    expect(a.world.promotion!.title).toBeUndefined();
    expect(a.scenario).toMatchObject({ id: 'first-champion', startWeek: 14, endWeek: 25, startCash: a.world.promotion!.cash });
    expect(FIRST).toMatchObject({ goals: 'verdict', firstWeek: 14, guide: true });
    expect(FIRST.horizon(a.scenario, 14)).toBe(25);
    expect([FIRST.over(a.scenario, a.world), FIRST.over(a.scenario, { ...a.world, week: 25 } as World), FIRST.over(a.scenario, { ...a.world, status: 'folded' } as World)]).toEqual([false, true, true]);
    expect(scenarioDef(FIRST.id)).toBe(FIRST);
  });
  it('registers Wrestling on Channel 6 (D166, D172): a fresh territory in January with the pilot\'s dates, judged after September\'s big show', () => {
    const a = CHANNEL6.start(2, C);
    expect(a.world.week).toBe(0);
    expect(a.world.tv).toMatchObject({ offered: 12, from: 14, review: 20, decide: 26, until: 38, status: 'pilot' });
    expect(a.scenario).toMatchObject({ id: 'channel-6', startWeek: 1, endWeek: 38, startCash: a.world.promotion!.cash });
    expect(CHANNEL6).toMatchObject({ goals: 'verdict', firstWeek: 1, guide: true });
    expect(CHANNEL6.horizon(a.scenario, 1)).toBe(38);
    expect([CHANNEL6.over(a.scenario, a.world), CHANNEL6.over(a.scenario, { ...a.world, week: 38 } as World), CHANNEL6.over(a.scenario, { ...a.world, status: 'folded' } as World)]).toEqual([false, true, true]);
    expect(CHANNEL6.victory.join(' ')).toMatch(/\$9,500/);
    // Road's current rules call for a sellout in the Classic.
    expect(ROAD.victory[0]).toContain('Sell out the Week 51 Classic');
    expect(scenarioDef(CHANNEL6.id)).toBe(CHANNEL6);
  });
  it('gives a new sandbox run Channel 6 as its station (D174); a rebuild keeps what its save had', () => {
    const plain = SANDBOX.start(2, C), mine = SANDBOX.start(2, C, undefined, { tvOffers: true });
    expect(plain.world.tvMarket).toBeUndefined();
    expect(mine.world.tvMarket).toMatchObject({ next: 12, production: CHANNEL_SIX.production, fee: CHANNEL_SIX.fee });
    expect(mine.world.tvMarket!.station.reach[mine.world.towns[0]!.id]).toBe(1);
    expect(SANDBOX.start(2, C, { drafted: mine.drafted }, { tvOffers: true }).world).toEqual(mine.world);
    expect(SANDBOX.start(2, C, { drafted: mine.drafted }).world).toEqual(plain.world);
  });
  it('registers the sandbox: week 1 on Booker\'s picks, a scorecard, the year\'s end as its horizon, over only by a fold', () => {
    const a = SANDBOX.start(2, C);
    expect(a.world.week).toBe(0);
    expect(a.scenario).toMatchObject({ id: 'sandbox-year', startWeek: 1, startCash: a.world.promotion!.cash });
    expect(a.drafted!.picks).toHaveLength(14);
    expect(a.world.promotion!.roster).toEqual([...a.drafted!.picks].sort());
    expect(SANDBOX).toMatchObject({ goals: 'scorecard', firstWeek: 1 });
    expect([SANDBOX.horizon(a.scenario, 1), SANDBOX.horizon(a.scenario, 53)]).toEqual([52, 104]);
    expect(SANDBOX.over(a.scenario, a.world)).toBe(false);
    expect(SANDBOX.over(a.scenario, { ...a.world, status: 'folded' } as World)).toBe(true);
    // the same draft rebuilds the same world; a draft from another pool is turned away
    const b = SANDBOX.start(2, C, { drafted: a.drafted });
    expect(b.world).toEqual(a.world);
    const other = { ...a.drafted!, picks: a.drafted!.picks.slice(0, 12) };
    expect(SANDBOX.start(2, C, { drafted: other }).world.promotion!.roster).toHaveLength(12);
    expect(() => SANDBOX.start(2, C, { drafted: { ...a.drafted!, fingerprint: 'nope' } })).toThrow(/different pool/);
    // a new run drafts from recipe 4 (D164); a recipe-2 draft rebuilds recipe 2's pool, and a version-1 draft is checked by
    // version 1's print on that pool; a rebuild without a draft is refused, not guessed (Codex R9)
    expect(a.drafted!.poolVersion).toBe(4);
    const p2 = generateDraftPool(runIdentity(2, C), C, { recipe: 2 });
    const d2 = { picks: officeDraft(p2, 'booker'), poolVersion: 2, fingerprint: p2.fingerprint, title: true as const };
    const w2 = SANDBOX.start(2, C, { drafted: d2 }).world;
    const v1 = { ...d2, poolVersion: 1, fingerprint: draftFingerprint(p2, 1)! };
    expect(SANDBOX.start(2, C, { drafted: v1 }).world).toEqual(w2);
    expect(() => SANDBOX.start(2, C, {})).toThrow(/draft isn't recorded/);
  });
  it('rebuilds a mixed run (recipe 3) from its own recipe, not the latest, and keeps its divisions (D143)', () => {
    const pool = generateDraftPool(runIdentity(2, C), C, { recipe: 3 });
    const picks = SANDBOX.start(2, C).drafted!.picks; // recipe 2's picks: not this pool's people, so a new mixed draft from its own
    expect(picks).toHaveLength(14);
    const drafted = { picks: [...pool.candidates.filter((x) => x.division === 'women').slice(0, 4), ...pool.candidates.filter((x) => x.division === 'men').slice(-10)].map((x) => x.id).sort(), poolVersion: 3, fingerprint: pool.fingerprint, title: true as const };
    const a = SANDBOX.start(2, C, { drafted });
    expect(a.drafted).toMatchObject({ poolVersion: 3, fingerprint: pool.fingerprint });
    expect(a.world.divisions).toEqual(pool.divisions);
    expect(a.world.promotion!.roster.filter((x) => a.world.characters[x]!.division === 'women')).toHaveLength(4);
    expect(SANDBOX.start(2, C, { drafted: a.drafted }).world).toEqual(a.world);
    // a mixed draft checked against recipe 2's pool would be turned away; the recipe it names is what's generated
    expect(() => SANDBOX.start(2, C, { drafted: { ...drafted, fingerprint: SANDBOX.start(2, C).drafted!.fingerprint } })).toThrow(/different pool/);
    // a new run is still recipe 2, with no divisions
    expect(SANDBOX.start(2, C).world.divisions).toBeUndefined();
  });
  it('carries the run\'s economy through both starts and a rebuild from the seed and draft; no economy is legacy (D157)', () => {
    const E1 = { version: 1 } as const;
    for (const def of [ROAD, SANDBOX]) {
      const legacy = def.start(3, C);
      expect(legacy.world.economy).toBeUndefined();
      expect(Object.values(legacy.world.wrestlers).some((w) => w.deal)).toBe(false);
      const a = def.start(3, C, undefined, { economy: E1 });
      expect(a.world.economy).toEqual(E1);
      expect(a.world.promotion!.roster.every((x) => a.world.wrestlers[x]!.deal)).toBe(true);
      const again = def.start(3, C, a.drafted ? { drafted: a.drafted } : undefined, { economy: E1 });
      expect(worldHash(again.world)).toBe(worldHash(a.world));
      expect(worldHash(def.start(3, C, legacy.drafted ? { drafted: legacy.drafted } : undefined).world)).toBe(worldHash(legacy.world));
    }
  });
  it('words the draft\'s injury cover by division (D143)', () => {
    const roster = (m: number, w: number) => [...Array<'men'>(m).fill('men'), ...Array<'women'>(w).fill('women')];
    expect(coverLine(roster(10, 4), 6)).toBe('10 men and 4 women can form 7 legal pairs. This show uses up to 6. With one woman unavailable, you can still book one women\'s bout.');
    expect(coverLine(roster(9, 5), 6)).toBe('9 men and 5 women can form 6 legal pairs. This show uses up to 6. With one woman unavailable, you can still book two women\'s bouts.');
    expect(coverLine(roster(12, 2), 6)).toBe('12 men and 2 women can form 7 legal pairs. This show uses up to 6. With one woman unavailable, the women can\'t book a bout.');
    expect(coverLine(roster(14, 0), 6)).toBe('14 men and 0 women can form 7 legal pairs. This show uses up to 6.');
    // the warning below four women agrees with the cover (Codex R15): three less one still makes a bout
    expect(womenWarning(roster(11, 3), 6)).toBe('Only 3 women: with one out you can still book one women\'s bout, but there\'s no one to spare for a second absence. Four are recommended.');
    expect(womenWarning(roster(12, 2), 6)).toBe('Only 2 women: with one out, the women\'s division can\'t book a bout. Four are recommended.');
    expect(womenWarning(roster(13, 1), 6)).toMatch(/^One woman: the women's division can't book a bout/);
    expect(womenWarning(roster(10, 4), 6)).toBeNull();
  });
  it('finds the next Classic and the year\'s end from the calendar', () => {
    expect([nextTentpole(1), nextTentpole(40), nextTentpole(51), nextTentpole(52), nextTentpole(53)]).toEqual([51, 51, 51, 103, 103]);
    expect([yearEnd(1), yearEnd(40), yearEnd(52), yearEnd(53), yearEnd(104)]).toEqual([52, 52, 52, 104, 104]);
    expect([yearOf(1), yearOf(52), yearOf(53)]).toEqual([1, 1, 2]);
  });
});

describe('the save identity (D135 S1)', () => {
  const fixture = (): Record<string, unknown> => JSON.parse(readFileSync(new URL('./fixtures/road-0.17.1-half-card.json', import.meta.url), 'utf8'));
  /** The rules the fixture was made under (constants unchanged from 0.17.1 until LENGTH_RULE in 0.29.0), for the checks of engine compatibility alone. */
  const FIXTURE_RULES = (fixture().world as { identity: { constantsHash: string } }).identity.constantsHash;
  const id = (engine: string, compatible: string[] = []) => ({ engine, compatible, constantsHash: FIXTURE_RULES, rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() });

  it('loads a real 0.17.1 Road to December save, with its half-built card unchanged and the new house names', () => {
    const raw = fixture();
    const s = checkSave(raw, id('0.17.1'));
    if (typeof s === 'string') throw new Error(s);
    expect(s.world.week).toBe(39);
    expect(s.build?.loop?.slots.filter(Boolean)).toHaveLength(1);
    expect(s.build?.loop?.slots[0]).toMatchObject({ locked: true });
    const expected = JSON.stringify(raw.world).replaceAll('Harbor City', 'Port Quinlan').replaceAll('Harbor Circuit', 'Tidewater Circuit').replaceAll('HCW', 'PQW');
    expect(s.world).toEqual(JSON.parse(expected));
    expect(saveInfo(raw, id('0.17.1'), when)).toMatchObject({ status: 'ok', year: 1, week: 40 });
  });
  it('keeps a save from a declared compatible engine off the rebuild path, and sends any other older one down it', () => {
    const raw = fixture();
    const s = checkSave(raw, id('0.18.0', ['0.17.1']));
    if (typeof s === 'string') throw new Error(s);
    expect(s.engine).toBe('0.18.0');
    expect(s.build?.loop?.slots[0]).toMatchObject({ locked: true });
    expect(saveInfo(raw, id('0.18.0', ['0.17.1']), when).status).toBe('ok');
    expect(checkSave(raw, id('0.18.0'))).toMatch(/older version/);
  });
  it(`on this build (engine ${ENGINE_VERSION}), a 0.17.1 save rebuilds by replaying its decisions: the booker's judgment and the length range changed every run (D165); 0.29.0's load as they are (D168)`, () => {
    const raw = fixture();
    const live = { engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    expect(COMPATIBLE_ENGINES).not.toContain('0.17.1');
    expect(saveInfo(raw, live, when).status).toBe('rebuild');
    expect(checkSave(raw, live)).toMatch(/older version/);
    // Its engine declared compatible, the constants still differ (LENGTH_RULE): it rebuilds all the same.
    expect(constantsHash(C)).not.toBe(FIXTURE_RULES);
    const compatible = { ...live, compatible: ['0.17.1'] };
    expect(checkSave(raw, compatible)).toMatch(/different rules/);
    expect(saveInfo(raw, compatible, when).status).toBe('rebuild');
  });
  it('lists a rebuild known to fail as an older save, saying why (D173): no draft recorded, or a pool this version no longer generates', () => {
    const seed = 2;
    const { drafted } = SANDBOX.start(seed, C);
    expect(savedDraftProblem(seed, C, drafted)).toBeNull();
    expect(savedDraftProblem(seed, C, undefined)).toMatch(/draft isn't recorded/);
    expect(savedDraftProblem(seed, C, { ...drafted!, fingerprint: '0000000000000000' })).toBe('this version drafts from a different pool of wrestlers');
    expect(() => SANDBOX.start(seed, C, { drafted: { ...drafted!, fingerprint: '0000000000000000' } })).toThrow(/different pool of wrestlers, so the run can't be rebuilt/);
    // A save the identity would rebuild (a 0.17.1 Road save with its whole log) is listed as an older save, with the reason, when the page knows the rebuild can't work.
    const raw = fixture();
    const live = { engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    expect(saveInfo(raw, { ...live, rebuildProblem: () => null }, when).status).toBe('rebuild');
    expect(saveInfo(raw, { ...live, rebuildProblem: () => 'this version drafts from a different pool of wrestlers' }, when)).toMatchObject({ status: 'old', reason: 'this version drafts from a different pool of wrestlers' });
  });
  it('turns away a scenario this build doesn\'t know', () => {
    const raw = fixture();
    (raw.scenario as Record<string, unknown>).id = 'someone-elses';
    expect(checkSave(raw, id('0.17.1'))).toMatch(/scenario is missing/);
  });
  it('keeps the year\'s facts and reviews only when whole', () => {
    const raw = fixture();
    const f = recordWeek(undefined, rep(40));
    raw.year = f;
    raw.reviews = [closeYear({ ...f, year: 0 } as YearFacts, { years: [] } as unknown as World)];
    raw.lastReviewedYear = 0;
    const s = checkSave(raw, id('0.17.1'));
    if (typeof s === 'string') throw new Error(s);
    expect(s.year).toEqual(f);
    expect(s.reviews).toHaveLength(1);
    expect(s.lastReviewedYear).toBe(0);
    raw.year = { ...f, best: { week: 'x' } };
    raw.reviews = 'no';
    const t = checkSave(raw, id('0.17.1'));
    if (typeof t === 'string') throw new Error(t);
    expect(t.year).toBeUndefined();
    expect(t.reviews).toBeUndefined();
  });
});

/** A week's report, made up: one loop night and, in a big-show week, Saturday. */
function rep(week: number, o: Partial<WeekReport> = {}): WeekReport {
  const m = (a: string, b: string, official: number | null, blowoff = false) => ({ slot: 'main', a, b, winner: a, finish: 'clean', minutes: 15, blowoff, critic: official, official, broken: false });
  const nights = [{ day: 'Mon', town: 'Port Quinlan', kind: 'loop', attendance: 1000 + week, capacity: 2000, gate: 50000, matches: [m('A', 'B', 2.5), m('C', 'D', null)] }];
  if (week % 52 === 51) nights.push({ day: 'Sat', town: 'Port Quinlan', kind: 'tentpole', attendance: 4000, capacity: 4500, gate: 300000, matches: [m('E', 'F', 3), m('G', 'H', 4.25, true)] });
  return { week, label: `week ${week}`, nights, cancelled: [], cashBefore: week * 100, cashAfter: week * 100 + 50, budget: null, folded: false, items: [], feudsEnded: [], ...o };
}

describe('the year\'s facts and the year-end checkpoint (D135 S1)', () => {
  it('records each week as it commits: weeks, cash, gate, the best match, the biggest crowd, the Classic, feuds and plans', () => {
    let f: YearFacts | undefined;
    f = recordWeek(f, rep(49, { feudsEnded: [{ a: 'A', b: 'B', how: 'apart' }], plans: [{ text: 'Keep A vs B going', met: false, why: 'x' }] }));
    f = recordWeek(f, rep(50));
    f = recordWeek(f, rep(51, { feudsEnded: [{ a: 'G', b: 'H', how: 'blowoff' }], plans: [{ text: 'End G vs H', met: true, why: 'y' }] }));
    expect(f).toMatchObject({ year: 1, weeks: 3, first: 49, last: 51, cashStart: 4900, cashEnd: 5150, gate: 50000 * 3 + 300000, blowoffs: 1, apart: 1, folded: false });
    expect(f.best).toMatchObject({ week: 51, a: 'G', b: 'H', official: 4.25, blowoff: true });
    expect(f.crowd).toMatchObject({ week: 51, attendance: 4000 });
    expect(f.classic).toMatchObject({ week: 51, attendance: 4000, capacity: 4500, main: { a: 'G', b: 'H', official: 4.25 } });
    expect(f.plans.map((p) => [p.week, p.met])).toEqual([[49, false], [51, true]]);
    expect(validFacts(f)).toBe(true);
    // the next year starts its own facts
    const g = recordWeek(f, rep(53));
    expect(g).toMatchObject({ year: 2, weeks: 1, first: 53, classic: null, plans: [] });
  });
  it('closes the year after week 52 with the engine\'s profit and Prestige, and offers its review until seen', () => {
    expect([closesYear(51), closesYear(52), closesYear(104), closesYear(53)]).toEqual([false, true, true, false]);
    const f = recordWeek(undefined, rep(52));
    const r = closeYear(f, { years: [{ year: 1, profit: 1234500, prestige: 701 }] } as unknown as World);
    expect(r).toMatchObject({ year: 1, profit: 1234500, prestige: 701 });
    expect(closeYear(f, { years: [] } as unknown as World)).toMatchObject({ profit: null, prestige: null });
    expect(validReviews([r])).toBe(true);
    expect(validReviews([r, r])).toBe(false);
    expect(reviewDue([r], undefined)).toBe(r);
    expect(reviewDue([r], 1)).toBeNull();
    expect(reviewDue(undefined, undefined)).toBeNull();
  });
  it('archives a week for a long run: every bout\'s result and the money kept, the inbox and forecasts dropped; the last 8 stay whole', () => {
    const full = { ...rep(51, { plans: [{ text: 'p', met: true, why: 'w' }], decisions: [{ text: 'd' }] }), items: [{ masthead: 'm', headline: 'h', body: 'b'.repeat(500) }], forecast: { price: 150 } } as WeekReport;
    full.payLetters = [[{ id: 'w', name: 'The Weasel', raised: false }]];
    const a = archiveWeek(full);
    expect(a.payLetters).toBeUndefined();
    expect(a).toMatchObject({ archived: true, week: 51, cashAfter: 5150, items: [], plans: [{ text: 'p' }], decisions: [{ text: 'd' }] });
    expect(a.forecast).toBeUndefined();
    expect(a.nights.map((n) => n.matches.map((m) => [m.a, m.b, m.official]))).toEqual([[['A', 'B', 2.5], ['C', 'D', null]], [['E', 'F', 3], ['G', 'H', 4.25]]]);
    expect(JSON.stringify(a).length).toBeLessThan(JSON.stringify(full).length);
    const reps = Array.from({ length: 12 }, (_, k) => ({ ...full, week: 40 + k }));
    const c = compactReports(reps);
    expect(c.map((r) => r.archived === true)).toEqual([true, true, true, true, false, false, false, false, false, false, false, false]);
    expect(compactReports(c)).toEqual(c);
  });
  it('continues a genuine 0.52.0 Television Bids save on its own rules (the 0.53.0 review)', () => {
    // Recorded from the 0.52.0 page: Television Bids on territory 2, its first week played (browser check 136 continues it).
    const raw = JSON.parse(readFileSync(new URL('./fixtures/tv-bids-0.52.0.json', import.meta.url), 'utf8')) as Record<string, unknown> & { world: World & Record<string, unknown> };
    expect(raw.engine).toBe('0.52.0');
    expect((raw.scenario as { id: string }).id).toBe(BIDS.id);
    // Its rules: the ones it was made under (no hall rules, no admission rules, no settled rules), all known here.
    expect(rulesProblem(raw.world)).toBeNull();
    expect(hallRateOf(raw.world.halls)).toBeNull();
    expect(settledTuneOf(raw.world.settledMemory)).toBeNull();
    expect(raw.world.admission).toBeUndefined();
    // A compatible engine with the same constants: it loads as it is, at its week, with its decision record.
    const today = { engine: ENGINE_VERSION, compatible: [...COMPATIBLE_ENGINES], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    const s = checkSave(raw, today);
    if (typeof s === 'string') throw new Error(s);
    expect(s).toMatchObject({ engine: ENGINE_VERSION, answersWeek: 41 });
    expect(s.world.week).toBe(40);
    expect(s.log).toHaveLength(1);
    // Its next week plays on today's engine under its own terms: the flat rent a night, one ticket price all week.
    const r = tick(s.world, { constants: C, hooks: DEFAULT_HOOKS });
    expect(r.world.week).toBe(41);
    expect(r.world.halls).toBeUndefined();
    expect(r.world.admission).toBeUndefined();
    expect(r.ledger.filter((x) => x.account === 'rent')).toHaveLength(5);
    for (const e of r.ledger.filter((x) => x.account === 'rent')) {
      const gate = r.ledger.find((x) => x.account === 'gate' && x.day === e.day)!.amount;
      expect(e.amount).toBe(-rent(gate, C));
    }
  });
  it('loads a genuine 0.57.0 Three Saturdays save as it is, its advice unconfirmed (the 0.58.0 review\'s P1)', () => {
    // Recorded from the 0.57.0 page: territory 16 on Easy, week 23 played, no plan ever chosen. 0.57.0 kept the Office's
    // recommendation as `satAdvice`; 0.58.0 reads that field as the owner's choice, so a save from before it drops it.
    const raw = JSON.parse(readFileSync(new URL('./fixtures/three-saturdays-0.57.0.json', import.meta.url), 'utf8')) as Record<string, unknown> & { world: World };
    expect(raw.engine).toBe('0.57.0');
    expect(raw.satAdvice).toEqual({ plan: 'star' });
    const today = { engine: ENGINE_VERSION, compatible: [...COMPATIBLE_ENGINES], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    const s = checkSave(raw, today);
    if (typeof s === 'string') throw new Error(s);
    expect(s.world.week).toBe(23);
    expect(s.satAdvice).toBeUndefined();
    expect(s.bidsAdvice).toBeUndefined();
    expect(s.log).toHaveLength(1);
    // Saved on this version, the owner's choice is his and stays.
    const mine = checkSave({ ...raw, engine: ENGINE_VERSION, satAdvice: { plan: 'town' }, bidsAdvice: { plan: 'market' } }, today);
    if (typeof mine === 'string') throw new Error(mine);
    expect(mine.satAdvice).toEqual({ plan: 'town' });
    expect(mine.bidsAdvice).toEqual({ plan: 'market' });
    // 0.56.0 kept the Bids' recommendation the same way.
    const bids = checkSave({ ...raw, engine: '0.56.0', bidsAdvice: { plan: 'face' } }, today);
    if (typeof bids === 'string') throw new Error(bids);
    expect(bids.bidsAdvice).toBeUndefined();
  });
  it('continues a genuine 0.53.0 Television Bids save with Port Adair booked, on one price, to Port Adair (the 0.54.0 review)', () => {
    // Recorded from the 0.53.0 page: the network taken in week 40 with Port Adair's Saturday in week 50, week 41 played.
    const raw = JSON.parse(readFileSync(new URL('./fixtures/tv-bids-0.53.0.json', import.meta.url), 'utf8')) as Record<string, unknown> & { world: World & Record<string, unknown> };
    expect(raw.engine).toBe('0.53.0');
    expect(raw.world.bids?.market).toEqual({ week: 50 });
    expect(raw.world.halls).toBeDefined();
    expect(raw.world.admission).toBeUndefined();
    const today = { engine: ENGINE_VERSION, compatible: [...COMPATIBLE_ENGINES], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    const s = checkSave(raw, today);
    if (typeof s === 'string') throw new Error(s);
    expect(s.world.week).toBe(41);
    // To Port Adair's week on today's engine: one price a week on every night, Port Adair's Saturday included, and the
    // hall's rent by its seats.
    let w = s.world;
    for (let k = 0; k < 9; k++) {
      const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
      w = r.world;
      const shows = w.history.at(-1)!.shows;
      expect(new Set(shows.map((x) => x.price)).size).toBe(1);
      for (const x of shows) expect(x.rent).toBe(rent(x.gate, C, hallFee(w.halls, x.capacity)));
    }
    expect(w.week).toBe(50);
    expect(w.admission).toBeUndefined();
    expect(w.promotion!.saturdayPrice).toBeUndefined();
    expect(w.history.at(-1)!.shows.some((x) => x.kind !== 'loop' && x.townId === 'T-M')).toBe(true);
  });
  it('continues a genuine 0.54.0 Television Bids save with Saturday\'s own price committed before the Classic (the 0.54.0 review)', () => {
    // Recorded from the 0.54.0 page: the network with Port Adair in week 44 at its own $1.75 (the road $2.00), Port Quinlan's
    // week-47 Saturday back at the road's, and $2.50 set for the Classic in week 50 (the road $2.25). Check 138 plays it.
    const raw = JSON.parse(readFileSync(new URL('./fixtures/tv-bids-0.54.0-classic.json', import.meta.url), 'utf8')) as Record<string, unknown> & { world: World & Record<string, unknown> };
    expect(raw.engine).toBe('0.54.0');
    expect(raw.world.admission).toEqual({ version: 1 });
    expect(raw.world.promotion).toMatchObject({ ticketPrice: 225, saturdayPrice: 250 });
    // 0.54.0 kept no per-town record; today's is rebuilt from its books.
    expect(raw.world.promotion!.saturdayHouses).toBeUndefined();
    const today = { engine: ENGINE_VERSION, compatible: [...COMPATIBLE_ENGINES], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() };
    const s = checkSave(raw, today);
    if (typeof s === 'string') throw new Error(s);
    expect(s.world.week).toBe(50);
    expect(s.world.promotion).toMatchObject({ ticketPrice: 225, saturdayPrice: 250 });
    const byWeek = (wk: number) => s.world.history.find((x) => x.week === wk)!.shows;
    const big = (wk: number) => byWeek(wk).find((x) => x.kind !== 'loop')!;
    const loops = (wk: number) => new Set(byWeek(wk).filter((x) => x.kind === 'loop').map((x) => x.price));
    expect(big(44)).toMatchObject({ townId: 'T-M', price: 175 });
    expect(loops(44)).toEqual(new Set([200]));
    expect(big(47)).toMatchObject({ townId: 'T-A', price: 200 });
    expect(loops(47)).toEqual(new Set([200]));
    const houses = seedSaturdayHouses(s.world.history);
    expect(houses['T-M']!.map((x) => x.price)).toEqual([175]);
    expect(houses['T-A']!.at(-1)).toMatchObject({ week: 47, price: 200 });
  });
  it('packs an archived week for storage and unpacks it exactly; a save round-trips through its text', () => {
    const a = archiveWeek({ ...rep(51, { plans: [{ text: 'p', met: true, why: 'w' }] }), nights: [...rep(51).nights, { day: 'Tue', town: 'T', kind: 'loop', attendance: 1, capacity: 2, gate: 3, matches: [{ slot: 'main', a: 'A', b: 'Z', winner: null, finish: 'no_contest', minutes: 9, blowoff: false, critic: null, official: null, broken: true }] }] });
    const p = packWeek(a);
    expect(unpackWeek(JSON.parse(JSON.stringify(p)))).toEqual(a);
    expect(JSON.stringify(p).length).toBeLessThan(JSON.stringify(a).length * 0.7);
    expect(unpackReports([p, { x: 1 }, { ...p, names: [] }])).toEqual([a, { x: 1 }, null]);
    const raw = JSON.parse(readFileSync(new URL('./fixtures/road-0.17.1-half-card.json', import.meta.url), 'utf8')) as Save;
    const long = { ...raw, reports: [a, a, ...raw.reports] } as Save;
    const text = saveText(long);
    expect(text).toContain('"packed":1');
    const back = checkSave(JSON.parse(text), { engine: raw.engine, compatible: [], constantsHash: raw.world.identity.constantsHash, rulesetVersion: RULESET_VERSION, scenarioIds: scenarioIds() });
    if (typeof back === 'string') throw new Error(back);
    expect(back.reports.slice(0, 2)).toEqual([a, a]);
  });
  it('closes a real year: the office plays Road to December\'s world through week 52, and the year\'s review has the engine\'s figures', () => {
    let world = ROAD.start(2, C).world;
    let facts: YearFacts | undefined;
    let review = null;
    while (world.week < 52) {
      const r = play(world);
      const report = weekReport(world, r);
      facts = recordWeek(facts, report);
      if (closesYear(report.week)) review = closeYear(facts, r.world);
      world = r.world;
    }
    expect(review).toMatchObject({ year: 1, weeks: 13, first: 40, last: 52 });
    expect(review!.classic?.week).toBe(51);
    expect(typeof review!.profit).toBe('number');
    expect(review!.prestige).toBeGreaterThan(0);
  });
});

function play(world: World): TickResult {
  let a: WeekAnswers = {};
  for (let guard = 0; guard < 30; guard++) {
    const s = stepWeek(world, C, a);
    if (s.kind === 'done') return s.result;
    if (s.kind !== 'decision') throw new Error(s.message);
    const d = s.decision;
    a = takeProposal(a, d);
  }
  throw new Error('too many decisions');
}

describe('the draft\'s opening payroll (salary review P2)', () => {
  it('each pick\'s guarantee is the deal the drafted world opens with, whoever else is picked', () => {
    const pool = generateDraftPool(runIdentity(4, C), C);
    const pay = draftOpeningPay(pool, C, { version: 1 });
    const booker = officeDraft(pool, 'booker');
    // Another legal roster: the booker's, its dearest pick swapped for the cheapest candidate he passed on.
    const charge = (id: string) => pool.candidates.find((c) => c.id === id)!.charge;
    const dearest = [...booker].sort((a, b) => charge(b) - charge(a))[0]!;
    const cheapest = pool.candidates.filter((c) => !booker.includes(c.id)).sort((a, b) => a.charge - b.charge)[0]!.id;
    const other = [...booker.filter((id) => id !== dearest), cheapest].sort();
    for (const picks of [booker, other]) {
      const world = createDraftWorld(pool, picks, C, { economy: { version: 1 } });
      for (const id of picks) expect(pay[id], id).toBe(world.wrestlers[id]!.deal!.guarantee);
    }
    expect(draftOpeningPay(pool, C, { version: 1 })).toBe(pay);
  });
});

describe('the Books\' payroll per paid week, and the year\'s deals (calibration round 2, D160)', () => {
  it('a week on deals records its paid weeks, its nights and the deals signed; the year adds them up; older facts still read', () => {
    const pool = generateDraftPool(runIdentity(5, C), C);
    let w: World = createDraftWorld(pool, officeDraft(pool, 'booker'), C, { economy: { version: 1 } });
    let facts: YearFacts | undefined;
    for (let i = 0; i < 30; i++) {
      const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS });
      const rep = weekReport(w, r);
      expect(rep.payroll!.paid).toBe(r.ledger.filter((e) => e.account === 'guarantee').length);
      facts = recordWeek(facts, rep);
      w = r.world;
    }
    const p = facts!.payroll!;
    expect(p.paid).toBeGreaterThan(0);
    expect(p.nights).toBeGreaterThan(0);
    expect(p.countedGuarantees).toBe(p.guarantees);
    const renewals = (p.deals ?? []).filter((d) => d.from !== undefined);
    expect(renewals.length).toBe(p.renewed + p.countered + (p.raised ?? 0));
    expect(validFacts(facts)).toBe(true);
    // A year saved before these were kept still validates.
    const { paid: _a, nights: _b, counted: _c, countedGuarantees: _d, countedPayoffs: _e, deals: _f, ...old } = p;
    expect(validFacts({ ...facts, payroll: old })).toBe(true);
    expect(validFacts({ ...facts, payroll: { ...p, deals: [{ name: 'X' }] } })).toBe(false);
  });
});

describe('Road to December states the bar a new game is judged on (the 0.64.0 review)', () => {
  it('gives the Bids face goal its 45% recognition mark, not the 25% word known', () => {
    const face = BIDS.victory.find((v) => /recognition/.test(v)) ?? '';
    expect(face).toMatch(/45% recognition in three other towns/);
    expect(face).not.toMatch(/\bknown\b/);
  });
  it('names the feud rules\' blowoff mark, not the old 4★, in Victory conditions', () => {
    const bar = barsOf(ROAD_TO_DECEMBER, ROAD_RULES).blowoffStars;
    expect(bar).toBe(3.75);
    expect(ROAD.premise).not.toContain(String(bar));
    expect(ROAD.victory[1]).toContain(`rated at least ${bar} official stars`);
    expect([ROAD.premise, ...ROAD.victory].join(' ')).not.toMatch(/\b4★/);
  });
});

describe('the New Game rules state the bars a new game is judged on (copy audit §1, Version 231)', () => {
  const dollars = (cents: number) => `$${(cents / 100).toLocaleString('en-US')}`;
  it('names The Television Bids\' money target for a new game, not the base target', () => {
    const bars = barsOf(TV_BIDS, NEW_GAME);
    const line = BIDS.victory.find((v) => /^Net at least/.test(v)) ?? '';
    expect(line).toContain(dollars(TV_BIDS.classicMoney.net));
    expect(line).toContain(`${dollars(TV_BIDS.classicMoney.extra)} above the required gate`);
    expect(line).not.toContain(dollars(bars.money));
    expect(line).not.toContain(dollars(TV_BIDS.money));
    expect(BIDS.victory.join(' ')).toContain(`${Math.round(bars.faceRecognition * 100)}% recognition in ${bars.faceTowns === 3 ? 'three' : bars.faceTowns} other towns`);
  });
  it('names Three Saturdays\' star bars for a new game (The Vacant Belt has no rule layers)', () => {
    const s = barsOf(THREE_SATURDAYS, NEW_GAME);
    expect(SATURDAYS.victory.join(' ')).toContain(`${s.starGain} Drawing Power since takeover and headline the return before ${s.starHouse.toLocaleString('en-US')} or more`);
  });
});

describe('New Game, copy release 2', () => {
  it('gives each story its single premise and keeps all three, any one and required distinct', () => {
    const stories = [ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS];
    expect(stories.map((story) => story.premise)).toEqual([
      'The Lamplight Classic is in December. You need a feud that can fill the hall.',
      'Port Quinlan’s never had a champion. Crown one in May. The first defense is in June.',
      'Channel 6 wants half an hour every week, and you pick what goes on it. Give away too much and September’s gate could suffer.',
      'Your champion left for another promotion. You’ve been cutting ticket prices to fill the hall. Who can bring the gate back up?',
      'A national star has three Saturdays free. Who’ll draw a crowd on the fourth?',
      'Keystone offers a full hour on three stations. Meridian offers half an hour on twelve. Or you can stick with Channel 6.',
    ]);
    expect(stories.slice(0, 4).every((s) => s.requirement === 'All three.' && s.victory.length === 3)).toBe(true);
    expect(FIRST.schedule).toEqual(['Week 17 · Announce · Sat. April 26', 'Week 21 · Crown · Sat. May 24', 'Week 25 · Defend · Sat. June 21']);
    expect(CHANNEL6.victory[0]).toContain('20.50 average over the last six broadcasts, Weeks 21–26 (Tues. May 20 to Mon. June 23)');
    expect(SATURDAYS.requirement).toContain('Any one in Week 28');
    expect(BIDS.requirement).toContain('Required in Week 51');
    expect(BIDS.requiredGate).toContain('a full house at the price when the letters came');
    expect(BIDS.victory).toHaveLength(3);
  });
  it('keeps Promotion Mode finite and leaves the unconditional vacant belt to the old sandbox', () => {
    expect(PROMOTION.premise).toContain('Pick your roster or take Stan’s picks.');
    expect(PROMOTION.premise).not.toContain('vacant');
    expect(PROMOTION.span).toContain('January 1, 1952 to January 1, 1960');
    expect(PROMOTION.victory.join(' ')).toContain('The run ends on January 1, 1960, or earlier if the promotion folds.');
    expect(SANDBOX.premise).toContain('The belt is vacant.');
    expect(SANDBOX.victory).toEqual(['Each December, compare your year with the last. The run ends if the promotion folds.']);
  });
});

describe('I410 · the rotate loop on a new career', () => {
  it('opts in both new drafts and leaves old drafts and all storylines alone', () => {
    for (const def of [PROMOTION, SANDBOX]) {
      const { world, drafted } = def.start(2, C, undefined, NEW_GAME);
      expect(world.repeatRules).toBe('rotate-v1');
      expect(def.start(2, C, { drafted }).world).not.toHaveProperty('repeatRules');
    }
    for (const def of [ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS]) {
      expect(def.start(2, C, undefined, NEW_GAME).world).not.toHaveProperty('repeatRules');
    }
  });
});

describe('I406 · the crowd on a new career', () => {
  it('opts in both new drafts and leaves old drafts and all storylines alone', () => {
    for (const def of [PROMOTION, SANDBOX]) {
      const { world, drafted } = def.start(2, C, undefined, NEW_GAME);
      expect(world.starPowerRules).toBe('walk-v1');
      expect(def.start(2, C, { drafted }).world).not.toHaveProperty('starPowerRules');
    }
    for (const def of [ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS]) {
      expect(def.start(2, C, undefined, NEW_GAME).world).not.toHaveProperty('starPowerRules');
    }
  });
  it('lets the first town tell a repeated reaction, including when later cheers were bigger', () => {
    const { world } = PROMOTION.start(2, C, undefined, NEW_GAME);
    const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS });
    const nights = weekReport(world, r).nights;
    const all = r.summary.reactions!;
    const loop = all.filter(x => x.id === all[0]!.id && x.matchId === all[0]!.matchId);
    const reactions = loop.slice(0, 3).map((x, i) => ({ ...x, tail: 'hot' as const,
      swing: { direction: 'hot' as const, reason: 'home' as const, size: i + 1,
        line: `${nights[i]!.town} cheered Dale on home ground.` } }));
    expect(reactions).toHaveLength(3);
    const result = { ...r, summary: { ...r.summary, reactions } };
    const original = JSON.stringify(reactions);
    for (const mode of ['live', 'rebuild'] as const) {
      expect(weekReport(world, result, mode).crowd).toEqual([{
        day: loop[0]!.day, matchId: loop[0]!.matchId,
        line: `${reactions[0]!.swing.line} So did ${nights[1]!.town} and ${nights[2]!.town}.`,
      }]);
    }
    expect(JSON.stringify(reactions)).toBe(original);
  });

  it('keeps different wrestlers, different causes and opposite reactions separate', () => {
    const { world } = PROMOTION.start(2, C, undefined, NEW_GAME);
    const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS });
    const [a, b] = r.summary.reactions!;
    const first = { ...a!, tail: 'hot' as const,
      swing: { direction: 'hot' as const, reason: 'home' as const, size: 2, line: 'Millbrook cheered Dale.' } };
    for (const change of [
      { id: b!.id },
      { swing: { ...first.swing, reason: 'wins' as const } },
      { tail: 'cold' as const, swing: { ...first.swing, direction: 'cold' as const, reason: 'stale' as const } },
    ]) {
      const reactions = [first, { ...first, day: 'Tue' as const, ...change }];
      expect(weekReport(world, { ...r, summary: { ...r.summary, reactions } }).crowd).toHaveLength(2);
    }
  });
  it('prints the two biggest distinct swings in size order with the right bouts, including on rebuild', () => {
    const { world } = PROMOTION.start(2, C, undefined, NEW_GAME);
    const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS });
    const all = r.summary.reactions!;
    const reactions = all.filter((x, i) => all.findIndex(y => y.matchId === x.matchId) === i)
      .slice(0, 3).map((x, i) => ({ ...x, tail: 'cold' as const, swing: {
        direction: 'cold' as const, reason: 'stale' as const, size: i + 1, line: `The crowd went quiet for ${x.id}.`,
      } }));
    expect(reactions).toHaveLength(3);
    const result = { ...r, summary: { ...r.summary, reactions } };
    const lines = [reactions[2]!, reactions[1]!].map(x => ({ day: x.day, matchId: x.matchId, line: x.swing.line }));
    for (const mode of ['live', 'rebuild'] as const) {
      const report = weekReport(world, result, mode);
      expect(report.crowd).toEqual(lines);
      for (const x of lines) expect(report.nights.find(n => n.day === x.day)?.matches.some(m => m.id === x.matchId)).toBe(true);
    }
  });
});

describe('I418 · towns with tastes on a new career', () => {
  it('deals every town a taste in both new drafts and leaves old drafts and all storylines alone', () => {
    for (const def of [PROMOTION, SANDBOX]) {
      const { world, drafted } = def.start(2, C, undefined, NEW_GAME), again = def.start(2, C, undefined, NEW_GAME).world, other = def.start(3, C, undefined, NEW_GAME).world;
      expect(world.townRules).toBe('tastes-v1');
      expect(world.towns.map((t) => t.taste)).toEqual(again.towns.map((t) => t.taste));
      expect(world.towns.map((t) => t.taste)).not.toEqual(other.towns.map((t) => t.taste));
      expect(world.towns.every((t) => t.taste)).toBe(true);
      expect(def.start(2, C, { drafted }).world).not.toHaveProperty('townRules');
    }
    for (const def of [ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS]) {
      expect(def.start(2, C, undefined, NEW_GAME).world).not.toHaveProperty('townRules');
    }
  });
});

describe('I439 · the broadcast’s offers on a new career', () => {
  it('gives both new drafts the offers, and leaves old drafts and the storylines on the pick they had', () => {
    for (const def of [PROMOTION, SANDBOX]) {
      const { world, drafted } = def.start(2, C, undefined, NEW_GAME);
      expect(world.tvRules).toBe('offers-v1');
      expect(def.start(2, C, { drafted }, { ...NEW_GAME, tvRules: undefined }).world).not.toHaveProperty('tvRules');
    }
    for (const def of [ROAD, FIRST, VACANT, SATURDAYS, BIDS]) expect(def.start(2, C, undefined, NEW_GAME).world).not.toHaveProperty('tvRules');
  });
  it('gives them to a new Channel 6, and leaves one begun before them on its pick', () => {
    expect(CHANNEL6.start(2, C, undefined, NEW_GAME).world.tvRules).toBe('offers-v1');
    expect(CHANNEL6.start(2, C, undefined, { ...NEW_GAME, tvRules: undefined }).world).not.toHaveProperty('tvRules');
  });
});

describe('I411 · the night decides on a new career', () => {
  it('opts in both new drafts and leaves old drafts and all storylines alone', () => {
    for (const def of [PROMOTION, SANDBOX]) {
      const { world, drafted } = def.start(2, C, undefined, NEW_GAME);
      expect(world.nightRules).toBe('night-v1');
      expect(def.start(2, C, { drafted }).world).not.toHaveProperty('nightRules');
    }
    for (const def of [ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS]) {
      expect(def.start(2, C, undefined, NEW_GAME).world).not.toHaveProperty('nightRules');
    }
  });
});

describe('I428 · the living market belongs to a new promotion only', () => {
  it('starts both rules together, leaves stories and sandbox alone, and follows the saved draft on replay', () => {
    const start = PROMOTION.start(2, C, undefined, NEW_GAME);
    expect(start.world.career).toMatchObject({ market: 'living-v1', draw: 'names-v1' });
    expect(start.world.outside?.cast).toHaveLength(56);
    expect(start.drafted?.careerRecord).toEqual(start.world.career);
    expect(PROMOTION.start(2, C, { drafted: start.drafted }, NEW_GAME).world).toEqual(start.world);
    for (const def of [SANDBOX, ROAD, FIRST, CHANNEL6, VACANT, SATURDAYS, BIDS]) {
      const { world } = def.start(2, C, undefined, NEW_GAME);
      expect([world.career?.market, world.career?.draw, world.outside], def.id).toEqual([undefined, undefined, undefined]);
    }
  });
});

it('leaves unexplained swings in the results, promoting a smaller explained response or printing nothing', () => {
  const { world } = PROMOTION.start(2, C, undefined, NEW_GAME);
  const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS });
  const [a, b, c] = r.summary.reactions!;
  const luck = { direction: 'hot' as const, reason: 'luck' as const, line: 'Nobody can say why, but Dale drew cheers.', size: 9 };
  const reactions = [{ ...a!, swing: luck }, { ...b!, swing: luck }];
  const empty = { ...r, summary: { ...r.summary, reactions } };
  // The historical night benchmark measures the biggest swings, including chance.
  expect(weeklyReactions(reactions)).toEqual(reactions);
  expect(weekReport(world, empty).crowd ?? []).toEqual([]);
  const next = { ...c!, swing: { ...luck, reason: 'wins' as const, line: 'Dale won again.', size: 1 } };
  expect(weekReport(world, { ...r, summary: { ...r.summary, reactions: [...reactions, next] } }).crowd?.map(x => x.line)).toEqual([next.swing.line]);
  expect(empty.summary.reactions[0]!.swing).toEqual(luck);
});
