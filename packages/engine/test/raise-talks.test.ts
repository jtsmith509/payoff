/**
 * Answering a man who asks for a raise (D257, I523): pay him his worth, offer less, or say no. He stays on his deal
 * whatever you say, and he remembers it. Being left short is remembered too, so saying nothing is never the cheap way out.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, PAYROLL, RAISE_CLEAR_WEEKS, RULESET_VERSION, STANDARD_SCENARIO, TALKS, askFor, autoWeek, canCarry, cents, createDraftWorld, draftContracts, generateDraftPool, officeDraft, raiseReply, raiseTalk, stepWeek, takeProposal,
  type OwnerDecisions, type RaiseAnswer, type StepResult, type WeekAnswers, type World,
} from '../src/index';

const c = loadPinnedConstants(), economy = { version: 2, talks: 1 } as const, t = TALKS[1];
const pool = generateDraftPool({ seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c), contracts = draftContracts(pool, c, economy)!;
const start = createDraftWorld(pool, officeDraft(pool, 'booker', contracts), c, { economy });
const due = (w: World) => w.promotion!.roster.filter((x) => (w.wrestlers[x]!.weeksShort ?? 0) > 9 && w.wrestlers[x]!.status === 'active' && w.wrestlers[x]!.deal!.endsWeek > w.week + 10);
const sore = (() => { let w = start; while (!due(w).length && w.week < 90) w = autoWeek(w, c).world; return w; })();
const who = due(sore)[0]!, him = () => sore.wrestlers[who]!;

const finish = (from: World, change: Partial<OwnerDecisions>): Extract<StepResult, { kind: 'done' }>['result'] => {
  for (let a: WeekAnswers = {}, i = 0; i < 40; i++) {
    const r = stepWeek(from, c, a);
    if (r.kind === 'done') return r.result;
    if (r.kind !== 'decision') throw new Error(r.kind + ('message' in r ? `: ${r.message}` : ''));
    a = takeProposal(a, r.decision);
    if (r.decision.kind === 'owner') a = { ...a, owner: { ...a.owner!, ...change } };
  }
  throw new Error('the week never finished');
};
const say = (...raiseTalks: RaiseAnswer[]) => finish(sore, { raiseTalks });
const event = (r: ReturnType<typeof finish>) => r.events.find((e) => e.type === 'deal' && e.participants.includes(who) && e.payload.kind !== 'ending')?.payload;
const talk = raiseTalk(sore, c, who)!, last = talk.last(Infinity);

describe('a man who wants a raise', () => {
  it('asks for his worth, and would settle for at least half the raise', () => {
    expect(due(sore).length).toBeGreaterThan(0);
    expect(talk.ask.guarantee).toBeGreaterThan(him().deal!.guarantee);
    expect(talk.ask.reasons).toEqual([]);
    expect(last.guarantee).toBeLessThanOrEqual(talk.ask.guarantee);
    expect(last.guarantee - him().deal!.guarantee).toBeGreaterThanOrEqual(t.RAISE_HALF * (talk.ask.guarantee - him().deal!.guarantee) - 100);
  });
  it('takes an offer at his last price, names it under that, and calls an insult a no', () => {
    expect(raiseReply(talk, last, Infinity)).toEqual({ says: 'takes' });
    const cheap = { guarantee: cents(last.guarantee - 100), points: last.points };
    expect(raiseReply(talk, cheap, Infinity)).toEqual({ says: 'names', last });
    expect(raiseReply(talk, { guarantee: cents(him().deal!.guarantee + 100), points: 0.01 }, Infinity)).toEqual({ says: 'no' });
  });
});

describe('the answers in a played week', () => {
  it('no: he stays on his deal, likes you less once, and stops souring over it for a while', () => {
    const quiet = finish(sore, {}).world.wrestlers[who]!, r = say({ id: who, say: 'no' }), x = r.world.wrestlers[who]!;
    expect(x.deal).toEqual(him().deal);
    expect(x.status).toBe('active');
    expect(x.pendingDeparture).toBe(quiet.pendingDeparture);
    expect(event(r)).toMatchObject({ kind: 'no_raise', how: 'turned_down', guarantee: him().deal!.guarantee });
    expect(x.saidNo).toBe(sore.week + 1);
    // The no costs NO_SORE at once; the week's own pull over pay is put off.
    expect(x.promoterLoyalty).toBeLessThan(quiet.promoterLoyalty - t.NO_SORE + 0.1);
    expect(x.payPull! - t.NO_SORE).toBeLessThan(quiet.payPull!);
  });
  it('an offer he takes: a new year at those terms, and he remembers what he gave up', () => {
    const r = say({ id: who, say: 'offer', ...last }), x = r.world.wrestlers[who]!;
    expect(x.deal).toMatchObject({ guarantee: last.guarantee, points: last.points, signedWeek: sore.week + 1, endsWeek: sore.week + 53, power: him().starPower });
    if (last.guarantee < talk.ask.guarantee) expect(x.deal!.cut).toBeGreaterThan(0);
    expect(x.owed).toBeUndefined();
    expect(x.weeksShort).toBeUndefined();
    expect(event(r)).toMatchObject({ kind: 'renewed', how: 'raised', offer: last, from: him().deal!.guarantee });
  });
  it('an offer that falls short: his last price, paid or left', () => {
    const cheap = { guarantee: cents(last.guarantee - 100), points: last.points };
    const paid = say({ id: who, say: 'offer', ...cheap, last: 'pay' }), left = say({ id: who, say: 'offer', ...cheap, last: 'leave' }), silent = say({ id: who, say: 'offer', ...cheap });
    expect(paid.world.wrestlers[who]!.deal).toMatchObject({ guarantee: last.guarantee, points: last.points });
    expect(event(paid)).toMatchObject({ how: 'raised', offer: cheap, last });
    expect(left.world.wrestlers[who]!.deal).toEqual(him().deal);
    expect(event(left)).toMatchObject({ kind: 'no_raise', how: 'last_price', offer: cheap, last });
    expect(silent.world).toEqual(left.world); // silence is a no
    expect(left.world.wrestlers[who]!.promoterLoyalty).toBe(say({ id: who, say: 'no' }).world.wrestlers[who]!.promoterLoyalty);
  });
  it('an insult: a no, however you meant it', () => {
    const low = { guarantee: cents(him().deal!.guarantee + 100), points: 0.01 }, r = say({ id: who, say: 'offer', ...low });
    expect(event(r)).toMatchObject({ kind: 'no_raise', how: 'insult', offer: low });
    expect(r.world.wrestlers[who]!.deal).toEqual(him().deal);
  });
  it('his full worth still goes by the raise itself, and leaves him glad', () => {
    const plain = finish(sore, {}).world.wrestlers[who]!, x = finish(sore, { raises: [who] }).world.wrestlers[who]!;
    expect(x.deal).toMatchObject({ guarantee: talk.ask.guarantee, points: talk.ask.points, cut: 0 });
    expect(x.promoterLoyalty).toBeGreaterThan(plain.promoterLoyalty + t.GLAD - 0.1);
  });
  it('turns away an answer that makes no sense', () => {
    const bad = (a: RaiseAnswer, more: Partial<OwnerDecisions> = {}) => () => finish(sore, { raiseTalks: [a], ...more });
    expect(bad({ id: who, say: 'offer', guarantee: him().deal!.guarantee, points: 3 })).toThrow(/more than/);
    expect(bad({ id: who, say: 'offer', guarantee: cents(last.guarantee + 50), points: 3 })).toThrow(/whole number of dollars/);
    expect(bad({ id: who, say: 'offer', guarantee: talk.ask.guarantee, points: talk.ask.points })).toThrow(/his worth/);
    expect(bad({ id: who, say: 'no' }, { raises: [who] })).toThrow(/two answers/);
    expect(bad({ id: 'nobody', say: 'no' })).toThrow(/nobody/);
    const fine = sore.promotion!.roster.find((x) => !sore.wrestlers[x]!.weeksShort && sore.wrestlers[x]!.status === 'active' && sore.wrestlers[x]!.deal!.endsWeek > sore.week + 10)!;
    expect(bad({ id: fine, say: 'no' })).toThrow(/hasn't asked/);
  });
});

describe('what he remembers', () => {
  const x = { age: 30, perPoint: 9_000, nights: 0, mains: 0, semis: 0, openers: 0, belt: null, peer: null, weeksWith: 20, sour: false } as const, worth = { guarantee: cents(20_000), points: 3 };
  it('asks for more after a no, and after a long time left short', () => {
    const plain = askFor(worth, x, t).guarantee, no = askFor(worth, { ...x, no: true }, t), owed = askFor(worth, { ...x, owed: 40 * 5_000 }, t);
    expect(no.guarantee).toBeGreaterThan(plain);
    expect(no.reasons.map((r) => r.kind)).toEqual(['no']);
    expect(owed.guarantee).toBeGreaterThan(no.guarantee);
    expect(owed.reasons.map((r) => r.kind)).toEqual(['owed']);
    expect(askFor(worth, { ...x, no: true, owed: 1e9 }, t).guarantee).toBeLessThanOrEqual(plain * (1 + t.HAGGLE_MAX) + 100);
  });
  /** The same week, after a month of houses `times` as big. */
  const houses = (w: World, times: number): World => ({ ...w, history: w.history.map((h) => ({ ...h, shows: h.shows.map((s) => ({ ...s, gate: cents(Math.round(s.gate * times)) })) })) });
  it('counts what he was left short, week by week, once the grace is up and the money was there, and a new deal wipes it', () => {
    let w = sore; const before = w.wrestlers[who]!.owed ?? 0;
    w = finish(houses(w, 4), {}).world;
    const owed = w.wrestlers[who]!.owed!;
    expect(owed).toBeGreaterThan(before);
    expect(finish(houses(w, 4), {}).world.wrestlers[who]!.owed!).toBeGreaterThan(owed);
    expect(finish(w, { raises: [who] }).world.wrestlers[who]!.owed).toBeUndefined();
  });
  it('holds nothing against a promotion that couldn\'t have paid him, or a deal about to come up anyway', () => {
    const before = him().owed;
    expect(finish(houses(sore, 0.1), {}).world.wrestlers[who]!.owed).toBe(before);
    const ending: World = { ...sore, wrestlers: { ...sore.wrestlers, [who]: { ...him(), deal: { ...him().deal!, endsWeek: sore.week + 1 + RAISE_CLEAR_WEEKS } } } };
    expect(finish(houses(ending, 4), {}).world.wrestlers[who]!.owed).toBe(before);
  });
  it('the office gives a raise exactly when the last month could carry it', () => {
    const h = sore.history.slice(-4), t2 = PAYROLL[2];
    expect(canCarry(h.slice(1), 0, t2)).toBe(false);
    expect(canCarry(houses(sore, 4).history, 1_000, t2)).toBe(true);
    expect(canCarry(houses(sore, 0.1).history, 1_000, t2)).toBe(false);
  });
  it('changes nothing in a career without the talks', () => {
    const old = createDraftWorld(pool, officeDraft(pool, 'booker', contracts), c, { economy: { version: 2 } });
    let w = old; for (let i = 0; i < 40; i++) w = autoWeek(w, c).world;
    expect(Object.values(w.wrestlers).some((y) => y.owed !== undefined || y.saidNo !== undefined)).toBe(false);
    expect(raiseTalk(w, c, w.promotion!.roster[0]!)).toBeNull();
    expect(() => finish(w, { raiseTalks: [{ id: w.promotion!.roster[0]!, say: 'no' }] })).toThrow(/salary talks/);
  });
});
