import { afterEach, expect, it, vi } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, draftContracts,
  generateDraftPool, officeDraft, tick, withTvMarket } from '../src/index';
import * as profiles from '../src/gen/profile';

const c = loadPinnedConstants();
const pool = generateDraftPool({ seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION,
  rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);
const economy = { version: 2 } as const;
function opening() {
  return withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
    title: true, economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true,
    presence: true, townMemory: true, styleFit: true, settledMemory: true, moves: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1', townRules: 'tastes-v1',
  }));
}
const step = (w: ReturnType<typeof opening>) => tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
afterEach(() => { vi.restoreAllMocks(); });

it('reads one ring style per wrestler for the whole week, even with moves and town tastes', () => {
  const world = opening();
  const styles = vi.spyOn(profiles, 'ringStyleOf');
  const next = step(world);
  const ids = styles.mock.calls.map(([, ch]) => ch.id);
  expect(ids.length).toBeGreaterThan(1);
  expect(new Set(ids).size).toBe(ids.length);
  styles.mockClear();
  step(next);
  expect(styles.mock.calls.some(([, ch]) => ids.includes(ch.id))).toBe(true);
});
