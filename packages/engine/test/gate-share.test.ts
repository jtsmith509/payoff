import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, FIXED_OWNER, careerOpening, createDraftWorld, officeDraft, priceForecast, shareGate, tick, type GateShare, type OwnerView, type SimHooks, type World,
  canChangeShare, committedPoints, counterDraw, marketOf, renewalRoom, shareProblem, sumPoints,
  counterGap, counterProblem, draftContracts, raisePolicy, renewalPolicy, syntheticWeek, withTvMarket, type RenewalAnswer, type RenewalSituation,
  draftPoints, draftProblem,
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, PAYROLL, cents, dealFor, draftTerms,
  generateDraftPool, tradeTerms, worthOf, type Deal,
} from '../src/index';
import { SHARE, SHARES, dealAt, guaranteeAt, guaranteeAt40, sharePoints } from '../src/econ/share';

const c = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const economy = { version: 2 } as const;
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

describe('terms at a share of the gate', () => {
  it('uses the seven steps, whole dollars, the floor and hundredths of a point', () => {
    expect(SHARES).toEqual([30, 35, 40, 45, 50, 55, 60]);
    expect(SHARE.DEFAULT).toBe(40);
    expect(SHARES.map(s => guaranteeAt(cents(10_000), s))).toEqual([14_000, 12_000, 10_000, 8_200, 6_400, 4_500, 2_700]);
    expect(guaranteeAt(cents(4_000), 60)).toBe(1_500);
    expect(sharePoints(149, 1)).toBe(0);
    expect([150, 260, 600, 750].map(s => sharePoints(s, 1))).toEqual([0.5, 1.14, 4.0, 5.59]);
  });
  it('returns every agreed dollar and preserves the trade across a round trip', () => {
    for (const s of SHARES) for (let d = 15; d <= 900; d++) {
      expect(guaranteeAt(guaranteeAt40(cents(d * 100), s), s)).toBe(d * 100);
    }
    const at40 = { guarantee: cents(4_000), traded: cents(1_000) };
    const deal: Deal = { key: 'w1/1', points: 2, signedWeek: 0, endsWeek: 40, ...at40, at40 };
    expect(dealAt(deal, 60).guarantee).toBe(1_500);
    expect(dealAt(dealAt(dealAt(deal, 60), 30), 40)).toEqual(deal);
  });
  it('stops the larger guarantee at half a point and keeps a zero ask out of the trade', () => {
    expect(tradeTerms({ guarantee: cents(30_800), points: 0.6 }, 0.1, 'share')).toMatchObject({ guarantee: 31_800, points: 0.5, traded: -1000 });
    expect(tradeTerms({ guarantee: cents(9_000), points: 0 }, 0.9, 'share')).toEqual({ guarantee: 9_000, points: 0 });
  });
  it('signs a prospect for no points with a guarantee based on the original ask', () => {
    const pool = generateDraftPool(identity(1), c);
    const ch = pool.characters[0]!, w = { id: ch.id, starPower: 0 };
    const base = worthOf(1, w, ch, 1, PAYROLL[2]);
    expect(dealFor(1, w, ch, 1, 1, 53, 1, PAYROLL[2], 60)).toMatchObject({
      guarantee: guaranteeAt(base.guarantee, 60), points: 0, at40: { guarantee: base.guarantee },
    });
  });
  it('keeps every unflagged opening offer for seeds 1 to 5', () => {
    expect([1, 2, 3, 4, 5].map(seed => digest(draftTerms(generateDraftPool(identity(seed), c), economy, c, 'trade-v1')))).toEqual([
      '536a5c9222f9c7751a1ee6db6d51ab9a55b9c4574b5e7836e632394cf2eec240',
      'cc3d54440f5509fd40b54ade23061e22a2d7f6527be4d2ea496f073552d058cc',
      'a581f13d301c068160eae29a72a167a1cfa3a501ee867c65dd7d7f3a21711e12',
      '1af7fe621d8e9ca7060cd392f4f3f3be758d3d936d4476727d6c8d257c74da99',
      '563b3cfaf210b328395323bea1bb7a3a4672974a53abc8843696c3c435a9136b',
    ]);
  });
});

