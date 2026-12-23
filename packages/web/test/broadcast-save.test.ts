import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, stepWeek, takeProposal, worldHash, type WeekAnswers, type World } from '@payoff/engine';
import { CHANNEL6, NEW_GAME } from '../src/scenarios';
import { COMPATIBLE_ENGINES, checkSave } from '../src/save';

const c = loadPinnedConstants();
const opts = { ...NEW_GAME, economy: { version: 2 }, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
  premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true } as const;
const seed = 2;
const id = { engine: ENGINE_VERSION, compatible: COMPATIBLE_ENGINES, constantsHash: constantsHash(c), rulesetVersion: RULESET_VERSION, scenarioIds: [CHANNEL6.id] };

/** Play one week on: the booker's word on everything, but the last offer on the desk and the bold answer live. */
function play(world: World, a: WeekAnswers) {
  for (;;) {
    const s = stepWeek(world, c, a);
    if (s.kind === 'done') return { world: s.result.world, answers: a };
    if (s.kind !== 'decision') throw new Error(JSON.stringify(s));
    const d = s.decision;
    if (d.kind === 'air') { const o = d.offers.at(-1)!; a = { ...a, air: { reason: o.reason, option: o.options[0]!.id } }; }
    else if (d.kind === 'moment') a = { ...a, air: { ...a.air!, moment: 'bold' } };
    else a = takeProposal(a, d);
  }
}

describe('I439 · a broadcast in a saved Channel 6', () => {
  const start = CHANNEL6.start(seed, c, undefined, opts);
  const log: WeekAnswers[] = [], worlds: World[] = [start.world];
  while (worlds.at(-1)!.week < CHANNEL6.lastWeek!) {
    const w = play(worlds.at(-1)!, {});
    log.push(w.answers);
    worlds.push(w.world);
  }
  const live = log.findIndex((a) => a.air?.moment === 'bold');

  it('loads in the middle of a week, the offer and the live answer kept, and plays on to the same world', () => {
    expect(live).toBeGreaterThan(-1);
    const before = worlds[live]!;
    const raw = JSON.parse(JSON.stringify({ v: 2, engine: ENGINE_VERSION, world: before, scenario: start.scenario, reports: [], answers: log[live], answersWeek: before.week + 1, log: [] }));
    const loaded = checkSave(raw, id);
    if (typeof loaded === 'string') throw new Error(loaded);
    expect(loaded.answers.air).toStrictEqual(log[live]!.air);
    let world = loaded.world;
    for (const answers of [loaded.answers, ...log.slice(live + 1)]) world = play(world, answers).world;
    expect(worldHash(world)).toBe(worldHash(worlds.at(-1)!));
  });

  it('rebuilds the same broadcasts from the start and the decisions alone', () => {
    let world = CHANNEL6.start(seed, c, undefined, { ...opts, tvRules: start.world.tvRules! }).world;
    for (const answers of JSON.parse(JSON.stringify(log)) as WeekAnswers[]) {
      const s = stepWeek(world, c, answers);
      if (s.kind !== 'done') throw new Error(`Rebuild refused week ${world.week + 1}`);
      world = s.result.world;
    }
    expect(world.tv!.episodes.length).toBeGreaterThan(10);
    expect(world.tv!.episodes).toStrictEqual(worlds.at(-1)!.tv!.episodes);
    expect(worldHash(world)).toBe(worldHash(worlds.at(-1)!));
  });
});
