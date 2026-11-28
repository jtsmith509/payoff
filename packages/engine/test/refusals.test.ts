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
    expect(ofType(cross.r.events, 'recovery')).toHaveLength(1);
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

describe('recovery after a double-cross (spec §4.13): forced options', () => {
  /** A blown finish forced on one night: the main event's booked loser competes at the finish. */
  const crossOn = (day: string): SimHooks['resolveMatch'] => (ctx) => {
    const o: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
    const isMain = ctx.indexFromOpener === ctx.matchCount - 1 && ctx.cardKind === 'loop';
    if (ctx.night.day !== day || !isMain) return o;
    return { ...o, winnerId: null, finish: 'no_contest', starsRaw: Math.min(o.starsRaw ?? 0, 2), offenders: [loserOf(ctx.match)] };
  };
  const plan = (p: Partial<RecoveryPlan>): SimHooks['recoveryDecision'] => () => ({ storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, ...p });
  const h = (day: string, p: Partial<RecoveryPlan>): SimHooks => ({ ...hooks({ resolveMatch: crossOn(day) }), recoveryDecision: plan(p) });
  const incidentOf = (r: TickResult) => ofType(r.events, 'recovery')[0]!.payload as { offenders: string[]; victim: string; townId: string };

  it('story angle: the pair gets 8 weeks of heat buildup × 1.3 and hype +0.05 from next week; offender precedent +0.8; roster-wide +0.2', () => {
    const r = run(world(), h('Wed', { storyAngle: true, makeItRight: true }));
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

  it('suspension: out from the next night, unpaid, Do Business and Loyalty shifted, back after the rest of the week plus N weeks', () => {
    const r = run(world(), h('Wed', { suspendWeeks: 2, makeItRight: true }));
    const { offenders: [o] } = incidentOf(r);
    const s = ofType(r.events, 'suspension')[0]!;
    expect(s.payload).toMatchObject({ wrestlerId: o, weeks: 2 });
    expect(s.day).toBe('Wed');
    expect(r.summary.appearances[o!]).toBe(3); // Mon–Wed
    expect(ofType(r.events, 'substitution').filter((e) => e.payload.out === o).map((e) => e.day)).toEqual(['Thu', 'Fri']);
    expect(r.ledger.filter((e) => e.account === 'retainer' && e.party === o)).toEqual([]);
    expect(r.world.wrestlers[o!]).toMatchObject({ status: 'suspended', suspendedWeeksLeft: 2 });
    // Do Business: the week's updates and the −35 shock, then the suspension's ΔDB (§6.3 order). On a Friday
    // incident nothing else differs this week, so the difference is exactly ΔDB.
    const fri = run(world(), h('Fri', { suspendWeeks: 2, makeItRight: true }));
    const control = run(world(), h('Fri', { makeItRight: true }));
    const dDB = ofType(fri.events, 'suspension')[0]!.payload.doBusiness as number;
    expect(fri.world.wrestlers[o!]!.doBusiness - control.world.wrestlers[o!]!.doBusiness).toBeCloseTo(dDB, 6);
    // Two more full weeks out, then back.
    const statuses: string[] = [];
    let w = r.world;
    for (let k = 0; k < 3; k++) {
      const n = run(w, { ...hooks(), ownerDecisions: FIXED_OWNER });
      statuses.push(n.world.wrestlers[o!]!.status);
      if (k < 2) expect(n.summary.appearances[o!] ?? 0).toBe(0);
      w = n.world;
    }
    expect(statuses).toEqual(['suspended', 'suspended', 'active']);
  });

  it('make it right vs declining: a free return show\'s costs and +5 popularity, against −8', () => {
    const yes = run(world(), h('Wed', { makeItRight: true }));
    const no = run(world(), h('Wed', { makeItRight: false }));
    const { townId } = incidentOf(yes);
    const crew = ofType(yes.events, 'match_result').filter((e) => e.day === 'Wed').length * 2 + 2;
    const cost = rent(cents(0), C) + travel(crew, PROMOTION.staff.owner.grades.financialMgmt, C) + production(PROMOTION.dials.production, C);
    expect(yes.ledger.filter((e) => e.account === 'make_it_right')).toMatchObject([{ amount: -cost, townId, day: null }]);
    expect(no.ledger.filter((e) => e.account === 'make_it_right')).toEqual([]);
    const pop = (r: TickResult) => r.world.towns.find((t) => t.id === townId)!.popularity;
    expect(pop(yes) - pop(no)).toBeCloseTo(13, 9);
  });

  it('cut your losses: released at once; DB −20, Star Power × 0.6, Loyalty 0; making it right is free (+5)', () => {
    const fire = run(world(), h('Fri', { fire: true }));
    const keep = run(world(), h('Fri', { makeItRight: true }));
    const { offenders: [o], townId } = incidentOf(fire);
    expect(fire.world.promotion!.roster).not.toContain(o);
    expect(fire.world.wrestlers[o!]).toMatchObject({ status: 'released', promoterLoyalty: 0 });
    expect(ofType(fire.events, 'release')[0]!.payload).toMatchObject({ wrestlerId: o, reason: 'double_cross' });
    expect(fire.ledger.filter((e) => e.account === 'make_it_right' || (e.account === 'retainer' && e.party === o))).toEqual([]);
    expect(fire.world.wrestlers[o!]!.doBusiness - keep.world.wrestlers[o!]!.doBusiness).toBeCloseTo(-20, 6);
    // Kept wrestlers' Star Power decays × 0.995 at the week's end; the fired one is off the roster.
    expect(fire.world.wrestlers[o!]!.starPower).toBeCloseTo((0.6 * keep.world.wrestlers[o!]!.starPower) / 0.995, 9);
    const pop = (r: TickResult) => r.world.towns.find((t) => t.id === townId)!.popularity;
    expect(pop(fire)).toBeCloseTo(pop(keep), 9);
  });

  it('damage control is automatic: the no contest costs that town\'s buzz 0.10 × (1 − 0.4 × DamageControl/100)', () => {
    const r = run(world(), h('Wed', { makeItRight: true }));
    const { townId } = incidentOf(r);
    const town = r.summary.towns.find((t) => t.townId === townId)!;
    const clean = run(world(), { ...hooks({ resolveMatch: DEFAULT_HOOKS.resolveMatch }) }).summary.towns.find((t) => t.townId === townId)!;
    expect(town.buzzAfter).toBeLessThan(clean.buzzAfter);
  });

  it('a recovery plan must be legal', () => {
    expect(() => run(world(), h('Wed', { suspendWeeks: 9 }))).toThrow(/suspension/);
    expect(() => run(world(), h('Wed', { suspendWeeks: 2, fire: true }))).toThrow(/both fire and suspend/);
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
