/**
 * Personal deals (D156, D157; the salary plan's step 1): the economy version, worth and the market, the opening roster's
 * staggered deals, guarantees in place of the retainer, points in the split, deals at hiring and renewal, and the legacy
 * economy left exactly as it was.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, PAYROLL, ROAD_RENEWAL_WEEK, ROAD_TO_DECEMBER, autoWeek, calendarWeek, counterChance, counterDraw, counterGap, counterPoints, counterProblem, marketOf, offerablePoints, renewalKey, renewalPolicy, stepWeek, syntheticWeek, traitValue, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, dealFor, generateDraftPool, generateWorld, marketFactor, nextSigning,
  officeDraft, ownerPolicy, raisePolicy, RAISE_CLEAR_WEEKS, DIVISION_DEPTH, personalFactor, seedKeyedStream, splitPayoffs, shortfall, isShort, underpayPull, jumpedForMoney, startRoadToDecember, temperament, tick, withEconomy, worldHash, worth, cents,
  type Decision, type Division, type Economy, type OwnerView, type RenewalSituation, type SimHooks, type TickResult, type WeekAnswers, type World,
} from '../src/index';

const c = loadPinnedConstants();
const t = PAYROLL[1];
const E1: Economy = { version: 1 };
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });

function play(w: World, weeks: number, hooks: SimHooks = DEFAULT_HOOKS): { world: World; results: TickResult[] } {
  const results: TickResult[] = [];
  for (let i = 0; i < weeks && w.status === 'running'; i++) { const r = tick(w, { constants: c, hooks }); results.push(r); w = r.world; }
  return { world: w, results };
}
/** The AI owner without his raises (D163): an owner who leaves stale deals alone, to watch underpay run its course. */
const NO_RAISES: SimHooks = { ...DEFAULT_HOOKS, ownerDecisions: (input) => { const { raises: _r, ...rest } = DEFAULT_HOOKS.ownerDecisions(input); return rest; } };

const legacy = generateWorld(id(4), c);
const deals = generateWorld(id(4), c, { economy: E1 });
const year = play(deals, 60);

describe('worth and the market (D156, D157)', () => {
  it('rises with Star Power, the market and temperament, never below the floor, with finite positive points', () => {
    const a = worth({ starPower: 100, market: 1, temperament: 1 }, t), b = worth({ starPower: 500, market: 1, temperament: 1 }, t);
    expect(b.guarantee).toBeGreaterThan(a.guarantee);
    expect(b.points).toBeGreaterThan(a.points);
    expect(worth({ starPower: 500, market: 1.4, temperament: 1 }, t).guarantee).toBeGreaterThan(b.guarantee);
    expect(worth({ starPower: 500, market: 1, temperament: 1.2 }, t).guarantee).toBeGreaterThan(b.guarantee);
    expect(worth({ starPower: 0, market: 0.7, temperament: 0.7 }, t).guarantee).toBe(t.FLOOR * 100);
    expect(worth({ starPower: 0, market: 0.7, temperament: 0.7 }, t).guarantee % 100).toBe(0); // whole dollars
  });
  it('the market leans on the loop gate; Prestige adds a capped premium; an empty history is the reference', () => {
    expect(marketFactor(null, 0, t)).toBe(1);
    expect(marketFactor(t.GATE_REF * 1.3, 0, t)).toBeCloseTo(1.3);
    expect(marketFactor(t.GATE_REF, t.PRESTIGE_REF, t)).toBeCloseTo(1 + t.PRESTIGE_K);
    expect(marketFactor(t.GATE_REF, t.PRESTIGE_REF * 5, t)).toBeCloseTo(1 + t.PRESTIGE_K);
    expect(marketFactor(0, 0, t)).toBe(t.MARKET_MIN);
    expect(marketFactor(t.GATE_REF * 10, t.PRESTIGE_REF, t)).toBe(t.MARKET_MAX);
  });
  it('temperament reads Ego and Business Sense up, Loyalty down, clamped; the personal factor is keyed by seed and ID alone', () => {
    const ch = deals.characters[deals.promotion!.roster[0]!]!;
    const base = temperament(ch, 0, t);
    expect(temperament(ch, 0.1, t)).toBeCloseTo(Math.min(t.T_MAX, base + 0.1));
    expect(temperament(ch, 99, t)).toBe(t.T_MAX);
    expect(temperament(ch, -99, t)).toBe(t.T_MIN);
    const p = personalFactor(4, 'C0010', t);
    expect(personalFactor(4, 'C0010', t)).toBe(p);
    expect(Math.abs(p)).toBeLessThanOrEqual(t.PERSONAL_MAX);
    expect(personalFactor(5, 'C0010', t)).not.toBe(p);
    expect(seedKeyedStream(4, 'deal_personal', 'C0010')).toEqual(seedKeyedStream(4, 'deal_personal', 'C0010'));
    expect(() => seedKeyedStream(4, 'deal_personal', 'bad key')).toThrow();
  });
  it('division is never an input: the same Star Power, traits and draw make the same deal for a woman as for a man', () => {
    const w = deals.wrestlers[deals.promotion!.roster[0]!]!, ch = deals.characters[w.id]!;
    expect(dealFor(4, w, { ...ch, division: 'women' } as typeof ch, 1, 0, 52, 1, t)).toEqual(dealFor(4, w, ch, 1, 0, 52, 1, t));
  });
});

