/**
 * Regression fixtures from the 0.53.0 review (backlog 67): a cancelled tentpole with its prepaid event budget accounted
 * for, and a relocated show with exactly one rent entry in the ledger. (The genuine 0.52.0 save is the page's:
 * packages/web/test/fixtures/tv-bids-0.52.0.json.)
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, cents, generateWorld, hallFee, isEventBudgetWeek, ownerPolicy, rent, tick, withAdmission, withHalls,
  type Attraction, type Cents, type LedgerEntry, type SimEvent, type SimHooks, type TickResult, type VisitorAsk, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C), scenarioId: STANDARD_SCENARIO });
const sum = (xs: readonly LedgerEntry[]) => xs.reduce((a, e) => a + e.amount, 0);

describe('a cancelled tentpole (the 0.53.0 review)', () => {
  const BUDGET = { production: 500_000, promotion: 220_000 };
  // Territory 3 at week 39 with $100,000 in hand, so the budget below is affordable.
  const start = (() => {
    let w = generateWorld(id(3), C);
    while (w.week < 39) w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
    return { ...w, promotion: { ...w.promotion!, cash: 10_000_000 as Cents } } as World;
  })();
  // The real AI, except that it commits the budget in the commitment week.
  const owner: SimHooks['ownerDecisions'] = ({ constants, view }) => {
    const { eventBudget: _ai, ...rest } = ownerPolicy(view, constants);
    return isEventBudgetWeek(view.calendar, constants) ? { ...rest, eventBudget: { production: BUDGET.production as Cents, promotion: BUDGET.promotion as Cents } } : rest;
  };
  // Tentpole week: the loop card carries the tentpole's wrestlers, every one of them is hurt on the first night, and no
  // substitute is found, so the Classic has nobody to put on.
  const tentpoleWeek: Partial<SimHooks> = {
    bookCards: (input) => {
      const wc = DEFAULT_HOOKS.bookCards(input);
      return wc.big?.kind === 'tentpole' ? { ...wc, loop: { ...wc.loop, matches: wc.big.matches.map(({ blowoff: _b, ...m }, k) => ({ ...m, id: `${wc.loop.id}-${k + 1}` })) } } : wc;
    },
    rollInjuries: (ctx) => (ctx.night.card === 'loop' ? ctx.match.wrestlers.map((wrestlerId) => ({ wrestlerId, drop: C.INJURY_UNAVAILABLE_THRESHOLD })) : []),
    chooseSubstitute: () => null,
  };
  const results: TickResult[] = [];
  let w = start;
  while (w.week < 51) {
    const r = tick(w, { constants: C, hooks: { ...DEFAULT_HOOKS, ownerDecisions: owner, ...(w.week === 50 ? tentpoleWeek : {}) } });
    results.push(r);
    w = r.world;
  }
  const week51 = results.at(-1)!;
  const before51 = results.at(-2)!.world;

  it('is cancelled, and the event says what was prepaid for it', () => {
    expect(week51.summary.calendar).toMatchObject({ week: 51, isTentpole: true });
    const sat = week51.events.filter((e) => e.type === 'show_cancelled' && e.day === 'Sat');
    expect(sat).toHaveLength(1);
    expect(sat[0]!.payload.prepaidEventBudget).toBe(BUDGET.production + BUDGET.promotion);
  });

  it('the budget was charged once, at commitment, and never refunded or charged again', () => {
    const all = results.flatMap((r) => r.ledger);
    expect(all.filter((e) => e.account === 'event_budget').map((e) => [e.week, e.amount])).toEqual([[40, -(BUDGET.production + BUDGET.promotion)]]);
    expect(week51.ledger.filter((e) => e.account === 'event_budget')).toEqual([]);
  });

  it('the cancelled night takes no gate and pays no show costs; the week\'s cash moves by its ledger', () => {
    expect(week51.ledger.filter((e) => e.day === 'Sat' && ['gate', 'concessions', 'payoff', 'rent', 'travel', 'production'].includes(e.account))).toEqual([]);
    expect(week51.events.some((e) => e.type === 'night_settled' && e.day === 'Sat')).toBe(false);
    expect(week51.world.promotion!.cash - before51.promotion!.cash).toBe(sum(week51.ledger));
  });
});

describe('a relocated show (the 0.53.0 review)', () => {
  // A visiting star's three Saturdays (D192), under today's New Game rules (hall rent, Saturday's own price); in week 1
  // the owner moves his week-3 date from Town B to Town C.
  const base = withAdmission(withHalls(generateWorld(id(6), C)));
  const star = [...base.promotion!.roster].sort((a, b) => base.wrestlers[b]!.starPower - base.wrestlers[a]!.starPower)[0]!;
  const attraction: Attraction = { hook: 'a national star', from: 2, to: 4, dates: 3, appeal: 0.6, deal: { guarantee: cents(40000), share: 0.2, over: cents(100000) } };
  const world: World = { ...base, saturdays: [{ week: 2, townIndex: 0 }, { week: 3, townIndex: 1 }, { week: 4, townIndex: 0 }], wrestlers: { ...base.wrestlers, [star]: { ...base.wrestlers[star]!, attraction } } };
  const ask: VisitorAsk = { id: star, towns: [{ week: 3, townIndex: 2 }] };
  const hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(i.view.calendar.week === 1 ? { visitor: ask } : {}) }) };
  const events: SimEvent[] = [], ledger: LedgerEntry[] = [];
  let w = world;
  for (let k = 0; k < 3; k++) { const r = tick(w, { constants: C, hooks }); events.push(...r.events); ledger.push(...r.ledger); w = r.world; }

  it('moves the Saturday to Town C', () => {
    expect(w.saturdays).toEqual([{ week: 2, townIndex: 0 }, { week: 3, townIndex: 2 }, { week: 4, townIndex: 0 }]);
    const shows = events.filter((e) => e.type === 'show' && e.week === 3).map((e) => `${e.day}:${e.payload.townId}`);
    expect(shows).toContain(`Sat:${world.towns[2]!.id}`);
    expect(shows.filter((s) => s.endsWith(`:${world.towns[2]!.id}`))).toHaveLength(1);
  });

  it('charges each town one rent that week: Town C its own hall\'s, on the Saturday', () => {
    const rents = ledger.filter((e) => e.week === 3 && e.account === 'rent');
    expect(rents.map((e) => e.townId).sort()).toEqual(world.towns.map((t) => t.id).sort());
    const c = rents.filter((e) => e.townId === world.towns[2]!.id);
    expect(c.map((e) => e.day)).toEqual(['Sat']);
    // Town B has its loop night back, at its own rent; nothing is charged to it for the Saturday it lost.
    expect(rents.filter((e) => e.townId === world.towns[1]!.id).map((e) => e.day)).toEqual(['Tue']);
    // Each rent is the night's settlement, by its own hall's terms.
    for (const e of rents) {
      const settled = events.find((x) => x.type === 'night_settled' && x.week === 3 && x.day === e.day)!;
      expect(settled.payload.townId).toBe(e.townId);
      expect(-e.amount).toBe(settled.payload.rent);
      const gate = ledger.find((x) => x.week === 3 && x.day === e.day && x.account === 'gate')!.amount;
      const town = world.towns.find((t) => t.id === e.townId)!;
      expect(e.amount).toBe(-rent(gate, C, hallFee(world.halls, town.capacity)));
    }
  });
});
