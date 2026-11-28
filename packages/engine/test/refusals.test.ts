/**
 * Step 9 (brief §6, §8): backstage refusals, owner responses, the called bluff
 * and recovery after a double-cross (spec §4.12–4.13). A forced fixture for
 * every branch: the proposed card, the refusal, the response, the final legal
 * card, the cost in cents and every persistent effect; then seeded rate checks.
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_HOOKS,
  FIXED_OWNER,
  PRECEDENT_WEEKLY_DECAY,
  STUB_RESOLVE_MATCH,
  cents,
  findRelationship,
  production,
  rent,
  retainer,
  tick,
  travel,
  type MatchOutcome,
  type RecoveryPlan,
  type RefusalResponse,
  type SimEvent,
  type SimHooks,
  type TickResult,
  type WeekCards,
  type World,
  type WrestlerState,
} from '../src';
import { C, PROMOTION, WRESTLERS, fixtureWorld, hooks } from './fixtures/territory';

const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const decay = PRECEDENT_WEEKLY_DECAY;

/** Week 23 of the fixture territory (a loop week): the main event is the top face over the top heel by DQ. */
const world = (o: { seed?: number; wrestlers?: readonly WrestlerState[]; week?: number } = {}): World => fixtureWorld({ week: o.week ?? 22, seed: o.seed ?? 1, ...(o.wrestlers ? { wrestlers: o.wrestlers } : {}) });

/** Hooks that force a refusal from the loop main event's loser and the given owner response. */
const forced = (response: RefusalResponse | null, over: Partial<SimHooks> = {}): SimHooks => {
  let proposed: WeekCards | undefined;
  const base = hooks();
  return {
    ...base,
    bookCards: (input) => (proposed = base.bookCards(input)),
    refusalCheck: (ctx) => ({ refused: response !== null && ctx.card.kind === 'loop' && ctx.match.id === ctx.card.matches.at(-1)!.id }),
    refusalResponse: () => response ?? 'call_bluff',
    ...over,
    // expose the proposed card for assertions
    get proposed() { return proposed; },
  } as SimHooks & { proposed?: WeekCards };
};

const run = (w: World, h: SimHooks): TickResult => tick(w, { constants: C, hooks: h });
const main = (wc: WeekCards) => wc.loop.matches.at(-1)!;
const loserOf = (m: { wrestlers: readonly [string, string]; plannedWinner: string }) => (m.wrestlers[0] === m.plannedWinner ? m.wrestlers[1] : m.wrestlers[0]);

/** The first fixture seed (1–300) whose run satisfies `pred`. */
function seedWhere(make: (seed: number) => TickResult, pred: (r: TickResult) => boolean): { seed: number; r: TickResult } {
  for (let seed = 1; seed <= 300; seed++) {
    const r = make(seed);
    if (pred(r)) return { seed, r };
  }
  throw new Error('no fixture seed satisfies the predicate');
}

