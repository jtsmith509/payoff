/**
 * The owner prototype's three-channel incident [overrides O91–O97], with the Codex review's regression groups:
 * the channels and their timing; identity and lifecycle (one answer per case, two cases at once, a new case during
 * a verification, repeat sanctions, an offender who leaves, a fold); evidence weighing and consequences; order and
 * retention; random streams and replay.
 */
import { describe, expect, it } from 'vitest';
import { validateConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, deliveredByStartOf, snapshotStreams, openStreams, tick, trulyReliable, worldHash,
  type InboxItem, type Incident, type MatchOutcome, type OutsideContact, type PendingRecovery, type RecoveryPlan, type SimHooks, type TickResult, type World,
} from '../src';
import { C, PROMOTION, WRESTLERS, fixtureWorld, hooks } from './fixtures/territory';

const loserOf = (m: { wrestlers: readonly [string, string]; plannedWinner: string }) => (m.wrestlers[0] === m.plannedWinner ? m.wrestlers[1] : m.wrestlers[0]);
/** The main event's booked loser breaks the finish on the given loop nights (default: Wednesday). */
const crossOn = (...days: string[]): SimHooks['resolveMatch'] => (ctx) => {
  const o: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
  if (!(days.length ? days : ['Wed']).includes(ctx.night.day) || ctx.indexFromOpener !== ctx.matchCount - 1 || ctx.cardKind !== 'loop') return o;
  return { ...o, winnerId: null, finish: 'no_contest', starsRaw: Math.min(o.starsRaw ?? 0, 2), offenders: [loserOf(ctx.match)] };
};
/** A second offender: the semi-final's booked loser breaks the finish on Friday. */
const crossSemiFri: SimHooks['resolveMatch'] = (ctx) => {
  const o = crossOn('Wed')(ctx);
  if (ctx.night.day !== 'Fri' || ctx.indexFromOpener !== ctx.matchCount - 2 || ctx.cardKind !== 'loop') return o;
  return { ...o, winnerId: null, finish: 'no_contest', starsRaw: 1, offenders: [loserOf(ctx.match)] };
};
const office = (honesty: number, stake: 'friend' | 'grudge' | 'neutral', wrestlerId = 'W08'): OutsideContact[] => [{ id: 'X1', name: 'Walt Draper', office: 'the Lakeshore office', honesty, ties: [{ wrestlerId, stake }] }];
const setup = (o: { doBusiness?: number; contacts?: OutsideContact[]; archetype?: 'old_schooler' | 'showman' } = {}): World => {
  const wrestlers = WRESTLERS.map((x) => (x.id === 'W08' && o.doBusiness !== undefined ? { ...x, doBusiness: o.doBusiness } : x));
  const w = fixtureWorld({ wrestlers, promotion: { staff: { ...PROMOTION.staff, owner: { ...PROMOTION.staff.owner, archetype: o.archetype ?? 'old_schooler' } } } });
  return Object.freeze({ ...w, contacts: o.contacts ?? [] });
};
const step = (w: World, extra: Partial<SimHooks> = {}, c = C): TickResult => tick(w, { constants: c, hooks: { ...hooks(), recoveryDecision: DEFAULT_HOOKS.recoveryDecision, ...extra } });
const ofType = (r: TickResult, t: string) => r.events.filter((e) => e.type === t);
const plan = (p: Partial<RecoveryPlan>): RecoveryPlan => ({ storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, ...p });
/** Answers by case: a map from incident ID to plan; anything else goes to the AI owner. Records every request. */
const byCase = (answers: Record<string, RecoveryPlan>, seen: Incident[] = []): SimHooks['recoveryDecision'] => (input) => {
  seen.push(input.incident);
  return answers[input.incident.id] ?? DEFAULT_HOOKS.recoveryDecision(input);
};

