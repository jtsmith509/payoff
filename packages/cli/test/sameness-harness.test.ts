import { describe, expect, it } from 'vitest';
import { loadPinnedConstants, sha256Hex } from '@payoff/constants';
import { careerOpening, createDraftWorld, DEFAULT_HOOKS, draftContracts, generateDraftPool, officeDraft, stepWeek, takeProposal, tick, withTvMarket, weeklyReactions, type WeekAnswers } from '@payoff/engine';
import { expectReplay } from '../../engine/test/fixtures/replay';
import { runIdentity } from '../src/run';
import { measureSeed, PLANS, repeatedUpsets, report, sandbox, townMeasures } from '../src/sameness-harness';

const c = loadPinnedConstants();

describe('Star Power calibration', () => {
  it('retains every Star Power summary and closing roster value from seed 3 on 6a2ff06 without the flag', () => {
    let world = sandbox(3, false, c);
    expect(world).not.toHaveProperty('starPowerRules');
    const history = [];
    for (let week = 1; week <= 52; week++) {
      const result = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      world = result.world;
      history.push([result.summary.starPower, world.promotion!.roster.map(id => world.wrestlers[id]!.starPower)]);
    }
    // The two supported Node runtimes differ in the last bits even on the original engine.
    // Recorded independently on 6a2ff06 with Node 22.23.5 (.nvmrc) and 24.22.3.
    const digest = process.versions.node.startsWith('22.')
      ? 'a4dfbba0445ff5bc8cea87fb6e85bf12a381470bfb4120847259597e3100e4bb'
      : '20bf1534d70372564a0210eece116842f5ebd496f99732e99d5e90ab482a0b3b';
    expect(sha256Hex(JSON.stringify(history))).toBe(digest);
    expect(measureSeed(3, false, c, 1).cash).toBe(world.promotion!.cash / 100);
  });
});

it('rebuilds a Promotion Mode career from the draft and saved decisions, including all crowd marks, events and ledgers', () => {
  const start = () => {
    const pool = generateDraftPool(runIdentity(7, c), c);
    const economy = { version: 2 } as const;
    const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy));
    return withTvMarket(createDraftWorld(pool, picks, c, {
      starPowerRules: 'walk-v1', career: careerOpening([]), economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
      premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, halls: true,
      admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
    }));
  };
  let world = start();
  expect(world.starPowerRules).toBe('walk-v1');
  const log: WeekAnswers[] = [];
  const events = [], ledger = [];
  let marked = false;
  for (let i = 0; i < 16; i++) {
    let answers: WeekAnswers = {};
    let step = stepWeek(world, c, answers);
    while (step.kind === 'decision') {
      answers = takeProposal(answers, step.decision);
      step = stepWeek(world, c, answers);
    }
    if (step.kind !== 'done') throw new Error(step.message);
    log.push(answers);
    events.push(...step.result.events);
    ledger.push(...step.result.ledger);
    world = step.result.world;
    marked ||= Object.values(world.wrestlers).some(x => x.crowd?.mark);
    if (i === 7) world = JSON.parse(JSON.stringify(world));
  }
  expect(marked).toBe(true);
  let rebuilt = start();
  const replayEvents = [], replayLedger = [];
  for (const answers of JSON.parse(JSON.stringify(log))) {
    const step = stepWeek(rebuilt, c, answers);
    if (step.kind !== 'done') throw new Error('Rebuild needed another decision');
    replayEvents.push(...step.result.events);
    replayLedger.push(...step.result.ledger);
    rebuilt = step.result.world;
  }
  expect(JSON.stringify(rebuilt)).toBe(JSON.stringify(world));
  expect(replayEvents).toStrictEqual(events);
  expect(replayLedger).toStrictEqual(ledger);
});

it('leaves the booker and the office blind to the draw and charges each played night separately', () => {
  const before = tick(sandbox(2, false, c), { constants: c, hooks: DEFAULT_HOOKS });
  const after = tick(sandbox(2, true, c), { constants: c, hooks: DEFAULT_HOOKS });
  expect(after.summary.cards).toEqual(before.summary.cards);
  expect(after.summary.nights).toEqual(before.summary.nights);
  expect(after.world.rng).toEqual(before.world.rng);
  const nights = after.summary.reactions!;
  expect(nights).toHaveLength(2 * after.events.filter(e => e.type === 'match_result').length);
  expect(new Set(nights.map(r => [r.day, r.matchId, r.id].join('/'))).size).toBe(nights.length);
  expect(before.summary).not.toHaveProperty('reactions');
});

