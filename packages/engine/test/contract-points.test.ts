import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, PAYROLL, RULESET_VERSION, STANDARD_SCENARIO,
  attractionFee, autoWeek, cents, committedPoints, createDraftWorld, gatePayoff, generateDraftPool, generateWorld, likedProspect, officeDraft, ownerPolicy,
  payrollOf, renewalRoom, stepWeek, sumPoints, syntheticWeek, tick, withEconomy, withPromos, worth,
  type Deal, type OwnerDecisions, type OwnerView, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const identity = { seed: 5, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const pool = generateDraftPool(identity, c);
const draft = createDraftWorld(pool, officeDraft(pool, 'booker'), c);
const opening = () => withEconomy({ ...draft, promotion: { ...draft.promotion!, allowance: undefined } }, { version: 2 });
const roster = draft.promotion!.roster;
const first = roster[0]!, second = roster[1]!, third = roster[2]!;
const hire = draft.talentPool[0]!.id, next = draft.talentPool[1]!.id;
const stay = { ticketPrice: draft.promotion!.ticketPrice, release: null, hire: null };
const change = (world: World, id: string, patch: Partial<Deal>): World => {
  const w = world.wrestlers[id]!;
  return { ...world, wrestlers: { ...world.wrestlers, [id]: { ...w, deal: { ...w.deal!, ...patch } } } };
};
const total = (world: World) => committedPoints(world.promotion!.roster.map((id) => world.wrestlers[id]!));
const fill = (world: World, room = 0) => change(world, third, { points: sumPoints([world.wrestlers[third]!.deal!.points, c.CONTRACT_POINT_CAP, -total(world), -room]) });
const office = (world: World): OwnerView => {
  const r = stepWeek(world, c, {});
  if (r.kind !== 'decision' || r.decision.kind !== 'owner') throw new Error(JSON.stringify(r));
  return r.decision.view;
};
const play = (world: World, owner: OwnerDecisions, hooks: Partial<SimHooks> = {}) => tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: () => owner, ...hooks } });

