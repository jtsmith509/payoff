/**
 * Step 8 (brief §6): the M1a AI. The owner's budget rule (spec §7.1), the
 * greedy booker (§7.2), their views (brief §3.9: estimates and public records
 * only), and the books the owner reads.
 */
import { describe, expect, it } from 'vitest';
import { validateConstants, constantsHash } from '@payoff/constants';
import {
  DEFAULT_HOOKS,
  ENGINE_VERSION,
  RULESET_VERSION,
  STANDARD_SCENARIO,
  cents,
  estimateIndex,
  estimateKey,
  estimateSigma,
  generateWorld,
  greedyBooker,
  openStreams,
  ownerPolicy,
  syntheticBookerView,
  syntheticWeek,
  tick,
  type BookerView,
  type Card,
  type OwnerView,
  type SimHooks,
  type WeekCards,
  type World,
} from '../src';
import { C, fixtureWorld, hooks } from './fixtures/territory';

const asEntries = (m: ReadonlyMap<string, { e: number; nObs: number }>) => [...m].map(([key, r]) => ({ key, e: r.e, nObs: r.nObs }));
const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);

const run = (w: World, weeks: number, h: SimHooks = DEFAULT_HOOKS) => {
  const results = [];
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: C, hooks: h });
    results.push(r);
    w = r.world;
  }
  return { world: w, results };
};

describe('a year with the real AI (brief §6 step 8)', () => {
  for (const seed of [1, 2, 3]) {
    it(`seed ${seed}: every week books legal cards, 2–3 programs and segments, and the books balance`, () => {
      const booked: WeekCards[] = [];
      const spy: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { const wc = DEFAULT_HOOKS.bookCards(input); booked.push(wc); return wc; } };
      const { world, results } = run(gen(seed), 52, spy);
      expect(results).toHaveLength(52);
      expect(world.status).toBe('running');
      for (const wc of booked) {
        for (const card of [wc.loop, wc.big].filter((x): x is Card => x !== undefined)) {
          expect(card.matches.length).toBeGreaterThanOrEqual(C.MIN_CARD_MATCHES);
          expect(card.matches.length).toBeLessThanOrEqual(C.MAX_CARD_MATCHES);
          const ids = card.matches.flatMap((m) => m.wrestlers);
          expect(new Set(ids).size).toBe(ids.length);
          for (const m of card.matches) expect(m.wrestlers).toContain(m.plannedWinner);
        }
        // Programs are built on the loop with a promo each (their finishes follow the feud's story, D165), or blown off
        // clean at the big show.
        const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
        const programs = new Set([
          ...(wc.loop.segments ?? []).filter((x) => x.targetId).map((x) => key(x.wrestlerId, x.targetId!)),
          ...(wc.big?.matches ?? []).filter((m) => m.blowoff).map((m) => key(m.wrestlers[0], m.wrestlers[1])),
        ]).size;
        expect(programs).toBeGreaterThanOrEqual(C.PROGRAMS_MIN);
        expect(programs).toBeLessThanOrEqual(C.PROGRAMS_MAX);
      }
      expect(results.filter((r) => r.events.some((e) => e.type === 'blowoff')).length).toBeGreaterThanOrEqual(6);
      // History: the last eight weeks, matching the ledger.
      expect(world.history.map((h) => h.week)).toEqual([45, 46, 47, 48, 49, 50, 51, 52]);
      for (const [k, h] of world.history.entries()) {
        const r = results[44 + k]!;
        expect(h.shows.reduce((a, s) => a + s.gate, 0)).toBe(r.ledger.filter((e) => e.account === 'gate').reduce((a, e) => a + e.amount, 0));
        expect(h.net).toBe(r.summary.closingCash - r.summary.openingCash);
        expect(h.outflow).toBe(-r.ledger.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0));
      }
    });
  }

  it('the owner reprices monthly, a quarter at a time, never below the floor', () => {
    const { results } = run(gen(4), 52);
    const changes = results.flatMap((r) => r.events.filter((e) => e.type === 'price_change').map((e) => ({ week: r.summary.calendar, ...(e.payload as { from: number; to: number }) })));
    expect(changes.length).toBeGreaterThan(3);
    for (const ch of changes) {
      expect(ch.week.weekOfMonth).toBe(1);
      expect(Math.abs(ch.to - ch.from)).toBe(25);
      expect(ch.to).toBeGreaterThanOrEqual(50);
    }
  });

  it('is deterministic: the same seed gives the same cards and books', () => {
    const a = run(gen(5), 20), b = run(gen(5), 20);
    expect(JSON.stringify(a.world)).toBe(JSON.stringify(b.world));
  });
});