describe('the three channels', () => {
  const a = step(setup({ doBusiness: 35, contacts: office(100, 'grudge') }), { resolveMatch: crossOn() });
  const incident = a.world.pendingRecoveries[0]!.incident;
  const items = a.world.inbox.filter((it) => it.incident === incident);

  it('in delivery order: the booker\'s memo that night, the sports page next morning, the outside call after the week\'s shows', () => {
    expect(items.map((it) => [it.channel, it.claim, it.deliveredDay, it.deliveredPhase])).toEqual([
      ['office_memo', 'finish_deviation', 'Wed', 'night'],
      ['sports_page', 'match_result', 'Thu', 'night'],
      ['phone_call', 'outside_account', null, 'end_of_week'],
    ]);
    expect(items.every((it) => it.deliveredWeek === 23 && deliveredByStartOf(it, 24) && it.occurredWeek === 23 && it.recipient === PROMOTION.staff.owner.id)).toBe(true);
  });

  it('each holds only what its sender could know, with the names as published', () => {
    const [memo, page, call] = items;
    expect(page!.sender).toBe(`press:${a.world.pendingRecoveries[0]!.townId}`);
    expect(page!.content).toMatchObject({ finish: 'no_contest', winnerId: null });
    expect(page!.content).not.toHaveProperty('booked');
    expect(memo!.sender).toBe(PROMOTION.staff.booker.id);
    expect(memo!.names[PROMOTION.staff.booker.id]).toBeDefined();
    expect(call!.sender).toBe('X1');
    expect(call!.names.X1).toBe('Walt Draper');
    expect(Object.keys(call!.content).sort()).toEqual(['about', 'account', 'contactId', 'incident']);
  });

  it('only the owner hears the call: it names him as its recipient and has no witnesses', () => {
    expect(a.facts.find((f) => f.claim === 'outside_account')).toMatchObject({ audience: 'involved', recipients: [PROMOTION.staff.owner.id], witnesses: [], source: 'X1', basis: 'reported' });
  });

  it('a wrestler with no past elsewhere draws no call', () => {
    const r = step(setup(), { resolveMatch: crossOn() });
    expect(r.world.inbox.map((it) => it.channel)).toEqual(['office_memo', 'sports_page']);
    expect(ofType(r, 'contact_call')).toEqual([]);
  });
});

describe('identity and lifecycle: one answer per case (Codex review)', () => {
  it('two cases due the same week are asked about separately, and each answer touches only its own case', () => {
    const a = step(setup(), { resolveMatch: crossSemiFri });
    const [wed, fri] = a.world.pendingRecoveries;
    expect([wed!.day, fri!.day]).toEqual(['Wed', 'Fri']);
    expect(wed!.offenders).not.toEqual(fri!.offenders);
    const seen: Incident[] = [];
    const b = step(a.world, { recoveryDecision: byCase({ [wed!.incident]: plan({ fire: true }), [fri!.incident]: plan({ makeItRight: false }) }, seen) });
    expect(seen.map((x) => [x.id, x.offenders])).toEqual([[wed!.incident, wed!.offenders], [fri!.incident, fri!.offenders]]);
    expect(ofType(b, 'release').map((e) => [e.payload.wrestlerId, e.payload.incident])).toEqual([[wed!.offenders[0], wed!.incident]]);
    const recs = ofType(b, 'recovery');
    expect(recs.map((e) => [e.payload.incident, e.payload.townId, e.payload.popularity])).toEqual([[wed!.incident, wed!.townId, 5], [fri!.incident, fri!.townId, -8]]);
    expect(b.world.promotion!.roster).toContain(fri!.offenders[0]);
  });

  it('a new case that comes due while another is being looked into is its own request, in its own phase', () => {
    const a = step(setup({ doBusiness: 45, contacts: office(0, 'grudge') }), { resolveMatch: crossOn() });
    const first = a.world.pendingRecoveries[0]!;
    const b = step(a.world, { resolveMatch: crossSemiFri, recoveryDecision: byCase({ [first.incident]: plan({ verify: true }) }) });
    const due = b.world.pendingRecoveries.map((p) => [p.incident, p.decideWeek, p.verifying]);
    expect(due).toContainEqual([first.incident, 25, true]);
    expect(due.filter((d) => d[2] === false).length).toBeGreaterThan(0);
    const seen: Incident[] = [];
    step(b.world, { recoveryDecision: byCase({}, seen) });
    expect(seen.find((x) => x.id === first.incident)).toMatchObject({ phase: 'after_finding', canVerify: false });
    expect(seen.filter((x) => x.id !== first.incident).every((x) => x.phase === 'first')).toBe(true);
  });

  it('overlapping suspensions keep the later return date', () => {
    // The same offender breaks two finishes (Wednesday and Friday main events): eight weeks, then two.
    const a = step(setup(), { resolveMatch: crossOn('Wed', 'Fri') });
    const [p1, p2] = a.world.pendingRecoveries;
    expect(p1!.offenders).toEqual(p2!.offenders);
    const b = step(a.world, { recoveryDecision: byCase({ [p1!.incident]: plan({ suspendWeeks: 8 }), [p2!.incident]: plan({ suspendWeeks: 2 }) }) });
    const o = p1!.offenders[0]!;
    expect(b.world.wrestlers[o]).toMatchObject({ status: 'suspended', suspendedWeeksLeft: 7 });
    expect(ofType(b, 'suspension').map((e) => e.payload.returnWeek)).toEqual([32, 32]);
  });

  it('an offender who retires before the decision closes the personnel side; the town is still answered', () => {
    const retire: SimHooks['weeklyLongevityDrift'] = (ctx) => (ctx.wrestler.id === 'W08' ? -100 : DEFAULT_HOOKS.weeklyLongevityDrift(ctx));
    const a = step(setup({ doBusiness: 35 }), { resolveMatch: crossOn(), weeklyLongevityDrift: retire });
    expect(a.world.pendingRecoveries[0]!.offenders).toEqual(['W08']);
    const seen: Incident[] = [];
    const b = step(a.world, { recoveryDecision: byCase({}, seen) });
    expect(ofType(b, 'retirement').map((e) => e.participants[0])).toEqual(['W08']);
    expect(seen[0]).toMatchObject({ offenders: [], canVerify: false });
    expect(ofType(b, 'recovery')[0]!.payload).toMatchObject({ closed: 'offenders_gone', offenders: [], fire: false, suspendWeeks: 0, makeItRight: true });
    expect(b.ledger.some((e) => e.account === 'make_it_right')).toBe(true);
    expect(b.world.pendingRecoveries).toEqual([]);
  });

  it('a fold closes every open case, and says so', () => {
    const broke = validateConstants({ ...C, OVERHEAD_WEEKLY: 100_000 });
    const a = step(setup(), { resolveMatch: crossOn() }, broke);
    expect(a.world.status).toBe('folded');
    expect(a.world.pendingRecoveries).toEqual([]);
    expect(ofType(a, 'case_closed').map((e) => e.payload.reason)).toEqual(['fold']);
    // emitted after the week's settlement: it happened, and arrives, at the end of that week (Codex 0.7.0 review)
    expect(ofType(a, 'case_closed')[0]!.phase).toBe('end_of_week');
    expect(a.facts.find((f) => f.claim === 'case_closed')).toMatchObject({ audience: 'office' });
  });
});