it('selects at most two real swings in descending order of size for the harness stories', () => {
  let w = sandbox(3, true, c);
  let crowded = false;
  for (let i = 0; i < 8; i++) {
    const { summary, world } = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    const all = summary.reactions!.filter(r => r.swing);
    const lines = weeklyReactions(summary.reactions!);
    crowded ||= all.length > 2;
    expect(lines.map(r => r.swing!.size)).toEqual(all.map(r => r.swing!.size).sort((a, b) => b - a).slice(0, 2));
    expect(lines.every(r => all.includes(r))).toBe(true);
    w = world;
  }
  expect(crowded).toBe(true);
});

describe('repeat wins over an opening top-three rival', () => {
  const loop = (week: number) => Array.from({ length: 5 }, () => ({ week, cardId: 'road' }));
  const row = { start: 7, end: 3, best: 2, wins: [loop(1), [], []] };

  it('one booked loop qualifies only for the old five-night comparison', () => {
    const counts = repeatedUpsets([row], 12);
    expect(counts.threeWeeks.challengers).toBe(0);
    expect(counts.fiveWeeks.challengers).toBe(0);
    expect(counts.fiveNights).toMatchObject({ challengers: 1, rose: 1 });
  });

  it('counts a separate Saturday once and distinguishes the three and five thresholds', () => {
    const two = [...loop(1), ...loop(2)];
    const three = [...two, { week: 2, cardId: 'Saturday' }];
    const five = [...three, ...loop(3), ...loop(4)];
    const counts = repeatedUpsets([two, three, five].map(wins => ({ ...row, wins: [wins] })), 12);
    expect(counts.threeWeeks).toMatchObject({ challengers: 2, rose: 2 });
    expect(counts.fiveWeeks).toMatchObject({ challengers: 1, rose: 1 });
  });

  it('never pools rivals or double-counts a challenger and keeps departures in the denominator', () => {
    const two = [...loop(1), ...loop(2)];
    const three = [...two, ...loop(3)];
    const repeat = { ...row, wins: [three, three, []] };
    const counts = repeatedUpsets([repeat, { ...repeat, end: 0 }, { ...repeat, start: 6 },
      { ...repeat, end: 4 }, { ...row, wins: [two, two, loop(3)] }], 12);
    expect(counts.threeWeeks).toMatchObject({ challengers: 3, rose: 1, departed: 1, slipped: 1 });
    expect(counts.fiveNights).toMatchObject({ challengers: 4, rose: 2 });
  });
});

describe('the rotate loop mode (I410)', () => {
  it('keeps before and after as they were, and adds the rules only in rotate', () => {
    expect(sandbox(3, 'before', c)).toStrictEqual(sandbox(3, false, c));
    expect(sandbox(3, 'after', c)).toStrictEqual(sandbox(3, true, c));
    const rotate = sandbox(3, 'rotate', c);
    expect(rotate.repeatRules).toBe('rotate-v1');
    expect(rotate.starPowerRules).toBe('walk-v1');
    expect(sandbox(3, 'after', c)).not.toHaveProperty('repeatRules');
  });

  // Recorded on Node 22 (.nvmrc) only; the other runtime differs in the last bits, as above.
  it.skipIf(!process.versions.node.startsWith('22.'))('records seed 3 with the rules for a year', () => {
    let world = sandbox(3, 'rotate', c);
    const history = [];
    for (let week = 1; week <= 52; week++) {
      const result = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      world = result.world;
      history.push([result.summary.cards.loop.matches.map(m => m.wrestlers), world.promotion!.roster.map(id => world.wrestlers[id]!.starPower)]);
    }
    expect(sha256Hex(JSON.stringify(history))).toBe('40e1c4ea9dc6895fb4b5ae3d347f2a66c118b051db128f2427d983fad8a4698d');
  });

  it('reports the repeats, the main event runs, feud weeks and blowoff heat', () => {
    const r = report([measureSeed(3, 'rotate', c, 1)]);
    expect(Object.keys(r.repeatShare.bySlot)).toEqual(['main', 'semi', 'third', 'fourth', 'fifth', 'opener']);
    expect(r.repeatShare.all).toBeGreaterThan(0);
    expect(r.repeatShare.all).toBeLessThan(1);
    expect(r.mainRunMedian).toBeGreaterThanOrEqual(1);
    expect(r.mainRunMean).toBeGreaterThanOrEqual(1);
    expect(r.feudMeetWeeks).toBeGreaterThan(0);
    expect(r.feudPromoWeeks).toBeGreaterThanOrEqual(0);
    expect(r.blowoffHeat).toBeGreaterThan(0);
  });

  it('reports the average weeknight bout rating, in both modes, so the lift can be tuned to it', () => {
    for (const mode of ['after', 'rotate'] as const) {
      const r = report([measureSeed(3, mode, c, 1)]);
      expect(r.loopStars).toBeGreaterThan(0.5);
      expect(r.loopStars).toBeLessThan(5);
    }
  });
});

