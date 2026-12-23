/**
 * Promotion Mode on New Game (release 1): the scenario, its shared draft start, the feature list and the menu.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { careerOpening, type CareerOpening, type World } from '@payoff/engine';
import { NEW_GAME, PROMOTION, SANDBOX, SCENARIOS, menuListed, releaseOneOpening, scenarioDef } from '../src/scenarios';
import { draftedOf } from '../src/save';
import { featureRows, FEATURE_FOOTER } from '../src/feature-list';
import type { PlayerRecord } from '../src/wins';

const C = loadPinnedConstants();
const none: PlayerRecord = { schema: 1, wins: {} };
const won: PlayerRecord = { schema: 1, wins: { 'first-champion': { story: 'first-champion', at: Date.UTC(1999, 4, 3), difficulty: 'standard', rulesVersion: 'x' } } };

describe('Promotion Mode', () => {
  it('opens without a title and without earned championships', () => {
    const a = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: [] });
    expect(a.world.promotion!.title).toBeUndefined();
    expect(a.world.career!.features).not.toContain('championships');
    expect(a.scenario.endWeek).toBe(416);
    expect(a.drafted!.careerRecord).toEqual(careerOpening([], 'trade-v1', 'living-v1'));
  });
  it('carries earned championships into the draft record, still with no title', () => {
    const a = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: ['championships'] });
    expect(a.drafted!.careerRecord).toEqual(careerOpening(['championships'], 'trade-v1', 'living-v1'));
    expect(a.world.career!.features).toContain('championships');
    expect(a.world.promotion!.title).toBeUndefined();
  });
  it('a rebuild uses the save\'s own features, not the page\'s', () => {
    const { drafted } = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: [] });
    const b = PROMOTION.start(5, C, { drafted: { ...drafted!, careerRecord: careerOpening(['championships']) } }, { career: [] });
    expect(b.world.career!.features).toContain('championships');
    const c = PROMOTION.start(5, C, { drafted: { ...drafted!, careerRecord: careerOpening([]) } }, { career: ['championships'] });
    expect(c.world.career!.features).not.toContain('championships');
  });
  it('a rebuild keeps the whole opening record the save was born with, not the current constants (decision 4, §6.4)', () => {
    const { drafted } = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: ['championships'] });
    // An opening a later release could not produce: other open features, another window. A rebuild must keep it as stored.
    const older: CareerOpening = { mode: 'promotion-1952-v1', features: ['championships', 'localTV'], lastTurn: 416,
      window: { story: 'first-champion', feature: 'championships', introduction: 3, beats: [{ key: 'announce', week: 5 }, { key: 'crown', week: 12 }, { key: 'defend', week: 16 }] } };
    const b = PROMOTION.start(5, C, { drafted: { ...drafted!, careerRecord: older } }, { career: [] });
    expect(b.world.career).toEqual(older);
    expect(b.drafted!.careerRecord).toEqual(older);
  });
  it('reads a bare earned list (this release\'s earlier builds) as release 1\'s opening', () => {
    const { drafted } = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: [] });
    const { careerRecord: _r, ...bare } = drafted!;
    const b = PROMOTION.start(5, C, { drafted: { ...bare, career: ['championships'] } }, { career: [] });
    const r1 = { mode: 'promotion-1952-v1', features: ['championships', 'flagshipPlanning', 'localTV', 'touring'], lastTurn: 416,
      window: { story: 'first-champion', feature: 'championships', introduction: 2, beats: [{ key: 'announce', week: 4 }, { key: 'crown', week: 8 }, { key: 'defend', week: 12 }] } };
    expect(b.world.career).toEqual(r1);
    expect(releaseOneOpening([])).toEqual({ ...r1, features: ['flagshipPlanning', 'localTV', 'touring'] });
    // Release 1 predates the opening trade.
    expect(releaseOneOpening(['championships'])).toEqual(careerOpening(['championships'], null));
  });
  it('validates the stored opening, and a malformed one drops the draft rather than crash a load', () => {
    const { drafted } = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: ['championships'] });
    const plain = JSON.parse(JSON.stringify(drafted));
    expect(draftedOf({ drafted: plain })).toEqual(plain);
    const { careerRecord: _r, ...bare } = plain;
    expect(draftedOf({ drafted: { ...bare, career: ['championships'] } })).not.toBeNull();
    for (const bad of [{ ...plain, careerRecord: { ...plain.careerRecord, mode: 'x' } }, { ...plain, careerRecord: { ...plain.careerRecord, window: { ...plain.careerRecord.window, beats: [{ key: 'crown', week: 'eight' }] } } },
      { ...plain, careerRecord: { ...plain.careerRecord, features: ['championships', 'jetpacks'] } }, { ...plain, careerRecord: 7 }, { ...bare, career: ['nope'] }, { ...bare, career: 'championships' }]) {
      expect(draftedOf({ drafted: bad })).toBeNull();
    }
  });
  it('the sandbox still opens with a vacant title', () => {
    const a = SANDBOX.start(5, C, undefined, NEW_GAME);
    expect(a.world.promotion!.title).toBeDefined();
    expect(a.world.career).toBeUndefined();
    expect(scenarioDef('sandbox-year')).toBe(SANDBOX);
  });
  it('reads a season at a time and ends at week 416', () => {
    const a = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: [] });
    expect(PROMOTION.horizon(a.scenario, 400)).toBe(416);
    expect(PROMOTION.horizon(a.scenario, 10)).toBe(52);
    expect(PROMOTION.over(a.scenario, { ...a.world, week: 416 } as World)).toBe(true);
    expect(PROMOTION.over(a.scenario, { ...a.world, week: 100 } as World)).toBe(false);
    expect(PROMOTION.over(a.scenario, { ...a.world, status: 'folded' } as World)).toBe(true);
    expect(PROMOTION.judge(a.scenario, { ...a.world, week: 416 } as World, [])).toMatchObject({ finished: true, won: false, goals: [] });
  });
  it('names the draft and keeps the eight-season Promotion Mode rules', () => {
    expect(PROMOTION).toMatchObject({ id: 'promotion-1952', title: 'Promotion Mode', badge: 'Career', span: 'January 1, 1952 to January 1, 1960 · 416 weeks', premise: 'Pick your roster or take Stan’s picks. Build the territory over eight seasons.', startLabel: 'Go to the draft', goals: 'scorecard', firstWeek: 1, lastWeek: 416, guide: true, drafts: true });
  });
  it('lists Promotion Mode first in the Storylines menu and leaves the sandbox out', () => {
    const menu = SCENARIOS.filter(menuListed);
    expect(menu[0]).toBe(PROMOTION);
    expect(menu).not.toContain(SANDBOX);
    expect(SCENARIOS).toContain(SANDBOX);
  });
});

describe('the feature list', () => {
  it('says what a first promotion lacks', () => {
    const rows = featureRows(none, (d) => d);
    expect(rows[0]).toEqual({ ok: true, label: 'Television, touring stars, the December budget', note: 'open to every promotion for now' });
    expect(rows[1]).toEqual({ ok: false, label: 'Championships', note: 'Win The First Champion to bring titles to your next promotion' });
  });
  it('says when championships were earned, and on what difficulty', () => {
    const r = featureRows(won, (d) => `the ${d} difficulty`)[1]!;
    expect(r.ok).toBe(true);
    expect(r.note.startsWith('earned ')).toBe(true);
    expect(r.note).toContain('1999');
    expect(r.note).toContain('the standard difficulty');
  });
  it('has the footer', () => {
    expect(FEATURE_FOOTER).toBe('Wins after today apply to your next promotion.');
  });
});