// Use the booker's legal picks at the starting limit. Keep the same contracts through the changes.
function atShare(share: GateShare = 40, seed = 5): World {
  const pool = generateDraftPool(identity(seed), c);
  const career = { ...careerOpening([], null), gateShare: 'share-v1' } as const;
  const contracts = draftContracts(pool, c, economy, career.openingPay, share);
  return createDraftWorld(pool, officeDraft(pool, 'booker', contracts), c, { economy, career, share, promos: true });
}

describe('the nightly share', () => {
  const pay = (gate: number, share: GateShare, points: number[]) =>
    shareGate(cents(gate), share, points.map((p, i) => ({ id: String(i), points: p }))).map(x => x.amount);
  it('pays a point first, then gives the same remainder to everyone working', () => {
    const amounts = pay(250_000, 40, [0, 1, 2, 2, 3, 3, 3, 3, 4, 4]);
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(100_000);
    expect(amounts[0]).toBe(3_750);
    expect(amounts[1]).toBe(6_250);
    expect(pay(100_001, 35, [0, 0, 0])).toEqual([11_666, 11_666, 11_666]);
  });
  it('keeps an entirely promised share inside the cap, including cent roundoff', () => {
    expect(pay(250_000, 40, [12, 8, 15, 5])).toEqual([30_000, 20_000, 37_500, 12_500]);
    for (let gate = 100_000; gate < 100_100; gate++) {
      const points = [10.11, 10.14, 10.15, 9.60];
      const amounts = pay(gate, 40, points);
      expect(amounts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(Math.floor(gate * 40 / 100));
      amounts.forEach((amount, i) => expect(amount).toBeGreaterThanOrEqual(Math.floor(gate * points[i]! / 100)));
    }
  });
  it('pays both a speaker alone and a speaker in a match just once', () => {
    const world = atShare();
    let speaker = '', wrestler = '';
    const step = tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: FIXED_OWNER,
      rollInjuries: () => [],
      bookCards(input) {
        const cards = DEFAULT_HOOKS.bookCards(input), on = cards.loop.matches.flatMap(m => m.wrestlers);
        wrestler = on[0]!;
        speaker = world.promotion!.roster.find(id => !on.includes(id))!;
        const segments = [speaker, wrestler].map((wrestlerId, i) => ({ id: 'p' + i, wrestlerId, focus: 'self' as const, tone: 'over' as const }));
        const matches = cards.loop.matches.map(m => ({ ...m, minutes: Math.min(m.minutes, 10) }));
        return { ...cards, loop: { ...cards.loop, matches, segments } };
      } } });
    for (const night of step.summary.nights) {
      const paid = step.ledger.filter(e => e.day === night.day && e.account === 'payoff');
      for (const id of [speaker, wrestler]) expect(paid.filter(e => e.party === id)).toHaveLength(1);
      expect(night.gate * 0.4 - night.payoffPool).toBeLessThan(paid.length);
    }
  });
  it('settles twelve weeks to the cent per worker and forecasts with the new share', () => {
    let world = atShare(50), view!: OwnerView;
    const hooks: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions(input) { view = input.view; return FIXED_OWNER(input); } };
    for (let week = 0; week < 12; week++) {
      const step = tick(world, { constants: c, hooks });
      expect(view).toMatchObject({ gateShare: 50, payoffPct: 0.5, pointLimit: 50 });
      for (const night of step.summary.nights) {
        const pay = step.ledger.filter(e => e.account === 'payoff' && e.day === night.day);
        expect(pay.reduce((s, e) => s - e.amount, 0)).toBe(night.payoffPool);
        expect(night.gate / 2 - night.payoffPool).toBeGreaterThanOrEqual(0);
        expect(night.gate / 2 - night.payoffPool).toBeLessThan(pay.length);
      }
      world = step.world;
    }
    const predicted = priceForecast(view, view.ticketPrice, c)!;
    const more = priceForecast({ ...view, gateShare: 60, payoffPct: 0.6 }, view.ticketPrice, c)!;
    expect(more.gate).toEqual(predicted.gate);
    expect(more.take.mid).toBeLessThan(predicted.take.mid);
  });
});

function quarter(share: GateShare = 40, week = 14): World {
  const start = atShare(share), wrestlers = { ...start.wrestlers };
  for (const id of start.promotion!.roster) {
    const w = wrestlers[id]!;
    wrestlers[id] = { ...w, deal: { ...w.deal!, endsWeek: 90 } };
  }
  return { ...start, week: week - 1, wrestlers };
}

