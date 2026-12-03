/**
 * Build 2, cycle 2, step 1 (D144): legal mixed bills. One eligibility rule (same division), the legal pair count
 * (Σ ⌊n ÷ 2⌋ by division) used for card capacity and shortages, the booker and the builder pairing within a division,
 * the tick refusing a cross-division card, the men's title closed to women, and the AI owner's division cover.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DIVISION_DEPTH, ENGINE_VERSION, RULESET_VERSION, RngStream, STANDARD_SCENARIO, seedStream, buildProblem, calendarWeek, cardSizes, completeCard,
  createDraftWorld, divisionOf, divisionProblems, generateDraftPool, greedyBooker, legalPairCount, newTitle, officeDraft, ownerPolicy, sameDivision,
  syntheticBookerView, syntheticWeek, tick, titleEligible,
  type AssistCard, type BookerView, type Cents, type Division, type OwnerRosterEntry, type OwnerView, type SimHooks, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

/** A booker view of `men` men then `women` women, alternating face and heel within each division, best first. */
function mixedView(men: number, women: number, week = 2): BookerView {
  const side = (k: number): 'face' | 'heel' => (k % 2 === 0 ? 'face' : 'heel');
  const roster = [
    ...Array.from({ length: men }, (_, k) => [side(k), 40 - k, 60, 70 - 2 * k] as const),
    ...Array.from({ length: women }, (_, k) => [side(k), 40 - k, 60, 70 - 2 * k] as const),
  ];
  const v = syntheticBookerView({ week, roster });
  return { ...v, roster: v.roster.map((r, k) => ({ ...r, division: (k < men ? 'men' : 'women') as Division })) };
}
const divisionIn = (v: BookerView) => { const m = new Map(v.roster.map((r) => [r.id, r.division] as const)); return (x: string) => m.get(x); };
const rng = (seed: number) => new RngStream(seedStream(seed, 'ai'));
const allCards = (wc: WeekCards) => [wc.loop, ...(wc.big ? [wc.big] : [])];

describe('the eligibility rule and legal capacity (D144)', () => {
  it('pairs within a division; no division is the men\'s', () => {
    expect(sameDivision(undefined, 'men')).toBe(true);
    expect(sameDivision('women', 'women')).toBe(true);
    expect(sameDivision('women', undefined)).toBe(false);
  });
  it('counts legal pairs as Σ ⌊n ÷ 2⌋ by division: 5+3 make 3, 6+2 make 4, 1+1 make none', () => {
    const roster = (m: number, w: number): Array<Division | undefined> => [...new Array<Division | undefined>(m).fill(undefined), ...new Array<Division>(w).fill('women')];
    expect(legalPairCount(roster(5, 3))).toBe(3);
    expect(legalPairCount(roster(6, 2))).toBe(4);
    expect(legalPairCount(roster(1, 1))).toBe(0);
    expect(legalPairCount(roster(9, 0))).toBe(4);
    expect(DIVISION_DEPTH).toBe(4);
  });
  it('finds cross-division bouts and targeted promos, and leaves ordinary promos alone', () => {
    const d = (x: string) => (x.startsWith('G') ? 'women' : undefined) as Division | undefined;
    const card = {
      matches: [
        { id: 'C-M1', wrestlers: ['A', 'B'] as const, plannedWinner: 'A', finish: 'clean' as const, minutes: 10 },
        { id: 'C-M2', wrestlers: ['C', 'G1'] as const, plannedWinner: 'C', finish: 'clean' as const, minutes: 10 },
      ],
      segments: [{ id: 'C-S1', wrestlerId: 'A', targetId: 'G2' }, { id: 'C-S2', wrestlerId: 'G1', targetId: 'G2' }, { id: 'C-S3', wrestlerId: 'B' }],
    };
    const p = divisionProblems(card, d);
    expect(p).toHaveLength(2);
    expect(p[0]).toMatch(/C-M2: C and G1 are in different divisions/);
    expect(p[1]).toMatch(/promo C-S1/);
  });
  it('closes the men\'s title to women; an open title takes anyone', () => {
    expect(titleEligible(newTitle(), { id: 'X', division: 'women' })).toBe(false);
    expect(titleEligible(newTitle(), { id: 'X', division: 'men' })).toBe(true);
    expect(titleEligible(newTitle(), { id: 'X' })).toBe(true);
    expect(titleEligible({ division: 'open' }, { id: 'X', division: 'women' })).toBe(true);
  });
});