describe('a point earns one percent of the ticket gate', () => {
  it('uses the opening guarantee base for new deals and leaves the old table in place', () => {
    const sample = { starPower: 0, market: 1, temperament: 1 };
    expect(worth(sample, PAYROLL[1]).guarantee).toBe(1_500);
    expect(worth(sample, PAYROLL[2]).guarantee).toBe(c.CONTRACT_GUARANTEE_BASE * 100);
  });

  it('prices new asks in hundredths, keeps the old weights, and rounds each payment to the cent', () => {
    const input = { starPower: 100, market: 1, temperament: 1 };
    expect(worth(input, PAYROLL[1]).points).toBe(1.225);
    expect(worth(input, payrollOf({ version: 2 })).points).toBe(Math.round(Math.sqrt(1.5) * c.CONTRACT_POINT_SCALE * 100) / 100);
    expect(gatePayoff(cents(200_000), 4) * 5 + 10_000).toBe(50_000);
    expect(gatePayoff(cents(5_000), 2.01)).toBe(101);
    expect(sumPoints([1.1, 2.2, 0.03])).toBe(3.33);
  });

  it('pays the promo alone, pays a speaker in a bout once and leaves the idle guarantee intact', () => {
    const world = withPromos(opening());
    let speaker = '', wrestler = '', idle = '';
    const r = play(world, stay, {
      rollInjuries: () => [],
      bookCards(input) {
        const cards = DEFAULT_HOOKS.bookCards(input);
        const on = cards.loop.matches.flatMap((m) => m.wrestlers);
        wrestler = on[0]!;
        const off = roster.filter((id) => !on.includes(id));
        speaker = off[0]!;
        idle = off[1]!;
        const segments = [speaker, wrestler].map((wrestlerId, i) => ({ id: 'promo' + i, wrestlerId, focus: 'self' as const, tone: 'over' as const }));
        const matches = cards.loop.matches.map((m) => ({ ...m, minutes: Math.min(m.minutes, 10) }));
        return { ...cards, loop: { ...cards.loop, segments, matches } };
      },
    });
    const week = r.world.history.at(-1)!;
    expect(week.pay[idle]).toBe(world.wrestlers[idle]!.deal!.guarantee);
    expect(week.guarantees).toBe(roster.reduce((n, id) => n + world.wrestlers[id]!.deal!.guarantee, 0));
    for (const night of r.summary.nights) {
      const paid = r.ledger.filter((e) => e.day === night.day && e.account === 'payoff');
      expect(paid.filter((e) => e.party === speaker)).toHaveLength(1);
      expect(paid.filter((e) => e.party === wrestler)).toHaveLength(1);
      for (const e of paid) {
        const points = world.wrestlers[e.party!]!.deal!.points;
        expect(-e.amount).toBe(Math.round(night.gate * Math.round(points * 100) / 10_000));
      }
      const sum = paid.reduce((n, e) => n - e.amount, 0);
      expect(night.payoffPool).toBe(sum);
      expect(week.shows.find((s) => s.townId === night.townId)!.payoffPool).toBe(sum);
    }
    expect(r.world.promotion!.cash - world.promotion!.cash).toBe(r.ledger.reduce((n, e) => n + e.amount, 0));
  });

  it('keeps a visitor on separate terms', () => {
    const base = generateWorld(identity, c);
    const star = base.promotion!.roster[0]!;
    const deal = { guarantee: cents(40_000), share: 0.2, over: cents(100_000) };
    const visitor = { ...base.wrestlers[star]!, attraction: { hook: 'a national star', from: 1, to: 1, dates: 1, appeal: 0.6, deal } };
    const world = withEconomy({ ...base, wrestlers: { ...base.wrestlers, [star]: visitor } }, { version: 2 });
    expect(world.wrestlers[star]!.deal).toBeUndefined();
    const r = autoWeek(world, c);
    const paid = r.ledger.filter((e) => e.party === star);
    expect(paid).toHaveLength(1);
    expect(paid[0]!.account).toBe('attraction_fee');
    expect(-paid[0]!.amount).toBe(attractionFee(deal, r.summary.nights.find((n) => n.day === paid[0]!.day)!.gate));
  });
});