const fixed: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: FIXED_OWNER, rollInjuries: () => [] };
const changeShare = (w: World, s?: GateShare) => tick(w, { constants: c, hooks: { ...fixed, gateShare: () => s } });
const bill = (w: World) => w.promotion!.roster.reduce((n, id) => n + w.wrestlers[id]!.deal!.guarantee, 0);

describe('changing the share', () => {
  it('only opens after the first quarter and keeps the promises already signed', () => {
    expect([14, 27, 40, 53, 66].every(canChangeShare)).toBe(true);
    expect([1, 2, 13, 15, 52].some(canChangeShare)).toBe(false);
    expect(shareProblem(14, 35, 38.2)).toContain('38.2');
    expect(shareProblem(14, 42, 38.2)).toBeTruthy();
    expect(shareProblem(15, 40, 38.2)).toBeTruthy();
    expect(shareProblem(14, 40, 40)).toBeNull();
    expect(() => changeShare(quarter(40, 15), 50)).toThrow(expect.objectContaining({ decision: 'share', key: 'share:15' }));
  });
  it('changes every guarantee once before booking without moving dates or points', () => {
    const w = quarter(), r = changeShare(w, 50);
    expect(r.world.promotion!.gateShare).toBe(50);
    for (const id of w.promotion!.roster) {
      const d = w.wrestlers[id]!.deal!;
      expect(r.world.wrestlers[id]!.deal).toEqual({ ...d, guarantee: guaranteeAt(d.at40!.guarantee, 50) });
    }
    const changes = r.events.filter(e => e.type === 'gate_share');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ week: 14, day: null, phase: 'start_of_week', participants: [w.promotion!.staff.owner.id],
      payload: { from: 40, to: 50, guaranteesFrom: bill(w), guaranteesTo: bill(r.world) } });
    expect(r.facts.some(f => f.eventRef === changes[0]!.id)).toBe(false);
    expect(r).not.toHaveProperty('shareChange');
    expect(r.summary.nights[0]!.payoffPool).toBeGreaterThan(r.summary.nights[0]!.gate / 2 - 20);
  });
  it('leaves a quarter alone without an answer or a change', () => {
    const w = quarter();
    const r = tick(w, { constants: c, hooks: fixed });
    expect(r.events.some(e => e.type === 'gate_share')).toBe(false);
    expect(changeShare(w)).toEqual(r);
    expect(changeShare(w, 40)).toEqual(r);
  });
  it('reprices the ask, the available points and an agreed counter before the renewal', () => {
    const start = quarter(), roster = start.promotion!.roster;
    const id = roster.find(k => counterDraw(5, start.wrestlers[k]!.deal!.key) < 0.4 && start.wrestlers[k]!.deal!.guarantee > 12_000)!;
    const x = start.wrestlers[id]!;
    const w = { ...start, wrestlers: { ...start.wrestlers, [id]: { ...x, deal: { ...x.deal!, endsWeek: 14 } } } };
    const ask = worthOf(5, x, w.characters[id]!, marketOf(w, PAYROLL[2]), PAYROLL[2]);
    const offer = cents(guaranteeAt(ask.guarantee, 60) - 100);
    const r = tick(w, { constants: c, hooks: { ...fixed, gateShare: () => 60, renewalDecision({ view, situation }) {
      expect(situation.ask.guarantee).toBe(offer + 100);
      expect(renewalRoom(view, id)).toBe(sumPoints([60, -committedPoints(view.roster.filter(r => r.id !== id))]));
      expect(view.pool[0]!.ask?.guarantee).toBe(worthOf(5, w.wrestlers[view.pool[0]!.id]!, w.characters[view.pool[0]!.id]!, marketOf(w, PAYROLL[2]), PAYROLL[2], 60).guarantee);
      return { kind: 'counter', points: situation.ask.points, guarantee: offer };
    } } });
    const change = r.events.findIndex(e => e.type === 'gate_share');
    expect(change).toBeGreaterThanOrEqual(0);
    expect(r.events.findIndex(e => e.type === 'deal' && e.payload.kind === 'renewed')).toBeGreaterThan(change);
    const deal = r.world.wrestlers[id]!.deal!;
    expect(deal.guarantee).toBe(offer);
    expect(dealAt(dealAt(deal, 30), 60).guarantee).toBe(offer);
  });
  it('does not move anyone across the underpay line at the turn of a quarter', () => {
    let world = quarter(30);
    for (let week = 14; week <= 53; week++) {
      const next = tick(world, { constants: c, hooks: fixed }).world;
      if (!canChangeShare(week)) { world = next; continue; }
      const after = changeShare(world, world.promotion!.gateShare === 30 ? 60 : 30).world;
      for (const id of after.promotion!.roster) expect(after.wrestlers[id]!.weeksShort).toBe(next.wrestlers[id]!.weeksShort);
      world = after;
    }
  });
});

