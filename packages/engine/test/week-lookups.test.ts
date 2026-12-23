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

it('reuses a frozen billing only along the same run, with a cold start at reload or another draft', () => {
  const start = opening();
  const profile = vi.spyOn(profiles, 'wrestlerProfile');
  const next = step(start);
  const id = profile.mock.calls[0]![0].character.id;
  const calls = () => profile.mock.calls.filter(([s]) => s.character.id === id).length;
  expect(calls()).toBe(1);
  profile.mockClear();
  step(next);
  expect(calls()).toBe(0);
  step(JSON.parse(JSON.stringify(next)));
  expect(calls()).toBe(1);
  step(opening());
  expect(calls()).toBe(2);
});

it('misses a renamed, turned, replaced or mutable character and a changed seed', async () => {
  const { homeLookup } = await import('../src/sim/crowd-week');
  const world = opening(), character = world.characters[world.promotion!.roster[0]!]!;
  const profile = vi.spyOn(profiles, 'wrestlerProfile');
  const home = homeLookup();
  const subject = { seed: 7, character, billedName: 'Cal Hale', alignment: 'face' as const };
  expect(home(subject)).toBe(home(subject));
  expect(profile).toHaveBeenCalledTimes(1);
  const renamed = { ...subject, billedName: 'The Masked Raider' };
  expect(home(renamed)).toBe('Parts Unknown');
  const turned = { ...renamed, alignment: 'heel' as const };
  home(turned);
  home({ ...turned, seed: 8 });
  home({ ...turned, seed: 8, character: Object.freeze({ ...character }) });
  expect(profile).toHaveBeenCalledTimes(5);
  const mutable = { ...subject, character: { ...character } };
  home(mutable);
  home(mutable);
  expect(profile).toHaveBeenCalledTimes(7);
});

it('uses exactly the displayed midpoint at booked minutes and skips the rest of the forecast', async () => {
  const forecast = await import('../src/ai/forecast');
  const full = vi.spyOn(forecast, 'boutForecast');
  let calls = 0;
  const world = opening();
  tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards(input) {
    const cards = DEFAULT_HOOKS.bookCards(input);
    const { view } = input;
    const main = cards.loop.matches.at(-1)!;
    for (const kind of ['loop', 'big', 'tentpole'] as const) for (const minutes of [4, 17, 45]) {
      const bout = { kind, wrestlers: main.wrestlers, label: 'main' as const, minutes, matchCount: 6, bout: main };
      expect(forecast.boutMidpoint(view, bout, c)!.mid).toBe(forecast.boutForecast(view, bout, c)!.stars.mid);
      expect(forecast.boutMidpoint(view, { ...bout, wrestlers: [main.wrestlers[0], 'absent'] }, c)).toBeNull();
    }
    calls = full.mock.calls.length;
    return cards;
  } } });
  expect(calls).toBeGreaterThan(0);
  expect(full).toHaveBeenCalledTimes(calls);
});
