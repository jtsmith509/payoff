/**
 * Pinned plans (D132 K3): the week's cards are checked against each running plan, each problem comes with a fix that
 * keeps the plan, and a played week settles the plans it decides.
 */
import { describe, expect, it } from 'vitest';
import { stipulationProblems, type Card, type MatchBooking, type WeekCards } from '@payoff/engine';
import { applyEdits, planConflicts, planText, settlePlans, validPlans, type Plan, type PlanContext, type PlanFix } from '../src/plans';

const m = (id: string, a: string, b: string, o: Partial<MatchBooking> = {}): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'dirty', minutes: 12, ...o });
const card = (kind: Card['kind'], matches: MatchBooking[]): Card => ({ id: kind, kind, matches });
const ctx: PlanContext = { name: (id) => id.toUpperCase(), canBlowoff: (_a, _b, cd) => cd.kind !== 'loop' };
const plan = (kind: Plan['kind'], who: string[], until = 48, o: Partial<Plan> = {}): Plan => ({ id: `${kind}-${who.join('')}`, kind, who, until, made: 40, ...o });
const show = (w: number) => `week ${w}`;
/** A fix's cards: its edits applied to `cards`. */
const fixed = (fix: PlanFix | undefined, cards: WeekCards): WeekCards => applyEdits(cards, (fix as { edits: Parameters<typeof applyEdits>[1] }).edits);

it('records the next open date only on an actual miss', () => {
  const p = plan('end', ['a', 'b']);
  const run = (week: number) => settlePlans([p], week, [], [], () => true,
    { ...ctx, afterMiss: (a, b) => 'Settle ' + ctx.name(a) + ' and ' + ctx.name(b) + ' on Saturday, Dec. 20.' });
  expect(run(47).settled).toEqual([]);
  const faded = settlePlans([p], 48, [], [{ a: 'a', b: 'b', how: 'faded' }], () => true,
    { ...ctx, afterMiss: () => 'Settle A and B on Saturday, Dec. 20.' });
  expect(faded.settled[0]?.result?.why).toContain('Settle A and B on Saturday, Dec. 20.');
  expect(run(48).settled[0]?.result).toMatchObject({ met: false, why: expect.stringContaining('Settle A and B on Saturday, Dec. 20.') });
});