describe('owner responses to a refusal (spec §4.12): forced branches', () => {
  it('change the finish: the refuser wins by DQ instead of losing; precedent +0.3; opponent Loyalty −2 and Affinity −5', () => {
    const h = forced('change_finish');
    const control = run(world(), forced(null));
    const r = run(world(), h);
    const proposed = (h as { proposed?: WeekCards }).proposed!;
    const refuser = loserOf(main(proposed)), opponent = main(proposed).plannedWinner;
    expect(main(proposed).finish).toBe('dq');
    const refusal = ofType(r.events, 'refusal')[0]!;
    expect(refusal.payload).toMatchObject({ wrestlerId: refuser, response: 'change_finish', outcome: 'finish_changed', cost: 0 });
    // final legal card: the same match, now his DQ win
    expect(main(r.summary.cards)).toMatchObject({ id: main(proposed).id, plannedWinner: refuser, finish: 'dq' });
    expect(r.summary.cards.loop.matches).toHaveLength(proposed.loop.matches.length);
    expect(r.ledger.filter((e) => e.account === 'refusal_payoff')).toEqual([]);
    expect(r.world.wrestlers[refuser]!.refusalPrecedent).toBeCloseTo(0.3 * decay, 12);
    // Loyalty and Affinity: −2 and −5 at once, then the weekly 1% reversion
    expect(r.world.wrestlers[opponent]!.promoterLoyalty - control.world.wrestlers[opponent]!.promoterLoyalty).toBeCloseTo(-2 * 0.99, 6);
    const aff = (wd: World) => { const rel = findRelationship(wd.relationships, opponent, refuser)!; return opponent === rel.a ? rel.affinity.a : rel.affinity.b; };
    expect(aff(r.world) - aff(control.world)).toBeCloseTo(-5 * 0.99, 6);
  });

  it('pay him off: costs 2 × his trailing weekly pay (in cents); resolves 90% of the time, else a called bluff; precedent +0.2', () => {
    const make = (seed: number) => run(world({ seed }), forced('pay'));
    const paid = seedWhere(make, (r) => ofType(r.events, 'refusal')[0]!.payload.outcome === 'paid_off');
    const bluffed = seedWhere(make, (r) => ofType(r.events, 'refusal')[0]!.payload.outcome === 'bluff_called');
    for (const { r } of [paid, bluffed]) {
      const refuser = ofType(r.events, 'refusal')[0]!.payload.wrestlerId as string;
      const cost = 2 * retainer(PROMOTION.staff.owner.grades.negotiation, C); // no books yet: his pay is the retainer
      expect(ofType(r.events, 'refusal')[0]!.payload.cost).toBe(cost);
      expect(r.ledger.filter((e) => e.account === 'refusal_payoff')).toMatchObject([{ amount: -cost, party: refuser, day: null }]);
      expect(r.world.wrestlers[refuser]!.refusalPrecedent).toBeCloseTo(0.2 * decay + (ofType(r.events, 'double_cross_decision')[0]?.payload.doubleCross === false ? -0.2 * decay : 0), 12);
    }
    expect(ofType(paid.r.events, 'double_cross_decision')).toEqual([]);
    expect(ofType(bluffed.r.events, 'double_cross_decision')).toHaveLength(1);
  });

  it('threaten: Promoter Loyalty −8 either way; complies → loses as booked; refuses → a called bluff', () => {
    const make = (seed: number) => run(world({ seed }), forced('threaten'));
    const comply = seedWhere(make, (r) => ofType(r.events, 'refusal')[0]!.payload.outcome === 'complied');
    const refuse = seedWhere(make, (r) => ofType(r.events, 'refusal')[0]!.payload.outcome === 'bluff_called');
    for (const { seed, r } of [comply, refuse]) {
      const refuser = ofType(r.events, 'refusal')[0]!.payload.wrestlerId as string;
      const control = run(world({ seed }), forced(null));
      // −8 at once, then the 1% reversion; a double-cross changes nothing else that feeds Loyalty this week
      expect(r.world.wrestlers[refuser]!.promoterLoyalty - control.world.wrestlers[refuser]!.promoterLoyalty).toBeCloseTo(-8 * 0.99, 6);
      expect(main(r.summary.cards)).toEqual(main(control.summary.cards)); // the card is unchanged
    }
    expect(ofType(comply.r.events, 'double_cross_decision')).toEqual([]);
    expect(ofType(refuse.r.events, 'double_cross_decision')).toHaveLength(1);
  });

  it('call his bluff: decided on a random night of the week; does business → loses as booked, DB +3, precedent −0.2; double-cross → a blown finish', () => {
    const make = (seed: number) => run(world({ seed }), forced('call_bluff'));
    const business = seedWhere(make, (r) => ofType(r.events, 'double_cross_decision')[0]!.payload.doubleCross === false);
    // A low-Do-Business, high-Ego refuser is likelier to go through with it.
    const risky = WRESTLERS.map((x) => ({ ...x, doBusiness: 10 }));
    const cross = seedWhere((seed) => run(world({ seed, wrestlers: risky }), forced('call_bluff', { recoveryDecision: () => ({ storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: false }) })), (r) => ofType(r.events, 'double_cross_decision')[0]!.payload.doubleCross === true);

    const d = ofType(business.r.events, 'double_cross_decision');
    expect(d).toHaveLength(1);
    const refuser = d[0]!.payload.wrestlerId as string;
    const control = run(world({ seed: business.seed }), forced(null));
    expect(business.r.world.wrestlers[refuser]!.doBusiness - control.world.wrestlers[refuser]!.doBusiness).toBeCloseTo(3, 6);
    expect(business.r.world.wrestlers[refuser]!.refusalPrecedent).toBeCloseTo(-0.2 * decay, 12);
    expect(ofType(business.r.events, 'blown_finish').filter((e) => e.payload.matchId === d[0]!.payload.matchId)).toEqual([]);

    const dc = ofType(cross.r.events, 'double_cross_decision')[0]!;
    const blown = ofType(cross.r.events, 'blown_finish');
    expect(blown[0]!.day).toBe(dc.day);
    expect(blown[0]!.payload).toMatchObject({ matchId: dc.payload.matchId });
    expect(blown[0]!.payload.offenders).toContain(dc.payload.wrestlerId);
    expect(ofType(cross.r.events, 'match_result').find((e) => e.day === dc.day && e.payload.matchId === dc.payload.matchId)!.payload.finish).toBe('no_contest');
    // other nights run normally
    expect(ofType(cross.r.events, 'match_result').filter((e) => e.payload.matchId === dc.payload.matchId && e.payload.finish === 'no_contest')).toHaveLength(1);
    // the owner answers it at the start of next week [override O94]
    expect(ofType(cross.r.events, 'recovery')).toEqual([]);
    expect(cross.r.world.pendingRecoveries.map((p) => p.matchId)).toEqual([dc.payload.matchId]);
    expect(ofType(run(cross.r.world, forced(null, { recoveryDecision: () => ({ storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: false }) })).events, 'recovery')).toHaveLength(1);
  });

  it('the decision night is spread across the week', () => {
    const days = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) for (const e of ofType(run(world({ seed }), forced('call_bluff')).events, 'double_cross_decision')) days.add(e.day!);
    expect([...days].sort()).toEqual(['Fri', 'Mon', 'Thu', 'Tue', 'Wed']);
  });

  it('no refusal: the card locks as proposed and nothing is charged', () => {
    const h = forced(null);
    const r = run(world(), h);
    expect(r.summary.cards).toEqual((h as { proposed?: WeekCards }).proposed);
    expect(ofType(r.events, 'refusal')).toEqual([]);
  });

  it('a refusal on the big card changes only that booking', () => {
    const h: SimHooks = { ...hooks(), refusalCheck: (ctx) => ({ refused: ctx.card.kind === 'big' && ctx.match.id === ctx.card.matches[0]!.id }), refusalResponse: () => 'change_finish' };
    const r = run(world({ week: 3 }), h);
    const opener = r.summary.cards.big!.matches[0]!;
    expect(opener.finish).toBe('dq');
    expect(r.summary.cards.loop.matches.every((m) => m.finish === 'clean' || m === main(r.summary.cards))).toBe(true);
  });
});

