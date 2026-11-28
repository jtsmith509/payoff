/**
 * The owner prototype's three-channel incident [overrides O91–O94]: a broken finish reaches the owner as a
 * booker's memo (that night), the town's sports page (next morning) and, if the offender worked for an outside
 * office, a phone call (that week). The owner answers at the start of the next week, from his inbox; he may have
 * the booker look into it once. Consequences follow the truth.
 */
import { describe, expect, it } from 'vitest';
import { validateConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, deliveredByStartOf, tick, worldHash, type MatchOutcome, type OutsideContact, type RecoveryPlan, type SimHooks, type TickResult, type World } from '../src';
import { C, PROMOTION, WRESTLERS, fixtureWorld, hooks } from './fixtures/territory';

const loserOf = (m: { wrestlers: readonly [string, string]; plannedWinner: string }) => (m.wrestlers[0] === m.plannedWinner ? m.wrestlers[1] : m.wrestlers[0]);
/** W08 (The Sabre) breaks the finish of Wednesday's main event in week 23. */
const crossWed: SimHooks['resolveMatch'] = (ctx) => {
  const o: MatchOutcome = DEFAULT_HOOKS.resolveMatch(ctx);
  if (ctx.night.day !== 'Wed' || ctx.indexFromOpener !== ctx.matchCount - 1 || ctx.cardKind !== 'loop') return o;
  return { ...o, winnerId: null, finish: 'no_contest', starsRaw: Math.min(o.starsRaw ?? 0, 2), offenders: [loserOf(ctx.match)] };
};
const office = (honesty: number, stake: 'friend' | 'grudge' | 'neutral', wrestlerId = 'W08'): OutsideContact[] => [{ id: 'X1', name: 'Walt Draper', office: 'the Lakeshore office', honesty, ties: [{ wrestlerId, stake }] }];
const setup = (o: { doBusiness?: number; contacts?: OutsideContact[]; archetype?: 'old_schooler' | 'showman'; constants?: typeof C } = {}): World => {
  const wrestlers = WRESTLERS.map((x) => (x.id === 'W08' && o.doBusiness !== undefined ? { ...x, doBusiness: o.doBusiness } : x));
  const w = fixtureWorld({ wrestlers, promotion: { staff: { ...PROMOTION.staff, owner: { ...PROMOTION.staff.owner, archetype: o.archetype ?? 'old_schooler' } } } });
  return Object.freeze({ ...w, contacts: o.contacts ?? [] });
};
const step = (w: World, extra: Partial<SimHooks> = {}, c = C): TickResult => tick(w, { constants: c, hooks: { ...hooks(), recoveryDecision: DEFAULT_HOOKS.recoveryDecision, ...extra } });
const ofType = (r: TickResult, t: string) => r.events.filter((e) => e.type === t);

describe('the three channels', () => {
  const a = step(setup({ doBusiness: 35, contacts: office(100, 'grudge') }), { resolveMatch: crossWed });
  const incident = a.world.pendingRecoveries[0]!.incident;
  const items = a.world.inbox.filter((it) => it.incident === incident);

  it('the booker\'s memo that night, the sports page next morning, the outside call during the week', () => {
    expect(items.map((it) => [it.channel, it.claim, it.deliveredDay])).toEqual([
      ['sports_page', 'match_result', 'Thu'],
      ['office_memo', 'finish_deviation', 'Wed'],
      ['phone_call', 'outside_account', null],
    ]);
    expect(items.every((it) => it.deliveredWeek === 23 && deliveredByStartOf(it, 24))).toBe(true);
  });

  it('each says only what its sender could know', () => {
    const [page, memo, call] = items;
    expect(page!.sender).toBe(`press:${page!.content.matchId ? a.world.pendingRecoveries[0]!.townId : ''}`);
    expect(page!.content).toMatchObject({ finish: 'no_contest', winnerId: null });
    expect(page!.content).not.toHaveProperty('booked');
    expect(memo!.sender).toBe(PROMOTION.staff.booker.id);
    expect(memo!.content).toMatchObject({ offenders: ['W08'], actual: { winner: null, finish: 'no_contest' } });
    expect(call!.sender).toBe('X1');
    expect(Object.keys(call!.content).sort()).toEqual(['about', 'account', 'contactId', 'incident']); // not his honesty or his stake
    expect(call!.content).toMatchObject({ about: 'W08', account: 'unreliable' }); // an honest office tells the truth: DB 35
  });

  it('only the owner hears the call', () => {
    const fact = a.facts.find((f) => f.claim === 'outside_account')!;
    expect(fact).toMatchObject({ audience: 'involved', witnesses: [PROMOTION.staff.owner.id], source: 'X1' });
  });

  it('a wrestler with no past elsewhere draws no call', () => {
    const r = step(setup(), { resolveMatch: crossWed });
    expect(r.world.inbox.map((it) => it.channel).sort()).toEqual(['office_memo', 'sports_page']);
    expect(ofType(r, 'contact_call')).toEqual([]);
  });
});