describe('the booker and the card builder pair within a division', () => {
  it('never books a cross-division bout or targeted promo, on loop and big weeks', () => {
    for (const [men, women] of [[10, 4], [5, 3], [6, 2], [7, 5], [8, 1]] as const) {
      for (const week of [2, 4, 51]) {
        const v = mixedView(men, women, week);
        const wc = greedyBooker(v, c, rng(week * 100 + men));
        for (const card of allCards(wc)) {
          expect(divisionProblems(card, divisionIn(v)), `${men}+${women} week ${week}`).toEqual([]);
          expect(card.matches.length).toBeLessThanOrEqual(Math.min(c.MAX_CARD_MATCHES, legalPairCount(v.roster.map((r) => r.division))));
        }
      }
    }
  });
  it('fills a division with an odd alignment count by its same-alignment fallback', () => {
    // Three women, all faces: no opposite-alignment pair, so they wrestle each other.
    const v0 = mixedView(8, 3);
    const v: BookerView = { ...v0, roster: v0.roster.map((r) => (r.division === 'women' ? { ...r, alignment: 'face' } : r)) };
    const wc = greedyBooker(v, c, rng(7));
    const d = divisionIn(v);
    const womens = wc.loop.matches.filter((m) => d(m.wrestlers[0]) === 'women');
    expect(womens).toHaveLength(1);
    expect(divisionProblems(wc.loop, d)).toEqual([]);
  });
  it('books what it can when a division has nobody to pair with', () => {
    // Two men and a woman: one legal pair, so one bout (a roster shortage).
    const v = mixedView(2, 1);
    const wc = greedyBooker(v, c, rng(3));
    expect(wc.loop.matches).toHaveLength(1);
    expect(divisionProblems(wc.loop, divisionIn(v))).toEqual([]);
    // A man and a woman: no legal pair at all.
    expect(greedyBooker(mixedView(1, 1), c, rng(3)).loop.matches).toHaveLength(0);
  });
  it('draws the same values whatever the divisions: the booker\'s stream is untouched', () => {
    // A single division books from the same draws as before; the mixed view only skips pairs it can't book.
    const plain = syntheticBookerView({ week: 2, roster: mixedView(8, 0).roster.map((r) => [r.alignment, r.starPower, r.doBusiness, r.est.physicality] as const) });
    const rngA = rng(11), rngB = rng(11);
    expect(greedyBooker(plain, c, rngA)).toEqual(greedyBooker(mixedView(8, 0), c, rngB));
    expect(rngA.nextUint32()).toBe(rngB.nextUint32());
  });
  it('sizes the builder\'s card by legal pairs: 5+3 → 1–3, 6+2 → 4, 10+4 → 4–6', () => {
    const card = (m: number, w: number): AssistCard => ({ view: mixedView(m, w), kind: 'loop' });
    expect(cardSizes(card(5, 3), c)).toEqual([1, 2, 3]);
    expect(cardSizes(card(6, 2), c)).toEqual([4]);
    expect(cardSizes(card(10, 4), c)).toEqual([4, 5, 6]);
  });
  it('completes a card within divisions and turns away a cross-division lock', () => {
    const card: AssistCard = { view: mixedView(6, 4), kind: 'loop' };
    const d = divisionIn(card.view);
    const woman = card.view.roster.find((r) => r.division === 'women')!.id;
    const done = completeCard(card, [null, null, { one: woman }, null], c);
    expect(done.problems).toEqual([]);
    expect(done.slots).toHaveLength(4);
    for (const s of done.slots) expect(sameDivision(d(s.wrestlers![0]), d(s.wrestlers![1]))).toBe(true);
    expect(done.slots[2]!.wrestlers).toContain(woman);
    const man = card.view.roster[0]!.id;
    const bad = [{ wrestlers: [man, woman] as const, locked: true }, null, null, null];
    expect(buildProblem(card, bad, c)).toMatch(/different divisions/);
    expect(completeCard(card, bad, c).problems[0]).toMatch(/different divisions/);
  });
});

