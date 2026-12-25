/** The owner's own cap on points (I525): a figure below the game's 75 that the owner sets, and the booker keeps to. */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, PAYROLL, RAISE_CLEAR_WEEKS, RULESET_VERSION, STANDARD_SCENARIO,
  capFloor, capPoints, cents, committedPoints, createDraftWorld, draftContracts, draftPoints, draftProblem, generateDraftPool, likedProspect, officeDraft,
  pointsCapOf, promiseLimit, raisePolicy, renewalPolicy, renewalRoom, stepWeek, sumPoints, tick, worldHash, worthALook,
  type OwnerView, type RenewalSituation, type World,
} from '../src/index';

const c = loadPinnedConstants();
const identity = { seed: 5, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const pool = generateDraftPool(identity, c);
const contracts = draftContracts(pool, c, { version: 2 })!;
const opening = createDraftWorld(pool, officeDraft(pool, 'booker', contracts), c, { economy: { version: 2 } });
const total = (w: World) => committedPoints(w.promotion!.roster.map((id) => w.wrestlers[id]!));
const now = total(opening);
const office = (world: World): OwnerView => {
  const r = stepWeek(world, c, {});
  if (r.kind !== 'decision' || r.decision.kind !== 'owner') throw new Error(JSON.stringify(r));
  return r.decision.view;
};
const play = (world: World) => tick(world, { constants: c, hooks: DEFAULT_HOOKS });

describe('the owner\'s own cap on points (I525)', () => {
  it('is set, changed and taken off without touching anything else, and only where deals carry points against a limit', () => {
    const capped = capPoints(opening, 60, c);
    expect(pointsCapOf(capped)).toBe(60);
    expect(pointsCapOf(opening)).toBeNull();
    expect(capped.wrestlers).toBe(opening.wrestlers);
    expect(pointsCapOf(capPoints(capped, 52, c))).toBe(52);
    expect(worldHash(capPoints(capped, null, c))).toBe(worldHash(opening));
    // At the game's own limit or past it there's nothing to add.
    for (const n of [c.CONTRACT_POINT_CAP, c.CONTRACT_POINT_CAP + 5]) expect(worldHash(capPoints(capped, n, c))).toBe(worldHash(opening));
    for (const n of [0, -3, 51.5, NaN]) expect(() => capPoints(opening, n, c)).toThrow('whole');
    const { economy: _e, ...old } = opening;
    expect(capPoints(old as World, 60, c)).toBe(old);
  });

  it('reaches the office beside the game\'s limit, and the lower of the two is the most that can be promised', () => {
    const v = office(capPoints(opening, 60, c));
    expect(v.pointLimit).toBe(c.CONTRACT_POINT_CAP);
    expect(v.pointsCap).toBe(60);
    expect(promiseLimit(v)).toBe(60);
    expect(office(opening)).not.toHaveProperty('pointsCap');
    expect(promiseLimit(office(opening))).toBe(c.CONTRACT_POINT_CAP);
    expect(promiseLimit({})).toBeUndefined();
  });

  it('keeps the booker\'s signings under it', () => {
    const v = office(opening);
    const cheapest = Math.min(...v.pool.map((p) => p.ask!.points));
    const roomy = { ...v, pointsCap: Math.ceil(now + cheapest) }, shut = { ...v, pointsCap: Math.floor(now) };
    for (const pick of [likedProspect, worthALook]) {
      const id = pick(roomy);
      if (id) expect(now + v.pool.find((p) => p.id === id)!.ask!.points).toBeLessThanOrEqual(roomy.pointsCap);
      expect(pick(shut)).toBeNull();
    }
    expect(likedProspect(roomy)).not.toBeNull();
  });

  it('keeps the booker\'s raises under it', () => {
    const v = office(opening), r = v.roster[0]!;
    const history = Array.from({ length: 4 }, (_, i) => ({ week: i + 1, outflow: 0, net: cents(100_000), pay: {}, shows: [{ gate: 10_000_000, concessions: 0 }] })) as never;
    const sore = { ...r, raisePoints: r.deal!.points + 1, deal: { ...r.deal!, worth: cents(r.deal!.guarantee + 5_000), weeksShort: 30, endsWeek: v.calendar.week + RAISE_CLEAR_WEEKS + 5 } };
    const view = { ...v, history, roster: v.roster.map((x) => (x.id === r.id ? sore : x)) } as OwnerView;
    expect(raisePolicy(view, PAYROLL[2])).toEqual([r.id]);
    expect(raisePolicy({ ...view, pointsCap: Math.ceil(now) + 1 }, PAYROLL[2])).toEqual([r.id]);
    expect(raisePolicy({ ...view, pointsCap: Math.floor(now) }, PAYROLL[2])).toEqual([]);
    // More dollars and no more points is no new promise of the gate, even over the cap.
    expect(raisePolicy({ ...view, pointsCap: Math.floor(now), roster: view.roster.map((x) => (x.id === r.id ? { ...x, raisePoints: x.deal!.points } : x)) }, PAYROLL[2])).toEqual([r.id]);
  });

  it('leaves a renewal the room his old deal gives back, and the booker offers what fits or lets him go', () => {
    const v = office(opening), r = v.roster[0]!, others = sumPoints([now, -r.deal!.points]);
    const s: RenewalSituation = { wrestlerId: r.id, deal: { key: `${r.id}/1`, guarantee: r.deal!.guarantee, points: r.deal!.points, signedWeek: 0, endsWeek: 1 }, ask: { guarantee: r.deal!.guarantee, points: r.deal!.points }, holdsTitle: false, committed: cents(0), mood: 'steady' };
    const cap = Math.ceil(others) + 1, room = sumPoints([cap, -others]);
    expect(renewalRoom({ ...v, pointsCap: cap }, r.id)).toBe(room);
    expect(renewalPolicy({ ...v, pointsCap: cap }, { ...s, ask: { ...s.ask, points: room + 1 } }, c)).toEqual({ kind: 'counter', guarantee: s.ask.guarantee, points: room });
    expect(renewalPolicy({ ...v, pointsCap: Math.floor(others) }, s, c)).toEqual({ kind: 'let_go' });
    // A cap above the game's limit adds nothing.
    expect(renewalRoom({ ...v, pointsCap: 90 }, r.id)).toBe(renewalRoom(v, r.id));
  });

  it('cancels nobody when it\'s set below what\'s already promised, and nothing new is promised until it\'s back under', () => {
    const cap = Math.floor(now) - 5;
    let w = capPoints(opening, cap, c), before = total(w);
    const kept = Object.fromEntries(w.promotion!.roster.map((id) => [id, w.wrestlers[id]!.deal!.key]));
    const first = play(w).world;
    for (const id of first.promotion!.roster) expect(first.wrestlers[id]!.deal!.key).toBe(kept[id]);
    let signed = 0;
    for (let i = 0; i < 60 && w.status === 'running'; i++) {
      const r = play(w);
      w = r.world;
      const after = total(w), fresh = r.events.filter((e) => e.type === 'deal' && ['signed', 'renewed'].includes(e.payload.kind as string)).length;
      signed += fresh;
      if (fresh) expect(after).toBeLessThanOrEqual(cap);
      else expect(after).toBeLessThanOrEqual(before);
      before = after;
      expect(pointsCapOf(w)).toBe(cap);
    }
    expect(signed).toBeGreaterThan(0);
  });

  it('starts at what the smallest legal roster costs, and the booker\'s own draft keeps to it', () => {
    const all = Object.values(contracts.terms).map((t) => t.points), floor = capFloor(all, DRAFT.MIN);
    expect(floor).toBe(Math.ceil(sumPoints([...all].sort((a, b) => a - b).slice(0, DRAFT.MIN))));
    for (const limit of [floor, 40, 60]) {
      const mine = { ...contracts, cap: limit }, picks = officeDraft(pool, 'booker', mine);
      expect(draftPoints(mine, picks)).toBeLessThanOrEqual(limit);
      expect(draftProblem(pool, picks, mine)).toBeNull();
    }
    const picks = officeDraft(pool, 'booker', contracts), spent = draftPoints(contracts, picks);
    expect(draftProblem(pool, picks, { ...contracts, cap: Math.floor(spent) - 1 })).toBe(`the picks promise ${spent.toFixed(2)} points, over your own cap of ${Math.floor(spent) - 1}`);
    // The game's limit still speaks first.
    const dear = pool.candidates.map((x) => x.id);
    expect(draftProblem(pool, dear, { ...contracts, cap: 40 })).toContain(`over the limit of ${c.CONTRACT_POINT_CAP}`);
  });
});