describe('the whole Office roster shares one limit', () => {
  it('applies two releases and two hires before booking, exactly at the limit, rejecting duplicates or a hundredth over', () => {
    const world = change(change(opening(), first, { points: 1 }), second, { points: 1 });
    const view = office(world);
    expect(view.pointLimit).toBe(c.CONTRACT_POINT_CAP);
    const cost = sumPoints(view.pool.filter((r) => r.id === hire || r.id === next).map((r) => r.ask!.points));
    const owner = { ...stay, release: first, extraReleases: [second], hire, extraHires: [next] };
    const at = fill(world, cost - 2);
    const r = play(at, owner, { bookCards(input) {
      const available = input.view.roster.map((x) => x.id);
      expect(available).toEqual(expect.arrayContaining([hire, next]));
      expect(available).not.toContain(first);
      expect(available).not.toContain(second);
      return DEFAULT_HOOKS.bookCards(input);
    } });
    expect(total(r.world)).toBe(c.CONTRACT_POINT_CAP);
    expect(r.events.filter((e) => e.type === 'release' || e.type === 'hire').map((e) => e.payload.wrestlerId)).toEqual([first, second, hire, next]);
    expect(stepWeek(fill(world, cost - 2.01), c, { owner })).toMatchObject({ kind: 'invalid', key: 'owner', message: expect.stringMatching(/point/i) });
    for (const bad of [{ extraHires: [hire] }, { extraReleases: [first] }]) {
      expect(stepWeek(at, c, { owner: { ...owner, ...bad } })).toMatchObject({ kind: 'invalid', key: 'owner' });
    }
  });

  it('keeps suspended and absent deals committed without paying or releasing them', () => {
    const w = fill(opening());
    const world: World = { ...w, wrestlers: { ...w.wrestlers,
      [first]: { ...w.wrestlers[first]!, status: 'away', awayWeeksLeft: 2 },
      [second]: { ...w.wrestlers[second]!, status: 'suspended', suspendedWeeksLeft: 2 },
    } };
    for (const patch of [{ hire }, { release: first }, { release: second }]) {
      expect(stepWeek(world, c, { owner: { ...stay, ...patch } })).toMatchObject({ kind: 'invalid', key: 'owner' });
    }
    const r = play(world, stay);
    expect(r.ledger.filter((e) => e.party === first || e.party === second)).toHaveLength(0);
    expect(committedPoints(office(world).roster)).toBe(c.CONTRACT_POINT_CAP);
  });

  it('charges a raise only for its change, together with the signing', () => {
    const base = opening();
    const ask = base.wrestlers[first]!.deal!.points;
    const world = change(base, first, { points: sumPoints([ask, -1]), guarantee: cents(100) });
    const view = office(world);
    expect(view.roster.find((r) => r.id === first)!.raisePoints).toBe(ask);
    const cost = view.pool.find((p) => p.id === hire)!.ask!.points;
    const owner = { ...stay, hire, raises: [first] };
    expect(total(play(fill(world, cost + 1), owner).world)).toBe(c.CONTRACT_POINT_CAP);
    expect(stepWeek(fill(world, cost + 0.99), c, { owner })).toMatchObject({ kind: 'invalid', key: 'owner' });
  });

  it('keeps the older Office on single moves and its own pay rules', () => {
    for (const world of [draft, withEconomy(draft, { version: 1 })]) {
      expect(office(world).pointLimit).toBeUndefined();
      expect(stepWeek(world, c, { owner: { ...stay, release: first, extraReleases: [second] } })).toMatchObject({ kind: 'invalid', key: 'owner' });
    }
  });
});