function officeFor(seed: number, share?: GateShare): World {
  const pool = generateDraftPool(identity(seed), c);
  const career = careerOpening([], 'trade-v1', 'living-v1');
  const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy, career.openingPay, share));
  return withTvMarket(createDraftWorld(pool, picks, c, {
    career: share === undefined ? career : { ...career, gateShare: 'share-v1' }, economy, share,
    style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, presence: true,
    townMemory: true, styleFit: true, settledMemory: true, halls: true, admission: true, finishes: true,
    feuds: true, promos: true, promoEnds: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
  }));
}

describe('a deal without points', () => {
  const ask = { guarantee: cents(9_000), points: 0 }, offer = { guarantee: cents(8_000), points: 0 };
  it('judges the gap only in dollars and refuses a change between points and no points', () => {
    expect(counterGap(ask, offer, PAYROLL[2])).toBe(Math.log(90 / 80));
    expect(counterProblem(ask, offer)).toBeNull();
    expect(counterProblem(ask, { ...offer, points: 0.5 })).toBe('the ask has no points');
    expect(counterProblem({ ...ask, points: 0.5 }, offer)).toBeTruthy();
  });
  const history = [1, 2, 3, 4].map(i => syntheticWeek(i, cents(500), { pay: { other: 1_400_000 } }));
  it('every office can sign without room and can counter a guarantee without dividing by points', () => {
    const w = quarter(), id = w.promotion!.roster[0]!;
    let view!: OwnerView;
    tick(w, { constants: c, hooks: { ...fixed, ownerDecisions(input) { view = input.view; return FIXED_OWNER(input); } } });
    const deal = { ...w.wrestlers[id]!.deal!, ...ask };
    const roster = view.roster.map(r => r.id === id ? { ...r, deal: { ...r.deal!, ...ask } } : r);
    const situation: RenewalSituation = { deal, wrestlerId: id, ask, holdsTitle: false, committed: 0, mood: 'steady' };
    for (const archetype of ['old_schooler', 'money_man', 'showman', 'expansionist'] as const) {
      for (const room of [0, 2]) {
        const office = { ...view, roster, history, archetype, pointLimit: sumPoints([room, committedPoints(roster)]) };
        expect(renewalPolicy(office, situation, c)).toEqual({ kind: 'accept' });
        const high = renewalPolicy(office, { ...situation, ask: { ...ask, guarantee: cents(900_000) } }, c);
        if (high.kind === 'counter') {
          expect(high.points).toBe(0);
          expect(Number.isFinite(high.guarantee)).toBe(true);
        }
        if (archetype === 'showman') expect(high.kind).toBe('counter');
      }
    }
  });
  it('raises a worker on a small guarantee even when the old payroll filled the limit', () => {
    const w = quarter(), id = w.promotion!.roster[0]!, x = w.wrestlers[id]!;
    const deal = { ...x.deal!, points: 0, guarantee: cents(1_500), at40: { guarantee: cents(1_500) } };
    const start = { ...w, history, wrestlers: { ...w.wrestlers, [id]: { ...x, starPower: 0, deal, weeksShort: 12 } } };
    const r = tick(start, { constants: c, hooks: { ...fixed, ownerDecisions(input) {
      const raises = raisePolicy(input.view, PAYROLL[2]);
      expect(raises).toContain(id);
      return { ...FIXED_OWNER(input), raises };
    } } });
    const next = r.world.wrestlers[id]!.deal!;
    expect(next.points).toBe(0);
    expect(next.guarantee).toBeGreaterThan(deal.guarantee);
    expect(next.at40!.guarantee).toBe(next.guarantee);
  });
  it('keeps the first year of unflagged renewal answers on ten living markets', () => {
    const years = [];
    for (let seed = 1; seed <= 10; seed++) {
      let world = officeFor(seed);
      const answers: RenewalAnswer[] = [];
      const hooks: SimHooks = { ...DEFAULT_HOOKS, renewalDecision(input) {
        const answer = DEFAULT_HOOKS.renewalDecision!(input);
        answers.push(answer);
        return answer;
      } };
      for (let i = 0; i < 52 && world.status === 'running'; i++) world = tick(world, { constants: c, hooks }).world;
      years.push(answers);
    }
    expect(digest(years)).toBe('03d91db6d3c9c2ab4e36efac45f7996477c23aa6b1dda20d8f43fce28a2407a8');
  }, 60_000);
});