describe('the owner decides the next week, from his inbox', () => {
  it('the Old-Schooler has the booker look into a call that contradicts the record, then acts on the finding', () => {
    // W08's record says trouble (DB 35); a dishonest friend vouches for him. The owner checks before firing.
    const a = step(setup({ doBusiness: 35, contacts: office(0, 'friend') }), { resolveMatch: crossWed });
    expect(a.world.inbox.find((it) => it.claim === 'outside_account')!.content.account).toBe('reliable');
    const b = step(a.world);
    expect(ofType(b, 'recovery')).toEqual([]);
    expect(ofType(b, 'recovery_deferred')).toHaveLength(1);
    expect(b.world.pendingRecoveries).toMatchObject([{ verifying: true, decideWeek: 25 }]);
    expect(b.summary.appearances.W08).toBeGreaterThan(0); // he works on while the booker asks around
    const c = step(b.world);
    const finding = ofType(c, 'booker_finding')[0]!;
    const rec = ofType(c, 'recovery')[0]!;
    expect(finding.payload.about).toBe('W08');
    expect(rec.payload.fire).toBe(finding.payload.account === 'unreliable');
    expect(c.world.pendingRecoveries).toEqual([]);
    expect(c.world.inbox.some((it) => it.claim === 'booker_finding' && it.channel === 'office_memo')).toBe(true);
  });

  it('without a call he decides as before (O69): Do Business 35 is trouble, so he fires', () => {
    const b = step(step(setup({ doBusiness: 35 }), { resolveMatch: crossWed }).world);
    expect(ofType(b, 'recovery')[0]!.payload).toMatchObject({ fire: true });
    expect(ofType(b, 'recovery_deferred')).toEqual([]);
  });

  it('the player sees the same inbox the AI does', () => {
    let seen: readonly string[] = [];
    const watch: SimHooks['recoveryDecision'] = (input) => { seen = input.items.map((it) => it.channel); return DEFAULT_HOOKS.recoveryDecision(input); };
    step(step(setup({ contacts: office(100, 'neutral') }), { resolveMatch: crossWed }).world, { recoveryDecision: watch });
    expect([...seen].sort()).toEqual(['office_memo', 'phone_call', 'sports_page']);
  });
});

describe('consequences follow the truth', () => {
  const fire: SimHooks['recoveryDecision'] = () => ({ storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: true }) satisfies RecoveryPlan;
  const run = (doBusiness: number, c = C) => {
    const a = step(setup({ doBusiness, contacts: office(0, 'grudge') }), { resolveMatch: crossWed, recoveryDecision: fire }, c);
    return step(a.world, { recoveryDecision: fire }, c);
  };

  it('firing a truly reliable wrestler costs everyone left UNJUST_FIRING_LOYALTY; the office hears the locker room didn\'t like it', () => {
    const unjust = run(75);
    const control = run(75, validateConstants({ ...C, UNJUST_FIRING_LOYALTY: 0 }));
    expect(ofType(unjust, 'locker_room_reaction')).toHaveLength(1);
    expect(unjust.facts.find((f) => f.claim === 'locker_room_reaction')).toMatchObject({ audience: 'office', content: { wrestlerId: 'W08' } });
    for (const id of unjust.world.promotion!.roster) {
      // the dip lands at the start of the week; the week's Loyalty drift then shrinks it by 1% (−3 → −2.97)
      expect(unjust.world.wrestlers[id]!.promoterLoyalty - control.world.wrestlers[id]!.promoterLoyalty).toBeCloseTo(-C.UNJUST_FIRING_LOYALTY, 1);
    }
  });

  it('firing a real repeat offender costs nothing', () => {
    expect(ofType(run(30), 'locker_room_reaction')).toEqual([]);
  });
});

describe('determinism', () => {
  it('a world saved mid-incident and reloaded decides identically', () => {
    const a = step(setup({ contacts: office(50, 'friend') }), { resolveMatch: crossWed });
    const reloaded = JSON.parse(JSON.stringify(a.world)) as World;
    expect(worldHash(reloaded)).toBe(worldHash(a.world));
    const x = step(a.world), y = step(reloaded);
    expect(JSON.stringify(y.events)).toBe(JSON.stringify(x.events));
    expect(worldHash(y.world)).toBe(worldHash(x.world));
  });
});