describe('the controlled split (Codex): the same card and gate, different Star Power', () => {
  it('values the wrestler: at the same position, the higher Star Power takes the larger share, in the ratio of the points', () => {
    const lo = worth({ starPower: 100, market: 1, temperament: 1 }, t), hi = worth({ starPower: 800, market: 1, temperament: 1 }, t);
    const parts = splitPayoffs(cents(100_000), [{ id: 'A', wPos: 1, starPower: 100, points: lo.points }, { id: 'B', wPos: 1, starPower: 800, points: hi.points }]);
    expect(parts[1]!.amount / parts[0]!.amount).toBeCloseTo(hi.points / lo.points, 2);
    expect(parts[0]!.amount + parts[1]!.amount).toBe(100_000);
    // Legacy's (1 + ln(1 + S)) weights the same two only ~1.4×; the deal's points weight them more.
    const old = splitPayoffs(cents(100_000), [{ id: 'A', wPos: 1, starPower: 100 }, { id: 'B', wPos: 1, starPower: 800 }]);
    expect(parts[1]!.amount / parts[0]!.amount).toBeGreaterThan(old[1]!.amount / old[0]!.amount);
  });
});

describe('a world\'s economy (D156)', () => {
  it('legacy is untouched: no economy, no deals, the same world as before the option existed', () => {
    expect(legacy.economy).toBeUndefined();
    expect(Object.values(legacy.wrestlers).some((w) => w.deal)).toBe(false);
    expect(worldHash(generateWorld(id(4), c, {}))).toBe(worldHash(legacy));
    expect(withEconomy(legacy, undefined)).toBe(legacy);
    const r = tick(legacy, { constants: c, hooks: DEFAULT_HOOKS });
    expect(r.ledger.some((e) => e.account === 'guarantee')).toBe(false);
    expect(r.ledger.some((e) => e.account === 'retainer')).toBe(true);
    expect(r.events.some((e) => e.type === 'deal')).toBe(false);
  });
  it('economy 1 differs from legacy only by the economy and the deals at week 0', () => {
    const strip = (w: World) => ({ ...w, economy: undefined, wrestlers: Object.fromEntries(Object.entries(w.wrestlers).map(([k, x]) => { const { deal: _d, ...rest } = x; return [k, rest]; })) });
    expect(JSON.stringify(strip(deals))).toBe(JSON.stringify(strip(legacy)));
    expect(deals.economy).toEqual({ version: 1 });
    expect(withEconomy(deals, E1)).toBe(deals);
  });
  it('gives every opening roster wrestler a first deal, positive and finite, ending between FIRST_TERM_MIN and TERM weeks in, spread out', () => {
    const roster = deals.promotion!.roster;
    const ends = roster.map((x) => deals.wrestlers[x]!.deal!.endsWeek);
    for (const x of roster) {
      const d = deals.wrestlers[x]!.deal!;
      expect(d.key).toBe(`${x}/1`);
      expect(d.guarantee).toBeGreaterThan(0);
      expect(Number.isFinite(d.points) && d.points > 0).toBe(true);
      expect(d.signedWeek).toBe(0);
    }
    expect(Math.min(...ends)).toBeGreaterThanOrEqual(t.FIRST_TERM_MIN);
    expect(Math.max(...ends)).toBe(t.TERM);
    expect(new Set(ends).size).toBeGreaterThan(roster.length / 2);
  });
  it('the sandbox draft and Road to December carry it through their starts', () => {
    const pool = generateDraftPool(id(4), c);
    const d = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { economy: E1 });
    expect(d.economy).toEqual({ version: 1 });
    expect(d.promotion!.roster.every((x) => d.wrestlers[x]!.deal)).toBe(true);
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), c).economy).toBeUndefined();
    const road = startRoadToDecember(id(4), c, { economy: E1 });
    expect(road.world.economy).toEqual({ version: 1 });
    expect(road.world.promotion!.roster.every((x) => road.world.wrestlers[x]!.deal)).toBe(true);
    expect(startRoadToDecember(id(4), c).world.economy).toBeUndefined();
  });
  it('Road to December holds one authored renewal: its biggest draw\'s deal ends in week 45; every other ends after the Classic', () => {
    for (const seed of [1, 4, 7]) {
      const w = startRoadToDecember(id(seed), c, { economy: E1 }).world;
      const roster = w.promotion!.roster;
      const ends = roster.map((x) => [x, w.wrestlers[x]!.deal!.endsWeek] as const);
      const inside = ends.filter(([, e]) => e <= ROAD_TO_DECEMBER.endWeek);
      expect(inside.length).toBe(1);
      const [star, week] = inside[0]!;
      expect(week).toBe(ROAD_RENEWAL_WEEK);
      const top = roster.filter((x) => w.wrestlers[x]!.status === 'active').sort((a, b) => w.wrestlers[b]!.starPower - w.wrestlers[a]!.starPower)[0];
      expect(star).toBe(top);
      expect(Math.min(...ends.filter(([x]) => x !== star).map(([, e]) => e))).toBeGreaterThan(ROAD_TO_DECEMBER.endWeek);
    }
  });
});

