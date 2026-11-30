/**
 * Save checks (I111): a damaged save is turned away with a reason, never crashing the page; a whole one loads.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember } from '@payoff/engine';
import { checkSave, droppedNotice, saveInfo } from '../src/save';

const C = loadPinnedConstants();
const id = { engine: ENGINE_VERSION, constantsHash: constantsHash(C), rulesetVersion: RULESET_VERSION, scenarioId: ROAD_TO_DECEMBER.id };
const { world, scenario } = startRoadToDecember({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: id.constantsHash }, C);
const report = { week: 40, label: 'Year 1 · Oct, week 1', nights: [{ day: 'Mon', town: 'Harbor City', kind: 'loop', attendance: 3000, capacity: 4000, gate: 450_000, matches: [{ slot: 'main', a: 'A', b: 'B', winner: 'A', finish: 'clean', minutes: 20, blowoff: false, critic: 3, official: 3, broken: false }] }], cancelled: [], cashBefore: 1, cashAfter: 2, budget: null, folded: false, items: [], feudsEnded: [] };
const whole = () => JSON.parse(JSON.stringify({ v: 2, engine: ENGINE_VERSION, world, scenario, answers: {}, answersWeek: world.week + 1, reports: [report], verdict: null, draft: null }));

describe('checking a save', () => {
  it('loads a whole save', () => {
    const s = checkSave(whole(), id);
    expect(typeof s).toBe('object');
  });
  it('turns away a damaged report, verdict or draft with a reason', () => {
    const r = whole(); r.reports = [{}];
    expect(checkSave(r, id)).toMatch(/week report 1 is damaged/);
    const v = whole(); v.verdict = { won: true };
    expect(checkSave(v, id)).toMatch(/verdict is damaged/);
    const d = whole(); d.draft = { value: 1 };
    expect(checkSave(d, id)).toMatch(/unsaved edit is damaged/);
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
    const m = whole(); delete m.reports[0].nights[0].matches[0].critic;
    expect(checkSave(m, id)).toMatch(/ratings/);
  });
  it('keeps answers and a draft only for the week they were made in (I114)', () => {
    const same = whole(); same.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; same.draft = { key: 'cards', week: world.week + 1, value: {} };
    const ok = checkSave(same, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(ok.answers.owner).toBeDefined();
    expect(ok.draft?.key).toBe('cards');
    const old = whole(); old.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; old.answersWeek = world.week; old.draft = { key: 'cards', week: world.week, value: {} };
    const dropped = checkSave(old, id) as Exclude<ReturnType<typeof checkSave>, string>;
    expect(dropped.answers).toEqual({});
    expect(dropped.draft).toBeNull();
    expect(droppedNotice(dropped.dropped!)).toMatch(/decisions and an unsaved edit in the save belonged to another week/);
  });
  it('says so when only a stale draft is dropped, and that this week\'s answers are kept (I116)', () => {
    const s = whole(); s.answers = { owner: { ticketPrice: 200, hire: null, release: null } }; s.draft = { key: 'cards', week: world.week, value: {} };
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

describe('save info for Load Game (D132 K1)', () => {
  const woy = (w: number) => ((w - 1) % 52) + 1;
  it('describes a loadable save: promotion, scenario, difficulty, week', () => {
    const r = whole(); r.difficulty = 'hard'; r.log = [{ week: 40, answers: {} }];
    const i = saveInfo(r, id, woy);
    expect(i).toMatchObject({ status: 'ok', promotion: 'Harbor City Wrestling', scenarioId: ROAD_TO_DECEMBER.id, territory: 2, difficulty: 'hard', week: 40 });
    expect((checkSave(r, id) as { log?: unknown }).log).toHaveLength(1);
  });
  it('marks an older version\'s save with a decision log as rebuildable, and one without as old', () => {
    const r = whole(); r.engine = '0.16.0'; r.log = [{ week: 40, answers: {} }];
    expect(saveInfo(r, id, woy).status).toBe('rebuild');
    const o = whole(); o.engine = '0.15.0';
    expect(saveInfo(o, id, woy).status).toBe('old');
    const d = whole(); d.reports = [{}];
    expect(saveInfo(d, id, woy).status).toBe('damaged');
  });
});