describe('planConflicts', () => {
  const cards: WeekCards = {
    loop: card('loop', [m('l1', 'c', 'd'), m('l2', 'h', 'b')]),
    big: card('big', [m('b1', 'e', 'f'), m('b2', 'h', 'b', { blowoff: true, finish: 'clean' })]),
  };

  it('a feud kept going is flagged when a card ends it early, and the fix keeps it going', () => {
    const [c] = planConflicts([plan('keep', ['b', 'h'])], cards, 44, ctx);
    expect(c?.text).toBe('This ends it on Nov. 1. The plan keeps it going until Nov. 29.');
    const fx = fixed(c!.fix, cards);
    expect(fx.big!.matches[1]!.blowoff).toBe(false);
    expect(planConflicts([plan('keep', ['b', 'h'])], fx, 44, ctx)).toEqual([]);
    // ending it at the plan's own show is fine
    expect(planConflicts([plan('keep', ['b', 'h'], 44)], cards, 44, ctx)).toEqual([]);
  });

  it('a feud to end at a show: early is flagged; at the show, not ending it is, with a fix to make it the blowoff', () => {
    expect(planConflicts([plan('end', ['h', 'b'], 48)], cards, 44, ctx)[0]?.text).toBe('This ends it on Nov. 1. The plan pays it off on Nov. 29.');
    const notEnding: WeekCards = { ...cards, big: card('big', [m('b1', 'e', 'f'), m('b2', 'h', 'b')]) };
    const [c] = planConflicts([plan('end', ['h', 'b'], 44)], notEnding, 44, ctx);
    expect(c?.text).toBe('H vs B is booked tonight but not as its blowoff.');
    const fb = fixed(c!.fix, notEnding).big!.matches[1]!;
    expect([fb.blowoff, fb.finish]).toEqual([true, 'clean']);
    // not booked at all: the fix books it
    const [d] = planConflicts([plan('end', ['x', 'y'], 44)], cards, 44, ctx);
    expect(d?.fix).toEqual({ label: 'Book it as the main event', book: ['x', 'y'] });
    // only the loop is booked for a pair on a loop-only week: no blowoff is possible, so no fix
    const loopOnly: WeekCards = { loop: cards.loop };
    expect(planConflicts([plan('end', ['x', 'y'], 44)], loopOnly, 44, ctx)[0]?.fix).toBeUndefined();
  });

  it('a headliner must end as the main event (Codex R8): lower on the card is flagged, and the fix swaps it to the top', () => {
    // E vs F ends tonight as the semi-main; the main event is B vs H
    const semi: WeekCards = { ...cards, big: card('tentpole', [m('b1', 'e', 'f', { blowoff: true, finish: 'clean', minutes: 14 }), m('b2', 'h', 'b', { minutes: 20 })]) };
    const hp = plan('end', ['e', 'f'], 44, { headliner: true });
    const [c] = planConflicts([hp], semi, 44, ctx);
    expect(c?.text).toBe('E vs F is booked to end tonight, but not as the main event.');
    const fx = fixed(c!.fix, semi).big!.matches;
    expect(fx.map((x) => [x.id, x.wrestlers.join(''), x.blowoff === true, x.minutes])).toEqual([['b1', 'hb', false, 20], ['b2', 'ef', true, 14]]);
    expect(planConflicts([hp], fixed(c!.fix, semi), 44, ctx)).toEqual([]);
    // an ordinary end plan is kept by any blowoff at the show
    expect(planConflicts([plan('end', ['e', 'f'], 44)], semi, 44, ctx)).toEqual([]);
  });

  it('settles a headliner only by a main-event blowoff; an ordinary end plan by any blowoff at the show', () => {
    const hp = plan('end', ['e', 'f'], 51, { headliner: true });
    const semi = settlePlans([hp], 51, [], [{ a: 'e', b: 'f', how: 'blowoff' }], () => true, ctx).settled[0]!.result!;
    expect(semi).toMatchObject({ met: false, why: 'E vs F ended at the show, but not as its main event.' });
    const main = settlePlans([hp], 51, [], [{ a: 'e', b: 'f', how: 'blowoff', main: true }], () => true, ctx).settled[0]!.result!;
    expect(main).toMatchObject({ met: true, why: 'E vs F ended at the show as its main event, as planned.' });
    expect(settlePlans([plan('end', ['e', 'f'], 51)], 51, [], [{ a: 'e', b: 'f', how: 'blowoff' }], () => true, ctx).settled[0]!.result!.met).toBe(true);
  });

  it('a protected wrestler booked to lose is flagged on every card, and the fix puts him over', () => {
    const [c] = planConflicts([plan('protect', ['b'])], cards, 44, ctx);
    expect(c?.text).toBe('B is booked to lose to H on both cards.');
    const fx = fixed(c!.fix, cards);
    expect([fx.loop.matches[1]!.plannedWinner, fx.big!.matches[1]!.plannedWinner]).toEqual(['b', 'b']);
    expect(planConflicts([plan('protect', ['b'])], fx, 44, ctx)).toEqual([]);
    expect(planConflicts([plan('protect', ['h'])], cards, 44, ctx)).toEqual([]);
  });

  it('the swap to the main event takes each match\'s stipulation with it (I446)', () => {
    const semi: WeekCards = { ...cards, big: card('tentpole', [m('b1', 'e', 'f', { blowoff: true, finish: 'clean', minutes: 14, stip: 'llt' }), m('b2', 'h', 'b', { finish: 'draw', minutes: 24, stip: 'falls', falls: '1-1' })]) };
    const [c] = planConflicts([plan('end', ['e', 'f'], 44, { headliner: true })], semi, 44, ctx);
    const fx = fixed(c!.fix, semi).big!.matches;
    expect(fx.map((x) => [x.wrestlers.join(''), x.stip, x.falls])).toEqual([['hb', 'falls', '1-1'], ['ef', 'llt', undefined]]);
    for (const x of fx) expect(stipulationProblems(x, 'tentpole', null, { version: 1 })).toEqual([]);
  });

  it('Make it the blowoff and the clean win score a drawn falls match as a win (I446)', () => {
    const drawn: WeekCards = { ...cards, big: card('big', [m('b1', 'e', 'f'), m('b2', 'h', 'b', { finish: 'draw', minutes: 24, stip: 'falls', falls: '1-1' })]) };
    for (const p of [plan('end', ['h', 'b'], 44), plan('clean-win', ['b'], 44)]) {
      const x = fixed(planConflicts([p], drawn, 44, ctx)[0]!.fix, drawn).big!.matches[1]!;
      expect(x).toMatchObject({ finish: 'clean', stip: 'falls', falls: '2-1' });
      expect(stipulationProblems(x, 'big', null, { version: 1 })).toEqual([]);
    }
  });

  it('a clean win is only a problem at the last show, and the fix uses his biggest booking', () => {
    expect(planConflicts([plan('clean-win', ['f'], 48)], cards, 44, ctx)).toEqual([]);
    const [c] = planConflicts([plan('clean-win', ['b'], 44)], cards, 44, ctx);
    expect(c?.text).toMatch(/last show for B's clean win, and he isn't booked to win clean/);
    const fx = fixed(c!.fix, cards);
    expect(fx.big!.matches[1]).toMatchObject({ plannedWinner: 'b', finish: 'clean' });
    expect(fx.loop.matches[1]!.plannedWinner).toBe('h');
    expect(planConflicts([plan('clean-win', ['z'], 44)], cards, 44, ctx)[0]).toMatchObject({ text: /he isn't booked\.$/ });
  });

  it('a kept or ended feud is flagged in any week before its show when the pair has no match or promo together (I141)', () => {
    const [c] = planConflicts([plan('keep', ['x', 'y'])], cards, 44, ctx);
    expect(c?.text).toMatch(/X and Y aren't booked together this week, so their feud ends/);
    expect(c?.fix).toBeUndefined();
    expect(planConflicts([plan('end', ['x', 'y'], 48)], cards, 44, ctx)[0]?.text).toMatch(/aren't booked together/);
    // a promo one cuts on the other keeps it
    const promo: WeekCards = { ...cards, loop: { ...cards.loop, segments: [{ id: 's1', wrestlerId: 'y', targetId: 'x' }] } };
    expect(planConflicts([plan('keep', ['x', 'y'])], promo, 44, ctx)).toEqual([]);
  });

  it('Book it as the main event is offered only for wrestlers still on the roster after the Office (I141)', () => {
    const gone: PlanContext = { ...ctx, available: (id) => id !== 'y' };
    expect(planConflicts([plan('end', ['x', 'y'], 44)], cards, 44, gone)[0]?.fix).toBeUndefined();
  });

  it('two protected wrestlers in one bout: the fix names who then loses (I141)', () => {
    const [c] = planConflicts([plan('protect', ['b']), plan('protect', ['h'])], cards, 44, ctx);
    expect(c?.text).toMatch(/H is protected too, so one of your plans has to give/);
    expect(c?.fix?.label).toBe('Put B over (H then loses)');
  });

  it('a fix edits only its own bouts, on the cards as they are when it is clicked (I141)', () => {
    const [c] = planConflicts([plan('protect', ['b'])], cards, 44, ctx);
    const edited: WeekCards = { ...cards, loop: { ...cards.loop, matches: cards.loop.matches.map((x) => (x.id === 'l1' ? { ...x, minutes: 9 } : x)) } };
    const after = fixed(c!.fix, edited);
    expect(after.loop.matches[0]!.minutes).toBe(9);
    expect(after.loop.matches[1]!.plannedWinner).toBe('b');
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
    const { plans: after, settled } = settlePlans(plans, 44, played, [{ a: 'd', b: 'c', how: 'blowoff' as const }], on, ctx);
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
  it('an end plan needs a blowoff: a feud that went cold at the show misses it (I141)', () => {
    const r = settlePlans([plan('end', ['a', 'b'], 44)], 44, [], [{ a: 'b', b: 'a', how: 'apart' }], () => true, ctx).settled[0]!.result!;
    expect(r).toMatchObject({ met: false, why: 'A vs B ended because they weren\'t booked together, not with a blowoff.' });
    expect(settlePlans([plan('keep', ['a', 'b'], 48)], 44, [], [{ a: 'a', b: 'b', how: 'apart' }], () => true, ctx).settled[0]!.result!.why).toMatch(/weren't booked together/);
  });
  it('a feud ended early misses keep and end; reaching the show meets keep; leaving the roster misses', () => {
    expect(settlePlans([plan('keep', ['a', 'b'], 48)], 44, [], [{ a: 'a', b: 'b', how: 'blowoff' as const }], on, ctx).settled[0]!.result).toMatchObject({ met: false, why: 'A vs B ended early.' });
    expect(settlePlans([plan('end', ['a', 'b'], 48)], 44, [], [{ a: 'a', b: 'b', how: 'blowoff' as const }], on, ctx).settled[0]!.result!.met).toBe(false);
    expect(settlePlans([plan('keep', ['a', 'b'], 48)], 48, [], [{ a: 'a', b: 'b', how: 'blowoff' as const }], on, ctx).settled[0]!.result!.met).toBe(true);
    expect(settlePlans([plan('protect', ['e'], 48)], 44, [], [], (id) => id !== 'e', ctx).settled[0]!.result!.why).toBe('E left the roster.');
  });
});

describe('a plan whose feud never started (I498)', () => {
  const lost = { ...ctx, running: () => false, minWeeks: 4 };
  const head = plan('end', ['a', 'b'], 51, { headliner: true });
  it('is closed once, the week its last start goes by, and not before', () => {
    expect(settlePlans([head], 46, [], [], () => true, lost).settled).toEqual([]);
    expect(settlePlans([head], 47, [], [], () => true, lost).settled[0]?.result).toEqual({ week: 47, met: false, why: "A vs B didn't start in time to end at the show." });
    expect(settlePlans([head], 47, [], [], () => true, { ...lost, running: () => true }).settled).toEqual([]);
    // without the week's end known, as before
    expect(settlePlans([head], 47, [], [], () => true, ctx).settled).toEqual([]);
    // Any other feud's plan has a later show to move to, so it stays open.
    expect(settlePlans([plan('end', ['a', 'b'], 51)], 47, [], [], () => true, lost).settled).toEqual([]);
  });
  it('its storyline stops with it', async () => {
    const { settleScripts } = await import('../src/plans');
    const s = { id: 'ab', who: ['a', 'b'] as [string, string], start: 41, end: 51, beats: {}, headliner: true as const };
    expect(settleScripts([s], 46, [], [], () => true, lost, true)[0]).toBe(s);
    expect(settleScripts([s], 47, [], [], () => true, lost, true)[0]).toMatchObject({ state: 'missed', settled: { week: 47, why: "A vs B didn't start in time to end at the show." } });
    expect(settleScripts([s], 47, [], [], () => true, { ...lost, running: () => true }, true)[0]).toBe(s);
    const { headliner: _h, ...other } = s;
    expect(settleScripts([other], 47, [], [], () => true, lost, true)[0]).toBe(other);
  });
});

describe('the Classic headliner (D133 L1)', () => {
  const cards: WeekCards = { loop: card('loop', [m('l1', 'c', 'd')]), big: card('big', [m('b1', 'e', 'f')]) };
  const notRunning: PlanContext = { ...ctx, running: () => false, minWeeks: 4 };
  it('reads as headlining the show', () => {
    expect(planText(plan('end', ['a', 'b'], 51, { headliner: true }), ctx, show)).toBe('Headline week 51 with A vs B, ending it there');
  });
  it('a pairing that hasn\'t started is no clash until its last week to start, then offers to book it', () => {
    expect(planConflicts([plan('end', ['x', 'y'], 51, { headliner: true })], cards, 44, notRunning)).toEqual([]);
    const [c] = planConflicts([plan('end', ['x', 'y'], 51, { headliner: true })], cards, 47, notRunning);
    expect(c?.text).toMatch(/haven't started their feud, and this is the last week it can start/);
    expect(c?.fix).toEqual({ label: 'Book this pairing', book: ['x', 'y'], start: true });
    // a running feud left off the cards still ends: flagged every week
    expect(planConflicts([plan('end', ['x', 'y'], 51, { headliner: true })], cards, 44, { ...notRunning, running: () => true })[0]?.text).toMatch(/so their feud ends/);
  });
  it('under the feud rules a booked pairing must be declared to start, and the warning comes on the last week it can start', () => {
    const rules: PlanContext = { ...notRunning, feudRules: true };
    const head = [plan('end', ['x', 'y'], 51, { headliner: true })];
    const booked: WeekCards = { ...cards, loop: card('loop', [m('l1', 'x', 'y')]) };
    const all = planConflicts(head, booked, 47, rules);
    expect(all).toHaveLength(1);
    expect(all[0]!.text).toMatch(/haven't started their feud, and this is the last week it can start/);
    expect(all[0]!.text).toMatch(/the Classic loses its headliner/);
    expect(all[0]!.fix).toEqual({ label: 'Book this pairing', book: ['x', 'y'], start: true });
    expect(planConflicts(head, { ...booked, feuds: { declare: [{ a: 'x', b: 'y', by: 'owner' }] } }, 47, rules)).toEqual([]);
    const late = planConflicts(head, cards, 48, rules)[0]!;
    expect(late.text).toMatch(/can no longer be ready/);
    expect(late.text).not.toMatch(/last week it can start/);
    expect(planConflicts(head, cards, 46, rules)).toEqual([]);
    // the old rules: booking the pair together starts it
    expect(planConflicts(head, booked, 47, notRunning)).toEqual([]);
  });
  it('under the feud rules a pairing blocked by another feud gets the reason and the button that ends it, not a start fix (Version 229 review, I498)', () => {
    const rules: PlanContext = { ...notRunning, feudRules: true, blocked: (a, b) => (a === 'x' || b === 'x' ? { why: 'X is still feuding with Z', act: 'End X vs Z' } : null) };
    const [c] = planConflicts([plan('end', ['x', 'y'], 51, { headliner: true })], cards, 47, rules);
    expect(c?.text).toMatch(/last week it can start/);
    expect(c?.text).toMatch(/X is still feuding with Z: end that feud first\./);
    expect(c?.fix).toEqual({ label: 'End X vs Z', clear: ['x', 'y'] });
    // unblocked, the fix stays
    expect(planConflicts([plan('end', ['x', 'y'], 51, { headliner: true })], cards, 47, { ...rules, blocked: () => null })[0]?.fix).toEqual({ label: 'Book this pairing', book: ['x', 'y'], start: true });
    // the old rules don't declare, so a block doesn't matter there
    expect(planConflicts([plan('end', ['x', 'y'], 51, { headliner: true })], cards, 47, { ...notRunning, blocked: rules.blocked })[0]?.fix).toEqual({ label: 'Book this pairing', book: ['x', 'y'], start: true });
  });
  it('keeps the headliner flag through validation', () => {
    expect(validPlans([plan('end', ['a', 'b'], 51, { headliner: true })])).toBe(true);
    expect(validPlans([{ ...plan('end', ['a', 'b'], 51), headliner: 'yes' }])).toBe(false);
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

describe('feud scripts (D134 M2)', () => {
  const script = (o: Partial<import('../src/plans').FeudScript> = {}): import('../src/plans').FeudScript =>
    ({ id: 'bh', who: ['b', 'h'], start: 44, end: 46, beats: { 44: { winner: 'h', finish: 'dirty' }, 45: { winner: 'b', finish: 'clean' }, 46: { winner: 'h', finish: 'clean' } }, ...o });
  const companion = plan('end', ['b', 'h'], 46, { id: 'script-bh' });
  const cards = (o: Partial<MatchBooking> = {}): WeekCards => ({ loop: card('loop', [m('l1', 'c', 'd'), m('l2', 'h', 'b', { plannedWinner: 'h', finish: 'dirty', ...o })]) });

  it('gives each week its beat, the last one the blowoff', async () => {
    const { scriptBeats } = await import('../src/plans');
    expect(scriptBeats([script()], 43)).toEqual([]);
    expect(scriptBeats([script()], 45)[0]).toMatchObject({ beat: { winner: 'b', finish: 'clean' }, blowoff: false });
    expect(scriptBeats([script()], 46)[0]).toMatchObject({ blowoff: true });
  });
  it('flags a card that strays from the week\'s beat, with a fix, and is quiet when it follows it', async () => {
    const { scriptConflicts } = await import('../src/plans');
    expect(scriptConflicts([script()], [companion], cards(), 44, ctx)).toEqual([]);
    const [c] = scriptConflicts([script()], [companion], cards({ plannedWinner: 'b', finish: 'clean' }), 44, ctx);
    expect(c?.text).toBe('The card strays from the script: this week\'s script has H beat B, dirty.');
    expect(fixed(c!.fix, cards({ plannedWinner: 'b', finish: 'clean' })).loop.matches[1]).toMatchObject({ plannedWinner: 'h', finish: 'dirty', blowoff: false });
    const [d] = scriptConflicts([script()], [companion], { loop: card('loop', [m('l1', 'c', 'd')]) }, 44, ctx);
    expect(d).toMatchObject({ text: 'B and H aren\'t booked: this week\'s script has H beat B, dirty.', fix: { label: 'Book this pairing', book: ['b', 'h'], start: true } });
    // under the feud rules a pair still in another feud gets the reason, not a start fix the engine would refuse (Version 229 review)
    const [e] = scriptConflicts([script()], [companion], { loop: card('loop', [m('l1', 'c', 'd')]) }, 44, { ...ctx, feudRules: true, blocked: () => ({ act: 'End B vs C', why: 'B is still feuding with C' }) });
    expect(e?.text).toBe('B and H aren\'t booked: this week\'s script has H beat B, dirty. B is still feuding with C: end that feud first.');
    expect(e?.fix).toEqual({ label: 'End B vs C', clear: ['b', 'h'] });
    // the last week is the blowoff: the companion End plan checks it, not the script
    expect(scriptConflicts([script()], [companion], cards(), 46, ctx)).toEqual([]);
    // without its End plan (settled or unpinned) a script asks nothing
    expect(scriptConflicts([script()], [], cards({ plannedWinner: 'b' }), 44, ctx)).toEqual([]);
  });
  it('the office books the week\'s beat on both cards, wherever the pair works, and never pays the feud off early (I498)', async () => {
    const { followBeats, scriptBeats, scriptConflicts } = await import('../src/plans');
    const beats = scriptBeats([script()], 44);
    const wrong: WeekCards = {
      loop: card('loop', [m('l1', 'c', 'd'), m('l2', 'h', 'b', { plannedWinner: 'h', finish: 'dirty' })]),
      big: card('big', [m('b1', 'e', 'f'), m('b2', 'b', 'h', { plannedWinner: 'b', finish: 'dq', minutes: 17 }), m('b3', 'g', 'i')]),
    };
    const out = followBeats(wrong, beats);
    expect(out.big!.matches[1]).toEqual({ ...wrong.big!.matches[1], plannedWinner: 'h', finish: 'dirty', blowoff: false });
    // every other bout, and its place on the card, is the booker's
    expect([out.loop, out.big!.matches[0], out.big!.matches[2]]).toEqual([wrong.loop, wrong.big!.matches[0], wrong.big!.matches[2]]);
    expect(scriptConflicts([script()], [companion], out, 44, ctx)).toEqual([]);
    const early = followBeats({ ...wrong, big: card('big', [m('b2', 'b', 'h', { plannedWinner: 'h', finish: 'clean', blowoff: true })]) }, beats);
    expect(early.big!.matches[0]).toMatchObject({ plannedWinner: 'h', finish: 'dirty', blowoff: false });
    // nothing to change: the same cards; and the last week is the payoff's own
    const right = cards();
    expect(followBeats(right, beats)).toBe(right);
    expect(followBeats(wrong, scriptBeats([script()], 46))).toBe(wrong);
  });
  it('Book it as scripted always leaves a match that can run (I446)', async () => {
    const { scriptConflicts } = await import('../src/plans');
    const big = (o: Partial<MatchBooking>): WeekCards => ({ loop: card('loop', [m('l1', 'c', 'd')]), big: card('big', [m('b1', 'e', 'f'), m('b2', 'h', 'b', o)]) });
    const week = (finish: MatchBooking['finish']) => script({ beats: { ...script().beats, 44: { winner: 'h', finish } } });
    const runs = (beat: MatchBooking['finish'], o: Partial<MatchBooking>) => {
      const [c] = scriptConflicts([week(beat)], [companion], big(o), 44, ctx);
      const bout = fixed(c!.fix, big(o)).big!.matches[1]!;
      expect(stipulationProblems(bout, 'big', null, { version: 1 })).toEqual([]);
      return { text: c!.text, bout };
    };
    const dq = runs('dq', { finish: 'dirty', stip: 'nodq' });
    expect(dq.bout).toMatchObject({ plannedWinner: 'h', finish: 'dq' });
    expect('stip' in dq.bout).toBe(false);
    expect(dq.text).toBe('The card strays from the script: this week\'s script has H beat B by DQ. Booking that takes off the no disqualification rule.');
    // A finish the rule allows keeps it.
    const clean = runs('clean', { finish: 'dirty', stip: 'nodq' });
    expect(clean.bout.stip).toBe('nodq');
    expect(clean.text).toBe('The card strays from the script: this week\'s script has H beat B clean.');
    // The script's week isn't the payoff, so a loser-leaves-town match loses its rule with its blowoff.
    const llt = runs('clean', { finish: 'dirty', minutes: 24, stip: 'llt', blowoff: true });
    expect(llt.bout.stip).toBeUndefined();
    expect(llt.text).toMatch(/Booking that takes off the loser leaves town rule\.$/);
    // A draw gets its time limit and a fall apiece, and a win after a draw gets its falls.
    expect(runs('draw', { finish: 'clean', minutes: 14 }).bout.minutes).toBe(20);
    expect(runs('draw', { finish: 'clean', minutes: 24, stip: 'falls', falls: '2-0' }).bout).toMatchObject({ falls: '1-1', minutes: 24 });
    expect(runs('clean', { finish: 'draw', minutes: 24, stip: 'falls', falls: '1-1' }).bout.falls).toBe('2-1');
  });
  it('warns about the dates when only the date is wrong and keeps the scripted result (I447)', async () => {
    const { scriptConflicts, withScriptConflicts } = await import('../src/plans');
    const end = { ...companion, until: 51 };
    const booked = { ...cards(), big: card('big', [m('s', 'b', 'h', { plannedWinner: 'h', finish: 'dq', minutes: 19, blowoff: true })]) };
    const script47 = script({ end: 51, beats: { 47: { winner: 'h', finish: 'dq' } } });
    const conflicts = (cd: WeekCards) => withScriptConflicts(planConflicts([end], cd, 47, ctx), scriptConflicts([script47], [end], cd, 47, ctx));
    const both = conflicts(booked);
    expect(both).toHaveLength(1);
    expect(both[0]?.fix?.label).toBe('Book it as scripted');
    expect(both[0]?.text).toContain('This ends it on Nov. 22. The plan pays it off on Dec. 20.');
    expect(both[0]?.alt?.label).toBe('Keep it going');
    const dateOnly = fixed(both[0]?.alt, booked);
    expect(dateOnly.loop).toEqual(booked.loop);
    expect(conflicts(dateOnly)[0]?.fix?.label).toBe('Book it as scripted');
    expect(conflicts(fixed(both[0]?.fix, booked))).toEqual([]);
    const sat = { loop: card('loop', []), big: booked.big };
    const early = conflicts(sat);
    expect(early).toHaveLength(1);
    expect(early[0]?.text).toContain('This ends it on Nov. 22. The plan pays it off on Dec. 20.');
    expect(early[0]?.fix?.label).toBe('Keep it going');
    const kept = fixed(early[0]!.fix, sat);
    expect(kept.big!.matches[0]).toMatchObject({ plannedWinner: 'h', finish: 'dq', minutes: 19, blowoff: false });
    expect(conflicts(kept)).toEqual([]);
    const loserLeavesTown = { loop: sat.loop, big: card('big', [m('s', 'b', 'h', { blowoff: true, stip: 'llt' })]) };
    const [warning] = planConflicts([end], loserLeavesTown, 47, ctx);
    expect(fixed(warning?.fix, loserLeavesTown).big!.matches[0]!.stip).toBeUndefined();
  });
  it('a stray offers Re-plan from here, from the result booked (D209)', async () => {
    const { scriptConflicts } = await import('../src/plans');
    const [c] = scriptConflicts([script()], [companion], cards({ plannedWinner: 'b', finish: 'clean' }), 44, ctx);
    expect(c?.fix).toMatchObject({ label: 'Book it as scripted' });
    expect(c?.alt).toEqual({ label: 'Re-plan from here', replan: { script: 'bh', week: 44, beat: { winner: 'b', finish: 'clean' } } });
    // unbooked has nothing to re-plan from
    const [d] = scriptConflicts([script()], [companion], { loop: card('loop', [m('l1', 'c', 'd')]) }, 44, ctx);
    expect(d?.alt).toBeUndefined();
  });
  it('replanScript keeps earlier weeks and the end, books this week as booked, and lays out the rest', async () => {
    const { replanScript } = await import('../src/plans');
    const s = script({ start: 43, beats: { 43: { winner: 'b', finish: 'dq' }, 44: { winner: 'h', finish: 'dirty' }, 45: { winner: 'b', finish: 'clean' }, 46: { winner: 'h', finish: 'clean' } } });
    const out = replanScript(s, 44, { winner: 'b', finish: 'clean' }, { 45: { winner: 'h', finish: 'dq' }, 46: { winner: 'b', finish: 'clean' } });
    expect(out.beats).toEqual({ 43: { winner: 'b', finish: 'dq' }, 44: { winner: 'b', finish: 'clean' }, 45: { winner: 'h', finish: 'dq' }, 46: { winner: 'b', finish: 'clean' } });
    expect(out).toMatchObject({ id: 'bh', start: 43, end: 46, who: ['b', 'h'] });
    expect(s.beats['44']).toEqual({ winner: 'h', finish: 'dirty' });
  });
  it('keeps only well-formed scripts', async () => {
    const { validScripts } = await import('../src/plans');
    expect(validScripts([script()])).toBe(true);
    expect(validScripts([script({ end: 40 })])).toBe(false);
    expect(validScripts([script({ beats: { 44: { winner: 'x', finish: 'dirty' } } })])).toBe(false);
    expect(validScripts([script({ beats: { 44: { winner: 'h', finish: 'sideways' as 'dirty' } } })])).toBe(false);
    expect(validScripts([script({ state: 'missed', settled: { week: 45, why: 'x' } })])).toBe(true);
    expect(validScripts([script({ state: 'gone' as 'missed' })])).toBe(false);
    // D182: the route the plan was laid out along
    expect(validScripts([script({ route: 'escape' })])).toBe(true);
    expect(validScripts([script({ route: 'sideways' as 'escape' })])).toBe(false);
  });
});

describe('a finish changed over a refusal (I501)', () => {
  const story = async (end: number) => {
    const { changedFinishes, refusedConflicts, refusedStories, scriptConflicts, withScriptConflicts } = await import('../src/plans');
    const beats = Object.fromEntries(Array.from({ length: end - 40 }, (_, k) => [String(41 + k), { winner: k % 2 ? 'a' : 'b', finish: 'dirty' as const }]));
    const s = { id: 'a-b', who: ['a', 'b'] as [string, string], start: 41, end, beats: { ...beats, 44: { winner: 'a', finish: 'clean' as const } } };
    const p = plan('end', ['a', 'b'], end, { id: 'script-a-b' });
    const on = (cards: WeekCards) => withScriptConflicts(planConflicts([p], cards, 44, { ...ctx, running: () => true }), scriptConflicts([s], [p], cards, 44, ctx));
    return { s, p, on, changedFinishes, refusedConflicts, refusedStories };
  };
  const approved: WeekCards = { loop: card('loop', [m('l1', 'c', 'd')]), big: card('big', [m('b1', 'a', 'b', { finish: 'clean' })]) };
  const ran: WeekCards = { ...approved, big: card('big', [m('b1', 'a', 'b', { finish: 'dq' })]) };
  const refusals = { 'refusal:b1:b': 'change_finish' as const, 'refusal:l1:d': 'pay' as const };
  it('is told from a card that strays: the way out is to settle the refusal another way, never to book it as scripted again', async () => {
    const { on, changedFinishes, refusedConflicts } = await story(48);
    expect(changedFinishes(refusals)).toEqual([{ key: 'refusal:b1:b', bout: 'b1', who: 'b' }]);
    const [c, ...rest] = refusedConflicts(on(ran), on(approved), approved, changedFinishes(refusals), ctx.name);
    expect(rest).toEqual([]);
    expect(c!.text).toBe('B refused to lose clean to A, so the finish was changed. This week\'s script has A beat B clean.');
    expect(c!.fix).toEqual({ label: 'Settle the refusal another way', settle: 'refusal:b1:b' });
    expect(c!.alt).toMatchObject({ label: 'Re-plan from here', replan: { week: 44, beat: { winner: 'a', finish: 'dq' } } });
  });
  it('a card that strayed before anybody refused keeps its own fix', async () => {
    const { on, changedFinishes, refusedConflicts } = await story(48);
    const off: WeekCards = { ...approved, big: card('big', [m('b1', 'a', 'b', { finish: 'dq' })]) };
    expect(refusedConflicts(on(off), on(off), off, changedFinishes(refusals), ctx.name)).toEqual(on(off));
    // and somebody else's refusal has nothing to do with it
    expect(refusedConflicts(on(ran), on(approved), approved, [{ key: 'refusal:l1:d', bout: 'l1', who: 'd' }], ctx.name)).toEqual(on(ran));
  });
  it('before the payoff the storyline can take it as it went: that week\'s result, and every other week as laid out', async () => {
    const { s, on, changedFinishes, refusedConflicts, refusedStories } = await story(48);
    const found = refusedConflicts(on(ran), on(approved), approved, changedFinishes(refusals), ctx.name);
    const took = refusedStories([s], found, ctx.name);
    expect(took.scripts[0]!.beats).toEqual({ ...s.beats, 44: { winner: 'a', finish: 'dq' } });
    expect(took.notes).toEqual(['B refused to lose clean to A, so A won by DQ instead. The storyline goes on from there.']);
    // nothing refused, nothing taken
    expect(refusedStories([s], on(ran), ctx.name)).toEqual({ scripts: [s], notes: [] });
  });
  it('the payoff can\'t be taken as it went: it has to be settled', async () => {
    const { s, on, changedFinishes, refusedConflicts, refusedStories } = await story(44);
    const pay: WeekCards = { ...approved, big: card('big', [m('b1', 'a', 'b', { finish: 'clean', blowoff: true })]) };
    const found = refusedConflicts(on(ran), on(pay), pay, changedFinishes(refusals), ctx.name);
    expect(found.map((c) => c.fix)).toEqual([{ label: 'Settle the refusal another way', settle: 'refusal:b1:b' }]);
    expect(found[0]!.text).toBe('B refused to lose clean to A, so the finish was changed. A vs B is booked tonight but not as its blowoff.');
    expect(refusedStories([s], found, ctx.name)).toEqual({ scripts: [s], notes: [] });
  });
});

describe('a script that slips (D135 H)', () => {
  const script = (o: Partial<import('../src/plans').FeudScript> = {}): import('../src/plans').FeudScript =>
    ({ id: 'bh', who: ['b', 'h'], start: 44, end: 46, beats: { 44: { winner: 'h', finish: 'dirty' }, 45: { winner: 'b', finish: 'clean' }, 46: { winner: 'h', finish: 'clean' } }, ...o });
  const companion = plan('end', ['b', 'h'], 46, { id: 'script-bh' });
  const on = () => true;
  const bout = [{ a: 'h', b: 'b', winner: 'h', finish: 'dirty' }];

  it('flags a blowoff the feud has not been built long enough for, with a reschedule', async () => {
    const { scriptConflicts } = await import('../src/plans');
    const big: WeekCards = { loop: card('loop', [m('l1', 'c', 'd')]), big: card('big', [m('m1', 'e', 'f'), m('m2', 'h', 'b', { plannedWinner: 'h', finish: 'clean', blowoff: true })]) };
    const [c] = scriptConflicts([script()], [companion], big, 46, { ...ctx, minWeeks: 4, built: () => 2 });
    expect(c).toMatchObject({ text: 'B vs H has run 2 weeks, so it can\'t be blown off here: a blowoff needs 4. Move the blowoff to a later show, or run this week without it.', fix: { label: 'Reschedule the blowoff', reschedule: 'bh' } });
    expect(scriptConflicts([script()], [companion], big, 46, { ...ctx, minWeeks: 4, built: () => 4 })).toEqual([]);
    // The rotate loop (I410): old enough, but short of its weeknight matches.
    const [short] = scriptConflicts([script()], [companion], big, 46, { ...ctx, minWeeks: 4, built: () => 4, short: () => 1 });
    expect(short).toMatchObject({ text: 'B vs H can\'t be blown off here: the feud needs one more weeknight match first. Move the blowoff to a later show, or run this week without it.', fix: { label: 'Reschedule the blowoff', reschedule: 'bh' } });
    expect(scriptConflicts([script()], [companion], big, 46, { ...ctx, minWeeks: 4, built: () => 4, short: () => 0 })).toEqual([]);
    const { planConflicts, withScriptConflicts } = await import('../src/plans');
    const generic = planConflicts([companion], { ...big, big: card('big', [m('m1', 'e', 'f'), m('m2', 'h', 'b')]) }, 46, ctx);
    expect(generic.length).toBe(1);
    const both = withScriptConflicts(generic, [c!]);
    expect(both).toEqual([c]);
  });
  it('settles a script: running, missed for a week off or an early end, completed at its blowoff', async () => {
    const { settleScripts, scriptActive, scriptBeats } = await import('../src/plans');
    expect(settleScripts([script()], 44, bout, [], on, ctx)[0]).toEqual(script());
    expect(settleScripts([script()], 43, [], [], on, ctx)[0]).toEqual(script());
    const missed = settleScripts([script()], 45, [], [], on, ctx)[0]!;
    expect(missed).toMatchObject({ state: 'missed', settled: { week: 45, why: 'B and H weren\'t booked together, so the feud stopped.' } });
    expect(scriptActive(missed)).toBe(false);
    expect(scriptBeats([missed], 46)).toEqual([]);
    // settled scripts stay as they are
    expect(settleScripts([missed], 46, bout, [], on, ctx)[0]).toBe(missed);
    expect(settleScripts([script()], 45, bout, [{ a: 'b', b: 'h', how: 'blowoff' }], on, ctx)[0]).toMatchObject({ state: 'missed', settled: { why: 'B vs H was blown off early.' } });
    expect(settleScripts([script()], 45, bout, [], (id) => id !== 'h', ctx)[0]).toMatchObject({ state: 'missed', settled: { why: 'H left the roster.' } });
    expect(settleScripts([script()], 46, bout, [], on, ctx)[0]).toMatchObject({ state: 'missed', settled: { why: 'B vs H wasn\'t blown off at its show.' } });
    expect(settleScripts([script()], 46, bout, [{ a: 'h', b: 'b', how: 'blowoff' }], on, ctx)[0]).toMatchObject({ state: 'completed', settled: { week: 46, why: 'B vs H was blown off, as laid out.' } });
    // a headliner's script completes only as the main event (Codex R9)
    expect(settleScripts([script({ headliner: true })], 46, bout, [{ a: 'h', b: 'b', how: 'blowoff' }], on, ctx)[0]).toMatchObject({ state: 'missed', settled: { why: 'B vs H was blown off, but not as the main event.' } });
    expect(settleScripts([script({ headliner: true })], 46, bout, [{ a: 'h', b: 'b', how: 'blowoff', main: true }], on, ctx)[0]).toMatchObject({ state: 'completed' });
  });
});

describe('a wrestler who can\'t work (Codex R10)', () => {
  it('says why, once, at the Office and the Cards: a feud plan can\'t be kept; a protect plan only when he has gone', async () => {
    const { planConflicts, unavailableConflict, withScriptConflicts } = await import('../src/plans');
    const why = (id: string) => (id === 'b' ? 'has left the promotion' : id === 'e' ? 'isn\'t fit to work this week' : null);
    const c2 = { ...ctx, unavailable: why };
    expect(unavailableConflict(plan('end', ['b', 'h'], 46), c2)?.text).toBe('B has left the promotion, so B and H can\'t be booked together and this plan can\'t be kept.');
    expect(unavailableConflict(plan('protect', ['e'], 46), c2)).toBeNull();
    expect(unavailableConflict(plan('protect', ['b'], 46), c2)?.text).toBe('B has left the promotion, so this plan can\'t be kept.');
    const cards: WeekCards = { loop: card('loop', [m('l1', 'c', 'd')]) };
    const got = planConflicts([plan('end', ['b', 'h'], 46)], cards, 44, c2);
    expect(got).toHaveLength(1);
    expect(got[0]!.text).toMatch(/has left the promotion/);
    // one commitment, one warning: a script's own warning stands for its End plan's
    const p = plan('end', ['b', 'h'], 46, { id: 'script-bh' });
    expect(withScriptConflicts([{ plan: p, text: 'plan' }], [{ plan: p, text: 'script' }]).map((x) => x.text)).toEqual(['script']);
  });
});

// The 0.66.0 playtest (proposal A): "Headliner chosen" stood over a plan whose wrestler had left; a week out hurt is
// still the headliner, so only a departure says so.
describe('departedOf', () => {
  it('names only those who have left or are leaving, never one out for the week (final review M4)', async () => {
    const { departedOf } = await import('../src/plans');
    const why = (m: Record<string, string>) => (id: string) => m[id] ?? null;
    expect(departedOf(['b', 'h'], why({ b: 'has left the promotion', h: 'isn\'t fit to work this week' }))).toEqual(['b']);
    expect(departedOf(['b', 'h'], why({ b: 'has left the promotion', h: 'has retired' }))).toEqual(['b', 'h']);
    expect(departedOf(['b', 'h'], why({ h: 'is suspended' }))).toEqual([]);
  });
});
describe('headlinerOut', () => {
  it('a departure, done or under way, names the wrestler; a week out names no one', async () => {
    const { headlinerOut } = await import('../src/plans');
    const name = (id: string) => id.toUpperCase();
    const why = (m: Record<string, string>) => (id: string) => m[id] ?? null;
    expect(headlinerOut(['b', 'h'], name, why({ b: 'has left the promotion' }))).toBe('B has left');
    expect(headlinerOut(['b', 'h'], name, why({ h: 'has retired' }))).toBe('H has left');
    expect(headlinerOut(['b', 'h'], name, why({ b: 'was released' }))).toBe('B has left');
    // A touring attraction gone home has left; one who has only worked all the dates is still in the territory (final review).
    expect(headlinerOut(['b', 'h'], name, why({ b: 'has finished his tour of the territory' }))).toBe('B has left');
    expect(headlinerOut(['b', 'h'], name, why({ b: 'has finished their tour of the territory' }))).toBe('B has left');
    expect(headlinerOut(['b', 'h'], name, why({ b: 'has worked all her dates' }))).toBeNull();
    expect(headlinerOut(['b', 'h'], name, why({ b: 'is leaving the promotion this week' }))).toBe('B is leaving');
    expect(headlinerOut(['b', 'h'], name, why({ h: 'is being released this week' }))).toBe('H is leaving');
    expect(headlinerOut(['b', 'h'], name, why({ b: 'has left the promotion', h: 'has retired' }))).toBe('B and H can no longer be booked');
    for (const r of ['isn\'t fit to work this week', 'is suspended', 'is out of town, back week 46', 'is a special attraction, in the territory from week 44']) {
      expect(headlinerOut(['b', 'h'], name, why({ b: r }))).toBeNull();
    }
    expect(headlinerOut(['b', 'h'], name, why({}))).toBeNull();
  });
});

describe('Road to December 317, week 49 (I478)', () => {
  const who = ['C0008', 'C0016'];
  const loop = card('loop', [m('C49-L-5', who[0]!, who[1]!, { finish: 'clean' })]);
  const cards: WeekCards = { loop, feuds: { drop: [{ a: 'C0016', b: 'C0008', by: 'booker' }] } };
  it('warns even when the pair works together and offers to keep the same date', () => {
    for (const p of [plan('end', who, 51, { made: 42 }), plan('keep', who, 51), plan('end', who, 51, { headliner: true })]) {
      const [warning] = planConflicts([p], cards, 49, ctx);
      expect(warning?.text).toMatch(/office.*drop/i);
      expect(warning?.fix).toMatchObject({ label: 'Take it over', take: who });
      expect(planConflicts([p], { loop }, 49, ctx)).toEqual([]);
    }
  });
  it('leaves an owner drop alone and lets a keep plan reach its last week', () => {
    const own: WeekCards = { loop, feuds: { drop: [{ a: 'C0008', b: 'C0016', by: 'owner' }] } };
    expect(planConflicts([plan('end', who, 51)], own, 49, ctx)).toEqual([]);
    expect(planConflicts([plan('keep', who, 49)], cards, 49, ctx)).toEqual([]);
  });
});