describe('the night mode (I411)', () => {
  it('adds the night’s rules on top of the rotate loop, and only there', () => {
    const night = sandbox(3, 'night', c);
    expect([night.nightRules, night.repeatRules, night.starPowerRules]).toEqual(['night-v1', 'rotate-v1', 'walk-v1']);
    expect(sandbox(3, 'rotate', c)).not.toHaveProperty('nightRules');
  });

  // Recorded on Node 22 (.nvmrc) only; the other runtime differs in the last bits, as above.
  it.skipIf(!process.versions.node.startsWith('22.'))('records seed 3 with the night’s rules for a year', () => {
    let world = sandbox(3, 'night', c);
    const history = [];
    for (let week = 1; week <= 52; week++) {
      const result = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
      world = result.world;
      history.push([result.events.flatMap(e => (e.type === 'match_result' ? [[e.payload.minutes, e.payload.starsRaw]] : [])), world.promotion!.roster.map(id => world.wrestlers[id]!.starPower)]);
    }
    expectReplay(history, '6aa8ff23a92c4d4423687b85eb102da1964f22e2974fbae8056befadaa244b6e');
  });

  it('measures the night’s lengths and stars, and today’s column with the same code', () => {
    const today = report([measureSeed(3, 'rotate', c, 1)]).night, r = report([measureSeed(3, 'night', c, 1)]).night;
    // Without the rules every match runs as booked and nothing rolls.
    expect(today).toMatchObject({ within3: 1, sixOff: 0, townGap: 0, up: null, down: null, full: null, gamble: null, plain: null, pushMean: null });
    expect(r.within3).toBeGreaterThan(0.5);
    expect(r.within3).toBeLessThan(1);
    expect(r.sixOff).toBeGreaterThan(0);
    expect(r.townGap).toBeGreaterThan(2);
    expect(Object.values(r.mainLengths).reduce((a, x) => a + x, 0)).toBeCloseTo(1, 10);
    for (const k of ['up', 'down', 'full', 'gamble', 'plain'] as const) { expect(r[k]).toBeGreaterThanOrEqual(0); expect(r[k]).toBeLessThan(1); }
    for (const x of [today, r]) {
      expect(x.stars).toBeGreaterThan(0.5);
      // The weeknight average in every town. `loopStars` reads each match's last town, which draws the thinner houses.
      expect(x.loopStars).toBeGreaterThan(0.5);
      expect(x.loopStars).toBeLessThan(x.stars * 1.2);
      expect(x.covered).toBeGreaterThan(0.5);
      expect(x.betterWeek).toBeGreaterThan(0.5);
    }
  });
});

describe('towns with tastes (I418)', () => {
  it('measures a career under the town rules, and leaves the older modes as they were', () => {
    expect(sandbox(7, 'towns', c)).toMatchObject({ townRules: 'tastes-v1', nightRules: 'night-v1', repeatRules: 'rotate-v1' });
    expect(sandbox(7, 'night', c)).not.toHaveProperty('townRules');
    const night = measureSeed(7, 'night', c, 1), towns = measureSeed(7, 'towns', c, 1);
    expect(report([night])).not.toHaveProperty('towns');
    // The night's first year on seed 7, recorded on cc95b0c with the main Node before this mode was added.
    if (!process.versions.node.startsWith('22.')) return;
    expectReplay(report([night]), '8edce8a02204d207');
    expect(report([towns])).toHaveProperty('towns');
  });

  it('gives every measure of the towns as a number', () => {
    const plain = measureSeed(7, 'towns', c, 1), named = measureSeed(7, 'towns', c, 1, { name: 'T-B' }), plan = measureSeed(7, 'towns', c, 1, { plan: 1 });
    for (const r of [plain, named, plan]) {
      const m = townMeasures([r]);
      for (const x of [...Object.values(m.popularity), m.settled, m.road, m.saturday, ...Object.values(m.score.loop), ...Object.values(m.usual.loop)]) expect(Number.isFinite(x)).toBe(true);
      expect(m.settled).toBeGreaterThanOrEqual(0);
      expect(m.settled).toBeLessThanOrEqual(1);
      expect(m.road).toBeGreaterThan(m.saturday / 20);
    }
    expect(Object.keys(townMeasures([named]).named)).toEqual(['T-B']);
    expect(plan.towns.leaned).toBeGreaterThan(40);
    expect(plain.towns.leaned).toBe(0);
    expect(PLANS).toHaveLength(5);
    // Every plan picks a side in all five pairs.
    for (const p of PLANS) expect(Object.keys(p)).toEqual(['style', 'side', 'names', 'story', 'talk']);
  });
});
