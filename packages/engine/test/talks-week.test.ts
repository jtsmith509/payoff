/**
 * Salary talks in a played week (D253, I523): the letter opens with his ask and his reasons, an offer he won't take gets
 * his last price, an insult gets nothing, and what he signed for is what he remembers. Careers without the rule don't change.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, TALKS, autoWeek, cents, createDraftWorld, draftContracts, generateDraftPool, officeDraft, offerablePoints, safeOpening, stepWeek, takeProposal, worldHash,
  type Decision, type RenewalAnswer, type StepResult, type WeekAnswers, type World,
} from '../src/index';

const c = loadPinnedConstants(), economy = { version: 2, talks: 1 } as const;
const pool = generateDraftPool({ seed: 5, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c), contracts = draftContracts(pool, c, economy)!;
const start = createDraftWorld(pool, officeDraft(pool, 'booker', contracts), c, { economy });
const due = (w: World) => w.promotion!.roster.filter((x) => w.wrestlers[x]!.status === 'active' && (w.wrestlers[x]!.deal?.endsWeek ?? 999) <= w.week + 1);
const first = (() => { let w = start; while (!due(w).length) w = autoWeek(w, c).world; return w; })();

type Renewal = Extract<Decision, { kind: 'renewal' }>;
const letter = (answers: WeekAnswers = {}): Renewal => {
  const r = stepWeek(first, c, answers);
  if (r.kind !== 'decision' || r.decision.kind !== 'renewal') throw new Error(`expected a renewal, got ${r.kind}`);
  return r.decision;
};
const open = letter(), who = open.situation.wrestlerId, ask = open.situation.ask;
/** The same share off both halves of his ask. */
const less = (share: number): RenewalAnswer => ({ kind: 'counter', guarantee: cents(Math.round((ask.guarantee * (1 - share)) / 100) * 100), points: offerablePoints(ask.points * (1 - share)) });
const finish = (answers: WeekAnswers): Extract<StepResult, { kind: 'done' }>['result'] => {
  for (let a = answers, i = 0; i < 30; i++) {
    const r = stepWeek(first, c, a);
    if (r.kind === 'done') return r.result;
    if (r.kind !== 'decision') throw new Error(r.kind + ('message' in r ? `: ${r.message}` : ''));
    a = takeProposal(a, r.decision);
  }
  throw new Error('the week never finished');
};
const on = (a: RenewalAnswer): WeekAnswers => ({ renewals: { [open.key]: a } });
const settled = (r: ReturnType<typeof finish>) => r.events.find((e) => e.type === 'deal' && e.participants.includes(who) && e.payload.kind !== 'ending')!.payload;

