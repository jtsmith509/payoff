/**
 * Save checks (I111): a damaged save is turned away with a reason, never crashing the page; a whole one loads.
 */
import { describe, expect, it } from 'vitest';
import { NEW_GAME, PROMOTION, ROAD } from '../src/scenarios';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, careerOpening, tick, worldHash, ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember } from '@payoff/engine';
import { checkBuild, checkSave, describer, saveText, capOf, COMPATIBLE_ENGINES, draftValueOk, draftedOf, droppedNotice, hallRateOf, hallsKnown, rulesProblem, winOverOf, saveInfo, settledKnown, settledTuneOf } from '../src/save';

const C = loadPinnedConstants();
const id = { engine: ENGINE_VERSION, compatible: [] as string[], constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioIds: [ROAD_TO_DECEMBER.id as string] };
const { world, scenario } = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: id.constantsHash }, C);
const report = { week: 40, label: 'Year 1 · Oct, week 1', nights: [{ day: 'Mon', town: 'Port Quinlan', kind: 'loop', attendance: 3000, capacity: 4000, gate: 450_000, matches: [{ slot: 'main', a: 'A', b: 'B', winner: 'A', finish: 'clean', minutes: 20, blowoff: false, critic: 3, official: 3, broken: false }] }], cancelled: [], cashBefore: 1, cashAfter: 2, budget: null, folded: false, items: [], feudsEnded: [] };
/** A whole unsaved edit of the cards. */
const cardsVal = { loop: { id: 'c1', kind: 'loop', matches: [{ id: 'm1', wrestlers: ['a', 'b'], plannedWinner: 'a', finish: 'clean', minutes: null }] } };
const whole = () => JSON.parse(JSON.stringify({ v: 2, engine: ENGINE_VERSION, world, scenario, answers: {}, answersWeek: world.week + 1, reports: [report], verdict: null, draft: null }));
// A world on personal pay must actually have contracts for its roster.
const paid = () => ({ ...whole(), world: JSON.parse(JSON.stringify(ROAD.start(2, C, undefined, { economy: { version: 1 } }).world)) });

