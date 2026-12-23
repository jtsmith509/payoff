/**
 * The sandbox draft (D135 S2): a deterministic pool frozen before any pick, picks that only partition it, Star Power
 * independent of the picks, a valid draft world whose booker's view is full at week 0, the undrafted leaving on
 * schedule, and the opening allowance charging early signings.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, ageAt, RULESET_VERSION, draftFingerprint, STANDARD_SCENARIO, bookerViewOf, cardRankScore, chargeFor, createDraftWorld, draftProblem,
  draftSpend, generateDraftPool, officeDraft, ownerPolicy, syntheticWeek, tick, tierOf, type DraftPool, type OwnerView, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const pool2 = generateDraftPool(id(2), c, { recipe: 2 });

describe('the draft pool', () => {
  it('is deterministic: the same seed makes the same people, the same Star Power and the same fingerprint', () => {
    const again = generateDraftPool(id(2), c, { recipe: 2 });
    expect(again.fingerprint).toBe(pool2.fingerprint);
    expect(again.wrestlers).toEqual(pool2.wrestlers);
    expect(again.candidates).toEqual(pool2.candidates);
    expect(generateDraftPool(id(3), c, { recipe: 2 }).fingerprint).not.toBe(pool2.fingerprint);
  });
  it('has POOL_SIZE candidates, tiered by card rank: STARS stars, REGULARS regulars, the rest prospects, each with its charge', () => {
    expect(pool2.candidates).toHaveLength(DRAFT.POOL_SIZE);
    const tiers = pool2.candidates.map((x) => x.tier);
    expect(tiers.filter((t) => t === 'star')).toHaveLength(DRAFT.STARS);
    expect(tiers.filter((t) => t === 'regular')).toHaveLength(DRAFT.REGULARS);
    expect(tiers.join()).toBe([...tiers].sort((a, b) => ['star', 'regular', 'prospect'].indexOf(a) - ['star', 'regular', 'prospect'].indexOf(b)).join());
    for (const x of pool2.candidates) {
      expect(x.score).toBe(cardRankScore(pool2.wrestlers[x.id]!));
      expect(x.charge).toBe(DRAFT.CHARGES[x.tier]);
      expect(tierOf(x.score, pool2.allowance.cuts)).toBe(x.tier);
    }
    // Star Power rises with card rank across the whole pool
    const sp = pool2.candidates.map((x) => pool2.wrestlers[x.id]!.starPower);
    expect(sp[0]).toBeGreaterThan(sp.at(-1)!);
  });
  it('fingerprints the whole starting recipe (Codex R9), and still knows version 1\'s candidates-only print', () => {
    expect(pool2.version).toBe(2);
    expect(draftFingerprint(pool2, 2)).toBe(pool2.fingerprint);
    const v1 = draftFingerprint(pool2, 1)!;
    expect(v1).not.toBe(pool2.fingerprint);
    const staff = { ...pool2, staff: { ...pool2.staff, owner: { ...pool2.staff.owner, yearsInBusiness: pool2.staff.owner.yearsInBusiness + 1 } } };
    expect(draftFingerprint(staff, 2)).not.toBe(pool2.fingerprint);
    expect(draftFingerprint(staff, 1)).toBe(v1);
    expect(draftFingerprint({ ...pool2, allowance: { ...pool2.allowance, left: 1 as never } }, 2)).not.toBe(pool2.fingerprint);
    expect(draftFingerprint(pool2, 5)).toBeNull();
  });
  it('refuses a fingerprint that doesn\'t match its people', () => {
    const tampered: DraftPool = { ...pool2, wrestlers: { ...pool2.wrestlers, [pool2.candidates[0]!.id]: { ...pool2.wrestlers[pool2.candidates[0]!.id]!, name: 'Someone Else' } } };
    expect(() => createDraftWorld(tampered, officeDraft(pool2, 'booker'), c)).toThrow(/fingerprint/);
  });
});

describe('a draft world', () => {
  const picks = officeDraft(pool2, 'booker');
  const world = createDraftWorld(pool2, picks, c);

  it('only partitions the pool: the picks are the roster, every other candidate is in the talent pool, nobody else', () => {
    expect(world.promotion!.roster).toEqual([...picks].sort());
    const pooled = world.talentPool.map((e) => e.id);
    expect([...world.promotion!.roster, ...pooled].sort()).toEqual(pool2.candidates.map((x) => x.id).sort());
    for (const id of picks) expect(world.wrestlers[id]!.status).toBe('active');
    for (const id of pooled) expect(world.wrestlers[id]!.status).toBe('prospect');
  });
  it('keeps Star Power, grades and names as the pool froze them, whatever the picks', () => {
    for (const s of ['booker', 'stars', 'depth', 'weak'] as const) {
      const w = createDraftWorld(pool2, officeDraft(pool2, s), c);
      for (const [k, x] of Object.entries(w.wrestlers)) {
        const p = pool2.wrestlers[k]!;
        expect([x.starPower, x.grades, x.name, x.ringName, x.alignment]).toEqual([p.starPower, p.grades, p.name, p.ringName, p.alignment]);
      }
    }
  });
  it('starts with the allowance the picks left, through EARLY_WEEKS', () => {
    expect(world.promotion!.allowance).toMatchObject({ left: draftSpend(pool2, picks).left, until: DRAFT.EARLY_WEEKS });
    expect(world.promotion!.cash).toBe(c.STARTING_CASH * 100);
  });
  it('gives the booker a full view before the first week: every wrestler, and every pair', () => {
    const v = bookerViewOf(world, c)!;
    expect(v.roster).toHaveLength(picks.length);
    expect(v.pairs.size).toBe((picks.length * (picks.length - 1)) / 2);
    expect([...v.pairs.values()].every((p) => p.program === null)).toBe(true);
  });
  it('lets the undrafted go one by one, best first, from LEAVE_FROM to LEAVE_TO', () => {
    const order = pool2.candidates.filter((x) => !picks.includes(x.id)).map((x) => x.id);
    const leaves = (id: string) => world.talentPool.find((e) => e.id === id)!.arrivedWeek + c.UNSIGNED_WEEKS;
    expect(leaves(order[0]!)).toBe(DRAFT.LEAVE_FROM);
    expect(leaves(order.at(-1)!)).toBe(DRAFT.LEAVE_TO);
    for (let k = 1; k < order.length; k++) expect(leaves(order[k]!)).toBeGreaterThanOrEqual(leaves(order[k - 1]!));
    // and the week rules agree: nobody leaves before LEAVE_FROM, all are gone after LEAVE_TO unless signed
    let w: World = world;
    const left: Record<string, number> = {};
    while (w.week < DRAFT.LEAVE_TO + 1) {
      const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
      for (const e of r.events) if (e.type === 'unsigned_expiry' && order.includes(e.participants[0]!)) left[e.participants[0]!] = r.summary.calendar.week;
      w = r.world;
    }
    for (const [id, wk] of Object.entries(left)) expect(wk).toBe(leaves(id));
    expect(order.every((id) => left[id] !== undefined || w.promotion!.roster.includes(id))).toBe(true);
  });
  it('turns away a draft that isn\'t legal', () => {
    const ids = pool2.candidates.map((x) => x.id);
    expect(draftProblem(pool2, ['nobody', ...picks.slice(1)])).toMatch(/isn't in the draft pool/);
    expect(draftProblem(pool2, [picks[0]!, ...picks.slice(0, 11)])).toMatch(/twice/);
    expect(draftProblem(pool2, ids.slice(-9))).toMatch(/at least 10/);
    expect(draftProblem(pool2, ids.slice(-19))).toMatch(/at most 18/);
    expect(draftProblem(pool2, ids.slice(0, 10))).toMatch(/over the \$35,000 allowance/);
    expect(() => createDraftWorld(pool2, ids.slice(0, 10), c)).toThrow(/allowance/);
  });
  it('drafts legally by every office strategy, with the sizes each promises', () => {
    for (const seed of [1, 2, 7, 11]) {
      const p = seed === 2 ? pool2 : generateDraftPool(id(seed), c, { typicalWeeklyGain: 3 });
      const sizes = (['booker', 'stars', 'depth', 'weak'] as const).map((s) => { const x = officeDraft(p, s); expect(draftProblem(p, x)).toBeNull(); return x.length; });
      expect(sizes[0]).toBe(DRAFT.RECOMMENDED);
      expect(sizes[1]).toBe(12);
      expect(sizes[2]).toBe(16);
      expect(sizes[3]).toBe(DRAFT.MIN);
    }
  });
});

describe('the opening allowance (D135)', () => {
  const picks = officeDraft(pool2, 'weak');
  const world = createDraftWorld(pool2, picks, c);

  it('charges a signing in its weeks, refuses one it can\'t pay for, and is gone after them', () => {
    const prospect = world.talentPool.map((e) => e.id).find((x) => pool2.candidates.find((y) => y.id === x)!.tier === 'star')!;
    const hire = (w: World, who: string, left?: number) => {
      const poor = left === undefined ? w : { ...w, promotion: { ...w.promotion!, allowance: { ...w.promotion!.allowance!, left } } } as World;
      return tick(poor, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: ({ view }) => ({ ticketPrice: view.ticketPrice, release: null, hire: who }) } });
    };
    const r = hire(world, prospect);
    expect(r.world.promotion!.allowance!.left).toBe(world.promotion!.allowance!.left - DRAFT.CHARGES.star);
    expect(r.events.find((e) => e.type === 'hire')!.payload).toMatchObject({ charge: DRAFT.CHARGES.star });
    expect(() => hire(world, prospect, DRAFT.CHARGES.star - 1)).toThrow(/charges .* against an allowance/);
    let w: World = world;
    while (w.week < DRAFT.EARLY_WEEKS) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    expect(w.promotion!.allowance).toBeUndefined();
  });
  it('shows the office what\'s left and what each prospect would charge, and he only looks at those he can pay for', () => {
    let seen: OwnerView | null = null;
    tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => { seen = a.view; return DEFAULT_HOOKS.ownerDecisions(a); } } });
    const v = seen! as OwnerView;
    expect(v.allowance!.left).toBe(world.promotion!.allowance!.left);
    for (const p of v.pool) expect(v.allowance!.charges[p.id]).toBe(chargeFor(world.wrestlers[p.id]!, world.promotion!.allowance!));
    // with four weeks of books and a short roster he'd hire the best prospect, but only one he can pay for
    const history = Array.from({ length: 4 }, (_, k) => syntheticWeek(k + 1, v.ticketPrice, { outflow: 100_000, net: 50_000 }));
    const rich = ownerPolicy({ ...v, history } as unknown as OwnerView, c);
    expect(v.allowance!.charges[rich.hire!]).toBe(DRAFT.CHARGES.star);
    const poor = ownerPolicy({ ...v, history, allowance: { left: DRAFT.CHARGES.regular, charges: v.allowance!.charges } } as unknown as OwnerView, c);
    expect(poor.hire).not.toBeNull();
    expect(v.allowance!.charges[poor.hire!]).toBeLessThanOrEqual(DRAFT.CHARGES.regular);
    // nothing he can pay for: no hire
    expect(ownerPolicy({ ...v, history, allowance: { left: 0, charges: v.allowance!.charges } } as unknown as OwnerView, c).hire).toBeNull();
  });
  it('is absent outside the sandbox: a stock world has none, and its office sees none', () => {
    let seen: OwnerView | null = null;
    const stock = createDraftWorld(pool2, officeDraft(pool2, 'booker'), c);
    const { allowance: _a, ...promo } = stock.promotion!;
    tick({ ...stock, promotion: promo } as World, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => { seen = a.view; return DEFAULT_HOOKS.ownerDecisions(a); } } });
    expect((seen! as OwnerView).allowance).toBeUndefined();
  });
});

describe('a departure the office didn\'t choose gives the charge back (Parking lot 70)', () => {
  const picks = officeDraft(pool2, 'weak');
  const world = createDraftWorld(pool2, picks, c);
  const al = world.promotion!.allowance!;
  const man = world.promotion!.roster[0]!;
  const charge = chargeFor(world.wrestlers[man]!, al);
  const withMan = (w: World, patch: Record<string, unknown>) => ({ ...w, wrestlers: { ...w.wrestlers, [man]: { ...w.wrestlers[man]!, ...patch } } }) as World;
  const run = (w: World, decide?: (v: OwnerView) => { release?: string | null; hire?: string | null }) => {
    let seen: OwnerView | null = null;
    const r = tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: (a) => { seen = a.view; const d = DEFAULT_HOOKS.ownerDecisions(a); return decide ? { ...d, release: null, hire: null, ...decide(a.view) } : { ...d, release: null, hire: null }; } } });
    return { r, view: seen! as OwnerView };
  };

  it('records what each drafted man was charged, and what a signing charges', () => {
    expect(Object.keys(al.charged!).sort()).toEqual([...picks].sort());
    for (const id of picks) expect(al.charged![id]).toBe(chargeFor(world.wrestlers[id]!, al));
    const prospect = world.talentPool.map((e) => e.id).find((x) => chargeFor(world.wrestlers[x]!, al) <= al.left)!;
    const { r } = run(world, () => ({ hire: prospect }));
    expect(r.world.promotion!.allowance!.charged![prospect]).toBe(chargeFor(world.wrestlers[prospect]!, al));
  });
  it('a retirement returns his charge that week: the office sees it, and the event says so', () => {
    const { r, view } = run(withMan(world, { pendingRetirement: true }));
    expect(view.allowance!.left).toBe(al.left + charge);
    expect(r.world.promotion!.allowance!.left).toBe(al.left + charge);
    expect(r.world.promotion!.allowance!.charged![man]).toBeUndefined();
    const e = r.events.find((x) => x.type === 'allowance_refund')!;
    expect(e.payload).toEqual({ wrestlerId: man, charge, left: al.left + charge, until: al.until, why: 'retired', age: Math.floor(ageAt(world.characters[man]!, e.week)) });
    expect(r.events.findIndex((x) => x.type === 'retirement')).toBeLessThan(r.events.indexOf(e));
  });
  it('a jump returns it as a jump, and a plain departure as a departure', () => {
    const jumped = run(withMan(world, { pendingDeparture: true, leaving: 'jumped' })).r.events.find((x) => x.type === 'allowance_refund');
    expect(jumped!.payload).toMatchObject({ why: 'jumped', charge });
    const left = run(withMan(world, { pendingDeparture: true })).r.events.find((x) => x.type === 'allowance_refund');
    expect(left!.payload).toMatchObject({ why: 'departed', charge });
  });
  it('the office\'s own choices return nothing: let go (even if he retires that week), his tour over, a release', () => {
    for (const patch of [{ pendingDeparture: true, leaving: 'not_renewed' }, { pendingRetirement: true, pendingDeparture: true, leaving: 'not_renewed' }, { pendingDeparture: true, leaving: 'tour_ended' }]) {
      const { r } = run(withMan(world, patch));
      expect(r.events.some((x) => x.type === 'allowance_refund')).toBe(false);
      expect(r.world.promotion!.allowance!.left).toBe(al.left);
    }
    const released = run(world, () => ({ release: man })).r;
    expect(released.world.promotion!.allowance!.left).toBe(al.left);
    expect(run(released.world).r.events.some((x) => x.type === 'allowance_refund')).toBe(false);
  });
  it('after the allowance closes, a departure returns nothing', () => {
    let w: World = world;
    while (w.week < DRAFT.EARLY_WEEKS) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const still = w.promotion!.roster[0]!;
    const r = tick({ ...w, wrestlers: { ...w.wrestlers, [still]: { ...w.wrestlers[still]!, pendingRetirement: true } } } as World, { constants: c, hooks: DEFAULT_HOOKS });
    expect(r.events.some((x) => x.type === 'retirement')).toBe(true);
    expect(r.events.some((x) => x.type === 'allowance_refund')).toBe(false);
  });
  it('an allowance saved without the record (before 0.61.0) returns nothing and doesn\'t throw', () => {
    const { charged: _c, ...old } = al;
    const w = { ...withMan(world, { pendingRetirement: true }), promotion: { ...world.promotion!, allowance: old } } as World;
    const { r } = run(w);
    expect(r.events.some((x) => x.type === 'allowance_refund')).toBe(false);
    expect(r.world.promotion!.allowance!.left).toBe(al.left);
  });
});

describe('the portable draft print (I430)', () => {
  const pool = generateDraftPool(id(2), c);
  const who = pool.candidates[0]!.id;
  const w = pool.wrestlers[who]!;
  const change = (by: number) => ({ ...pool, wrestlers: { ...pool.wrestlers, [who]: {
    ...w, grades: { ...w.grades, physicality: { ...w.grades.physicality, value: w.grades.physicality.value + by } },
  } } });
  it('rounds grades before hashing and still checks a point, the names and the order', () => {
    expect(draftFingerprint(change(1e-12), 4)).toBe(pool.fingerprint);
    expect(pool.fingerprint).toMatch(/^5-[0-9a-f]{16}$/);
    for (const changed of [change(1), { ...pool, candidates: [...pool.candidates].reverse() },
      { ...pool, wrestlers: { ...pool.wrestlers, [who]: { ...w, ringName: 'Another Name' } } }]) {
      expect(() => createDraftWorld(changed, officeDraft(pool, 'booker'), c)).toThrow(/fingerprint/);
    }
  });
});
