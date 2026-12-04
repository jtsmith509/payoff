/**
 * The Special Attraction (D164 step 5): the record's window and dates, the one lift per show, the booker holding him
 * for big shows, and a sandbox run where he works his dates and leaves when his tour is over.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ATTRACTION_APPEAL, DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, attractionDatesLeft, attractionDone, attractionHere, attractionOpen,
  attractionWorked, bookerAttraction, calendarWeek, createDraftWorld, generateDraftPool, officeDraft, tick, withAttraction,
  type Attraction, type SimEvent, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const sandbox = (seed: number): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c);
};
const tour: Attraction = { hook: 'a touring giant', kind: 'giant', from: 10, to: 19, dates: 3 };

describe('the record', () => {
  it('is open only inside the window, while a date is left', () => {
    expect(attractionOpen(undefined, 3)).toBe(true);
    expect([9, 10, 19, 20].map((w) => attractionOpen(tour, w))).toEqual([false, true, true, false]);
    const spent = [10, 12, 14].reduce((a, w) => attractionWorked(a, w), tour);
    expect(spent.worked).toEqual([10, 12, 14]);
    expect(attractionOpen(spent, 14)).toBe(true); // a week he worked stays his
    expect(attractionOpen(spent, 15)).toBe(false);
    expect(attractionDatesLeft(spent, 13)).toBe(1);
    expect(attractionDatesLeft(tour, 10)).toBe(3);
    expect(attractionDatesLeft({ ...tour, dates: undefined }, 10)).toBeNull();
  });

  it('is done when the window ends or the dates are spent', () => {
    expect(attractionDone(tour, 18)).toBe(false);
    expect(attractionDone(tour, 19)).toBe(true);
    expect(attractionDone([10, 11].reduce((a, w) => attractionWorked(a, w), tour), 11)).toBe(false);
    expect(attractionDone([10, 11, 12].reduce((a, w) => attractionWorked(a, w), tour), 12)).toBe(true);
  });

  it('lifts only in its market', () => {
    const local = { ...tour, market: ['harbor'] };
    expect(attractionHere(local, 10, 'harbor')).toBe(true);
    expect(attractionHere(local, 10, 'mill')).toBe(false);
    expect(attractionHere(local, 10)).toBe(false);
    expect(attractionHere(tour, 10)).toBe(true);
    expect(attractionHere(tour, 20, 'harbor')).toBe(false);
  });

  it('lifts one match per show, the most appealing with him in it', () => {
    expect(withAttraction([1, 3, 2], [true, false, true])).toEqual([1, 3, 2 * (1 + ATTRACTION_APPEAL)]);
    expect(withAttraction([2, 2], [true, true])).toEqual([2, 2 * (1 + ATTRACTION_APPEAL)]);
  });

  it('shows the booker his window and dates left, and hides him when closed', () => {
    expect(bookerAttraction(undefined, 10)).toBeUndefined();
    expect(bookerAttraction(tour, 9)).toBeNull();
    expect(bookerAttraction(tour, 11)).toEqual({ hook: tour.hook, from: 10, to: 19, datesLeft: 3 });
  });
});

function play(w: World, weeks: number, hooks: SimHooks = DEFAULT_HOOKS): { world: World; events: SimEvent[] } {
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks });
    events.push(...r.events);
    w = r.world;
  }
  return { world: w, events };
}

describe('a touring attraction in a sandbox run', () => {
  const base = sandbox(5);
  const giantId = [...base.promotion!.roster].sort((a, b) => base.wrestlers[b]!.starPower - base.wrestlers[a]!.starPower)[3]!;
  const record: Attraction = { hook: 'a touring giant', kind: 'giant', from: 4, to: 13, dates: 3 };
  const withRecord = (w: World): World => ({ ...w, wrestlers: { ...w.wrestlers, [giantId]: { ...w.wrestlers[giantId]!, attraction: record } } });
  const run = play(withRecord(base), 16);
  const booked = (e: SimEvent) => e.type === 'match_result' && e.participants.includes(giantId);
  const weeksWorked = [...new Set(run.events.filter(booked).map((e) => e.week))];

  it('works only inside his window, and no more than his dates', () => {
    expect(weeksWorked.length).toBeGreaterThan(0);
    expect(weeksWorked.length).toBeLessThanOrEqual(3);
    expect(weeksWorked.every((w) => w >= 4 && w <= 13)).toBe(true);
  });

  it('is held for big-show weeks while his dates would be spent anyway', () => {
    const left = (w: number) => 3 - weeksWorked.filter((x) => x < w).length;
    for (const w of weeksWorked) expect(calendarWeek(w).isBigShowWeek || left(w) >= 13 - w + 1).toBe(true);
  });

  it('leaves when his tour is over', () => {
    const dep = run.events.find((e) => e.type === 'departure' && e.participants.includes(giantId));
    expect(dep?.payload.reason).toBe('tour_ended');
    expect(run.world.wrestlers[giantId]!.status).toBe('departed');
    expect(dep!.week).toBeLessThanOrEqual(14);
  });

  it('lifts the house where he works, all else equal', () => {
    let w = withRecord(base);
    while (w.week + 1 < weeksWorked[0]!) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const bare = { ...w, wrestlers: { ...w.wrestlers, [giantId]: { ...w.wrestlers[giantId]!, attraction: undefined } } };
    let cards: ReturnType<SimHooks['bookCards']> | undefined;
    const capture: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => (cards = DEFAULT_HOOKS.bookCards(input)) };
    const lifted = tick(w, { constants: c, hooks: capture }).events.filter((e) => e.type === 'show');
    const plain = tick(bare, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: () => cards! } }).events.filter((e) => e.type === 'show');
    expect(lifted.length).toBe(plain.length);
    const hisCards = new Set(cards ? [cards.loop, cards.big].filter((x) => x?.matches.some((m) => m.wrestlers.includes(giantId))).map((x) => x!.id) : []);
    expect(hisCards.size).toBeGreaterThan(0);
    // The lift reaches the house only where his bout is among the three advertised.
    let up = 0;
    for (const [k, e] of lifted.entries()) {
      const mine = hisCards.has(e.payload.cardId as string);
      if (!mine) { expect(e.payload.appeal).toBe(plain[k]!.payload.appeal); continue; }
      expect(e.payload.appeal as number).toBeGreaterThanOrEqual(plain[k]!.payload.appeal as number);
      expect(e.payload.attendance as number).toBeGreaterThanOrEqual(plain[k]!.payload.attendance as number);
      if ((e.payload.appeal as number) > (plain[k]!.payload.appeal as number)) up++;
    }
    expect(up).toBeGreaterThan(0);
  });
});