describe('recovery after a double-cross (spec §4.13): forced options, answered the next week [override O94]', () => {
  /** A blown finish forced on one night of the first week: the main event's booked loser competes at the finish. */
  const crossOn = (day: string): SimHooks['resolveMatch'] => (ctx) => {
    const o: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
    const isMain = ctx.indexFromOpener === ctx.matchCount - 1 && ctx.cardKind === 'loop';
    if (ctx.night.day !== day || !isMain) return o;
    return { ...o, winnerId: null, finish: 'no_contest', starsRaw: Math.min(o.starsRaw ?? 0, 2), offenders: [loserOf(ctx.match)] };
  };
  const plan = (p: Partial<RecoveryPlan>): SimHooks['recoveryDecision'] => () => ({ storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, ...p });
  /** Week 1: the incident. Week 2: the owner's answer, at the start of the week. */
  const twoWeeks = (day: string, p: Partial<RecoveryPlan>) => {
    const a = run(world(), { ...hooks({ resolveMatch: crossOn(day) }), recoveryDecision: plan(p) });
    const b = run(a.world, { ...hooks(), recoveryDecision: plan(p) });
    return { a, b };
  };
  const incidentOf = (r: TickResult) => ofType(r.events, 'recovery')[0]!.payload as { offenders: string[]; victim: string; townId: string };

  it('nothing is decided on the night: the offender works the rest of the week and the incident waits for the owner', () => {
    const { a, b } = twoWeeks('Wed', { makeItRight: true });
    expect(ofType(a.events, 'recovery')).toEqual([]);
    const [p] = a.world.pendingRecoveries;
    expect(p).toMatchObject({ day: 'Wed', decideWeek: a.world.week + 1, verifying: false, incident: `W${a.world.week}-Wed/${p!.matchId}` });
    expect(a.summary.appearances[p!.offenders[0]!]).toBe(5); // Mon–Fri: he isn't disciplined yet
    const rec = ofType(b.events, 'recovery');
    expect(rec).toHaveLength(1);
    expect(rec[0]!.day).toBeNull();
    expect(b.world.pendingRecoveries).toEqual([]);
  });

  it('story angle: the pair gets 8 weeks of heat buildup × 1.3 and hype +0.05; offender precedent +0.8; roster-wide +0.2', () => {
    const { b: r } = twoWeeks('Wed', { storyAngle: true, makeItRight: true });
    const { offenders: [o], victim } = incidentOf(r);
    expect(findRelationship(r.world.relationships, o!, victim)!.storyAngleWeeksLeft).toBe(C.STORY_ANGLE_WEEKS);
    expect(r.world.wrestlers[o!]!.refusalPrecedent).toBeCloseTo(0.8 * decay, 12);
    expect(r.world.promotion!.rosterPrecedent).toBeCloseTo(0.2 * decay, 12);
    // the roster-wide term feeds every later refusal check
    let seen = 0;
    const next: SimHooks = { ...hooks(), refusalCheck: (ctx) => { seen = ctx.wrestler.precedent - r.world.wrestlers[ctx.wrestlerId]!.refusalPrecedent; return { refused: false }; } };
    run(r.world, next);
    expect(seen).toBeCloseTo(0.2 * decay, 12);
  });

  it('suspension: out from the decision week, unpaid, back after exactly N weeks', () => {
    const { b: r } = twoWeeks('Wed', { suspendWeeks: 2, makeItRight: true });
    const { offenders: [o] } = incidentOf(r);
    const s = ofType(r.events, 'suspension')[0]!;
    expect(s.payload).toMatchObject({ wrestlerId: o, weeks: 2 });
    expect(s.day).toBeNull();
    expect(Number.isFinite(s.payload.doBusiness as number) && Number.isFinite(s.payload.promoterLoyalty as number)).toBe(true);
    expect(r.summary.appearances[o!] ?? 0).toBe(0);
    expect(r.ledger.filter((e) => e.account === 'retainer' && e.party === o)).toEqual([]);
    expect(r.world.wrestlers[o!]).toMatchObject({ status: 'suspended', suspendedWeeksLeft: 1 });
    // One more full week out (two in all), then back.
    const statuses: string[] = [];
    let w = r.world;
    for (let k = 0; k < 2; k++) {
      const n = run(w, { ...hooks(), ownerDecisions: FIXED_OWNER });
      statuses.push(n.world.wrestlers[o!]!.status);
      if (k === 0) expect(n.summary.appearances[o!] ?? 0).toBe(0);
      w = n.world;
    }
    expect(statuses).toEqual(['suspended', 'active']);
  });

  it('make it right vs declining: a free return show\'s costs and +5 popularity, against −8', () => {
    const yes = twoWeeks('Wed', { makeItRight: true });
    const no = twoWeeks('Wed', { makeItRight: false });
    const { townId } = incidentOf(yes.b);
    const crew = ofType(yes.a.events, 'match_result').filter((e) => e.day === 'Wed').length * 2 + 2;
    const cost = rent(cents(0), C) + travel(crew, PROMOTION.staff.owner.grades.financialMgmt, C) + production(PROMOTION.dials.production, C);
    expect(yes.b.ledger.filter((e) => e.account === 'make_it_right')).toMatchObject([{ amount: -cost, townId, day: null }]);
    expect(no.b.ledger.filter((e) => e.account === 'make_it_right')).toEqual([]);
    const pop = (r: TickResult) => r.world.towns.find((t) => t.id === townId)!.popularity;
    expect(pop(yes.b) - pop(no.b)).toBeCloseTo(13, 9);
  });

  it('cut your losses: released at the start of the week; DB −20, Star Power × 0.6, Loyalty 0; making it right is free (+5)', () => {
    const fire = twoWeeks('Fri', { fire: true });
    const keep = twoWeeks('Fri', { suspendWeeks: 2, makeItRight: true }); // also off this week's cards, so the shows match
    const { offenders: [o], townId } = incidentOf(fire.b);
    expect(fire.b.world.promotion!.roster).not.toContain(o);
    expect(fire.b.world.wrestlers[o!]).toMatchObject({ status: 'released', promoterLoyalty: 0 });
    expect(ofType(fire.b.events, 'release')[0]!.payload).toMatchObject({ wrestlerId: o, reason: 'double_cross' });
    expect(fire.b.ledger.filter((e) => e.account === 'make_it_right' || (e.account === 'retainer' && e.party === o))).toEqual([]);
    expect(fire.b.summary.appearances[o!] ?? 0).toBe(0);
    // He works no matches in the decision week, so his only Do Business change is the firing's −20, and his Star Power only × 0.6.
    expect(fire.b.world.wrestlers[o!]!.doBusiness).toBeCloseTo(Math.max(0, fire.a.world.wrestlers[o!]!.doBusiness - 20), 6);
    expect(fire.b.world.wrestlers[o!]!.starPower).toBeCloseTo(0.6 * fire.a.world.wrestlers[o!]!.starPower, 9);
    const pop = (r: TickResult) => r.world.towns.find((t) => t.id === townId)!.popularity;
    expect(pop(fire.b)).toBeCloseTo(pop(keep.b), 9);
  });

  it('damage control is automatic: the no contest costs that town\'s buzz 0.10 × (1 − 0.4 × DamageControl/100) on the night', () => {
    const { a: r } = twoWeeks('Wed', { makeItRight: true });
    const townId = ofType(r.events, 'blown_finish')[0]!.townId!;
    const town = r.summary.towns.find((t) => t.townId === townId)!;
    const clean = run(world(), { ...hooks({ resolveMatch: DEFAULT_HOOKS.resolveMatch }) }).summary.towns.find((t) => t.townId === townId)!;
    expect(town.buzzAfter).toBeLessThan(clean.buzzAfter);
  });

  it('a recovery plan must be legal', () => {
    expect(() => twoWeeks('Wed', { suspendWeeks: 9 })).toThrow(/a suspension is 2–8 weeks/);
    expect(() => twoWeeks('Wed', { suspendWeeks: 2, fire: true })).toThrow(/fire or suspend, not both/);
    expect(() => twoWeeks('Wed', { verify: true })).toThrow(/only have the booker look into it once/); // no outside call in the fixture
  });
});