describe('checking a save', () => {
  it('keeps a first Office reading, and leaves an older or damaged comparison for the next Office to start', () => {
    const s = whole();
    expect(checkSave(s, id)).not.toHaveProperty('openings');
    const first = { week: scenario.startWeek, star: 604, age: 32, ring: 8, talk: 6, look: 7, pay: 7800 };
    s.openings = { files: { C0001: first }, towns: { 'T-A': { week: scenario.startWeek, popularity: 40 } } };
    expect(checkSave(s, id)).toHaveProperty('openings', s.openings);
    first.week = world.week + 2;
    expect(checkSave(s, id)).not.toHaveProperty('openings');
  });
  it('loads weeks with or without roster notices and checks the notices on a new report', () => {
    const r = whole();
    const rosterEvents = [{ id: 'C0008', kind: 'release' }];
    expect(checkSave(r, id)).not.toHaveProperty('reports.0.rosterEvents');
    r.reports[0].rosterEvents = rosterEvents;
    expect(checkSave(r, id)).toHaveProperty('reports.0.rosterEvents', rosterEvents);
    r.reports[0].rosterEvents = [{ kind: 'missing' }];
    expect(checkSave(r, id)).toMatch(/roster notices/);
  });
  it('keeps dated booker reports, drops damaged or future letters and accepts an older career', () => {
    const s = whole();
    expect(checkSave(s, id)).not.toHaveProperty('bookerMail');
    const letter = { week: 40, from: 'Stan', office: 'The office', dismissed: true, notes: [{ title: 'Cash', text: 'Watch the payroll.', to: 'books' }] };
    s.bookerMail = [letter, null, { ...letter, week: 42 }, { ...letter, notes: [null] }, letter];
    expect(checkSave(s, id)).toHaveProperty('bookerMail', [letter]);
  });
  it('keeps valid booking introductions and welcomes saves from before the introductions', () => {
    const r = whole(), wrestler = Object.keys(world.wrestlers)[0]!;
    expect(checkSave(r, id)).not.toHaveProperty('introductions');
    const record = { [wrestler]: { week: world.week, power: 150 } };
    r.introductions = { ...record, unknown: { week: 7, power: 36 } };
    expect(checkSave(r, id)).toHaveProperty('introductions', record);
  });
  it('resumes a demo call held in the Office only for the opening week of Road', () => {
    const r = whole(), week = r.answersWeek;
    r.reports = [];
    r.demoOpening = week;
    r.officeOpen = week;
    r.heldCards = {
      week, proposal: cardsVal,
      loop: { call: true, slots: [{ wrestlers: ['a', 'b'], plannedWinner: 'b', finish: 'dirty', minutes: 16 }], active: 0, pick: 'feuds' },
    };
    expect(checkSave(r, id)).toMatchObject({ demoOpening: week, heldCards: r.heldCards });
    for (const change of [{ demoOpening: undefined }, { demoOpening: week - 1 }, { reports: [report] },
      { answersWeek: week - 1 }, { scenario: { ...r.scenario, startWeek: week - 1 } }]) {
      const loaded = checkSave({ ...r, ...change }, id);
      expect(loaded).toBeTypeOf('object');
      expect(loaded).not.toHaveProperty('demoOpening');
      expect(loaded).not.toHaveProperty('heldCards');
    }
    expect(checkSave({ ...r, officeOpen: undefined }, id)).not.toHaveProperty('heldCards');
  });
  it('opens both economies from before the walk without granting new rules to an old fingerprint', () => {
    const r = paid();
    r.engine = r.world.identity.engineVersion = '0.69.3';
    r.world.identity.constantsHash = '99408f5a38e9723b240788aa6605c141249971d8307ef23e61347930fec240a3';
    const now = { ...id, compatible: COMPATIBLE_ENGINES };
    for (const version of [1, 2]) {
      r.world.economy = { version };
      expect(checkSave(r, now)).toHaveProperty('world.identity.constantsHash', r.world.identity.constantsHash);
    }
    r.world.starPowerRules = 'walk-v1';
    expect(checkSave(r, now)).toMatch(/different rules/);
    expect(rulesProblem({ starPowerRules: 'unknown' })).not.toBeNull();
  });
  it('takes the rotate loop\'s rule and turns away one it does not know (I410)', () => {
    expect(rulesProblem({ repeatRules: 'rotate-v1' })).toBeNull();
    expect(rulesProblem({ repeatRules: 'rotate-v2' })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
    expect(rulesProblem({ repeatRules: true })).not.toBeNull();
    expect(rulesProblem({ nightRules: 'night-v1' })).toBeNull();
    expect(rulesProblem({ nightRules: 'night-v2' })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
    expect(rulesProblem({ nightRules: true })).not.toBeNull();
    expect(rulesProblem({ townRules: 'tastes-v1' })).toBeNull();
    expect(rulesProblem({ townRules: 'tastes-v2' })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
    expect(rulesProblem({ townRules: true })).not.toBeNull();
    expect(rulesProblem({ tvRules: 'offers-v1' })).toBeNull();
    expect(rulesProblem({ tvRules: 'offers-v2' })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
    expect(rulesProblem({ tvRules: true })).not.toBeNull();
    expect(rulesProblem({ decemberRules: 'feud-v1' })).toBeNull();
    expect(rulesProblem({ decemberRules: 'feud-v2' })).toBeNull();
    expect(rulesProblem({ decemberRules: 'feud-v3' })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
    expect(rulesProblem({ decemberRules: true })).not.toBeNull();
    for (const version of [1, 2]) expect(rulesProblem({ premises: { version } })).toBeNull();
    // The owner's own cap on points (I525): whole points under the game's limit, where deals have points to cap.
    for (const pointsCap of [1, 45, 74]) expect(rulesProblem({ economy: { version: 2 }, promotion: { pointsCap } })).toBeNull();
    for (const pointsCap of [0, 75, 45.5, '45', null, -3]) expect(rulesProblem({ economy: { version: 2 }, promotion: { pointsCap } })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
    expect(rulesProblem({ economy: { version: 1 }, promotion: { pointsCap: 45 } })).not.toBeNull();
    // Salary talks (I523): one version of them, in careers whose points are a share of the gate.
    expect(rulesProblem({ economy: { version: 2, talks: 1 } })).toBeNull();
    for (const economy of [{ version: 2, talks: 2 }, { version: 2, talks: true }, { version: 1, talks: 1 }]) expect(rulesProblem({ economy })).toBe(rulesProblem({ economy: { version: 9 } }));
    for (const premises of [{ version: 3 }, {}, true]) expect(rulesProblem({ premises })).toBe(rulesProblem({ starPowerRules: 'unknown' }));
  });
  it('reads the town he is winning over, and nothing else in its place (I418)', () => {
    const towns = [{ id: 'T-A' }, { id: 'T-B' }];
    expect(winOverOf({ town: 'T-B' }, towns)).toEqual({ town: 'T-B' });
    expect(winOverOf({ town: null }, towns)).toEqual({ town: null });
    expect(winOverOf({ town: 'T-B', keep: ['w1', 'w2'] }, towns)).toEqual({ town: 'T-B', keep: ['w1', 'w2'] });
    expect(winOverOf({ town: 'T-B', keep: ['w1', 2] }, towns)).toEqual({ town: 'T-B' });
    for (const x of [{ town: 'T-Z' }, {}, { town: 3 }, null, undefined, 'T-B']) expect(winOverOf(x, towns)).toBeNull();
  });
  it('reads a week\'s cap from the log, and nothing from one it can\'t use', () => {
    expect([capOf(45), capOf(null)]).toEqual([45, null]);
    for (const x of [undefined, 0, 75, 45.5, '45', {}]) expect(capOf(x)).toBeUndefined();
  });
  it('keeps pre-points careers on their own economy and rejects the old fingerprint on new deals', () => {
    const r = whole();
    r.engine = '0.68.0';
    r.world.identity.engineVersion = '0.68.0';
    r.world.identity.constantsHash = '4708c1cd355c8ddace685328da55d711e6468293992c9d071ccf8c7416eba926';
    const now = { ...id, compatible: COMPATIBLE_ENGINES };
    expect(typeof checkSave(r, now)).toBe('object');
    r.world.economy = { version: 2 };
    expect(checkSave(r, now)).toMatch(/different rules/);
  });
  it('a save stuck on the held-Cards promos loads with each promo beside its speaker (the 0.66.0 iPad playtest, I340)', () => {
    const stuck = { loop: { id: 'c1', kind: 'loop', matches: [{ id: 'm1', wrestlers: ['a', 'b'], plannedWinner: 'a', finish: 'clean', minutes: null }, { id: 'm2', wrestlers: ['c', 'd'], plannedWinner: 'c', finish: 'clean', minutes: null }], segments: [{ id: 'c1-S1', wrestlerId: 'a', focus: 'match', tone: 'over', at: { after: 'm2' } }] } };
    const r = whole();
    r.answers = { cards: stuck };
    r.draft = { key: 'cards', week: world.week + 1, value: stuck };
    const s = checkSave(r, id) as unknown as { answers: { cards: typeof stuck }; draft: { value: typeof stuck } };
    expect(s.answers.cards.loop.segments[0]!.at).toEqual({ after: 'm1' });
    expect(s.draft.value.loop.segments[0]!.at).toEqual({ after: 'm1' });
    expect(s.answers.cards.loop.matches).toEqual(stuck.loop.matches);
  });
  it('drops a finish change attached to a different bout without losing the draft', () => {
    const r = whole(), week = world.week + 1;
    const bout = { ...cardsVal.loop.matches[0], id: 'S1', minutes: 16 };
    const value = { ...cardsVal, big: { kind: 'big', id: 'S', matches: [bout] } };
    r.draft = { key: 'cards', week, value, finishEdit: { week, id: 'S1', from: 'dq', clean: JSON.stringify({ ...bout, minutes: 17 }) } };
    expect((checkSave(r, id) as { draft: unknown }).draft).toEqual({ key: 'cards', week, value });
  });
  it('keeps held edits, promo rows and an unfinished build only while this week’s Office is reopened', () => {
    const r = paid(), week = r.answersWeek;
    r.world.economy = { version: 2 };
    r.officeOpen = week;
    r.draft = { key: 'owner', week, value: { price: 200, hire: 'x', release: 'y', production: 0, promotion: 0 } };
    const proposal = { ...cardsVal, big: { ...cardsVal.loop, id: 'c2', kind: 'big' } };
    r.heldCards = {
      week, proposal, draft: { ...proposal, loop: { ...cardsVal.loop, matches: [{ ...cardsVal.loop.matches[0], finish: 'dq', minutes: 10 }] } },
      big: { slots: [{ wrestlers: ['a', 'b'], locked: true }, null], active: 1, pick: 'feuds' },
      promos: { loop: [{ id: 'P1', wrestlerId: 'z', tone: 'heat' }] },
    };
    expect(checkSave(r, id)).toMatchObject({ heldCards: r.heldCards, draft: r.draft });
    for (const change of [{ officeOpen: undefined }, { answers: { owner: {} } }, { answersWeek: week - 1 },
      { heldCards: { ...r.heldCards, week: week - 1 } }, { world: { ...r.world, economy: { version: 1 } } }]) {
      expect(checkSave({ ...r, ...change }, id)).not.toHaveProperty('heldCards');
    }
    r.heldCards.big.slots = ['broken'];
    const repaired = checkSave(r, id);
    expect(repaired).toMatchObject({ draft: r.draft, heldCards: { draft: r.heldCards.draft }, dropped: { build: true } });
    expect(repaired).not.toHaveProperty('heldCards.big');
    r.heldCards.proposal = { loop: {} };
    const damaged = checkSave(r, id);
    expect(damaged).not.toHaveProperty('heldCards');
    expect(damaged).toMatchObject({ draft: r.draft, dropped: { build: true } });
  });
  it('keeps a seen belt letter', () => {
    const r = whole(); r.promo = { id: 'p-a1', begun: 1, letter: 'seen' };
    expect((checkSave(r, id) as { promo?: { letter?: string } }).promo?.letter).toBe('seen');
  });
  it('loads a whole save', () => {
    const s = checkSave(whole(), id);
    expect(typeof s).toBe('object');
  });
  it('keeps the owner\'s feud calls (D209), and drops damaged ones', () => {
    const r = whole(); r.feudDesk = { week: 9, declare: [{ a: 'x', b: 'y' }], drop: [] };
    expect((checkSave(r, id) as { feudDesk?: unknown }).feudDesk).toEqual({ week: 9, declare: [{ a: 'x', b: 'y' }], drop: [] });
    const bad = whole(); bad.feudDesk = { week: 9, declare: [{ a: 'x' }], drop: [] };
    expect((checkSave(bad, id) as { feudDesk?: unknown }).feudDesk).toBeUndefined();
  });
  it('accepts dated pay correspondence from a closed week and rejects a damaged writer', () => {
    const r = whole();
    r.reports[0].payLetters = [[{ id: 'w', name: 'The Weasel', raised: true }]];
    expect(typeof checkSave(r, id)).not.toBe('string');
    r.reports[0].payLetters[0][0].said = 'You know what I draw.';
    expect(typeof checkSave(r, id)).not.toBe('string');
    r.reports[0].payLetters[0][0].said = 7;
    expect(checkSave(r, id)).toMatch(/pay letter/);
    delete r.reports[0].payLetters[0][0].said;
    r.reports[0].payLetters[0][0].name = null;
    expect(checkSave(r, id)).toMatch(/pay letter/);
  });
  it('turns away a damaged report or verdict with a reason', () => {
    const r = whole(); r.reports = [{}];
    expect(checkSave(r, id)).toMatch(/week report 1 is damaged/);
    const v = whole(); v.verdict = { won: true };
    expect(checkSave(v, id)).toMatch(/verdict is damaged/);
  });
  it('takes a night\'s promo lines (D211) only when each is whole', () => {
    const promo = { segmentId: 'P1', cardId: 'c', wrestlerId: 'a', targetId: null, focus: 'self', tone: 'over', at: 'after', anchorId: 'm1', placed: true, ran: true, nights: 1, starPower: 1, targetStarPower: 0, feud: 'none', face: 0.5, heel: 0, who: 'A', target: null };
    const withPromos = (ps: unknown) => { const r = whole(); r.reports[0].nights[0].promos = ps; return r; };
    expect(typeof checkSave(withPromos([promo]), id)).toBe('object');
    expect(checkSave(withPromos([{ ...promo, who: 3 }]), id)).toMatch(/promos/);
    expect(checkSave(withPromos('x'), id)).toMatch(/promos/);
  });
  it('takes a night\'s promo ends (D218) only when whole', () => {
    const promo = { segmentId: 'P1', cardId: 'c', wrestlerId: 'a', targetId: null, focus: 'self', tone: 'over', at: 'after', anchorId: 'm1', placed: true, ran: true, nights: 1, starPower: 1, targetStarPower: 0, feud: 'none', face: 0.5, heel: 0, who: 'A', target: null };
    const withPromos = (ps: unknown) => { const r = whole(); r.reports[0].nights[0].promos = ps; return r; };
    expect(typeof checkSave(withPromos([{ ...promo, opened: 0.02 }]), id)).toBe('object');
    expect(typeof checkSave(withPromos([{ ...promo, closed: { lift: 0.02, towns: ['t1'] }, closedTowns: ['Millbrook'] }]), id)).toBe('object');
    expect(checkSave(withPromos([{ ...promo, opened: 'a lot' }]), id)).toMatch(/promos/);
    expect(checkSave(withPromos([{ ...promo, closed: { lift: 0.02, towns: 't1' } }]), id)).toMatch(/promos/);
    expect(checkSave(withPromos([{ ...promo, closedTowns: [3] }]), id)).toMatch(/promos/);
    const lifted = (x: unknown) => { const r = whole(); r.reports[0].nights[0].closerLift = x; return r; };
    expect(typeof checkSave(lifted(0.02), id)).toBe('object');
    expect(checkSave(lifted('some'), id)).toMatch(/closing promo/);
  });
  it('takes what a town thought of its night (I418) only when whole', () => {
    const night = (x: object) => { const r = whole(); Object.assign(r.reports[0].nights[0], x); return r; };
    expect(typeof checkSave(night({ taste: { love: 0.9, hate: 0 }, turn: 'cold' }), id)).toBe('object');
    for (const x of [{ taste: { love: 0.9 } }, { taste: 'x' }, { turn: 'warm' }]) expect(checkSave(night(x), id)).toMatch(/what a town thought/);
  });
  it('takes a report item\'s paper only when it is a whole paper (Parking lot 73)', () => {
    const memo = { kind: 'memo', date: 'March 3, 1952', subject: 'X', from: 'Stan', office: 'PQW', to: 'The Boss', fromName: 'Stan', re: 'X', paragraphs: ['B.'], initial: 'S' };
    const withItem = (it: unknown) => { const r = whole(); r.reports[0].items = [it]; return r; };
    expect(typeof checkSave(withItem({ masthead: 'M', headline: 'H', body: 'B' }), id)).toBe('object');
    expect(typeof checkSave(withItem({ masthead: 'M', headline: 'H', body: 'B', paper: memo }), id)).toBe('object');
    expect(checkSave(withItem({ masthead: 'M', headline: 'H', body: 'B', paper: { kind: 'note' } }), id)).toMatch(/inbox item/);
  });
  it('drops a damaged unsaved edit on its own, with a notice, and loads the rest (Codex R15)', () => {
    const wk = world.week + 1;
    const damaged: unknown[] = [{ value: 1 }, 'x', { key: 'cards', week: wk, value: null }, { key: 'cards', week: wk, value: { loop: { id: 'c', kind: 'loop', matches: [{ id: 'm', wrestlers: ['a'] }] } } },
      { key: 'owner', week: wk, value: { price: '2', hire: null, release: null, production: 0, promotion: 0 } }, { key: 'recovery:x:heat', week: wk, value: { fire: 'yes' } }, { key: 'nothing', week: wk, value: cardsVal }];
    for (const draft of damaged) {
      const d = whole(); d.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; d.draft = draft;
      const r = checkSave(d, id) as Exclude<ReturnType<typeof checkSave>, string>;
      expect(typeof r, JSON.stringify(draft)).toBe('object');
      expect(r.draft).toBeNull();
      expect(r.answers.owner).toBeDefined();
      expect(r.dropped).toEqual({ answers: false, draft: false, keptAnswers: true, edit: true });
      expect(droppedNotice(r.dropped!)).toBe('An unsaved edit in the save was damaged, so that decision starts again from the office\'s proposal.');
    }
    const kinds: unknown[] = [{ key: 'cards', week: wk, value: cardsVal }, { key: 'owner', week: wk, value: { price: 200, hire: 'w1', release: null, production: 0, promotion: 0, turns: ['w2'] } },
      { key: 'recovery:x:heat', week: wk, value: { storyAngle: true, suspendWeeks: 0, makeItRight: false, fire: false } }];
    for (const draft of kinds) {
      const d = whole(); d.draft = draft;
      const r = checkSave(d, id) as Exclude<ReturnType<typeof checkSave>, string>;
      expect(r.draft).toEqual(draft);
      expect(r.dropped).toBeUndefined();
    }
  });
  it('turns away saves from another build, other rules, or missing parts', () => {
    const e = whole(); e.engine = '0.1.0';
    expect(checkSave(e, id)).toMatch(/older version/);
    const k = whole(); k.world.identity.constantsHash = 'x';
    expect(checkSave(k, id)).toMatch(/different rules/);
    for (const part of ['world', 'scenario', 'reports', 'answers']) { const m = whole(); delete m[part]; expect(typeof checkSave(m, id)).toBe('string'); }
    expect(checkSave('nonsense', id)).toMatch(/not a saved game/);
  });
  it('turns away an ended feud or a match missing its ratings (I114)', () => {
    const f = whole(); f.reports[0].feudsEnded = [null];
    expect(checkSave(f, id)).toMatch(/an ended feud/);
    // The feud rules' endings (D209) are kept; an unknown one is turned away.
    for (const how of ['lapsed', 'dropped', 'faded', 'left']) { const g = whole(); g.reports[0].feudsEnded = [{ a: 'A', b: 'B', how }]; expect(typeof checkSave(g, id), how).not.toBe('string'); }
    const u = whole(); u.reports[0].feudsEnded = [{ a: 'A', b: 'B', how: 'vanished' }];
    expect(checkSave(u, id)).toMatch(/an ended feud/);
    const m = whole(); delete m.reports[0].nights[0].matches[0].critic;
    expect(checkSave(m, id)).toMatch(/ratings/);
  });
  it('keeps answers and a draft only for the week they were made in (I114)', () => {
    const same = whole(); same.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; same.draft = { key: 'cards', week: world.week + 1, value: cardsVal };
    const ok = checkSave(same, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(ok.answers.owner).toBeDefined();
    expect(ok.draft?.key).toBe('cards');
    const old = whole(); old.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; old.answersWeek = world.week; old.draft = { key: 'cards', week: world.week, value: cardsVal };
    const dropped = checkSave(old, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(dropped.answers).toEqual({});
    expect(dropped.draft).toBeNull();
    expect(droppedNotice(dropped.dropped!)).toMatch(/decisions and an unsaved edit in the save belonged to another week/);
  });
  it('says so when only a stale draft is dropped, and that this week\'s answers are kept (I116)', () => {
    const s = whole(); s.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; s.draft = { key: 'cards', week: world.week, value: cardsVal };
    const r = checkSave(s, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(r.answers.owner).toBeDefined();
    expect(r.draft).toBeNull();
    expect(r.dropped).toEqual({ answers: false, draft: true, keptAnswers: true });
    expect(droppedNotice(r.dropped!)).toMatch(/unsaved edit .* dropped; the decisions you made this week are kept/);
    const clean = checkSave(whole(), id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(clean.dropped).toBeUndefined();
  });
  it('keeps a whole build with its typed text, and drops a damaged card with a notice while the game still loads (I121)', () => {
    const wk = world.week + 1;
    const good = { slots: [{ wrestlers: ['C0001', 'C0002'], minutes: null, minutesBy: 'owner' }, null, null, null], active: 0, pick: 'feuds', typed: { slot: 0, text: '12.5' } };
    const g = whole(); g.build = { week: wk, loop: good };
    const ok = checkSave(g, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(Number.isNaN(ok.build!.loop!.slots[0]!.minutes)).toBe(true);
    expect(ok.build!.loop!.typed).toEqual({ slot: 0, text: '12.5' });
    expect(ok.dropped).toBeUndefined();
    const damaged: unknown[] = [
      { ...good, slots: [{ locked: true }, null, null, null] },
      { ...good, active: 0.5 },
      { ...good, active: 4 },
      { ...good, slots: [{ wrestlers: ['C0001'] }, null, null, null] },
      { ...good, slots: [{ wrestlers: ['C0001', 'C0002'], finish: 'pin' }, null, null, null] },
      { ...good, slots: [{ wrestlers: ['C0001', 'C0002'], minutesBy: 'someone' }, null, null, null] },
    ];
    for (const loop of damaged) {
      const d = whole(); d.build = { week: wk, loop, big: good };
      const r = checkSave(d, id) as Exclude<ReturnType<typeof checkSave>, string>;
      expect(typeof r, JSON.stringify(loop)).toBe('object');
      expect(r.build?.loop, JSON.stringify(loop)).toBeUndefined();
      expect(r.build?.big).toBeDefined();
      expect(droppedNotice(r.dropped!)).toMatch(/card you were building couldn't be restored/);
    }
    // Typed text that doesn't fit (too long, the wrong shape) is dropped on its own: the card and its slots are kept (I126).
    for (const typed of [{ slot: 0.5, text: 'x' }, { slot: 0, text: '1234567890123'.repeat(4) }]) {
      const t = whole(); t.build = { week: wk, loop: { ...good, typed, choose: true } };
      const r = checkSave(t, id) as Exclude<ReturnType<typeof checkSave>, string>;
      expect(r.build?.loop?.slots).toHaveLength(4);
      expect(r.build?.loop?.typed).toBeUndefined();
      expect(r.build?.loop?.choose).toBe(true);
      expect(r.dropped).toBeUndefined();
    }
    const long = whole(); long.build = { week: wk, loop: { ...good, typed: { slot: 0, text: '1234567890123' } } };
    expect((checkSave(long, id) as Exclude<ReturnType<typeof checkSave>, string>).build?.loop?.typed?.text).toBe('1234567890123');
    const old = whole(); old.build = { week: wk - 1, loop: good };
    const o = checkSave(old, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(o.build).toBeUndefined();
    expect(o.dropped).toBeUndefined();
  });
});

describe('rule versions: one check for Continue, Import and rebuild (Codex 0.53 review, I288)', () => {
  const woy = (w: number) => ({ year: Math.floor((w - 1) / 52) + 1, weekOfYear: ((w - 1) % 52) + 1 });
  it('absent hall rules are the old flat rent; version 1 with finite terms is known', () => {
    expect(hallsKnown(undefined)).toBe(true);
    expect(hallsKnown({ version: 1, perSeat: 0.27, gateShare: 0 })).toBe(true);
    expect(hallRateOf({ version: 1, perSeat: 0.27, gateShare: 0.1 })).toEqual({ perSeat: 0.27, gateShare: 0.1 });
    expect(hallRateOf(undefined)).toBeNull();
  });
  it('refuses an unknown hall version or terms that aren\'t finite, non-negative and under the whole gate', () => {
    for (const h of [{ version: 99, perSeat: 0.27, gateShare: 0 }, { version: 1, perSeat: NaN, gateShare: 0 }, { version: 1, perSeat: -0.1, gateShare: 0 }, { version: 1, perSeat: Infinity, gateShare: 0 },
      { version: 1, perSeat: 0.27, gateShare: 1 }, { version: 1, perSeat: 0.27, gateShare: -0.1 }, { version: 1, perSeat: '0.27', gateShare: 0 }, { version: 1 }, null, 5]) {
      expect(hallsKnown(h), JSON.stringify(h)).toBe(false);
      expect(hallRateOf(h)).toBeNull();
      expect(rulesProblem({ ...world, halls: h }), JSON.stringify(h)).toMatch(/hall rules/);
    }
  });
  it('a save with hall rules version 99 won\'t Continue or Import, and is listed as damaged (still exportable)', () => {
    const s = whole(); s.world.halls = { version: 99, perSeat: 0.27, gateShare: 0 };
    expect(checkSave(s, id)).toMatch(/hall rules this version doesn't know/);
    expect(saveInfo(s, id, woy).status).toBe('damaged');
    const ok = whole(); ok.world.halls = { version: 1, perSeat: 0.27, gateShare: 0 };
    expect(typeof checkSave(ok, id)).toBe('object');
  });
  it('the settled rules keep their tuning for a rebuild, and tuning out of range is refused (backlog 67)', () => {
    expect(settledTuneOf(undefined)).toBeNull();
    expect(settledTuneOf({ version: 1 })).toEqual({});
    expect(settledTuneOf({ version: 1, cost: 0.3, weeks: 13, booker: false })).toEqual({ cost: 0.3, weeks: 13, booker: false });
    expect(rulesProblem({ ...world, settledMemory: { version: 1, cost: 0.3, weeks: 13, booker: false } })).toBeNull();
    for (const t of [{ version: 2 }, { version: 1, cost: 1.5 }, { version: 1, cost: -0.1 }, { version: 1, cost: NaN }, { version: 1, weeks: 0 }, { version: 1, weeks: 2.5 }, { version: 1, booker: true }, { version: 1, cost: '0.5' }, null, 5]) {
      expect(settledKnown(t), JSON.stringify(t)).toBe(false);
      expect(settledTuneOf(t)).toBeNull();
      expect(rulesProblem({ ...world, settledMemory: t }), JSON.stringify(t)).toMatch(/booking rules/);
    }
  });
  it('an unknown economy or booking-rules version is refused the same way', () => {
    const e = whole(); e.world.economy = { version: 7 };
    expect(checkSave(e, id)).toMatch(/economy|rules/);
    const m = whole(); m.world.moves = { version: 2 };
    expect(checkSave(m, id)).toMatch(/booking rules/);
    expect(rulesProblem(world)).toBeNull();
  });
  it('the feud rules (D209) are read as version 1 only', () => {
    expect(rulesProblem({ ...world, feuds: { version: 1 } })).toBeNull();
    expect(rulesProblem({ ...world, feuds: { version: 1, growHeat: 1.3 } })).toBeNull();
    expect(rulesProblem({ ...world, feuds: { version: 2 } })).toMatch(/booking rules/);
  });
  it('the promo rules (D211) are read as version 1 only', () => {
    expect(rulesProblem({ ...world, promos: { version: 1 } })).toBeNull();
    expect(rulesProblem({ ...world, promos: { version: 2 } })).toMatch(/booking rules/);
    expect(rulesProblem({ ...world, promos: true })).toMatch(/booking rules/);
  });
  it('a saved card\'s promos may name their focus, tone, target and place (D211), and nothing else', () => {
    const card = (x: object) => ({ loop: { id: 'c1', kind: 'loop', matches: [], segments: [{ wrestlerId: 'w1', minutes: 5, ...x }] } });
    expect(draftValueOk('cards', card({}))).toBe(true);
    expect(draftValueOk('cards', card({ focus: 'self', tone: 'heat', targetId: 'w2', at: { before: 'm1' } }))).toBe(true);
    expect(draftValueOk('cards', card({ focus: 'match', tone: 'over', at: { after: 'm1' } }))).toBe(true);
    expect(draftValueOk('cards', card({ focus: 'both' }))).toBe(false);
    expect(draftValueOk('cards', card({ tone: 'cheer' }))).toBe(false);
    expect(draftValueOk('cards', card({ targetId: 7 }))).toBe(false);
    expect(draftValueOk('cards', card({ at: { during: 'm1' } }))).toBe(false);
    expect(draftValueOk('cards', card({ at: 'm1' }))).toBe(false);
  });
  it('0.64.0\'s saves still load under 0.65.0 (D211)', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.64.0');
  });
  it('the promo ends (D218) are read as version 1 only, with or without the harness\'s sizes', () => {
    expect(rulesProblem({ ...world, promos: { version: 1 }, promoEnds: { version: 1 } })).toBeNull();
    expect(rulesProblem({ ...world, promos: { version: 1 }, promoEnds: { version: 1, opener: 1.05, closer: 0.03 } })).toBeNull();
    expect(rulesProblem({ ...world, promos: { version: 1 }, promoEnds: { version: 2 } })).toMatch(/booking rules/);
    expect(rulesProblem({ ...world, promos: { version: 1 }, promoEnds: true })).toMatch(/booking rules/);
  });
  it('0.65.0\'s saves still load under 0.66.0 (D218)', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.65.0');
  });
  it('0.66.0\'s saves still load under 0.66.1 (the 0.66.0 playtest)', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.66.0');
  });
  it('0.73.0\'s saves still load under 0.74.0: only new careers have towns with tastes (I418)', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.73.0');
  });
  it('0.75.0\'s saves still load under 0.76.0: only new careers have the broadcast\'s offers (I439)', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.75.0');
  });
  it('0.66.1\'s saves still load under 0.67.0: the Saturdays advice only (I330)', () => {
    expect(COMPATIBLE_ENGINES).toContain('0.66.1');
  });
  it('Saturday\'s own price (D199) needs the admission rules and a price on the steps', () => {
    const w = world as unknown as { promotion: object };
    expect(rulesProblem({ ...world, admission: { version: 1 }, promotion: { ...w.promotion, saturdayPrice: 250 } })).toBeNull();
    expect(rulesProblem({ ...world, admission: { version: 2 } })).toMatch(/booking rules/);
    // The engine's own check: below the $0.50 floor is refused too (the 0.54.0 review).
    expect(rulesProblem({ ...world, admission: { version: 1 }, promotion: { ...w.promotion, saturdayPrice: 50 } })).toBeNull();
    for (const p of [250, 251, 0, -25, 25, NaN, '250', null, 1e300]) {
      const bad = p === 250 ? { ...world, promotion: { ...w.promotion, saturdayPrice: p } } : { ...world, admission: { version: 1 }, promotion: { ...w.promotion, saturdayPrice: p } };
      expect(rulesProblem(bad), String(p)).toMatch(/Saturday price/);
    }
  });
});

describe('save info for Load Game (D132 K1)', () => {
  const woy = (w: number) => ({ year: Math.floor((w - 1) / 52) + 1, weekOfYear: ((w - 1) % 52) + 1 });
  it('describes a loadable save: promotion, scenario, difficulty, week', () => {
    const r = whole(); r.difficulty = 'hard'; r.log = [{ week: 40, answers: {} }];
    const i = saveInfo(r, id, woy);
    expect(i).toMatchObject({ status: 'ok', promotion: 'Port Quinlan Wrestling', scenarioId: ROAD_TO_DECEMBER.id, territory: 2, difficulty: 'hard', year: 1, week: 40 });
    expect((checkSave(r, id) as { log?: unknown }).log).toHaveLength(1);
  });
  it('says where a save past the Office resumes: the card, its locks and the bout being edited (save test, 0.46.0)', () => {
    const r = whole(); const wk = r.answersWeek;
    r.answers = { owner: { price: 100 } };
    const bout = { wrestlers: ['a', 'b'], plannedWinner: 'a', finish: 'clean', minutes: 19 };
    r.build = { week: wk, tab: 'loop', loop: { slots: [{ ...bout, locked: true }, { ...bout, minutes: 16 }, null, null, null, null], active: 1, pick: 'feuds' } };
    expect(saveInfo(r, id, woy).stage).toBe('Booking the loop · 1 bout locked · editing the semi-main');
    r.build.loop.active = 2;
    expect(saveInfo(r, id, woy).stage).toBe('Booking the loop · 1 bout locked · picking the third bout');
    r.build = { week: wk, tab: 'big', big: { slots: [{ ...bout, locked: true }, { ...bout, locked: true }, null], active: 2, pick: 'feuds' } };
    expect(saveInfo(r, id, woy).stage).toBe('Booking Saturday · 2 bouts locked · picking the opener');
    delete r.build;
    expect(saveInfo(r, id, woy).stage).toBe('Office done');
  });
  it('names a call of the main event as the call, not an edit (BACKLOG 78)', () => {
    const r = whole(); const wk = r.answersWeek;
    r.answers = { owner: { price: 100 } };
    const bout = { wrestlers: ['a', 'b'], plannedWinner: 'a', finish: 'clean', minutes: 19 };
    r.build = { week: wk, tab: 'loop', loop: { slots: [{ ...bout }, null, null, null, null, null], active: 0, pick: 'feuds', call: true } };
    expect(saveInfo(r, id, woy).stage).toBe('Calling the main event');
    r.build = { week: wk, tab: 'big', big: { slots: [{ ...bout }, null, null], active: 0, pick: 'feuds', call: true } };
    expect(saveInfo(r, id, woy).stage).toBe("Calling Saturday's main event");
  });
  it('restarts a mixed save from before 0.21.0 from its draft: never loaded, rebuilt or continued (D144)', () => {
    const drafted = { picks: ['C0001', 'C0002'], poolVersion: 3, fingerprint: 'abc', title: true };
    const old = whole(); old.engine = '0.20.1'; old.drafted = drafted; old.log = [{ week: 40, answers: {} }];
    const dev = { ...id, mixed: true };
    expect(saveInfo(old, dev, woy)).toMatchObject({ status: 'redraft' });
    expect(saveInfo(old, dev, woy).reason).toMatch(/first mixed rules/);
    expect(draftedOf(old)).toEqual(drafted);
    // without the development setup it's a development save, as before
    expect(saveInfo(old, id, woy).status).toBe('dev');
    // one made under today's rules loads; a one-division save from 0.20.1 isn't affected
    const now = whole(); now.drafted = drafted;
    expect(saveInfo(now, dev, woy).status).not.toBe('redraft');
    const plain = whole(); plain.engine = '0.20.1'; plain.world.week = 40; plain.log = [{ week: 40, answers: {} }];
    expect(saveInfo(plain, dev, woy).status).not.toBe('redraft');
    expect(draftedOf({ drafted: { picks: 'x' } })).toBeNull();
  });
  it('marks an older version\'s save with a complete decision log as rebuildable, and one without as old', () => {
    const r = whole(); r.engine = '0.16.0'; r.world.week = 40; r.log = [{ week: 40, answers: {} }];
    expect(saveInfo(r, id, woy).status).toBe('rebuild');
    const o = whole(); o.engine = '0.15.0';
    expect(saveInfo(o, id, woy).status).toBe('old');
    const d = whole(); d.reports = [{}];
    expect(saveInfo(d, id, woy).status).toBe('damaged');
  });
  it('a log with a gap, or one that doesn\'t reach the saved week, isn\'t rebuildable (Codex, I141)', () => {
    const gap = whole(); gap.engine = '0.16.0'; gap.world.week = 41; gap.log = [{ week: 41, answers: {} }];
    expect(saveInfo(gap, id, woy)).toMatchObject({ status: 'old', week: 42 });
    expect(saveInfo(gap, id, woy).reason).toMatch(/record of decisions is incomplete/);
    const short = whole(); short.engine = '0.16.0'; short.world.week = 41; short.log = [{ week: 40, answers: {} }];
    expect(saveInfo(short, id, woy).status).toBe('old');
    const twice = whole(); twice.engine = '0.16.0'; twice.world.week = 41; twice.log = [{ week: 40, answers: {} }, { week: 40, answers: {} }];
    expect(saveInfo(twice, id, woy).status).toBe('old');
  });
  it('a newer version\'s save, a file that isn\'t a save, and odd week values are told apart without throwing (Codex, I141)', () => {
    const n = whole(); n.engine = '9.0.0'; n.world.week = 40; n.log = [{ week: 40, answers: {} }];
    expect(saveInfo(n, id, woy).status).toBe('newer');
    expect(saveInfo({ hello: 'world', engine: '0.1.0' }, id, woy)).toMatchObject({ status: 'damaged', reason: 'it isn\'t a Payoff save' });
    expect(saveInfo(null, id, woy).status).toBe('damaged');
    for (const week of [Number.NaN, -3, 1e12, 2.5, '40']) {
      const odd = whole(); odd.world.week = week;
      expect(() => saveInfo(odd, id, woy)).not.toThrow();
      expect(saveInfo(odd, id, woy).week).toBeNull();
    }
  });
  it('a finished run shows the week it finished, not the week after (Codex, I141)', () => {
    const f = whole(); f.world.week = 51; f.verdict = { finished: true, won: true, goals: [] };
    expect(saveInfo(f, id, woy)).toMatchObject({ finished: true, week: 51, paperDue: false });
  });
  it('a finished run whose final paper is unread says so, and only for the last week\'s paper (Codex R13)', () => {
    const f = whole(); f.world.week = 51; f.verdict = { finished: true, won: true, goals: [] };
    f.reports = [{ week: 50 }, { week: 51 }];
    f.resultsDue = 51;
    expect(saveInfo(f, id, woy)).toMatchObject({ finished: true, paperDue: true, stage: 'Final paper unread' });
    f.resultsDue = 50;
    expect(saveInfo(f, id, woy).paperDue).toBe(false);
    const g = whole(); g.reports = [{ week: g.world.week }]; g.resultsDue = g.world.week;
    expect(saveInfo(g, id, woy).paperDue).toBe(false);
  });
  it.each([
    ['road-to-december', 51, 'Classic finished'],
    ['first-champion', 25, 'June show finished'],
    ['channel-6', 38, 'September show finished'],
    ['vacant-belt', 21, 'May show finished'],
    ['three-saturdays', 28, 'July show finished'],
    ['tv-bids', 51, 'Classic finished'],
  ] as const)('names the actual last show of %s on a win or loss (I447)', (scenarioId, week, stage) => {
    const f = whole();
    f.scenario.id = scenarioId;
    f.world.week = week;
    f.reports = [{ week }];
    for (const won of [false, true]) {
      f.verdict = { finished: true, won, goals: [] };
      expect(saveInfo(f, id, woy).stage).toBe(stage);
    }
    f.verdict.finished = false;
    expect(saveInfo(f, id, woy).stage).toBe('Season over');
    f.verdict.finished = true;
    f.world.week = week - 1;
    f.world.status = 'folded';
    expect(saveInfo(f, id, woy).stage).toBe('Promotion folded');
  });
  it('a promotion resumes at the last unread paper, the review, then the close, in that order', () => {
    const f = whole();
    f.scenario.id = 'promotion-1952';
    f.world.week = 416;
    f.verdict = { finished: true, won: true, goals: [] };
    f.reports = [{ week: 416 }];
    f.reviews = [{ year: 8, weeks: 52, first: 365, last: 416, cashStart: 0, cashEnd: 0, gate: 0, blowoffs: 0,
      apart: 0, folded: false, best: null, crowd: null, classic: null, plans: [], profit: null, prestige: null }];
    f.lastReviewedYear = 7;
    f.resultsDue = 416;
    const info = () => saveInfo(f, { ...id, scenarioIds: [f.scenario.id] }, woy);
    expect(info().stage).toBe('Final paper unread');
    expect(info().closeDate).toBeUndefined();
    delete f.resultsDue;
    expect(info()).toMatchObject({ stage: '1959 review pending', reviewYear: 8 });
    expect(info().closeDate).toBeUndefined();
    f.lastReviewedYear = 8;
    expect(info()).toMatchObject({ stage: 'Promotion closed', closeDate: 'January 1, 1960', week: 52 });
    f.scenario.id = ROAD_TO_DECEMBER.id;
    expect(info().stage).toBe('Season finished');
    f.world.week = ROAD_TO_DECEMBER.endWeek;
    expect(info().closeDate).toBeUndefined();
    expect(info().stage).toBe('Classic finished');
  });
  it('a promotion that folded uses the last Saturday, including if the promotion has gone', () => {
    const f = whole();
    f.scenario.id = 'promotion-1952';
    f.world.week = 1;
    f.reports = [{ week: 1 }];
    f.verdict = { finished: false, won: false, goals: [] };
    f.world.status = 'folded';
    const info = () => saveInfo(f, { ...id, scenarioIds: [f.scenario.id] }, woy);
    expect(info()).toMatchObject({ stage: 'Promotion folded', closeDate: 'January 5, 1952' });
    delete f.world.promotion;
    expect(info().closeDate).toBe('January 5, 1952');
  });
  it('plans about wrestlers the world doesn\'t know are dropped on load (Codex, I141)', () => {
    const r = whole();
    const someone = Object.keys(r.world.wrestlers)[0];
    r.plans = [{ id: 'p1', kind: 'protect', who: [someone], until: 51, made: 40 }, { id: 'p2', kind: 'protect', who: ['nobody'], until: 51, made: 40 }];
    expect((checkSave(r, id) as { plans?: Array<{ id: string }> }).plans?.map((p) => p.id)).toEqual(['p1']);
  });
});


describe('the week\'s promo drafts in a saved build (D211)', () => {
  it('keeps whole drafts, even ones with steps open', () => {
    const promos = { loop: [{ id: 'L-P1', wrestlerId: 'W1', targetId: 'W2', focus: 'match', tone: 'heat', at: { after: 'L-2' } }, { id: 'L-P2', at: { before: 'L-1' } }] };
    const r = checkBuild({ week: 5, promos }, 5);
    expect(r.damaged).toBe(false);
    expect(r.build?.promos).toEqual(promos);
  });
  it('drops a damaged list and says so', () => {
    const r = checkBuild({ week: 5, promos: { loop: [{ id: 'L-P1', focus: 'loud' }] } }, 5);
    expect(r.damaged).toBe(true);
    expect(r.build?.promos).toBeUndefined();
  });
});

describe('I428 · market saves', () => {
  const identity = { ...id, scenarioIds: [PROMOTION.id], compatible: COMPATIBLE_ENGINES };
  const promotion = () => ({ ...whole(), ...PROMOTION.start(2, C, undefined, NEW_GAME), reports: [], answersWeek: 1 });
  it('plays a Version 294 promotion without introducing either rule on resume or replay', () => {
    const draft = { ...promotion().drafted, careerRecord: careerOpening([]) };
    const previous = { ...promotion(), ...PROMOTION.start(2, C, { drafted: draft }, NEW_GAME), engine: '0.74.0' };
    const loaded = checkSave(JSON.parse(JSON.stringify(previous)), identity);
    if (typeof loaded === 'string') throw Error(loaded);
    const again = PROMOTION.start(2, C, { drafted: loaded.drafted }, NEW_GAME);
    for (const w of [loaded.world, again.world]) {
      const after = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
      expect([after.week, after.career?.market, after.career?.draw, after.outside]).toEqual([1, undefined, undefined, undefined]);
    }
  });
  it('refuses unknown rules, mismatched draft rules and incomplete lists', () => {
    const s = promotion();
    const career = { ...s.world.career, market: 'living-v1', draw: 'names-v1' };
    const w = { ...s.world, career };
    for (const bad of [
      { ...w, career: { ...career, market: 'living-v2' } }, { ...w, career: { ...career, draw: 'names-v2' } },
      { ...w, outside: undefined }, { ...w, career: careerOpening([]), outside: {} },
      { ...w, talentPool: [{ ...w.talentPool[0], listing: { why: 'invented', until: 9 } }] },
    ]) expect(checkSave({ ...s, world: bad }, identity)).toMatch(/booking rules/);
    expect(checkSave({ ...s, drafted: { ...s.drafted, careerRecord: { ...career, market: 'living-v2' } } }, identity)).toMatch(/booking rules/);
  });
  it('offers a fresh start for an older market without a draft, but never rebuilds a damaged cast', () => {
    const wire = JSON.parse(saveText(promotion()));
    const calendar = () => ({ year: 1, weekOfYear: 1 });
    delete wire.drafted;
    expect(saveInfo(wire, identity, calendar).status).toBe('damaged');
    const older = { ...wire, log: [], engine: '0.16.0' };
    expect(saveInfo(older, identity, calendar)).toMatchObject({ status: 'old', reason: expect.stringContaining("its draft isn't recorded") });
    older.world.outside.people.pop();
    expect(saveInfo(older, identity, calendar).status).toBe('damaged');
  });
  it('expands a compact save before checking it and refuses damaged records even for a rebuild', () => {
    const s = promotion();
    const wire = JSON.parse(saveText(s));
    expect(wire.world.outside?.format).toBe('cast-1');
    const loaded = checkSave(wire, identity);
    if (typeof loaded === 'string') throw Error(loaded);
    expect(worldHash(loaded.world)).toBe(worldHash(s.world));
    wire.world.outside.people.pop();
    expect(checkSave(wire, identity)).toMatch(/market/);
    expect(saveInfo({ ...wire, log: [], engine: '0.16.0' }, identity, () => ({ year: 1, weekOfYear: 1 })).status).toBe('damaged');
  });
});

it('describes a stored save once, however often the title and Load Game are drawn', () => {
  let read = 0;
  const info = describer((raw) => { read++; return saveInfo(raw, id, () => ({ year: 1, weekOfYear: 1 })); }, 2);
  const [a, b, d] = ['First', 'Second', 'Third'].map((name) => JSON.stringify({ ...whole(), name })) as [string, string, string];
  const at = (text: string) => info(text, JSON.parse(text)).name;
  expect([at(a), at(b), at(a), at(b)]).toEqual(['First', 'Second', 'First', 'Second']);
  expect(read).toBe(2);
  // A third save puts out the one asked about longest ago, and only that one.
  at(d);
  at(b);
  expect(read).toBe(3);
  at(a);
  expect(read).toBe(4);
});
