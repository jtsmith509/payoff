import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { stepWeek, worldHash, type WeekAnswers, type World } from '@payoff/engine';
import { BIDS, NEW_GAME, ROAD } from '../src/scenarios';
import { replayClassic, readTry } from '../src/classic-retry';
import type { WeekLog } from '../src/save';

const c = loadPinnedConstants();
function play(world: World) {
  let answers: WeekAnswers = {};
  for (let i = 0; i < 40; i++) {
    const step = stepWeek(world, c, answers);
    if (step.kind === 'done') return { world: step.result.world, answers };
    if (step.kind !== 'decision') throw new Error(step.message);
    const d = step.decision;
    if (d.kind === 'refusal') answers = { ...answers, refusals: { ...answers.refusals, [d.key]: d.proposal } };
    else if (d.kind === 'recovery') answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
    else if (d.kind === 'renewal') answers = { ...answers, renewals: { ...answers.renewals, [d.key]: d.proposal } };
    else answers = { ...answers, [d.kind]: d.proposal };
  }
  throw new Error('Could not finish a week');
}

it('rebuilds the exact opening world of Classic week in twenty finished seasons of each story', () => {
  for (const def of [ROAD, BIDS]) for (let seed = 1; seed <= 20; seed++) {
    const start = def.start(seed, c, undefined, { ...NEW_GAME, economy: { version: 1 }, style: def.style });
    let w = start.world;
    const log: WeekLog[] = [];
    while (w.week < 50) {
      const out = play(w);
      log.push({ week: w.week + 1, answers: out.answers });
      w = out.world;
    }
    const last = play(w);
    log.push({ week: 51, answers: last.answers });
    const record = JSON.parse(JSON.stringify({ world: last.world, log, classicStart: worldHash(w) }));
    const replayed = replayClassic(start.world, record, c);
    expect(replayed.at(-1)!.world).toEqual(w);
    if (seed !== 1) continue;
    expect(() => replayClassic(start.world, { ...record, log: log.slice(1) }, c)).toThrow();
    expect(() => replayClassic(start.world, { ...record, classicStart: 'bad' }, c)).toThrow();
    expect(() => replayClassic(start.world, { ...record, log: [...log.slice(0, -1), { week: 51, answers: {} }] }, c)).toThrow();
    expect(() => replayClassic(start.world, { ...record, world: { ...last.world, week: 50 } }, c)).toThrow();
    expect(replayClassic(start.world, { world: last.world, log }, c).at(-1)!.world).toEqual(w);
  }
}, 120_000);

it('rejects incomplete comparison records', () => {
  expect(readTry({ number: 1 })).toBeUndefined();
  expect(readTry({ number: 2, house: -1, won: 'yes', main: {}, stars: 0 })).toBeUndefined();
});