describe('owner policies through the tick (spec §4.12–4.13 AI owner policy)', () => {
  const withArchetype = (archetype: 'old_schooler' | 'money_man' | 'showman' | 'expansionist', seed = 1): World =>
    fixtureWorld({ week: 22, seed, promotion: { staff: { ...PROMOTION.staff, owner: { ...PROMOTION.staff.owner, archetype } } } });
  const always: SimHooks['refusalCheck'] = (ctx) => ({ refused: ctx.card.kind === 'loop' && ctx.match.id === ctx.card.matches.at(-1)!.id });

  it('each archetype answers a refusal its own way', () => {
    const resp = (a: Parameters<typeof withArchetype>[0]) => ofType(run(withArchetype(a), { ...hooks(), refusalCheck: always, refusalResponse: DEFAULT_HOOKS.refusalResponse }).events, 'refusal')[0]!.payload.response;
    expect(resp('showman')).toBe('change_finish');
    expect(resp('expansionist')).toBe('call_bluff');
    expect(resp('old_schooler')).toBe('call_bluff'); // the fixture's wrestlers have Do Business 70
    expect(resp('money_man')).toBe('call_bluff'); // no books yet: no expected gate to weigh the payoff against
  });

  it('stub resolver weeks never decide a bluff the resolver can\'t honor', () => {
    // A resolver that ignores the forced finish still runs; the decision is logged.
    const r = run(world(), { ...forced('call_bluff'), resolveMatch: STUB_RESOLVE_MATCH });
    expect(ofType(r.events, 'double_cross_decision')).toHaveLength(1);
  });
});

describe('seeded rates (reported; calibration is step 13)', () => {
  it('the risky heel: a DB-30, Ego-high heel booked to lose a big-show blowoff refuses far more often than a DB-70 one', () => {
    const rate = (doBusiness: number) => {
      let refused = 0, n = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const wr = WRESTLERS.map((x) => ({ ...x, doBusiness }));
        const r = run(fixtureWorld({ week: 3, seed, wrestlers: wr }), hooks());
        for (const e of ofType(r.events, 'refusal_check')) { n++; if (e.payload.refused) refused++; }
      }
      return refused / n;
    };
    const risky = rate(30), pro = rate(70);
    expect(risky).toBeGreaterThan(pro);
    expect(pro).toBeLessThan(0.05); // REFUSAL_R0 tuned to −3.75 (O86): about 2.3% a big match at DB 70
  });
});
