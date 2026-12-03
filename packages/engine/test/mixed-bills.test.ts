/**
 * Build 2, cycle 2, step 1 (D144): legal mixed bills. One eligibility rule (same division), the legal pair count
 * (Σ ⌊n ÷ 2⌋ by division) used for card capacity and shortages, the booker and the builder pairing within a division,
 * the tick refusing a cross-division card, the men's title closed to women, and the AI owner's division cover.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DIVISION_DEPTH, calendarWeek as cal, feudOptions, recoveryLegal, recoveryPolicy, runningPrograms, bookerViewOf, ENGINE_VERSION, RULESET_VERSION, RngStream, STANDARD_SCENARIO, seedStream, buildProblem, calendarWeek, cardSizes, completeCard,
  createDraftWorld, divisionOf, divisionProblems, generateDraftPool, greedyBooker, legalPairCount, newTitle, officeDraft, ownerPolicy, sameDivision,
  syntheticBookerView, syntheticWeek, tick, titleEligible,
  type AssistCard, type BookerView, type Card, type Incident, type MatchBooking, type SimEvent, type Cents, type Division, type OwnerRosterEntry, type OwnerView, type SimHooks, type WeekCards, type World,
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

describe('bell time: substitutes come from the division (D144)', () => {
  const pool = generateDraftPool(id(1), c, { recipe: 3 });
  const base = createDraftWorld(pool, officeDraft(pool, 'booker'), c);
  const signed = (w: World, d: Division) => [...w.promotion!.roster].filter((x) => w.wrestlers[x]!.status === 'active' && divisionOf(w.characters[x]) === d).sort();
  const men = signed(base, 'men'), women = signed(base, 'women');
  /** A loop card from pairs, in order (the last is the main event), with the proposal's id. */
  const loopOf = (proposal: Card, pairs: ReadonlyArray<readonly [string, string]>): Card => ({
    id: proposal.id, kind: 'loop',
    matches: pairs.map(([a, b], k): MatchBooking => ({ id: `${proposal.id}-${k + 1}`, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 10 })),
  });
  /** One week with our loop card, and the wrestlers in `hurt` injured on its first night badly enough to miss the week. */
  const week = (w: World, pairs: (wc: WeekCards) => ReadonlyArray<readonly [string, string]>, hurt: ReadonlySet<string>) => {
    let first: string | null = null;
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => { const wc = DEFAULT_HOOKS.bookCards(input); return { ...wc, loop: loopOf(wc.loop, pairs(wc)) }; },
      rollInjuries: ({ match, night }) => ((first ??= night.day) === night.day ? match.wrestlers.filter((x) => hurt.has(x)).map((wrestlerId) => ({ wrestlerId, drop: 12 })) : []),
    };
    const r = tick(w, { constants: c, hooks });
    const of = (t: SimEvent['type']) => r.events.filter((e) => e.type === t);
    return { r, of };
  };
  const div = (x: string) => divisionOf(base.characters[x]);
  const menPairs = [[men[0]!, men[1]!], [men[2]!, men[3]!], [men[4]!, men[5]!]] as const;

  it("drops a women's bout with no woman to spare, though men sit idle", () => {
    const [a, b, x, y] = women;
    const { of } = week(base, () => [...menPairs, [a!, b!], [x!, y!]], new Set([a!]));
    expect(of('match_dropped').map((e) => e.participants)).toEqual([[a, b]]);
    expect(of('substitution')).toHaveLength(0);
  });
  it("fills a women's bout with a spare woman", () => {
    const [a, b] = women;
    const { of } = week(base, () => [...menPairs, [men[6]!, men[7]!], [a!, b!]], new Set([a!]));
    const subs = of('substitution');
    expect(subs.length).toBeGreaterThan(0);
    for (const e of subs) expect(div(e.payload.in as string)).toBe('women');
    expect(of('match_dropped')).toHaveLength(0);
  });
  it('carries the substitute to later nights, still from the division', () => {
    const [a, b] = women;
    const { of } = week(base, () => [...menPairs, [men[6]!, men[7]!], [a!, b!]], new Set([a!]));
    const subs = of('substitution').filter((e) => e.payload.out === a);
    expect(subs.map((e) => e.day)).toEqual(['Tue', 'Wed', 'Thu', 'Fri']);
    expect(new Set(subs.map((e) => e.payload.in)).size).toBe(1);
    expect(subs.slice(1).every((e) => e.payload.continuing === true)).toBe(true);
  });
  it('fills two absences from the division, and drops the bout when only one woman is spare', () => {
    const [a, b, x] = women;
    // Both women out, two women spare: both slots filled by women.
    const two = week(base, () => [...menPairs, [men[6]!, men[7]!], [a!, b!]], new Set([a!, b!]));
    const subs = two.of('substitution');
    expect(new Set(subs.map((e) => e.payload.out))).toEqual(new Set([a, b]));
    for (const e of subs) expect(div(e.payload.in as string)).toBe('women');
    // Both women out of one bout, with only one woman spare: the bout goes, and the spare isn't spent.
    const one = week(base, () => [...menPairs, [x!, women[3]!], [a!, b!]], new Set([a!, b!, x!]));
    expect(one.of('match_dropped').map((e) => e.participants)).toContainEqual([a, b]);
    for (const e of one.of('substitution')) expect(div(e.payload.in as string)).toBe('women');
  });

  // The first big show, with the champion's bout also on the loop card so Monday can hurt him.
  const bigWeek = Array.from({ length: 20 }, (_, k) => k + 1).find((k) => cal(k).isBigShowWeek && !cal(k).isTentpole)!;
  const before = (() => { let w = base; while (w.week < bigWeek - 1) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world; return w; })();
  const titleBout = (wc: WeekCards) => wc.big!.matches.find((m) => m.title)!;
  const around = (w: World, wc: WeekCards): Array<readonly [string, string]> => {
    const t = titleBout(wc).wrestlers;
    const rest = signed(w, 'men').filter((x) => !t.includes(x));
    return [[rest[0]!, rest[1]!], [rest[2]!, rest[3]!], [signed(w, 'women')[0]!, signed(w, 'women')[1]!], [t[0], t[1]]];
  };
  it('a vacant title with a challenger out: a man substitutes, and the title is still on the line among men', () => {
    expect(before.promotion!.title?.holder ?? null).toBeNull();
    // Who's in the title bout: run the week once to see, then hurt one of them.
    const probe = week(before, (wc) => around(before, wc), new Set());
    const pair = titleBout(probe.r.summary.cards).wrestlers;
    const { r, of } = week(before, (wc) => around(before, wc), new Set([pair[0]]));
    const sat = of('substitution').filter((e) => e.payload.out === pair[0] && e.payload.matchId === titleBout(r.summary.cards).id);
    expect(sat).toHaveLength(1);
    expect(div(sat[0]!.payload.in as string)).toBe('men');
    const titled = [...of('title_change'), ...of('title_defense')];
    expect(titled).toHaveLength(1);
    for (const x of titled[0]!.participants) expect(divisionOf(r.world.characters[x])).toBe('men');
    expect(titled[0]!.participants).toContain(sat[0]!.payload.in);
  });
  it('a champion out: the bout goes on without the title', () => {
    // The champion: whoever the booker puts in the title bout this week.
    const champ = titleBout(week(before, (wc) => around(before, wc), new Set()).r.summary.cards).wrestlers[0];
    const held: World = { ...before, promotion: { ...before.promotion!, title: { ...before.promotion!.title!, holder: champ, lineage: [{ holder: champ, won: 1, day: 'Sat', townId: before.towns[0]!.id, from: null, finish: 'clean', starsRaw: null, defenses: 0 }] } } };
    const probe = week(held, (wc) => around(held, wc), new Set());
    expect(titleBout(probe.r.summary.cards).wrestlers).toContain(champ);
    const { r, of } = week(held, (wc) => around(held, wc), new Set([champ]));
    expect(of('substitution').some((e) => e.payload.out === champ && div(e.payload.in as string) === 'men')).toBe(true);
    expect([...of('title_change'), ...of('title_defense')]).toHaveLength(0);
    expect(r.world.promotion!.title!.holder).toBe(champ);
  });

  it('leaves a cross-division feud restored from an older save unbooked', () => {
    const [m, f] = [men[0]!, women[0]!];
    const key = m < f ? `${m}|${f}` : `${f}|${m}`;
    const rel = base.relationships.find((r) => (r.a === m && r.b === f) || (r.a === f && r.b === m));
    const feud = { ...(rel ?? { key, a: m < f ? m : f, b: m < f ? f : m, createdWeek: 0, heat: { base: 1.2, exponent: 0 }, affinity: { a: 0, b: 0 }, coopMemory: { a: 0, b: 0 }, storyAngleWeeksLeft: 0, lastWorkedWeek: null }), heat: { base: 2, exponent: 3 }, program: { startWeek: 0, weeks: 3 } };
    const relationships = [...base.relationships.filter((r) => r !== rel), feud].sort((x, y) => (x.key < y.key ? -1 : 1));
    const w: World = { ...base, relationships };
    const view = bookerViewOf(w, c)!;
    expect(runningPrograms(view, c).some((p) => [p.a, p.b].includes(m) && [p.a, p.b].includes(f))).toBe(false);
    expect(feudOptions({ view, kind: 'loop' }, c).some((p) => [p.a, p.b].includes(m) && [p.a, p.b].includes(f))).toBe(false);
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    for (const card of allCards(r.summary.cards)) expect(divisionProblems(card, (x) => r.world.characters[x]?.division)).toEqual([]);
  });

  it('runs no story angle across divisions', () => {
    expect(recoveryLegal({ offenders: [men[0]!], victim: women[0]!, canVerify: false, divided: true }, c).storyAngle).toBe(false);
    expect(recoveryLegal({ offenders: [men[0]!], victim: men[1]!, canVerify: false }, c).storyAngle).toBe(true);
    const incident = (divided: boolean): Incident => ({
      id: 'I1', phase: 'first', week: 3, matchId: 'M', offenders: [men[0]!], victim: divided ? women[0]! : men[1]!, townId: 'T', townPopulation: 100_000, loopMedianPopulation: 100_000,
      reliability: { [men[0]!]: 'reliable' }, accounts: {}, findings: {}, bookerAccuracy: 0.75, canVerify: false, available: 14, activeOffenders: 1,
      legal: recoveryLegal({ offenders: [men[0]!], victim: divided ? women[0]! : men[1]!, canVerify: false, divided }, c), ...(divided ? { divided: true as const } : {}),
    });
    expect(recoveryPolicy('showman', incident(false), c).storyAngle).toBe(true);
    expect(recoveryPolicy('showman', incident(true), c).storyAngle).toBe(false);
  });
});