describe('salary talks in the week', () => {
  it('opens with his ask, his reasons and what a point has paid him', () => {
    expect(first.economy).toEqual(economy);
    expect(open.situation.talk).toMatchObject({ short: false });
    expect(open.situation.talk!.perPoint).toBeGreaterThan(0);
    expect(open.situation.last).toBeUndefined();
    expect(first.wrestlers[who]!.deal).toMatchObject({ since: 0 });
  });
  it('names his last price when an offer falls short, the same whatever was offered', () => {
    const prices = [0.18, 0.2, 0.22].map((s) => letter(on(less(s))));
    for (const d of prices) {
      expect(d.key).toBe(open.key);
      expect(d.situation.last!.price).toEqual(prices[0]!.situation.last!.price);
      expect(['accept', 'let_go']).toContain(d.proposal.kind);
    }
    const p = prices[0]!.situation.last!.price;
    expect(p.guarantee).toBeLessThan(ask.guarantee);
    expect(p.guarantee).toBeGreaterThan(0.8 * ask.guarantee);
  });
  it('signs at that price or goes, on one word, and a dollar under his ask never loses him', () => {
    const short = less(0.2) as Extract<RenewalAnswer, { kind: 'counter' }>, price = letter(on(short)).situation.last!.price;
    const paid = finish(on({ ...short, last: 'pay' })), gone = finish(on({ ...short, last: 'let_go' }));
    expect(paid.world.wrestlers[who]!.deal).toMatchObject({ guarantee: price.guarantee, points: price.points });
    expect(settled(paid)).toMatchObject({ kind: 'renewed', how: 'countered', offer: { guarantee: short.guarantee }, last: price });
    expect(settled(gone)).toMatchObject({ kind: 'not_renewed', how: 'let_go', last: price });
    expect(autoWeek(gone.world, c).world.promotion!.roster).not.toContain(who); // he works the week out, as advertised
    const dollar = finish(on({ kind: 'counter', guarantee: cents(ask.guarantee - 100), points: ask.points }));
    expect(settled(dollar)).toMatchObject({ kind: 'renewed', how: 'countered' });
    expect(settled(dollar)).not.toHaveProperty('last');
  });
  it('walks out over an insult, and never at the safe opening', () => {
    const gone = finish(on(less(0.5)));
    expect(settled(gone)).toMatchObject({ kind: 'not_renewed', how: 'refused' });
    expect(autoWeek(gone.world, c).world.promotion!.roster).not.toContain(who); // he works the week out, as advertised
    expect(letter(on(less(safeOpening(TALKS[1]) - 0.01))).situation.last).toBeDefined();
  });
  it('remembers what he signed for: glad at his ask, sore by the cut, and never how the talks went', () => {
    const asked = finish(on({ kind: 'accept' })).world.wrestlers[who]!;
    const short = less(0.2) as Extract<RenewalAnswer, { kind: 'counter' }>, price = letter(on(short)).situation.last!.price;
    const named = finish(on({ ...short, last: 'pay' })), straight = finish(on({ kind: 'counter', ...price }));
    const beaten = named.world.wrestlers[who]!;
    expect(asked.deal!.cut).toBe(0);
    expect(beaten.deal!.cut).toBeGreaterThan(0.01);
    expect(asked.promoterLoyalty).toBeGreaterThan(beaten.promoterLoyalty);
    expect(named.world.wrestlers).toEqual(straight.world.wrestlers);
    expect(named.world.promotion).toEqual(straight.world.promotion);
  });
  it('reads the books as the week opened, so one letter\'s answer never changes the next', () => {
    // A second man's contract runs out the same week; his letter is opened after the first is answered.
    const other = first.promotion!.roster.find((id) => { const x = first.wrestlers[id]!; return id !== who && x.status === 'active' && x.deal !== undefined && x.deal.key > first.wrestlers[who]!.deal!.key; })!;
    const both = { ...first, wrestlers: { ...first.wrestlers, [other]: { ...first.wrestlers[other]!, deal: { ...first.wrestlers[other]!.deal!, endsWeek: first.week + 1 } } } } as World;
    const next = (a: RenewalAnswer) => {
      let answers = on(a);
      for (let r = stepWeek(both, c, answers); ; r = stepWeek(both, c, answers)) {
        if (r.kind !== 'decision') throw new Error(r.kind);
        if (r.decision.kind === 'renewal' && r.decision.situation.wrestlerId === other) return r.decision.situation;
        answers = takeProposal(answers, r.decision);
      }
    };
    const short = less(0.2) as Extract<RenewalAnswer, { kind: 'counter' }>;
    const seen = [next({ kind: 'accept' }), next({ ...short, last: 'pay' }), next(less(0.5)), next({ kind: 'let_go' })];
    for (const x of seen) { expect(x.ask).toEqual(seen[0]!.ask); expect(x.talk).toEqual(seen[0]!.talk); expect(x.mood).toBe(seen[0]!.mood); }
  });
  it('turns away an answer that is neither, and half a year where it isn\'t open', () => {
    expect(stepWeek(first, c, on({ kind: 'counter', guarantee: ask.guarantee, points: ask.points }))).toMatchObject({ kind: 'invalid', key: open.key });
    expect(stepWeek(first, c, on({ ...(less(0.05) as Extract<RenewalAnswer, { kind: 'counter' }>), weeks: 26 }))).toMatchObject({ kind: 'invalid', key: open.key });
  });
  it('gives a man the office signs a match within four weeks', () => {
    let w = start;
    const waits: number[] = [];
    const since = new Map<string, number>();
    while (w.week < 104) {
      const r = autoWeek(w, c), on = new Set(r.world.history.at(-1)!.shows.flatMap((s) => s.lineup.flatMap((m) => [...m.wrestlers])));
      for (const e of r.events) if (e.type === 'hire') since.set(String(e.payload.wrestlerId), r.world.week);
      for (const [id, wk] of since) if (on.has(id)) { waits.push(r.world.week - wk); since.delete(id); }
      w = r.world;
    }
    for (const [id, wk] of since) if (w.promotion!.roster.includes(id) && w.wrestlers[id]!.status === 'active') waits.push(w.week - wk);
    expect(waits.length).toBeGreaterThan(5);
    expect(Math.max(...waits)).toBeLessThan(4);
  });
  it('plays by the office\'s proposals as a delegated career does', () => {
    let a = first, b = first;
    for (let i = 0; i < 8; i++) {
      let answers: WeekAnswers = {};
      for (let r = stepWeek(a, c, answers); ; r = stepWeek(a, c, answers)) {
        if (r.kind === 'done') { a = r.result.world; break; }
        if (r.kind !== 'decision') throw new Error(r.kind);
        answers = takeProposal(answers, r.decision);
      }
      b = autoWeek(b, c).world;
    }
    expect(worldHash(a)).toBe(worldHash(b));
  });
});