it('keeps the $15 floor for counters at a share without changing earlier counters', () => {
  const base = { guarantee: cents(4_000), points: 1 }, offer = { guarantee: cents(1_400), points: 1 };
  const ask = { ...base, at40: { guarantee: cents(4_000) } };
  expect(counterProblem(ask, offer)).toContain('$15');
  expect(counterProblem(base, offer)).toBeNull();
});

describe('drafting under the share', () => {
  const career = { ...careerOpening([], 'trade-v1', 'living-v1'), gateShare: 'share-v1' } as const;
  it('fits the booker’s roster under all seven limits across forty seeds', () => {
    const totals: number[] = [];
    for (let seed = 1; seed <= 40; seed++) {
      const pool = generateDraftPool(identity(seed), c);
      for (const share of SHARES) {
        const contracts = draftContracts(pool, c, economy, career.openingPay, share)!;
        const roster = officeDraft(pool, 'booker', contracts);
        expect(contracts.limit).toBe(share);
        expect(roster.length).toBeGreaterThanOrEqual(10);
        expect(draftProblem(pool, roster, contracts)).toBeNull();
        const points = draftPoints(contracts, roster);
        expect(points).toBeLessThanOrEqual(share);
        if (share === 40 && roster.length === 14) totals.push(points);
      }
    }
    totals.sort((a, b) => a - b);
    expect(totals.length).toBe(40);
    const middle = (totals[19]! + totals[20]!) / 2;
    expect(middle).toBeGreaterThanOrEqual(20);
    expect(middle).toBeLessThanOrEqual(30);
  });
  it('makes every offer at 60 agree with the 40 offer after a change, including trades', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const pool = generateDraftPool(identity(seed), c);
      const base = draftTerms(pool, economy, c, career.openingPay, 40);
      const high = draftTerms(pool, economy, c, career.openingPay, 60);
      for (const { id } of pool.candidates) {
        const dates = { key: id + '/1', signedWeek: 0, endsWeek: 52 };
        expect({ ...dates, ...high[id] }).toEqual(dealAt({ ...dates, ...base[id]! }, 60));
        expect(high[id]!.points === 0 || high[id]!.points >= 0.5).toBe(true);
      }
    }
  });
  it('requires the rule and share together and spends no extra draws', () => {
    const pool = generateDraftPool(identity(1), c);
    const previous = careerOpening([], 'trade-v1', 'living-v1');
    const picks = officeDraft(pool, 'booker', draftContracts(pool, c, economy, previous.openingPay));
    const old = createDraftWorld(pool, picks, c, { career: previous, economy });
    expect(() => createDraftWorld(pool, picks, c, { career, economy })).toThrow(/share/i);
    expect(() => createDraftWorld(pool, picks, c, { share: 60, career: previous, economy })).toThrow(/share/i);
    expect(() => createDraftWorld(pool, picks, c, { share: 42 as GateShare, career, economy })).toThrow(/share/i);
    const next = createDraftWorld(pool, picks, c, { share: 60, career, economy });
    expect(next.promotion!.gateShare).toBe(60);
    expect(next.rng).toEqual(old.rng);
    for (const id of picks) expect(next.wrestlers[id]!.deal!.at40).toBeDefined();
    expect(officeFor(3, 40).promotion!.gateShare).toBe(40);
  });
});
