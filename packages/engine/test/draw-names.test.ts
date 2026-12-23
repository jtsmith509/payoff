import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import {
  attendanceModel, bookerViewOf, cardDrawEstimate, careerOpening, createDraftWorld, DEFAULT_HOOKS,
  generateDraftPool, officeDraft, RULESET_VERSION, STANDARD_SCENARIO, starDraw, tick, worldHash,
} from '../src';

const c = loadPinnedConstants();
const identity = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: '0.73.0', rulesetVersion: RULESET_VERSION, constantsHash: 'market-replay' };
const pool = generateDraftPool(identity, c, { recipe: 4 });
const picks = officeDraft(pool, 'booker');

it('matches today’s pull near 450, gives less below it and more to bigger names', () => {
  expect(starDraw(400, 400)).toBeCloseTo(2.7982, 4);
  expect(starDraw(400, 400, 'names-v1')).toBeCloseTo(2.603572, 4);
  expect(starDraw(430, 430, 'names-v1')).toBeLessThan(starDraw(430, 430));
  expect(starDraw(460, 460, 'names-v1')).toBeGreaterThan(starDraw(460, 460));
  expect(starDraw(700, 700, 'names-v1') / starDraw(700, 700)).toBeCloseTo(1.365589, 3);
  expect(starDraw(200, 200, 'names-v1') / starDraw(200, 200)).toBeCloseTo(0.632687, 3);
});

it('the tickets and the booker’s forecast rise together', () => {
  const world = createDraftWorld(pool, picks, c, { career: { ...careerOpening([]), draw: 'names-v1', market: 'living-v1' }, economy: { version: 2 } });
  let view = bookerViewOf(world, c)!;
  let seen = 0;
  tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS,
    bookCards(i) { view = i.view; return DEFAULT_HOOKS.bookCards(i); },
    attendance(ctx) {
      const base = attendanceModel(ctx);
      if (seen++ === 0) {
        const { frozen, card: matches } = ctx;
        const card = { id: 'test', kind: ctx.night.cardKind, matches, allocation: ctx.shares };
        const ids = matches.at(-1)!.wrestlers;
        const wrestlers = { ...frozen.wrestlers };
        for (const id of ids) {
          const w = wrestlers[id]!;
          wrestlers[id] = { ...w, starPower: w.starPower + 200 };
        }
        const roster = view.roster.map(w => ids.includes(w.id) ? { ...w, starPower: w.starPower + 200 } : w);
        const sale = attendanceModel({ ...ctx, frozen: { ...frozen, wrestlers } }).appeal! / base.appeal!;
        const forecast = cardDrawEstimate({ ...view, roster }, card, c) / cardDrawEstimate(view, card, c);
        expect(sale).toBeGreaterThan(1.05);
        expect(Math.abs(forecast / sale - 1)).toBeLessThan(0.01);
        expect(bookerViewOf(world, c)?.draw).toBe('names-v1');
      }
      return base;
    },
  } });
  expect(seen).toBeGreaterThan(0);
});

it('a world without the rule sells what it sold', () => {
  let w = createDraftWorld(pool, picks, c, { career: careerOpening([]), economy: { version: 2 } });
  for (let i = 0; i < 12; i++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
  // Parent 36b4f6f3, Node 22.23.5 on arm64 Mac. Q18 documents the last-bit differences elsewhere.
  if (process.platform === 'darwin' && process.arch === 'arm64') {
    expect(worldHash(w)).toBe('f2d3a722ce89e0fd5750ce50e286e93b09d621e219c7793230293895094b0057');
  }
  expect(worldHash(JSON.parse(JSON.stringify(w, (_, v) => typeof v === 'number' ? +v.toFixed(7) : v))))
    .toBe('636dc4286670ecf1221f815a7b375d7d77dcd953e41ff409109a0129114a4622');
});
