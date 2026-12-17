/**
 * Promotion Mode on New Game (release 1): the scenario, its shared draft start, the feature list and the menu.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import type { World } from '@payoff/engine';
import { NEW_GAME, PROMOTION, SANDBOX, SCENARIOS, menuListed, scenarioDef } from '../src/scenarios';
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
    expect(a.drafted!.career).toEqual([]);
  });
  it('carries earned championships into the draft record, still with no title', () => {
    const a = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: ['championships'] });
    expect(a.drafted!.career).toEqual(['championships']);
    expect(a.world.career!.features).toContain('championships');
    expect(a.world.promotion!.title).toBeUndefined();
  });
  it('a rebuild uses the save\'s own features, not the page\'s', () => {
    const { drafted } = PROMOTION.start(5, C, undefined, { ...NEW_GAME, career: [] });
    const b = PROMOTION.start(5, C, { drafted: { ...drafted!, career: ['championships'] } }, { career: [] });
    expect(b.world.career!.features).toContain('championships');
    const c = PROMOTION.start(5, C, { drafted: { ...drafted!, career: [] } }, { career: ['championships'] });
    expect(c.world.career!.features).not.toContain('championships');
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
  it('is defined as the brief fixes it', () => {
    expect(PROMOTION).toMatchObject({ id: 'promotion-1952', title: 'Promotion Mode', badge: 'Career', span: 'January 1, 1952 to January 1, 1960 · 416 weeks', pitch: 'The full game: build a territory from 1952 to 1960.', goals: 'scorecard', firstWeek: 1, lastWeek: 416, guide: true, drafts: true });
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