describe('renewals and delegation', () => {
  it('checks replacement terms before a counter draw and offers only what fits, even on Play ahead', () => {
    const world = fill(change(opening(), first, { points: 1.25, endsWeek: 1 }));
    const r = stepWeek(world, c, {});
    if (r.kind !== 'decision' || r.decision.kind !== 'renewal') throw new Error('renewal expected');
    const { view, key, situation, proposal } = r.decision;
    expect(renewalRoom(view, first)).toBe(1.25);
    expect(proposal).toEqual({ kind: 'counter', points: 1.25, guarantee: situation.ask.guarantee });
    for (const answer of [{ kind: 'accept' } as const, ...[1.26, 1.241].map((points) => ({ kind: 'counter' as const, points, guarantee: cents(100) }))]) {
      expect(stepWeek(world, c, { renewals: { [key]: answer } })).toMatchObject({ kind: 'invalid', key });
    }
    expect(total(autoWeek(world, c).world)).toBe(c.CONTRACT_POINT_CAP);
  });

  it('checks each renewal against deals signed earlier that week and leaves the old points if a counter fails', () => {
    const base = opening();
    const withExpiry = (w: World, id: string) => change(w, id, { points: sumPoints([w.wrestlers[id]!.deal!.points, -1]), endsWeek: 1 });
    const world = fill(withExpiry(withExpiry(base, first), second), 1);
    const one = 'renewal:' + world.wrestlers[first]!.deal!.key;
    const two = 'renewal:' + world.wrestlers[second]!.deal!.key;
    const accept = { kind: 'accept' } as const;
    const refuse = { kind: 'counter', guarantee: cents(100), points: 0.01 } as const;
    const answers = (answer: typeof accept | typeof refuse) => stepWeek(world, c, { renewals: { [one]: answer, [two]: accept } });
    expect(answers(accept)).toMatchObject({ kind: 'invalid', key: two });
    const r = answers(refuse);
    if (r.kind !== 'decision' || r.decision.kind !== 'owner') throw new Error('Office expected');
    const { view } = r.decision;
    expect(view.roster.find((r) => r.id === first)).toMatchObject({ leaving: true, deal: { points: world.wrestlers[first]!.deal!.points } });
    expect(committedPoints(view.roster)).toBe(c.CONTRACT_POINT_CAP);
  });

  it('keeps a failed renewal working on the old terms until the actual departure', () => {
    const world = fill(change(opening(), first, { points: 1, endsWeek: 1 }));
    const key = 'renewal:' + world.wrestlers[first]!.deal!.key;
    const renewals = { [key]: { kind: 'let_go' as const } };
    for (const patch of [{ hire }, { release: first }]) {
      expect(stepWeek(world, c, { renewals, owner: { ...stay, ...patch } })).toMatchObject({ kind: 'invalid', key: 'owner' });
    }
    const r = play(world, stay, { renewalDecision: () => ({ kind: 'let_go' }) });
    expect(r.ledger.find((e) => e.party === first && e.account === 'guarantee')!.amount).toBe(-world.wrestlers[first]!.deal!.guarantee);
    expect(total(r.world)).toBe(c.CONTRACT_POINT_CAP);
    expect(office(r.world).roster.some((r) => r.id === first)).toBe(false);
    expect(committedPoints(office(r.world).roster)).toBeLessThan(c.CONTRACT_POINT_CAP);
  });

  it('delegates to a prospect who fits and reserves the signing before giving automatic raises', () => {
    const view = office(opening());
    const history = [1, 2, 3, 4].map((n) => syntheticWeek(n, view.ticketPrice));
    const team = view.roster.slice(0, 8).map((r) => ({ ...r, raisePoints: 2, deal: { ...r.deal!, points: 1, guarantee: cents(100), worth: cents(2_000), weeksShort: 15 } }));
    const prospects = view.pool.slice(0, 2).map((p, i) => ({ ...p, ask: { ...p.ask!, points: i ? 2 : 4 }, est: { ...p.est, physicality: i ? 0 : 100 } }));
    const advice = (pointLimit: number) => ownerPolicy({ ...view, history, roster: team, pool: prospects, pointLimit }, c);
    expect(advice(8).hire).toBeNull();
    expect(advice(8).raises).toBeUndefined();
    expect(advice(11).hire).toBe(prospects[1]!.id);
    expect(advice(11).raises).toHaveLength(1);
  });

  it('says whom he likes best of those within reach, whether or not he would sign him this week (I519)', () => {
    const view = office(opening());
    const history = [1, 2, 3, 4].map((n) => syntheticWeek(n, view.ticketPrice));
    const rows = [[100, 4], [50, 2], [0, 1]].map(([physicality, points], i) => ({ ...view.pool[i]!, age: 30, ask: { ...view.pool[i]!.ask!, points: points! }, est: { physicality: physicality!, storytelling: 0, persona: 0 } }));
    const short = view.roster.slice(0, 8).map((r) => ({ ...r, deal: { ...r.deal!, points: 1 } }));
    const at = (pointLimit: number, roster = short) => ({ ...view, history, roster, pool: rows, pointLimit });
    // Short of men, he asks for the one he likes best; the point limit decides who is within reach.
    for (const limit of [20, 11, 9]) expect(likedProspect(at(limit))).toBe(ownerPolicy(at(limit), c).hire);
    expect([20, 11, 9, 8].map((limit) => likedProspect(at(limit)))).toEqual([rows[0]!.id, rows[1]!.id, rows[2]!.id, null]);
    // With a full roster he asks for nobody, and still has a favorite.
    const full = Array.from({ length: 16 }, (_, i) => ({ ...short[i % 8]!, id: `F${i}` }));
    expect(ownerPolicy(at(40, full), c).hire).toBeNull();
    expect(likedProspect(at(40, full))).toBe(rows[0]!.id);
    expect(likedProspect({ ...at(20), pool: [] })).toBeNull();
  });
});