describe('AI views (brief §3.9): decisions depend on estimates, never on hidden truth', () => {
  /** A world one week in (so the booker's and owner's estimate records exist), plus the cards the next week books. */
  const setup = () => run(gen(6), 6).world;
  const cardsOf = (w: World) => {
    let cards: WeekCards | undefined, view: BookerView | undefined;
    tick(w, { constants: C, hooks: { ...DEFAULT_HOOKS, bookCards: (input) => { view = input.view; cards = DEFAULT_HOOKS.bookCards(input); return cards; } } });
    return { cards: cards!, view: view! };
  };

  it('changing a true grade while holding every AI estimate fixed leaves the cards unchanged', () => {
    const w = setup();
    const base = cardsOf(w);
    const p = w.promotion!;
    // Shift roster wrestlers' true Storytelling and Persona by −6, and compensate each estimator's persistent
    // error so his estimate is unchanged: e' = e + 6 / σ(skill, n_obs).
    const skills: Record<string, number> = { [p.staff.booker.id]: p.staff.booker.grades.talentEvaluation / 100, [p.staff.owner.id]: p.staff.owner.grades.talentEvaluation / 100, [p.staff.announcer.id]: p.staff.announcer.grades.framing / 100 };
    const wrestlers = { ...w.wrestlers };
    const estimates = new Map(estimateIndex(w.estimates));
    // Only wrestlers whose every estimate stays unclamped after the shift, so the compensation is exact.
    const unclamped = (id: string, grade: 'storytelling' | 'persona') => Object.entries(skills).every(([obs, skill]) => {
      const rec = estimates.get(estimateKey(obs, id, grade));
      const est = rec ? w.wrestlers[id]!.grades[grade].value + rec.e * estimateSigma(skill, rec.nObs) : 50;
      return est > 0.5 && est < 99.5 && w.wrestlers[id]!.grades[grade].value > 6;
    });
    const shiftedIds = p.roster.filter((id) => unclamped(id, 'storytelling') && unclamped(id, 'persona'));
    expect(shiftedIds.length).toBeGreaterThan(p.roster.length / 2);
    for (const id of shiftedIds) {
      const x = wrestlers[id]!;
      const g = { ...x.grades };
      for (const grade of ['storytelling', 'persona'] as const) {
        g[grade] = { ...g[grade], value: g[grade].value - 6 };
        for (const [obs, skill] of Object.entries(skills)) {
          const key = estimateKey(obs, id, grade);
          const rec = estimates.get(key);
          if (!rec) continue;
          estimates.set(key, { ...rec, e: rec.e + 6 / estimateSigma(skill, rec.nObs) });
        }
      }
      wrestlers[id] = { ...x, grades: g };
    }
    const shifted = cardsOf({ ...w, wrestlers, estimates: asEntries(estimates) });
    expect(shifted.view.roster.map((r) => r.est.storytelling)).toEqual(base.view.roster.map((r) => expect.closeTo(r.est.storytelling, 9)));
    expect(shifted.cards).toEqual(base.cards);
  });

  it('changing a true heat Base while holding the booker\'s estimate fixed leaves the cards unchanged', () => {
    const w = setup();
    const base = cardsOf(w);
    const booker = w.promotion!.staff.booker;
    const scale = 0.08 * (1.1 - booker.grades.matchMaking / 100);
    const estimates = new Map(estimateIndex(w.estimates));
    const rels = w.relationships.map((r) => {
      const key = estimateKey(booker.id, `${r.a}&${r.b}`, 'heatBase');
      const rec = estimates.get(key);
      if (!r.heat || !rec) return r;
      estimates.set(key, { ...rec, e: rec.e - 0.05 / scale });
      return { ...r, heat: { ...r.heat, base: r.heat.base + 0.05 } };
    });
    const shifted = cardsOf({ ...w, relationships: rels, estimates: asEntries(estimates) });
    expect(shifted.cards).toEqual(base.cards);
  });

  it('the test can see a leak: the same truth change without compensation changes what the booker sees', () => {
    const w = setup();
    const base = cardsOf(w);
    const wrestlers = Object.fromEntries(Object.entries(w.wrestlers).map(([id, x]) => [id, { ...x, grades: { ...x.grades, storytelling: { ...x.grades.storytelling, value: x.grades.storytelling.value - 6 } } }]));
    const shifted = cardsOf({ ...w, wrestlers });
    expect(shifted.view.roster.map((r) => r.est.storytelling)).not.toEqual(base.view.roster.map((r) => r.est.storytelling));
  });

  it('the booker view carries only estimates and public records', () => {
    const { view } = cardsOf(setup());
    // Career matches are a public record, like Star Power (D158 step 2): a count of matches worked.
    for (const r of view.roster) expect(Object.keys(r).sort()).toEqual(['alignment', 'careerMatches', 'doBusiness', 'est', 'id', 'name', 'starPower']);
    for (const p of view.pairs.values()) {
      expect(Object.keys(p).filter((k) => k !== 'recent').sort()).toEqual(['a', 'b', 'estBase', 'estHeat', 'exponent', 'program']);
      // Their meetings are public results (D165): week, winner, finish, length, and the kind of show.
      for (const m of p.recent ?? []) expect(Object.keys(m).sort()).toEqual(['big', 'blowoff', 'finish', 'minutes', 'week', 'winner']);
    }
  });
});

