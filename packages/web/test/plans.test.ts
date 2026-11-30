/**
 * Pinned plans (D132 K3): the week's cards are checked against each running plan, each problem comes with a fix that
 * keeps the plan, and a played week settles the plans it decides.
 */
import { describe, expect, it } from 'vitest';
import type { Card, MatchBooking, WeekCards } from '@payoff/engine';
import { planConflicts, planText, settlePlans, validPlans, type Plan, type PlanContext } from '../src/plans';

const m = (id: string, a: string, b: string, o: Partial<MatchBooking> = {}): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'dirty', minutes: 12, ...o });
const card = (kind: Card['kind'], matches: MatchBooking[]): Card => ({ id: kind, kind, matches });
const ctx: PlanContext = { name: (id) => id.toUpperCase(), canBlowoff: (_a, _b, cd) => cd.kind !== 'loop' };
const plan = (kind: Plan['kind'], who: string[], until = 48, o: Partial<Plan> = {}): Plan => ({ id: `${kind}-${who.join('')}`, kind, who, until, made: 40, ...o });
const show = (w: number) => `week ${w}`;

describe('planConflicts', () => {
  const cards: WeekCards = {
    loop: card('loop', [m('l1', 'c', 'd'), m('l2', 'h', 'b')]),
    big: card('big', [m('b1', 'e', 'f'), m('b2', 'h', 'b', { blowoff: true, finish: 'clean' })]),
  };

  it('a feud kept going is flagged when a card ends it early, and the fix keeps it going', () => {
    const [c] = planConflicts([plan('keep', ['b', 'h'])], cards, 44, ctx);
    expect(c?.text).toBe('The card ends B vs H now, before your plan\'s show.');
    const fixed = (c!.fix as { cards: WeekCards }).cards;
    expect(fixed.big!.matches[1]!.blowoff).toBe(false);
    expect(planConflicts([plan('keep', ['b', 'h'])], fixed, 44, ctx)).toEqual([]);
    // ending it at the plan's own show is fine
    expect(planConflicts([plan('keep', ['b', 'h'], 44)], cards, 44, ctx)).toEqual([]);
  });

  it('a feud to end at a show: early is flagged; at the show, not ending it is, with a fix to make it the blowoff', () => {
    expect(planConflicts([plan('end', ['h', 'b'], 48)], cards, 44, ctx)[0]?.text).toMatch(/before your plan's show/);
    const notEnding: WeekCards = { ...cards, big: card('big', [m('b1', 'e', 'f'), m('b2', 'h', 'b')]) };
    const [c] = planConflicts([plan('end', ['h', 'b'], 44)], notEnding, 44, ctx);
    expect(c?.text).toBe('H vs B is booked tonight but not as its blowoff.');
    const fixed = (c!.fix as { cards: WeekCards }).cards.big!.matches[1]!;
    expect([fixed.blowoff, fixed.finish]).toEqual([true, 'clean']);
    // not booked at all: the fix books it
    const [d] = planConflicts([plan('end', ['x', 'y'], 44)], cards, 44, ctx);
    expect(d?.fix).toEqual({ label: 'Book it as the main event', book: ['x', 'y'] });
    // only the loop is booked for a pair on a loop-only week: no blowoff is possible, so no fix
    const loopOnly: WeekCards = { loop: cards.loop };
    expect(planConflicts([plan('end', ['x', 'y'], 44)], loopOnly, 44, ctx)[0]?.fix).toBeUndefined();
  });

  it('a protected wrestler booked to lose is flagged on every card, and the fix puts him over', () => {
    const [c] = planConflicts([plan('protect', ['b'])], cards, 44, ctx);
    expect(c?.text).toBe('B is booked to lose to H and H.');
    const fixed = (c!.fix as { cards: WeekCards }).cards;
    expect([fixed.loop.matches[1]!.plannedWinner, fixed.big!.matches[1]!.plannedWinner]).toEqual(['b', 'b']);
    expect(planConflicts([plan('protect', ['b'])], fixed, 44, ctx)).toEqual([]);
    expect(planConflicts([plan('protect', ['h'])], cards, 44, ctx)).toEqual([]);
  });

  it('a clean win is only a problem at the last show, and the fix uses his biggest booking', () => {
    expect(planConflicts([plan('clean-win', ['f'], 48)], cards, 44, ctx)).toEqual([]);
    const [c] = planConflicts([plan('clean-win', ['b'], 44)], cards, 44, ctx);
    expect(c?.text).toMatch(/last show for B's clean win, and he isn't booked to win clean/);
    const fixed = (c!.fix as { cards: WeekCards }).cards;
    expect(fixed.big!.matches[1]).toMatchObject({ plannedWinner: 'b', finish: 'clean' });
    expect(fixed.loop.matches[1]!.plannedWinner).toBe('h');
    expect(planConflicts([plan('clean-win', ['z'], 44)], cards, 44, ctx)[0]).toMatchObject({ text: /he isn't booked\.$/ });
  });

  it('settled plans and plans past their show are left alone', () => {
    expect(planConflicts([plan('protect', ['b'], 48, { result: { week: 42, met: false, why: '' } }), plan('protect', ['b'], 43)], cards, 44, ctx)).toEqual([]);
  });
});

describe('settlePlans', () => {
  const on = () => true;
  it('settles each kind by what happened', () => {
    const plans = [plan('keep', ['a', 'b'], 48), plan('end', ['c', 'd'], 44), plan('protect', ['e'], 48), plan('clean-win', ['f'], 48), plan('clean-win', ['g'], 44)];
    const played = [{ a: 'e', b: 'x', winner: 'x', finish: 'dq' }, { a: 'f', b: 'y', winner: 'f', finish: 'clean' }, { a: 'g', b: 'z', winner: 'g', finish: 'dirty' }];
    const { plans: after, settled } = settlePlans(plans, 44, played, [['d', 'c']], on, ctx);
    expect(settled.map((p) => [p.id, p.result!.met, p.result!.why])).toEqual([
      ['end-cd', true, 'C vs D ended at the show, as planned.'],
      ['protect-e', false, 'E lost to X.'],
      ['clean-win-f', true, 'F won clean.'],
      ['clean-win-g', false, 'G didn\'t get his clean win.'],
    ]);
    expect(after[0]!.result).toBeUndefined();
    // a later week: a settled plan stays as it was
    expect(settlePlans(after, 45, [], [], on, ctx).settled).toEqual([]);
  });
  it('a feud ended early misses keep and end; reaching the show meets keep; leaving the roster misses', () => {
    expect(settlePlans([plan('keep', ['a', 'b'], 48)], 44, [], [['a', 'b']], on, ctx).settled[0]!.result).toMatchObject({ met: false, why: 'A vs B ended early.' });
    expect(settlePlans([plan('end', ['a', 'b'], 48)], 44, [], [['a', 'b']], on, ctx).settled[0]!.result!.met).toBe(false);
    expect(settlePlans([plan('keep', ['a', 'b'], 48)], 48, [], [['a', 'b']], on, ctx).settled[0]!.result!.met).toBe(true);
    expect(settlePlans([plan('protect', ['e'], 48)], 44, [], [], (id) => id !== 'e', ctx).settled[0]!.result!.why).toBe('E left the roster.');
  });
});

describe('planText and validPlans', () => {
  it('reads each plan in a line', () => {
    expect(planText(plan('keep', ['a', 'b']), ctx, show)).toBe('Keep A vs B going until week 48');
    expect(planText(plan('end', ['a', 'b']), ctx, show)).toBe('End A vs B at week 48');
    expect(planText(plan('protect', ['a']), ctx, show)).toBe('A doesn\'t lose through week 48');
    expect(planText(plan('clean-win', ['a']), ctx, show)).toBe('Give A a clean win by week 48');
  });
  it('keeps only well-formed plans', () => {
    expect(validPlans([plan('keep', ['a', 'b'])])).toBe(true);
    expect(validPlans([plan('keep', ['a'])])).toBe(false);
    expect(validPlans([{ ...plan('protect', ['a']), until: 4.5 }])).toBe(false);
    expect(validPlans([{ ...plan('protect', ['a']), kind: 'other' }])).toBe(false);
    expect(validPlans('x')).toBe(false);
  });
});