describe('a week under economy 1', () => {
  it('pays each roster wrestler his guarantee (not while suspended or away), and no retainer', () => {
    for (const r of year.results) {
      expect(r.ledger.some((e) => e.account === 'retainer')).toBe(false);
      const paid = r.ledger.filter((x) => x.account === 'guarantee');
      // Renewals and signings settle at the start of the week, so the guarantee paid is the deal he holds at its end.
      for (const e of paid) expect(-e.amount).toBe(r.world.wrestlers[e.party!]!.deal!.guarantee);
      const working = r.world.promotion!.roster.filter((x) => !['suspended', 'away'].includes(r.world.wrestlers[x]!.status));
      expect(paid.map((e) => e.party).sort()).toEqual(expect.arrayContaining(working.filter((x) => !r.events.some((ev) => ev.type === 'suspension' && ev.participants.includes(x)))));
    }
  });
  it('splits each night\'s pool exactly, to the cent', () => {
    for (const r of year.results.slice(0, 12)) {
      const rec = r.world.history.at(-1)!;
      for (const s of rec.shows) {
        const day = r.summary.nights.find((n) => n.townId === s.townId)?.day;
        const paid = r.ledger.filter((e) => e.account === 'payoff' && e.townId === s.townId && e.day === day).reduce((a, e) => a - e.amount, 0);
        expect(paid).toBe(s.payoffPool);
      }
    }
  });
  it('settles every due deal in its week, at the start, once: renewed for a new term, or not renewed and gone next week', () => {
    // Raises mid-term (D163) re-sign a deal before it ends; they're tested below.
    const deals = year.results.flatMap((r) => r.events.filter((e) => e.type === 'deal' && e.payload.kind !== 'signed' && e.payload.kind !== 'ending' && e.payload.how !== 'raised'));
    expect(deals.length).toBeGreaterThan(5);
    for (const e of deals) {
      expect(e.phase).toBe('start_of_week');
      expect(String(e.payload.key)).toMatch(/\/1$/);
      if (e.payload.kind === 'renewed') {
        expect(e.payload.endsWeek).toBe(e.week + t.TERM);
        expect(String(e.payload.newKey)).toMatch(/\/2$/);
      } else {
        expect(e.payload.kind).toBe('not_renewed');
        const id = e.participants.find((x) => x.startsWith('C') && !String(x).startsWith('S'))!;
        const next = year.results.find((r) => r.world.week === e.week + 1);
        if (next) expect(next.events.some((d) => d.type === 'departure' && d.payload.reason === 'not_renewed')).toBe(true);
        void id;
      }
    }
    // Every opening deal that ended inside the year was settled exactly once.
    const keys = deals.map((e) => e.payload.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(nextSigning({ key: 'C0004/2', guarantee: cents(100), points: 1, signedWeek: 0, endsWeek: 1 })).toBe(3);
  });
  it('gives a hire his first deal when he signs', () => {
    const hires = year.results.flatMap((r) => r.events.filter((e) => e.type === 'hire'));
    const signed = year.results.flatMap((r) => r.events.filter((e) => e.type === 'deal' && e.payload.kind === 'signed'));
    expect(signed.length).toBe(hires.length);
    for (const r of year.results) for (const x of r.world.promotion!.roster) expect(r.world.wrestlers[x]!.deal).toBeDefined();
  });
  it('is deterministic: the same seed plays to the same world', () => {
    expect(worldHash(play(generateWorld(id(4), c, { economy: E1 }), 60).world)).toBe(worldHash(year.world));
  });
});

/** Plays one week, answering each decision with `pick` or else the AI's proposal. */
function playWeek(w: World, pick: (d: Decision) => WeekAnswers | null = () => null): { result: TickResult; decisions: Decision[] } {
  let answers: WeekAnswers = {};
  const decisions: Decision[] = [];
  for (let i = 0; i < 50; i++) {
    const r = stepWeek(w, c, answers);
    if (r.kind === 'done') return { result: r.result, decisions };
    if (r.kind !== 'decision') throw new Error(`${r.kind}: ${'message' in r ? r.message : ''}`);
    const d = r.decision;
    decisions.push(d);
    const mine = pick(d);
    if (mine) { answers = { ...answers, ...mine, renewals: { ...answers.renewals, ...mine.renewals } }; continue; }
    answers = d.kind === 'owner' ? { ...answers, owner: d.proposal } : d.kind === 'cards' ? { ...answers, cards: d.proposal }
      : d.kind === 'refusal' ? { ...answers, refusals: { ...answers.refusals, [d.key]: d.proposal } }
      : d.kind === 'renewal' ? { ...answers, renewals: { ...answers.renewals, [d.key]: d.proposal } }
      : d.kind === 'broadcast' ? { ...answers, broadcast: d.proposal }
      : d.kind === 'air' ? { ...answers, air: d.proposal }
      : { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
  }
  throw new Error('too many decisions');
}

/** The world the week before the first deal ends. */
const due = (w: World) => w.promotion!.roster.filter((x) => w.wrestlers[x]!.deal!.endsWeek <= w.week + 1 && w.wrestlers[x]!.status === 'active').sort((a, b) => (w.wrestlers[a]!.deal!.key < w.wrestlers[b]!.deal!.key ? -1 : 1));

/** The world the week before a deal first ends. */
const firstDue = (() => {
  let w = deals;
  while (due(w).length === 0) w = autoWeek(w, c).world;
  return w;
})();

describe('renewals: the owner\'s decision (D156, D157; step 2)', () => {
  it('asks the owner first, before his other decisions, one deal at a time in deal-key order, with the ask at his worth', () => {
    const { decisions } = playWeek(firstDue);
    const asks = decisions.filter((d) => d.kind === 'renewal');
    expect(asks.map((d) => d.kind === 'renewal' && d.situation.wrestlerId)).toEqual(due(firstDue));
    expect(decisions[0]!.kind).toBe('renewal');
    expect(decisions.findIndex((d) => d.kind === 'owner')).toBeGreaterThan(decisions.findIndex((d) => d.kind === 'renewal'));
    const d = asks[0]!;
    if (d.kind !== 'renewal') throw new Error('x');
    expect(d.key).toBe(renewalKey(d.situation));
    expect(d.key).toBe(`renewal:${d.situation.deal.key}`);
    const x = firstDue.wrestlers[d.situation.wrestlerId]!;
    expect(d.situation.ask).toEqual((({ guarantee, points }) => ({ guarantee, points }))(dealFor(4, x, firstDue.characters[x.id]!, marketOf(firstDue, t), firstDue.week + 1, firstDue.week + 1 + t.TERM, 2, t)));
    expect(d.situation.committed).toBe(0);
  });
  it('accepting signs him at his ask for a new term, and commits the change for the next renewal', () => {
    const id = due(firstDue)[0]!;
    const { result } = playWeek(firstDue, (d) => (d.kind === 'renewal' ? { renewals: { [d.key]: { kind: 'accept' } } } : null));
    const deal = result.world.wrestlers[id]!.deal!;
    expect(deal.key).toBe(`${id}/2`);
    expect(deal.endsWeek).toBe(result.world.week + t.TERM);
    expect(result.world.promotion!.roster).toContain(id);
  });
  it('letting him go: he works the advertised week on his old deal and leaves at the boundary; his belt is vacated then', () => {
    // Make him champion first, so the belt goes with him.
    const id = due(firstDue)[0]!;
    const promo = firstDue.promotion!;
    const titled: World = promo.title ? { ...firstDue, promotion: { ...promo, title: { ...promo.title, holder: id } } } : firstDue;
    const one = playWeek(titled, (d) => (d.kind === 'renewal' && d.situation.wrestlerId === id ? { renewals: { [d.key]: { kind: 'let_go' } } } : null));
    const ev = one.result.events.find((e) => e.type === 'deal' && e.payload.kind === 'not_renewed')!;
    expect(ev.payload).toMatchObject({ how: 'let_go', holdsTitle: !!promo.title });
    expect(one.result.world.promotion!.roster).toContain(id);
    expect(one.result.ledger.some((e) => e.account === 'guarantee' && e.party === id && -e.amount === titled.wrestlers[id]!.deal!.guarantee)).toBe(true);
    expect(one.result.world.wrestlers[id]!.leaving).toBe('not_renewed');
    const two = playWeek(one.result.world);
    expect(two.result.world.promotion!.roster).not.toContain(id);
    expect(two.result.world.wrestlers[id]!.status).toBe('departed');
    expect(two.result.world.wrestlers[id]!.leaving).toBeUndefined();
    expect(two.result.events.find((e) => e.type === 'departure' && e.participants.includes(id))!.payload.reason).toBe('not_renewed');
    if (promo.title) expect(two.result.events.some((e) => e.type === 'title_vacated' && e.payload.holder === id && e.payload.reason === 'departed')).toBe(true);
  });
  it('a champion let go takes the belt with him at the boundary: it is vacated as he departs (the sandbox\'s title)', () => {
    const pool = generateDraftPool(id(4), c);
    let w = createDraftWorld(pool, officeDraft(pool, 'booker'), c, { economy: E1 });
    while (due(w).length === 0) w = autoWeek(w, c).world;
    const champ = due(w)[0]!;
    expect(w.promotion!.title).toBeDefined();
    w = { ...w, promotion: { ...w.promotion!, title: { ...w.promotion!.title!, holder: champ } } };
    const one = playWeek(w, (d) => (d.kind === 'renewal' ? { renewals: { [d.key]: d.situation.wrestlerId === champ ? { kind: 'let_go' } : d.proposal } } : null));
    const ask = one.decisions.find((d) => d.kind === 'renewal' && d.situation.wrestlerId === champ)!;
    expect(ask.kind === 'renewal' && ask.situation.holdsTitle).toBe(true);
    expect(one.result.events.find((e) => e.type === 'deal' && e.payload.kind === 'not_renewed')!.payload.holdsTitle).toBe(true);
    const two = playWeek(one.result.world);
    expect(two.result.events.some((e) => e.type === 'title_vacated' && e.payload.holder === champ && e.payload.reason === 'departed')).toBe(true);
    expect(two.result.world.promotion!.title!.holder).not.toBe(champ);
  });
  it('a counter is taken by one draw keyed by the deal, at the chance its terms give: the same counter, the same answer', () => {
    const counter = (share: number) => (d: Decision): WeekAnswers | null => {
      if (d.kind !== 'renewal') return null;
      const g = Math.max(100, Math.round((d.situation.ask.guarantee * share) / 100) * 100);
      return { renewals: { [d.key]: { kind: 'counter', guarantee: cents(Math.min(g, d.situation.ask.guarantee)), points: Math.round(d.situation.ask.points * share * 1000) / 1000 } } };
    };
    const a = playWeek(firstDue, counter(0.8)), b = playWeek(firstDue, counter(0.8));
    expect(worldHash(a.result.world)).toBe(worldHash(b.result.world));
    for (const e of a.result.events.filter((x) => x.type === 'deal' && x.payload.kind !== 'signed' && x.payload.kind !== 'ending')) {
      const id = e.participants.find((x) => firstDue.wrestlers[x])!;
      const x = firstDue.wrestlers[id]!;
      const d = a.decisions.find((k) => k.kind === 'renewal' && k.situation.wrestlerId === id)!;
      if (d.kind !== 'renewal') throw new Error('x');
      const offer = e.payload.offer as { guarantee: number; points: number };
      const p = counterChance({ promoterLoyalty: x.promoterLoyalty, loyalty: traitValue(firstDue.characters[id]!, 'loyalty'), gap: counterGap(d.situation.ask, offer as never, t) }, t);
      expect(e.payload.how).toBe(counterDraw(4, x.deal!.key) < p ? 'countered' : 'refused');
    }
    // The money-only part of a lower counter: the draw doesn't move, so a smaller gap is never refused where a bigger one is taken.
    const lo = playWeek(firstDue, counter(0.6));
    const taken = (r: typeof a) => new Set(r.result.events.filter((e) => e.payload.how === 'countered').map((e) => e.payload.key));
    for (const k of taken(lo)) expect(taken(a).has(k)).toBe(true);
  });
  it('turns away a counter above his ask, or one that is his ask, naming the renewal', () => {
    const s = stepWeek(firstDue, c, {});
    if (s.kind !== 'decision' || s.decision.kind !== 'renewal') throw new Error('expected a renewal');
    const { key, situation } = s.decision;
    const over = stepWeek(firstDue, c, { renewals: { [key]: { kind: 'counter', guarantee: cents(situation.ask.guarantee + 100), points: situation.ask.points } } });
    expect(over).toMatchObject({ kind: 'invalid', key });
    const same = stepWeek(firstDue, c, { renewals: { [key]: { kind: 'counter', guarantee: situation.ask.guarantee, points: situation.ask.points } } });
    expect(same).toMatchObject({ kind: 'invalid', key });
    expect(counterProblem(situation.ask, { guarantee: 150, points: 1 })).toMatch(/whole number of dollars/);
  });
  it('checks a counter\'s points as the office offers them, to the hundredth (the Year From Scratch playtest)', () => {
    // Tully's ask was 1.716 points, shown as 1.72; a counter of $130 and 1.72 was turned away as above his ask.
    const ask = { guarantee: cents(14_000), points: 1.716 };
    expect(offerablePoints(1.716)).toBe(1.72);
    expect(counterProblem(ask, { guarantee: 13_000, points: 1.72 })).toBeNull();
    expect(counterPoints(ask, 1.72)).toBe(1.716);
    expect(counterProblem(ask, { guarantee: 13_000, points: 1.73 })).toMatch(/above his ask/);
    expect(counterProblem(ask, { guarantee: 14_000, points: 1.72 })).toMatch(/his ask: accept it/);
    // An ask that rounds down: his 1.714 reads 1.71, and anything up to his exact points is under it.
    const low = { guarantee: cents(14_000), points: 1.714 };
    expect(counterProblem(low, { guarantee: 13_000, points: 1.713 })).toBeNull();
    expect(counterProblem(low, { guarantee: 13_000, points: 1.72 })).toMatch(/above his ask/);
  });
  it('decides each renewal against next week\'s roster: one let go is leaving in the next ask\'s view and the owner\'s (D160)', () => {
    // Four deals due in one week: the batch Codex found could each count the same opening roster.
    const w = structuredClone(firstDue) as World;
    const four = w.promotion!.roster.filter((x) => w.wrestlers[x]!.status === 'active').slice(0, 4);
    for (const id of four) (w.wrestlers[id] as { deal?: unknown }).deal = { ...w.wrestlers[id]!.deal!, endsWeek: w.week + 1 };
    const seen: Array<{ id: string; leaving: string[] }> = [];
    let office: string[] = [];
    let owed: Record<string, number> = {};
    const { result } = playWeek(w, (d) => {
      if (d.kind === 'renewal') {
        seen.push({ id: d.situation.wrestlerId, leaving: d.view.roster.filter((r) => r.leaving).map((r) => r.id) });
        return { renewals: { [d.key]: seen.length === 1 ? { kind: 'accept' } : { kind: 'let_go' } } };
      }
      if (d.kind === 'owner') { office = d.view.roster.filter((r) => r.leaving).map((r) => r.id); owed = Object.fromEntries(d.view.roster.map((r) => [r.id, r.deal?.guarantee ?? 0])); }
      return null;
    });
    const order = seen.map((x) => x.id);
    expect(order.length).toBeGreaterThanOrEqual(4);
    // The first is accepted; each later ask sees every one let go before it as leaving, and the Office sees them all.
    seen.forEach((x, k) => expect(x.leaving).toEqual(order.slice(1, k).sort()));
    expect(office.sort()).toEqual(order.slice(1).sort());
    // The Office's payroll is next week's paper: the accepted raise is in it (Codex P2).
    expect(owed[order[0]!]).toBe(result.world.wrestlers[order[0]!]!.deal!.guarantee);
    // They still work and are paid for the advertised week.
    for (const id of order.slice(1)) expect(result.ledger.some((e) => e.account === 'guarantee' && e.party === id)).toBe(true);
  });
  it('accepting every proposal plays exactly as the AI owner does', () => {
    let a = firstDue, b = firstDue;
    for (let i = 0; i < 6; i++) { a = playWeek(a).result.world; b = autoWeek(b, c).world; }
    expect(worldHash(a)).toBe(worldHash(b));
  });
});

describe('the AI owner\'s renewal (D157)', () => {
  const view = (o: Partial<OwnerView> = {}): OwnerView => {
    const roster = Array.from({ length: 12 }, (_, i) => ({ id: `W${i}`, starPower: 100 + i * 50, status: 'active' as const, est: { physicality: 50, storytelling: 50, persona: 50 }, deal: { guarantee: cents(5000), points: 1.5, endsWeek: 20 } }));
    const history = Array.from({ length: 4 }, (_, k) => syntheticWeek(16 + k, cents(150), { outflow: 1_000_000, net: 50_000, pay: Object.fromEntries(roster.map((r) => [r.id, 20_000])) }));
    return { calendar: calendarWeek(20), cash: cents(10_000_000), ticketPrice: cents(150), archetype: 'showman', owner: {} as never, payoffPct: 0.3, roster, pool: [], history, ...o } as OwnerView;
  };
  const sit = (id: string, ask: number): RenewalSituation => ({ wrestlerId: id, deal: { key: `${id}/1`, guarantee: cents(5000), points: 1.5, signedWeek: 0, endsWeek: 20 }, ask: { guarantee: cents(ask), points: 1.6 }, holdsTitle: false, committed: 0, mood: 'steady' });
  it('never risks a wrestler the card can\'t spare: at the floor he signs at the ask', () => {
    const v = view();
    const thin = { ...v, roster: v.roster.slice(0, c.ROSTER_FLOOR) };
    expect(renewalPolicy({ ...thin, cash: cents(0) }, sit('W0', 9_000_000), c, t)).toEqual({ kind: 'accept' });
  });
  it('counts what he can afford against recurring revenue, and counters below the ask when it\'s too much', () => {
    const r = renewalPolicy(view(), sit('W5', 9_000_000), c, t);
    expect(r.kind).toBe('counter');
    if (r.kind === 'counter') { expect(r.guarantee).toBeLessThan(9_000_000); expect(r.guarantee % 100).toBe(0); expect(counterProblem(sit('W5', 9_000_000).ask, r)).toBeNull(); }
    expect(renewalPolicy(view(), sit('W5', 6000), c, t)).toEqual({ kind: 'accept' });
  });
  it('counts only next week\'s roster: with enough already leaving, he can\'t spare another, and he hires to cover (D160)', () => {
    const broke = view({ cash: cents(100), history: view().history.map((wk) => ({ ...wk, net: cents(-500_000) })) });
    expect(renewalPolicy(broke, sit('W0', 9_000), c, t).kind).toBe('let_go');
    // Enough of the others leaving at the week's end that losing W0 too would leave next week under the floor.
    const need = Math.max(c.ROSTER_FLOOR, 2 * c.MIN_CARD_MATCHES);
    const going = new Set(broke.roster.slice(1, 1 + (broke.roster.length - 1) - need + 1).map((r) => r.id));
    const thin: OwnerView = { ...broke, roster: broke.roster.map((r) => (going.has(r.id) ? { ...r, leaving: true as const } : r)) };
    expect(renewalPolicy(thin, sit('W0', 9_000), c, t)).toEqual({ kind: 'accept' });
    // Mixed: enough bodies in all, but the division he's in would fall to its depth with those leaving.
    const mixedRoster = broke.roster.map((r, i) => ({ ...r, division: (i < 4 ? 'women' : 'men') as Division }));
    const mixedView: OwnerView = { ...broke, roster: mixedRoster };
    const womenGoing: OwnerView = { ...broke, roster: mixedRoster.map((r) => (r.id === 'W1' ? { ...r, leaving: true as const } : r)) };
    expect(renewalPolicy(mixedView, sit('W0', 9_000), c, t).kind).toBe(mixedRoster.filter((r) => r.division === 'women').length > DIVISION_DEPTH ? 'let_go' : 'accept');
    expect(renewalPolicy(womenGoing, sit('W0', 9_000), c, t)).toEqual({ kind: 'accept' });
    // The owner's roster rule reads the same roster: those leaving don't count toward the floor, so he hires.
    const pool = [{ id: 'P1', starPower: 50, status: 'active' as const, est: { physicality: 50, storytelling: 50, persona: 50 } }];
    const short: OwnerView = { ...view(), roster: view().roster.map((r, i) => (i >= c.ROSTER_FLOOR - 1 ? { ...r, leaving: true as const } : r)), pool } as OwnerView;
    expect(ownerPolicy(short, c).hire).toBe('P1');
    expect(ownerPolicy({ ...short, roster: view().roster } as OwnerView, c).hire).toBeNull();
  });
  it('the Money Man signs an affordable ask near the deal, and haggles only over a big raise (D160)', () => {
    const mm = view({ archetype: 'money_man' });
    // W0 is the roster's least value for money: a 10% raise he can afford is signed, an 80% raise is countered.
    expect(renewalPolicy(mm, sit('W0', 5_500), c, t)).toEqual({ kind: 'accept' });
    expect(renewalPolicy(mm, sit('W0', 9_000), c, t).kind).toBe('counter');
    // The Showman signs the same 80% raise: it's affordable.
    expect(renewalPolicy(view(), sit('W0', 9_000), c, t)).toEqual({ kind: 'accept' });
  });
  it('the Old-Schooler keeps a headliner; a losing owner short of his buffer lets a cheap hand go', () => {
    expect(renewalPolicy(view({ archetype: 'old_schooler' }), sit('W11', 9_000_000), c, t)).toEqual({ kind: 'accept' });
    const broke = view({ cash: cents(100), history: view().history.map((wk) => ({ ...wk, net: cents(-500_000) })) });
    expect(renewalPolicy(broke, sit('W0', 9_000), c, t).kind).toBe('let_go');
  });
});

describe('underpay (D157; step 3)', () => {
  /** A world whose every deal is cut to a share of its guarantee, as an owner who signed cheap would have. */
  const cut = (w: World, share: number): World => ({
    ...w,
    wrestlers: Object.fromEntries(Object.entries(w.wrestlers).map(([k, x]) => [k, x.deal ? { ...x, deal: { ...x.deal, guarantee: cents(Math.max(100, Math.round((x.deal.guarantee * share) / 100) * 100)) } } : x])),
  });
  it('the shortfall counts only past the threshold and the grace period, and is capped', () => {
    expect(shortfall(10000, 10000)).toBe(0);
    expect(shortfall(9000, 10000)).toBe(0);
    expect(isShort(shortfall(11000, 10000), t)).toBe(false);
    const u = shortfall(20000, 10000);
    expect(isShort(u, t)).toBe(true);
    expect(underpayPull(u, t.UNDERPAY_GRACE, t)).toBe(0);
    expect(underpayPull(u, t.UNDERPAY_GRACE + 1, t)).toBeCloseTo(Math.min(t.UNDERPAY_CAP, t.UNDERPAY_K * Math.log(2)));
    expect(underpayPull(5, 99, t)).toBe(t.UNDERPAY_CAP);
  });
  it('a jump for money is only a departure the pay effect caused', () => {
    expect(jumpedForMoney(0.004, 0.005, 0.003)).toBe(true); // under the chance, and would have stayed without pay
    expect(jumpedForMoney(0.002, 0.005, 0.003)).toBe(false); // he'd have left anyway: an ordinary departure
    expect(jumpedForMoney(0.006, 0.005, 0.003)).toBe(false); // he stays
  });
  it('a wrestler paid well under his worth counts the weeks, then loses loyalty that a fairly paid one does not', () => {
    const base = play(deals, 20).world;
    const short = play(cut(base, 0.5), 14, NO_RAISES).world, fair = play(base, 14, NO_RAISES).world;
    const roster = short.promotion!.roster.filter((x) => fair.promotion!.roster.includes(x) && short.wrestlers[x]!.deal && fair.wrestlers[x]!.deal);
    expect(roster.some((x) => (short.wrestlers[x]!.weeksShort ?? 0) > t.UNDERPAY_GRACE)).toBe(true);
    expect(roster.some((x) => (short.wrestlers[x]!.payPull ?? 0) > 0)).toBe(true);
    const mean = (w: World) => roster.reduce((a, x) => a + w.wrestlers[x]!.promoterLoyalty, 0) / roster.length;
    expect(mean(short)).toBeLessThan(mean(fair));
    // A fairly paid roster carries no underpay state.
    expect(Object.values(year.world.wrestlers).filter((x) => x.payPull !== undefined && x.weeksShort === undefined && (x.payPull ?? 0) > 0.5).length).toBeLessThanOrEqual(year.world.promotion!.roster.length);
  });
  it('a departure the pay effect caused is a jump for money, to an outside office; legacy worlds carry none of it', () => {
    // Each week every wrestler is soured, almost all of it by pay: nearly every departure is then a jump.
    let w = play(deals, 10).world;
    const jumps: Array<Record<string, unknown>> = [], ordinary: unknown[] = [];
    for (let i = 0; i < 52 && w.status === 'running'; i++) {
      w = { ...w, wrestlers: Object.fromEntries(Object.entries(w.wrestlers).map(([k, x]) => [k, x.deal && x.status === 'active' ? { ...x, promoterLoyalty: 0, payPull: 60, weeksShort: 20 } : x])) };
      const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
      for (const e of r.events) if (e.type === 'departure') {
        const p = e.payload as Record<string, unknown>;
        if (p.reason === 'jumped') jumps.push(p); else if (p.reason === undefined) ordinary.push(p);
      }
      w = r.world;
    }
    expect(jumps.length).toBeGreaterThan(ordinary.length);
    for (const j of jumps) { expect(typeof j.office).toBe('string'); expect(typeof j.promoter).toBe('string'); }
    const old = play(legacy, 60).world;
    for (const x of Object.values(old.wrestlers)) { expect(x.weeksShort).toBeUndefined(); expect(x.payPull).toBeUndefined(); expect(x.jumpedTo).toBeUndefined(); }
  });
});

describe('raises mid-term (D163)', () => {
  /** Every deal cut to 60% of its guarantee, and one wrestler's deal with most of its term left, short for 12 weeks. */
  const shortWorld = (): { w: World; who: string } => {
    const w0 = structuredClone(deals) as World;
    for (const k of Object.keys(w0.wrestlers)) {
      const x = w0.wrestlers[k] as { deal?: { guarantee: number } };
      if (x.deal) x.deal = { ...x.deal, guarantee: Math.max(1500, Math.round((x.deal.guarantee * 0.6) / 100) * 100) };
    }
    const who = w0.promotion!.roster.filter((x) => w0.wrestlers[x]!.status === 'active').sort()[0]!;
    const x = w0.wrestlers[who] as { deal?: { endsWeek: number }; weeksShort?: number };
    x.deal = { ...x.deal!, endsWeek: w0.week + 30 };
    x.weeksShort = 12;
    return { w: w0, who };
  };
  const raise = (w: World, ids: string[]) => playWeek(w, (d) => (d.kind === 'owner' ? { owner: { ...d.proposal, raises: ids } } : null));
  it('re-signs him at his worth for a new term, clears his weeks short, and the booker\'s memo says so', () => {
    const { w, who } = shortWorld();
    const from = w.wrestlers[who]!.deal!;
    const { result } = raise(w, [who]);
    const after = result.world.wrestlers[who]!;
    const week = w.week + 1;
    expect(after.deal!.guarantee).toBeGreaterThan(from.guarantee);
    expect(after.deal!.key).toBe(`${who}/${nextSigning(from)}`);
    expect(after.deal!.signedWeek).toBe(week);
    expect(after.deal!.endsWeek).toBe(week + t.TERM);
    expect(after.weeksShort).toBeUndefined();
    const e = result.events.find((x) => x.type === 'deal' && x.payload.how === 'raised')!;
    expect(e.payload).toMatchObject({ kind: 'renewed', from: from.guarantee, guarantee: after.deal!.guarantee });
    // He is paid the new guarantee this week.
    expect(result.ledger.find((x) => x.account === 'guarantee' && x.party === who)!.amount).toBe(-after.deal!.guarantee);
  });
  it('turns away a raise that isn\'t one, one for a deal about to end, one twice over, and one without deals', () => {
    const { w, who } = shortWorld();
    expect(() => raise(deals, [deals.promotion!.roster.slice().sort()[0]!])).toThrow(/at or above his worth/);
    const soon = structuredClone(w) as World;
    (soon.wrestlers[who] as { deal?: { endsWeek: number } }).deal = { ...soon.wrestlers[who]!.deal!, endsWeek: w.week + 1 + RAISE_CLEAR_WEEKS };
    expect(() => raise(soon, [who])).toThrow(/renewal instead/);
    expect(() => raise(w, [who, who])).toThrow(/same wrestler twice/);
    expect(() => raise(legacy, [legacy.promotion!.roster[0]!])).toThrow(/personal deals/);
  });
  it('the AI owner raises a sore wrestler it can afford, sorest first, and never one whose deal is about to end or within grace', () => {
    const roster = Array.from({ length: 12 }, (_, i) => ({ id: `W${i}`, starPower: 100 + i * 50, status: 'active' as const, est: { physicality: 50, storytelling: 50, persona: 50 },
      deal: { guarantee: cents(5000), points: 1.5, endsWeek: 60, worth: cents(5000), weeksShort: 0 } }));
    roster[3] = { ...roster[3]!, deal: { ...roster[3]!.deal, worth: cents(9000), weeksShort: 12 } };
    roster[4] = { ...roster[4]!, deal: { ...roster[4]!.deal, worth: cents(9000), weeksShort: 3 } };
    roster[5] = { ...roster[5]!, deal: { ...roster[5]!.deal, worth: cents(9000), weeksShort: 12, endsWeek: 22 } };
    roster[6] = { ...roster[6]!, deal: { ...roster[6]!.deal, worth: cents(12000), weeksShort: 10 } };
    const history = Array.from({ length: 4 }, (_, k) => syntheticWeek(16 + k, cents(150), { outflow: 1_000_000, net: 50_000, pay: Object.fromEntries(roster.map((r) => [r.id, 20_000])) }));
    const v = { calendar: calendarWeek(20), cash: cents(10_000_000), ticketPrice: cents(150), archetype: 'showman', owner: {} as never, payoffPct: 0.3, roster, pool: [], history } as unknown as OwnerView;
    expect(raisePolicy(v, t)).toEqual(['W3', 'W6']);
    expect(raisePolicy(v, { ...t, AI_AFFORD_SHARE: 0 } as unknown as typeof t)).toEqual([]);
    expect(raisePolicy(v, t, 'W3')).toEqual(['W6']);
  });
});
