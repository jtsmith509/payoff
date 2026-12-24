import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { playAir, toFirstOffer } from '../src/air-harness';
import { tracePlan, weeklyLedger } from '../src/air-ledger';
import { eligibleSale, keepPower, studyStats } from '../src/air-study';

const c = loadPinnedConstants();
const show = { week: 16, day: 'Sat', townId: 'a' };

describe('sim air study', () => {
  it('tests one restriction at a time, including the boundary, date and town', () => {
    const last = { ...show, aired: 15 };
    expect(eligibleSale('heat', 1.29, 16, show)).toBe(false);
    expect(eligibleSale('heat', 1.30, 16, show, last)).toBe(true);
    expect(eligibleSale('once', 2, 16, show, last)).toBe(false);
    expect(eligibleSale('once', 1, 16, { ...show, townId: 'b' }, last)).toBe(true);
    expect(eligibleSale('once', 1, 16, { ...show, day: 'Thu' }, last)).toBe(true);
    expect(eligibleSale('once', 1, 16, { ...show, week: 17 }, last)).toBe(true);
    expect(eligibleSale('rest', 2, 16, { ...show, week: 17 }, last)).toBe(false);
    expect(eligibleSale('rest', 1, 17, { ...show, week: 17 }, last)).toBe(true);
  });

  it('protects only the positive gain for 52 deductions and never raises the initial award', () => {
    const world = toFirstOffer(3, c), id = world.promotion!.roster[0]!, x = world.wrestlers[id]!;
    const credits = [{ id, week: world.week, gain: 40 }];
    expect(keepPower(world, credits, c).wrestlers[id]!.starPower).toBeCloseTo(x.starPower + 40 * c.WALK_DECAY);
    expect(keepPower({ ...world, week: world.week + 51 }, credits, c).wrestlers[id]!.starPower).toBeGreaterThan(x.starPower);
    expect(keepPower({ ...world, week: world.week + 52 }, credits, c).wrestlers[id]!.starPower).toBe(x.starPower);
    expect(keepPower(world, [{ id, week: world.week, gain: -10 }], c).wrestlers[id]).toEqual(x);
  });

  it('leaves ordinary play alone and counts all weeks on the two plans, including unchanged ones', () => {
    const w = toFirstOffer(3, c);
    const current = playAir(w, 'reader', c, 14);
    const rest = playAir(w, 'reader', c, 14, 'rest');
    expect(rest.shows.some((x, i) => x.reason === 'show' && rest.shows[i - 1]?.reason === 'show')).toBe(false);
    expect(playAir(w, 'reader', c, 14)).toEqual(current);
    const stats = studyStats([rest, playAir(w, 'booker', c, 14, 'rest')]);
    expect(stats.map((s) => Object.values(s.wins).reduce((n, k) => n + k, 0))).toEqual(stats.map((s) => s.weeks));
    expect(stats[0]!.weeks + stats[1]!.weeks).toBe(28);
  });
});

it('reconciles the weekly breakdown with unaltered play, including delayed Saturdays', () => {
  const w = toFirstOffer(3, c), result = tracePlan(w, 'show', c, 16);
  expect(result.hash).toBe(playAir(w, 'show', c, 16).hash);
  expect(result.weeks).toHaveLength(16);
  const csv = weeklyLedger([result]).trim().split('\n');
  expect(csv).toHaveLength(17);
  expect(csv.at(-1)).toMatch(/^show,16,1,/);
  for (const s of result.weeks) {
    expect(s.tickets + s.price + s.heat + s.power + s.other).toBe(s.cash);
    expect(s.power).toBe(0);
  }
  expect(result.weeks.some((s) => s.settled > 0)).toBe(true);
}, 60000);

it('follows the same person for a further year, even at the end of the study', () => {
  const start = toFirstOffer(901, c), baseline = playAir(start, 'star', c, 1);
  expect(baseline.shows[0]?.result).toBe('fire');
  const result = tracePlan(start, 'star', c, 1);
  expect(result.hash).toBe(baseline.hash);
  expect(result.fires).toHaveLength(1);
  const fire = result.fires[0]!;
  expect(fire.substitute).toBe('audience');
  expect(fire.on.id).toBe(fire.off.id);
  expect(fire.on.last).toBe(fire.week + 52);
  expect(fire.off.last).toBe(fire.on.last);
  expect(fire.on.common).toBeLessThanOrEqual(fire.on.month);
  expect(fire.on.matched).toBeLessThanOrEqual(fire.on.common);
  expect(result.weeks[0]!.powerPoints).toBeGreaterThan(0);
}, 60000);