describe('a mixed world\'s weeks (the tick)', () => {
  const pool = generateDraftPool(id(1), c, { recipe: 3 });
  const start = () => createDraftWorld(pool, officeDraft(pool, 'booker'), c);
  it('commits only legal bills: no cross-division bout or targeted promo, and no woman in a men\'s title bout, over half a year', () => {
    let w: World = start();
    let titleBouts = 0, womens = 0;
    for (let k = 0; k < 26 && w.status === 'running'; k++) {
      const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
      const d = (x: string) => r.world.characters[x]?.division ?? w.characters[x]?.division;
      for (const card of allCards(r.summary.cards)) {
        expect(divisionProblems(card, d), `week ${w.week + 1}`).toEqual([]);
        womens += card.matches.filter((m) => d(m.wrestlers[0]) === 'women').length;
        for (const m of card.matches) if (m.title) { titleBouts++; for (const x of m.wrestlers) expect(divisionOf(r.world.characters[x])).toBe('men'); }
      }
      w = r.world;
    }
    expect(w.status).toBe('running');
    expect(womens).toBeGreaterThan(0);
    expect(titleBouts).toBeGreaterThan(0);
  });
  it('refuses a cross-division card booked by a hook', () => {
    const w = start();
    const man = Object.keys(w.wrestlers).find((x) => w.characters[x]?.division === 'men' && w.wrestlers[x]!.status === 'active')!;
    const woman = Object.keys(w.wrestlers).find((x) => w.characters[x]?.division === 'women' && w.wrestlers[x]!.status === 'active')!;
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const wc = DEFAULT_HOOKS.bookCards(input);
        // The first bout becomes man against woman; any later bout of theirs goes.
        const [m0, ...rest] = wc.loop.matches;
        const keep = rest.filter((m) => !m.wrestlers.includes(man) && !m.wrestlers.includes(woman));
        return { ...wc, loop: { ...wc.loop, matches: [{ ...m0!, wrestlers: [man, woman], plannedWinner: man }, ...keep], segments: [] } };
      },
    };
    expect(() => tick(w, { constants: c, hooks })).toThrow(/different divisions/);
  });
});

describe('the AI owner keeps both divisions booked (D144)', () => {
  const entry = (id: string, division: Division, k = 0): OwnerRosterEntry => ({ id, starPower: 10 + k, status: 'active', est: { physicality: 50 + k, storytelling: 50 + k, persona: 50 + k }, division });
  const view = (o: { men: number; women: number; pool: OwnerRosterEntry[]; cash: number; net: number; outflow?: number; allowance?: OwnerView['allowance'] }): OwnerView => ({
    calendar: calendarWeek(6), cash: o.cash as Cents, ticketPrice: 150 as Cents, archetype: 'old_schooler',
    owner: { talentEvaluation: 50, negotiation: 50, promotion: 50, financialMgmt: 50, lockerRoomLeadership: 50 }, payoffPct: 0.35,
    roster: [...Array.from({ length: o.men }, (_, k) => entry(`M${k + 10}`, 'men', k)), ...Array.from({ length: o.women }, (_, k) => entry(`F${k + 10}`, 'women', k))],
    pool: o.pool,
    history: [1, 2, 3, 4, 5].map((wk) => syntheticWeek(wk, 150 as Cents, { outflow: o.outflow ?? 300_000, net: o.net })),
    ...(o.allowance ? { allowance: o.allowance } : {}),
  });
  const pool = [entry('PM1', 'men', 20), entry('PF1', 'women', 0)];
  it('hires a short division\'s prospect first, though a man rates higher', () => {
    // 9 men and 2 women is below the soft floor: he hires, and the woman restores cover.
    expect(ownerPolicy(view({ men: 7, women: 2, pool, cash: 3_000_000, net: 10_000 }), c).hire).toBe('PF1');
  });
  it('hires to restore cover when he can afford it, even at the roster target', () => {
    // 10 men and 2 women: at the target (12), so ordinarily no hire; a short division and money to spare bring one.
    expect(ownerPolicy(view({ men: 10, women: 2, pool, cash: 6_000_000, net: 10_000 }), c).hire).toBe('PF1');
  });
  it('does not hire for cover he can\'t afford', () => {
    // Cash below the buffer and losing money: no cover hire.
    const d = ownerPolicy(view({ men: 10, women: 2, pool, cash: 100_000, net: -1_000 }), c);
    expect(d.hire).toBeNull();
    // While the allowance lasts, a prospect it can't pay for isn't on his list.
    const al = { left: 100_000 as Cents, charges: { PM1: 50_000 as Cents, PF1: 500_000 as Cents } };
    expect(ownerPolicy(view({ men: 7, women: 2, pool, cash: 3_000_000, net: 10_000, allowance: al }), c).hire).toBe('PM1');
  });
  it('never releases from a division at its depth', () => {
    // Losing money below the buffer with 10 men and 4 women: he releases, and never one of the four women.
    const d = ownerPolicy(view({ men: 10, women: 4, pool: [], cash: 3_000_000, net: -10_000 }), c);
    expect(d.release).not.toBeNull();
    expect(d.release!.startsWith('M')).toBe(true);
  });
  it('leaves a one-division world as it was', () => {
    const one = (v: OwnerView): OwnerView => ({ ...v, roster: v.roster.map(({ division: _d, ...r }) => r), pool: v.pool.map(({ division: _d, ...r }) => r) });
    expect(ownerPolicy(one(view({ men: 10, women: 2, pool, cash: 6_000_000, net: 10_000 })), c).hire).toBeNull();
    expect(ownerPolicy(one(view({ men: 7, women: 2, pool, cash: 3_000_000, net: 10_000 })), c).hire).toBe('PM1');
  });
});