describe('the greedy booker (spec §7.2)', () => {
  const eight = [['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55], ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35]] as const;

  it('is a pure function of its view and stream', () => {
    const view = syntheticBookerView({ week: 2, roster: eight });
    const a = greedyBooker(view, C, openStreams(gen(1).rng).ai);
    const b = greedyBooker(view, C, openStreams(gen(1).rng).ai);
    expect(a).toEqual(b);
  });

  it('falls back to same-alignment matches when the opposite-alignment pairs run out', () => {
    const faces = eight.map(([, sp, db, g]) => ['face', sp, db, g] as const);
    const wc = greedyBooker(syntheticBookerView({ week: 2, roster: faces }), C, openStreams(gen(1).rng).ai);
    expect(wc.loop.matches).toHaveLength(4);
  });

  it('never keeps two running programs that share a wrestler', () => {
    const wc = greedyBooker(syntheticBookerView({ week: 2, roster: eight, programs: [[0, 1, 3, 1.4], [0, 3, 2, 1.3], [2, 5, 2, 1.2]] }), C, openStreams(gen(1).rng).ai);
    const ids = wc.loop.matches.flatMap((m) => m.wrestlers);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('hands the promo to the better talker, even a face, and to the heel when they talk alike (D164)', () => {
    const view = syntheticBookerView({ week: 2, roster: eight, programs: [[0, 1, 3, 1.4]] });
    const withTalk = (face: number, heel: number) => ({ ...view, roster: view.roster.map((r) => (r.id === 'W10' ? { ...r, est: { ...r.est, storytelling: face } } : r.id === 'W11' ? { ...r, est: { ...r.est, storytelling: heel } } : r)) });
    const promo = (face: number, heel: number) => greedyBooker(withTalk(face, heel), C, openStreams(gen(1).rng).ai).loop.segments?.find((s) => [s.wrestlerId, s.targetId].includes('W10'));
    expect(promo(90, 40)).toMatchObject({ wrestlerId: 'W10', targetId: 'W11' }); // the face talks far better
    expect(promo(55, 50)).toMatchObject({ wrestlerId: 'W11', targetId: 'W10' }); // close: the heel cuts it
    expect(promo(40, 90)).toMatchObject({ wrestlerId: 'W11', targetId: 'W10' });
  });

  it('with 12+ wrestlers books a full six-match card', () => {
    const twelve = [...eight, ['face', 1, 60, 30], ['heel', 1, 60, 30], ['face', 0, 60, 30], ['heel', 0, 60, 30]] as const;
    const wc = greedyBooker(syntheticBookerView({ week: 2, roster: twelve }), C, openStreams(gen(1).rng).ai);
    expect(wc.loop.matches).toHaveLength(C.MAX_CARD_MATCHES);
  });
});

describe('the owner (spec §7.1)', () => {
  const view = (o: Partial<OwnerView> = {}): OwnerView => ({
    calendar: { week: 6, year: 1, weekOfYear: 6, month: 2, monthName: 'Feb', weekOfMonth: 2, isBigShowWeek: false, isTentpole: false },
    cash: cents(500_000), ticketPrice: cents(150), archetype: 'old_schooler',
    owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.4,
    roster: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map((id, k) => ({ id, starPower: k * 10, status: 'active', est: { physicality: 50, storytelling: 50, persona: 50 } })),
    pool: [],
    history: [1, 2, 3, 4, 5].map((wk) => syntheticWeek(wk, cents(150), { outflow: 300_000, net: -50_000, pay: { A: 20_000, B: 20_000, C: 5_000, D: 20_000 } })),
    ...o,
  });

  it('releases the wrestler who draws least per dollar', () => {
    // C costs a quarter of A's pay but draws 11× as much by Star Power share. (A three-man view: the roster floor, O101, is lowered.)
    expect(ownerPolicy(view(), validateConstants({ ...C, ROSTER_FLOOR: 2, ROSTER_FLOOR_HARD: 2 })).release).toBe('A');
  });

  it('makes no roster move in the first month', () => {
    expect(ownerPolicy(view({ history: view().history.slice(0, 3) }), C).release).toBeNull();
  });

  it('a losing week with the fixture world: the real owner releases once he is below his buffer', () => {
    const w = fixtureWorld({ week: 0, promotion: { cash: cents(5_000_000) } }); // $50k, losing ~$5.9k a week (costs ×5, O87) against an 8-week Showman buffer
    const { results } = run(w, 8, hooks({ ownerDecisions: DEFAULT_HOOKS.ownerDecisions, attendance: () => 0 }));
    const releases = results.flatMap((r) => r.events.filter((e) => e.type === 'release').map(() => r.summary.calendar.week));
    expect(releases[0]).toBe(5);
    expect(new Set(releases).size).toBe(releases.length); // at most one a week
  });
});
