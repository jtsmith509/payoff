/**
 * The Special Attraction (D164 step 5): the record's window and dates, the one lift per show, the booker holding him
 * for big shows, and a sandbox run where he works his dates and leaves when his tour is over.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ATTRACTION_APPEAL, DEFAULT_HOOKS, attractionLift, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, attractionDatesLeft, attractionDone, attractionHere, attractionOpen,
  attractionWorked, bookerAttraction, calendarWeek, createDraftWorld, generateDraftPool, officeDraft, ROAD_ATTRACTION, SPECIALIST, startRoadToDecember, tick, withAttraction,
  HARBOR_STYLE, stepWeek, takeProposal, type Attraction, type SimEvent, type SimHooks, type WeekAnswers, type World,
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

  it('lifts one match per show, the most appealing with him in it, and puts it on the poster', () => {
    const top3 = (xs: number[]) => [...xs].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
    expect(withAttraction([1, 3, 2], [ATTRACTION_APPEAL, 0, ATTRACTION_APPEAL])).toEqual([1, 3, 2 + ATTRACTION_APPEAL * 6]);
    expect(withAttraction([2, 2], [ATTRACTION_APPEAL, ATTRACTION_APPEAL])).toEqual([2, 2 + ATTRACTION_APPEAL * 4]);
    // Bottom of the card: raised to the advertised third's appeal, then lifted; the advertised sum is (1 + A) × as it was.
    const raw = [0.5, 1, 2, 4, 8];
    const out = withAttraction(raw, [ATTRACTION_APPEAL, 0, 0, 0, 0]);
    expect(out[0]).toBeCloseTo(2 + ATTRACTION_APPEAL * 14, 12);
    expect(top3(out)).toBeCloseTo((1 + ATTRACTION_APPEAL) * top3(raw), 12);
    expect(withAttraction(raw, raw.map(() => 0))).toEqual(raw);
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

describe('Road to December\'s opening 3: the touring giant (D164 step 5)', () => {
  const ident = (seed: number) => id(seed);
  const two = startRoadToDecember(ident(5), c, { opening: 2 });
  const three = startRoadToDecember(ident(5), c);

  it('adds one new man to opening 2\'s roster, billed as a touring giant, and changes nobody else', () => {
    expect(three.scenario.opening).toBe(3);
    const g = three.scenario.attraction!;
    expect(two.world.characters[g]).toBeUndefined();
    expect(three.world.promotion!.roster).toEqual([...two.world.promotion!.roster, g].sort());
    for (const x of two.world.promotion!.roster) expect(three.world.wrestlers[x]).toEqual(two.world.wrestlers[x]);
    const w = three.world.wrestlers[g]!;
    expect(w.attraction).toEqual(ROAD_ATTRACTION);
    expect(w.status).toBe('active');
    expect(w.alignment).toBe('heel');
    expect(w.grades.persona.value).toBe(SPECIALIST.A_MINUS);
    expect(w.grades.physicality.value).toBe(50);
    expect(w.grades.storytelling.value).toBeLessThanOrEqual(30);
    const others = two.world.promotion!.roster.map((x) => two.world.wrestlers[x]!).filter((x) => x.status === 'active').map((x) => x.starPower).sort((a, b) => b - a);
    expect(w.starPower).toBe(others[3]);
    // he works with everyone employed
    expect(three.world.relationships.filter((r) => r.key.split('|').includes(g)).length).toBeGreaterThanOrEqual(three.world.promotion!.roster.length - 1);
    // the same seed makes the same man
    expect(startRoadToDecember(ident(5), c).world.wrestlers[g]).toEqual(w);
  });

  it('works his three dates on the AI and leaves when his tour is over', () => {
    let w = three.world;
    const g = three.scenario.attraction!;
    const events: SimEvent[] = [];
    while (w.week < three.scenario.endWeek && w.status === 'running') { const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }); events.push(...r.events); w = r.world; }
    const weeks = [...new Set(events.filter((e) => e.type === 'match_result' && e.participants.includes(g)).map((e) => e.week))];
    expect(weeks.length).toBe(3);
    expect(weeks.every((x) => x >= ROAD_ATTRACTION.from && x <= ROAD_ATTRACTION.to)).toBe(true);
    expect(events.find((e) => e.type === 'departure' && e.participants.includes(g))?.payload.reason).toBe('tour_ended');
    expect(w.wrestlers[g]!.status).toBe('departed');
  });

  it('never breaks up a feud for his date: his opponent is someone not feuding (territory 24\'s Classic feud runs on)', () => {
    const r24 = startRoadToDecember(ident(24), c);
    const g = r24.scenario.attraction!;
    const opponents: Array<{ x: string; feuding: boolean }> = [];
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const out = DEFAULT_HOOKS.bookCards(input);
        const feuding = new Set([...input.view.pairs.values()].filter((p) => p.program).flatMap((p) => [p.a, p.b]));
        for (const card of [out.loop, out.big]) for (const m of card?.matches ?? []) if (m.wrestlers.includes(g)) for (const x of m.wrestlers) if (x !== g) opponents.push({ x, feuding: feuding.has(x) });
        return out;
      },
    };
    let w = r24.world;
    while (w.week < r24.scenario.endWeek && w.status === 'running') w = tick(w, { constants: c, hooks }).world;
    expect(opponents.length).toBeGreaterThan(0);
    expect(opponents.filter((o) => o.feuding)).toEqual([]);
  });
  it('spends a date rather than hold him when the rest can\'t make the minimum card (I245: territory 9, week 44)', () => {
    // Personal deals and the Harbor style, as New Game sets up: taking every proposal used to stop at week 44, the
    // booker holding the giant and proposing three bouts where the rules need four.
    const r9 = startRoadToDecember(ident(9), c, { economy: { version: 1 }, style: HARBOR_STYLE });
    const g = r9.scenario.attraction!;
    let w = r9.world, spent44 = false;
    while (w.week < r9.scenario.endWeek && w.status === 'running') {
      let a: WeekAnswers = {}, next: World | null = null;
      for (let k = 0; k < 30 && !next; k++) {
        const s = stepWeek(w, c, a);
        if (s.kind === 'decision') {
          if (s.decision.kind === 'cards' && w.week + 1 === 44) spent44 = s.decision.proposal.loop.matches.some((m) => m.wrestlers.includes(g));
          a = takeProposal(a, s.decision);
        } else if (s.kind === 'done') next = s.result.world;
        else throw new Error(`week ${w.week + 1}: ${s.message}`);
      }
      w = next!;
    }
    expect(w.week).toBe(r9.scenario.endWeek);
    expect(spent44).toBe(true);
  });
});

describe('an attraction with his own lift (D192)', () => {
  const vane: Attraction = { hook: 'a national star on three Saturdays', from: 23, to: 26, dates: 3, appeal: 0.6 };
  it('lifts his match by his own appeal, and only where he is advertised', () => {
    expect(withAttraction([1, 3, 2], [0.6, 0, 0])).toEqual([1 + 0.6 * 6, 3, 2]);
    expect(attractionLift(vane, 24)).toBe(0.6);
    expect(attractionLift(vane, 27)).toBe(0);
    expect(attractionLift({ ...vane, appeal: undefined }, 24)).toBe(ATTRACTION_APPEAL);
    expect(attractionLift({ ...vane, market: ['t2'] }, 24, 't1')).toBe(0);
    expect(bookerAttraction(vane, 24)).toMatchObject({ appeal: 0.6 });
    expect(bookerAttraction({ ...vane, appeal: undefined }, 24)).not.toHaveProperty('appeal');
  });
});