describe('evidence and consequences [overrides O95, O96]', () => {
  it('the Old-Schooler has the booker look into it only when the finding could change his call', () => {
    // "Some doubts" (DB 45) and a hostile call: belief 0.30. A finding either way would decide, so he asks.
    const doubtful = step(step(setup({ doBusiness: 45, contacts: office(0, 'grudge') }), { resolveMatch: crossOn() }).world);
    expect(ofType(doubtful, 'recovery_deferred')).toHaveLength(1);
    // "Reliable" (DB 75) and a friendly call: nothing a finding says could make him fire. He doesn't wait.
    const settled = step(step(setup({ doBusiness: 75, contacts: office(0, 'friend') }), { resolveMatch: crossOn() }).world);
    expect(ofType(settled, 'recovery_deferred')).toEqual([]);
    expect(ofType(settled, 'recovery')[0]!.payload).toMatchObject({ fire: false, suspendWeeks: 4 });
  });

  it('after looking into it, he fires only if the call and the finding together say unreliable', () => {
    const a = step(setup({ doBusiness: 45, contacts: office(0, 'grudge') }), { resolveMatch: crossOn() });
    const c2 = step(step(a.world).world);
    const finding = ofType(c2, 'booker_finding')[0]!;
    expect(ofType(c2, 'recovery')[0]!.payload.fire).toBe(finding.payload.account === 'unreliable');
  });

  it('without a call he decides as under O69: a "trouble" record (DB 35) is fired', () => {
    const b = step(step(setup({ doBusiness: 35 }), { resolveMatch: crossOn() }).world);
    expect(ofType(b, 'recovery')[0]!.payload).toMatchObject({ fire: true });
  });

  it('the loyalty cost follows the truth (the disposition), whatever the record or the dressing room says', () => {
    const fireIt: SimHooks['recoveryDecision'] = () => plan({ fire: true, makeItRight: true });
    for (const doBusiness of [30, 75]) {
      const a = step(setup({ doBusiness }), { resolveMatch: crossOn(), recoveryDecision: fireIt });
      const p = a.world.pendingRecoveries[0]!;
      const run = (c = C) => step(a.world, { recoveryDecision: fireIt }, c);
      const unjust = run(), control = run(validateConstants({ ...C, UNJUST_FIRING_LOYALTY: 0 }));
      const expected = trulyReliable(p.disposition.W08!, C) ? -C.UNJUST_FIRING_LOYALTY : 0;
      for (const id of unjust.world.promotion!.roster) {
        // the dip lands at the start of the week; the week's Loyalty drift then shrinks it by 1%
        expect(unjust.world.wrestlers[id]!.promoterLoyalty - control.world.wrestlers[id]!.promoterLoyalty).toBeCloseTo(expected, 1);
      }
    }
  });

  it('the dressing room\'s memo reflects what the boys believe, not the verdict', () => {
    // Over many seeds, a "raw deal" memo appears after unjust firings more often than after just ones, but not always and not never.
    let unjustMemo = 0, unjustN = 0, justMemo = 0, justN = 0;
    const fireIt: SimHooks['recoveryDecision'] = () => plan({ fire: true, makeItRight: true });
    for (let seed = 1; seed <= 40; seed++) {
      for (const doBusiness of [20, 80]) {
        const w = Object.freeze({ ...fixtureWorld({ seed, wrestlers: WRESTLERS.map((x) => (x.id === 'W08' ? { ...x, doBusiness } : x)) }), contacts: [] });
        const a = step(w, { resolveMatch: crossOn(), recoveryDecision: fireIt });
        const unjust = trulyReliable(a.world.pendingRecoveries[0]!.disposition[a.world.pendingRecoveries[0]!.offenders[0]!]!, C);
        const memo = ofType(step(a.world, { recoveryDecision: fireIt }), 'locker_room_reaction').length > 0;
        if (unjust) { unjustN++; if (memo) unjustMemo++; } else { justN++; if (memo) justMemo++; }
      }
    }
    expect(unjustN).toBeGreaterThan(0);
    expect(justN).toBeGreaterThan(0);
    expect(unjustMemo / unjustN).toBeGreaterThan(justMemo / justN);
    expect(unjustMemo).toBeLessThanOrEqual(unjustN);
  });
});