describe('the men\'s title beneath a women\'s main event (D144)', () => {
  // Women rated well above the men, so a women's bout headlines the big show.
  const v0 = mixedView(6, 4, 4);
  const top = (r: BookerView['roster'][number]) => (r.division === 'women' ? { ...r, starPower: r.starPower + 100, est: { ...r.est, physicality: 95, storytelling: 95, persona: 95, face: 95, heel: 95 } } : r);
  const menIds = v0.roster.filter((r) => r.division === 'men').map((r) => r.id);
  const book = (holder: string | null) => greedyBooker({ ...v0, roster: v0.roster.map(top), title: { id: 'heavyweight', holder, eligible: menIds } }, c, rng(5)).big!;
  const d = divisionIn(v0);
  it('vacant: the title goes to the highest men\'s bout, not the main event', () => {
    const big = book(null);
    const main = big.matches.at(-1)!;
    expect(d(main.wrestlers[0])).toBe('women');
    const titled = big.matches.filter((m) => m.title);
    expect(titled).toHaveLength(1);
    expect(titled[0]!.wrestlers.every((x) => d(x) === 'men')).toBe(true);
    const highestMen = [...big.matches].reverse().find((m) => d(m.wrestlers[0]) === 'men')!;
    expect(titled[0]!.id).toBe(highestMen.id);
  });
  it('vacant with no men on the card: it stays vacant (no title bout)', () => {
    const womenOnly = greedyBooker({ ...v0, roster: v0.roster.filter((r) => r.division === 'women'), title: { id: 'heavyweight', holder: null, eligible: [] } }, c, rng(5));
    expect(womenOnly.big!.matches.some((m) => m.title)).toBe(false);
  });
});