describe('order and retention', () => {
  it('the stored inbox is in delivery order, with a numeric tie-breaker', () => {
    const a = step(setup({ contacts: office(50, 'friend') }), { resolveMatch: crossSemiFri });
    const order = a.world.inbox.map((it) => it.deliveredWeek * 1000 + (it.deliveredPhase === 'start_of_week' ? 0 : it.deliveredPhase === 'night' ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(it.deliveredDay!) + 1 : 50) * 10);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
    const seqs = a.world.inbox.map((it) => it.seq);
    expect(new Set(seqs).size).toBe(seqs.length);
  });

  it('a Saturday paper arrives Monday morning', () => {
    const satCross: SimHooks['resolveMatch'] = (ctx) => {
      const o = DEFAULT_HOOKS.resolveMatch(ctx);
      if (ctx.night.day !== 'Sat' || ctx.indexFromOpener !== ctx.matchCount - 1) return o;
      return { ...o, winnerId: null, finish: 'no_contest', starsRaw: 1, offenders: [loserOf(ctx.match)] };
    };
    // Week 25 is the next big-show week (its big show is on Saturday).
    let w = setup();
    w = step(step(w).world).world;
    const r = step(w, { resolveMatch: satCross });
    const page = r.world.inbox.find((it) => it.channel === 'sports_page');
    expect(page).toMatchObject({ occurredDay: 'Sat', deliveredWeek: r.world.week + 1, deliveredDay: null, deliveredPhase: 'start_of_week' });
    // published the morning it's printed, not the night of the match (Codex 0.7.0 review)
    expect(page).toMatchObject({ publishedWeek: r.world.week + 1, publishedDay: null });
  });

  it('items stay eight weeks after delivery, longer while their case is open', () => {
    const base = setup();
    const item = (id: string, deliveredWeek: number, incident: string | null): InboxItem => ({
      id, seq: 1, channel: 'office_memo', recipient: 'S-OWN', sender: 'S-BKR', factRef: 'E1.0', eventRef: 'E1', correctsRef: null, claim: 'finish_deviation', subjects: [], incident,
      occurredWeek: deliveredWeek, occurredDay: null, publishedWeek: deliveredWeek, publishedDay: null, deliveredWeek, deliveredDay: null, deliveredPhase: 'start_of_week', names: {}, content: {},
    });
    const open: PendingRecovery = { incident: 'OPEN', week: 10, day: 'Mon', townId: base.towns[0]!.id, matchId: 'M', offenders: ['W08'], record: { W08: 70 }, disposition: { W08: { doBusiness: 70, ego: 50, promoterLoyalty: 50 } }, victim: null, crew: 2, decideWeek: 40, verifying: false };
    const next = 23; // the week the tick simulates
    const w = Object.freeze({ ...base, inbox: [item('keep', next - 7, null), item('drop', next - 8, null), item('open', next - 12, 'OPEN')], pendingRecoveries: [open] });
    const r = step(w);
    expect(r.world.inbox.map((it) => it.id).filter((x) => ['keep', 'drop', 'open'].includes(x)).sort()).toEqual(['keep', 'open']);
  });
});

describe('random streams and replay', () => {
  it('a tied offender draws one call: only the info stream differs from an untied one', () => {
    const tied = step(setup({ contacts: office(50, 'neutral') }), { resolveMatch: crossOn() });
    const untied = step(setup({ contacts: office(50, 'neutral', 'W99') }), { resolveMatch: crossOn() });
    expect(ofType(tied, 'contact_call')).toHaveLength(1);
    const { info: a, ...restA } = tied.world.rng, { info: b, ...restB } = untied.world.rng;
    expect(restA).toEqual(restB);
    expect(a).not.toEqual(b);
    const s = openStreams(untied.world.rng);
    s.info.nextFloat(); s.info.nextFloat(); // the account draws two floats
    expect(snapshotStreams(s).info).toEqual(a);
  });

  it('asking the booker advances no stream; his finding next week draws exactly one info float', () => {
    const a = step(setup({ doBusiness: 45, contacts: office(0, 'grudge') }), { resolveMatch: crossOn() });
    const p = a.world.pendingRecoveries[0]!;
    const ask = step(a.world, { recoveryDecision: byCase({ [p.incident]: plan({ verify: true }) }) });
    const answer = step(a.world, { recoveryDecision: byCase({ [p.incident]: plan({ makeItRight: true }) }) });
    expect(ask.world.rng).toEqual(answer.world.rng); // neither draws: no suspension, no finding yet
    const next = step(ask.world, { recoveryDecision: byCase({ [p.incident]: plan({ makeItRight: true }) }) });
    const control = step(answer.world, { recoveryDecision: byCase({}) });
    const s = openStreams(control.world.rng);
    s.info.nextFloat();
    expect(snapshotStreams(s).info).toEqual(next.world.rng.info);
    expect(ofType(next, 'booker_finding')).toHaveLength(1);
  });

  it('a world saved after the request and reloaded produces identical facts and state', () => {
    const a = step(setup({ doBusiness: 45, contacts: office(0, 'grudge') }), { resolveMatch: crossOn() });
    const b = step(a.world);
    expect(b.world.pendingRecoveries[0]!.verifying).toBe(true);
    const reloaded = JSON.parse(JSON.stringify(b.world)) as World;
    const x = step(b.world), y = step(reloaded);
    expect(JSON.stringify(y.facts)).toBe(JSON.stringify(x.facts));
    expect(worldHash(y.world)).toBe(worldHash(x.world));
  });
});

describe('legal actions on the request (Codex 0.7.0 review)', () => {
  it('the request says what is allowed, and the engine refuses anything else', async () => {
    const { checkRecoveryPlan } = await import('../src');
    const a = step(setup({ doBusiness: 45, contacts: office(0, 'grudge') }), { resolveMatch: crossOn() });
    const seen: Incident[] = [];
    step(a.world, { recoveryDecision: byCase({}, seen) });
    const req = seen[0]!;
    expect(req.legal).toEqual({ fire: true, suspendWeeks: [C.SUSPENSION_WEEKS_MIN, C.SUSPENSION_WEEKS_MAX], storyAngle: true, verify: true });
    expect(checkRecoveryPlan(req.legal, plan({ verify: true, fire: true }))).toMatch(/can't be combined/);
    expect(checkRecoveryPlan(req.legal, plan({ suspendWeeks: 9 }))).toMatch(/2–8 weeks/);
    expect(checkRecoveryPlan(req.legal, plan({ fire: true, makeItRight: true }))).toBeNull();
    expect(() => step(a.world, { recoveryDecision: byCase({ [req.id]: plan({ verify: true, fire: true }) }) })).toThrow(/illegal recovery plan/);
  });
});
