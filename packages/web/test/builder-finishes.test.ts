/**
 * The card builder's finishes (D207): the Stipulation step's options, the finish table's draw row and fall score, a
 * draw's time limits, and how the choices keep each other legal. Without the rules nothing new is offered.
 */
import { describe, expect, it } from 'vitest';
import { boutsToMatches, stipulationProblems, type BoutPlan, type Card, type FinishRules, type MatchBooking } from '@payoff/engine';
import type { Constants } from '@payoff/constants';
import { callShortfall, applyCall, askFor, asBlowoff, callSlot, drawMinutes, finishOptions, guideSlot, hisPick, keepCall, minutesFloor, notBlowoff, pickFinish, pickMinutes, pickStip, planStipNote, stipOptions } from '../src/finishes';
import { checkBuild } from '../src/save';

const RULES: FinishRules = { version: 1 };
const pair = ['C0001', 'C0002'] as const;
const slot = (x: Partial<BoutPlan> = {}): BoutPlan => ({ wrestlers: pair, plannedWinner: 'C0001', ...x });

describe('without the rules', () => {
  it('offers no stipulation and no draw', () => {
    expect(stipOptions('big', slot({ blowoff: true }), undefined)).toEqual([]);
    expect(finishOptions(slot(), undefined).map((o) => o.finish)).toEqual(['clean', 'dirty', 'dq']);
  });
});

describe('the Stipulation step', () => {
  it('on the loop offers falls, and the cage, no DQ and loser leaves town for big shows only', () => {
    const o = stipOptions('loop', slot(), RULES);
    expect(o.map((x) => x.kind)).toEqual([null, 'falls', 'nodq', 'cage', 'llt']);
    expect(o.find((x) => x.kind === 'falls')!.enabled).toBe(true);
    for (const k of ['nodq', 'cage', 'llt'] as const) expect(o.find((x) => x.kind === k)).toMatchObject({ enabled: false, why: 'big shows only' });
  });
  it('on a big show keeps loser leaves town for a feud\'s blowoff', () => {
    expect(stipOptions('big', slot(), RULES).find((x) => x.kind === 'llt')).toMatchObject({ enabled: false, why: 'a feud\'s blowoff only' });
    expect(stipOptions('big', slot({ blowoff: true }), RULES).find((x) => x.kind === 'llt')!.enabled).toBe(true);
  });
  it('falls needs 20 minutes', () => {
    // The owner's length holds: falls is closed below 20. The booker's length is lengthened when falls is picked.
    expect(stipOptions('loop', slot({ minutes: 15, minutesBy: 'owner' }), RULES).find((x) => x.kind === 'falls')).toMatchObject({ enabled: false, why: 'needs 20 minutes' });
    expect(stipOptions('loop', slot({ minutes: 15, minutesBy: 'booker' }), RULES).find((x) => x.kind === 'falls')!.enabled).toBe(true);
  });
});

describe('what each step asks the booker (BACKLOG 77)', () => {
  // He makes no finishes call over the owner's finish (D207), so a step's call is asked with the owner's choices before
  // it: a stipulation and a length he'd book with the finish the owner chose, never a falls length the finish ruled out.
  const chosen = slot({ finish: 'dirty', minutes: 20, minutesBy: 'owner', blowoff: true, blowoffBy: 'owner' });
  it('the winner and the finish are compared against the bare pairing', () => {
    expect(askFor('pairing', chosen)).toEqual({ wrestlers: pair });
  });
  it('the Stipulation step against the owner\'s winner, finish and blowoff, not his length', () => {
    expect(askFor('stip', chosen)).toEqual({ wrestlers: pair, plannedWinner: 'C0001', finish: 'dirty', blowoff: true, blowoffBy: 'owner' });
    expect(askFor('stip', slot({ blowoff: true, blowoffBy: 'booker' }))).toEqual({ wrestlers: pair, plannedWinner: 'C0001' });
  });
  it('the Time step against those and the owner\'s stipulation, with its score', () => {
    expect(askFor('minutes', { ...chosen, stip: 'falls', falls: '2-0' })).toEqual({ wrestlers: pair, plannedWinner: 'C0001', finish: 'dirty', blowoff: true, blowoffBy: 'owner', stip: 'falls', falls: '2-0' });
    expect(askFor('minutes', { ...chosen, stip: null })).toMatchObject({ stip: null });
    expect(askFor('minutes', chosen)).not.toHaveProperty('stip');
  });
});

describe('the finish table', () => {
  it('adds a time-limit draw under the rules', () => {
    expect(finishOptions(slot(), RULES).map((o) => o.finish)).toEqual(['clean', 'dirty', 'dq', 'draw']);
  });
  it('disables the DQ in a cage', () => {
    expect(finishOptions(slot({ stip: 'cage' }), RULES).find((o) => o.finish === 'dq')).toMatchObject({ enabled: false, why: 'no disqualification in a cage' });
  });
  it('disables the draw on a blowoff: the feud needs a winner', () => {
    expect(finishOptions(slot({ blowoff: true }), RULES).find((o) => o.finish === 'draw')).toMatchObject({ enabled: false, why: 'a blowoff needs a winner' });
  });
  it('shows a falls bout\'s score with its finish', () => {
    const o = finishOptions(slot({ stip: 'falls', minutes: 20 }), RULES);
    expect(o.find((x) => x.finish === 'clean')!.falls).toBe('2-1');
    expect(o.find((x) => x.finish === 'draw')!.falls).toBe('1-1');
  });
});

describe('the choices keep each other legal (Review Focus 2)', () => {
  it('minutes below 20 on a falls bout clear the falls, with a note', () => {
    const r = pickMinutes(slot({ stip: 'falls', falls: '2-1', finish: 'clean', minutes: 20 }), 15);
    expect(r.slot.stip).toBeNull();
    expect(r.slot.falls).toBeUndefined();
    expect(r.slot.minutes).toBe(15);
    expect(r.note).toMatch(/two out of three falls needs 20 minutes/i);
  });
  it('a draw on a falls bout scores it 1–1, and a winner\'s finish after it 2–1', () => {
    const drawn = pickFinish(slot({ stip: 'falls', falls: '2-0', finish: 'clean', minutes: 20 }), 'draw');
    expect(drawn).toMatchObject({ finish: 'draw', falls: '1-1' });
    expect(pickFinish(drawn, 'dirty')).toMatchObject({ finish: 'dirty', falls: '2-1' });
  });
  it('a draw takes a time limit: 20 or 30 on the loop, up to 60 on a big show', () => {
    expect(drawMinutes('loop')).toEqual([20, 30]);
    expect(drawMinutes('big')).toEqual([20, 30, 45, 60]);
    expect(pickFinish(slot({ minutes: 12 }), 'draw').minutes).toBe(20);
  });
  it('a cage turns a booked DQ dirty, with a note', () => {
    const r = pickStip(slot({ finish: 'dq', minutes: 15 }), 'cage');
    expect(r.slot).toMatchObject({ stip: 'cage', finish: 'dirty' });
    expect(r.note).toMatch(/no disqualification/i);
  });
  it('falls lengthens a short bout to 20 and scores a win 2–1', () => {
    expect(pickStip(slot({ finish: 'clean', minutes: 12 }), 'falls').slot).toMatchObject({ stip: 'falls', falls: '2-1', minutes: 20 });
  });
  it('the card carries the stipulation and the score to the engine; "none" carries nothing', () => {
    const [m] = boutsToMatches('c', [slot({ stip: 'falls', falls: '2-0', finish: 'clean', minutes: 22 })]);
    expect(m).toMatchObject({ stip: 'falls', falls: '2-0' });
    expect(boutsToMatches('c', [slot({ stip: null, finish: 'clean', minutes: 12 })])[0]).not.toHaveProperty('stip');
  });
});

describe('a saved build', () => {
  const card = (s: unknown) => ({ slots: [s, null, null, null], active: 0, pick: 'feuds' });
  it('keeps a draw with a fall apiece, and drops a draw scored 2–0', () => {
    expect(checkBuild({ week: 5, loop: card({ wrestlers: pair, finish: 'draw', stip: 'falls', falls: '1-1', minutes: 30 }) }, 5).damaged).toBe(false);
    expect(checkBuild({ week: 5, loop: card({ wrestlers: pair, stip: null }) }, 5).damaged).toBe(false);
    expect(checkBuild({ week: 5, loop: card({ wrestlers: pair, finish: 'draw', stip: 'falls', falls: '2-0', minutes: 30 }) }, 5).damaged).toBe(true);
    expect(checkBuild({ week: 5, loop: card({ wrestlers: pair, stip: 'ladder' }) }, 5).damaged).toBe(true);
  });
});

describe('the running order keeps a card the engine takes (final review)', () => {
  const bout = (x: Partial<MatchBooking> = {}): MatchBooking => ({ id: 'big-1', wrestlers: pair, plannedWinner: 'C0001', finish: 'clean', minutes: 12, ...x });
  it('a loser-leaves-town blowoff that is kept going loses the stipulation with the blowoff', () => {
    const llt = bout({ blowoff: true, stip: 'llt' });
    expect(stipulationProblems(notBlowoff(llt), 'big')).toEqual([]);
    expect(notBlowoff(llt, false)).toEqual(bout({ blowoff: false }));
    const cage = bout({ blowoff: true, stip: 'cage' });
    expect(notBlowoff(cage)).toEqual(bout({ stip: 'cage' }));
  });
  it('minutes under a falls bout or a draw are under its floor', () => {
    expect(minutesFloor(bout())).toBe(1);
    expect(minutesFloor(bout({ stip: 'falls', falls: '2-1' }))).toBe(20);
    expect(minutesFloor(bout({ finish: 'draw' }))).toBe(20);
  });
  it('a draw marked the blowoff becomes a clean win', () => {
    expect(stipulationProblems(asBlowoff(bout({ finish: 'draw', minutes: 20 })), 'big')).toEqual([]);
    expect(asBlowoff(bout({ finish: 'draw', minutes: 20, stip: 'falls', falls: '1-1' }))).toEqual(bout({ finish: 'clean', minutes: 20, stip: 'falls', falls: '2-1', blowoff: true }));
    expect(asBlowoff(bout({ finish: 'dirty' }))).toEqual(bout({ finish: 'dirty', blowoff: true }));
  });
});

describe('the guided main event starts from the booker\'s whole proposal (the mobile playtest, High 02)', () => {
  const main: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'dq', minutes: 20, stip: 'falls', falls: '2-1' };
  it('keeps his stipulation, fall score and length, and leaves the winner and finish to the player', () => {
    expect(guideSlot(main)).toEqual({ wrestlers: ['logan', 'rourke'], minutes: 20, minutesBy: 'booker', stip: 'falls', falls: '2-1' });
  });
  it('keeps his plain match plain: he isn\'t asked again for the bare pairing, where he might call falls (I542)', () => {
    const { stip: _s, falls: _f, ...plain } = main;
    expect(guideSlot(plain)).toEqual({ wrestlers: ['logan', 'rourke'], minutes: 20, minutesBy: 'booker', stip: null });
  });
  it('leaves a fall apiece behind with his draw, so the slot stays legal until the player picks a finish', () => {
    expect(guideSlot({ ...main, finish: 'draw', falls: '1-1' })).toEqual({ wrestlers: ['logan', 'rourke'], minutes: 20, minutesBy: 'booker', stip: 'falls' });
  });
  it('locks his format through the player\'s own winner and finish', () => {
    const s = pickFinish({ ...guideSlot(main), plannedWinner: 'logan' }, 'dq');
    expect([s.stip, s.falls, s.minutes]).toEqual(['falls', '2-1', 20]);
  });
});

describe('the booker\'s own pick is his whole call (I542)', () => {
  const falls = { plannedWinner: 'logan', finish: 'dq' as const, minutes: 20, stip: 'falls' as const, falls: '2-1' as const };
  it('takes his length and his kind when the pitch is the winner and finish he called', () => {
    expect(hisPick(falls, { winner: 'logan', finish: 'dq' }, undefined)).toEqual({ minutes: 20, stip: 'falls', falls: '2-1' });
    expect(hisPick({ ...falls, stip: undefined, falls: undefined, minutes: 16 }, { winner: 'logan', finish: 'dq' }, undefined)).toEqual({ minutes: 16 });
  });
  it('is no part of another pitch, nor of a kind the player chose', () => {
    expect(hisPick(falls, { winner: 'rourke', finish: 'dq' }, undefined)).toBeNull();
    expect(hisPick(falls, { winner: 'logan', finish: 'clean' }, undefined)).toBeNull();
    expect(hisPick(falls, { winner: 'logan', finish: 'dq' }, null)).toBeNull();
    expect(hisPick(falls, { winner: 'logan', finish: 'dq' }, 'cage')).toBeNull();
    expect(hisPick(falls, { winner: 'logan', finish: 'dq' }, 'falls')).toEqual({ minutes: 20, stip: 'falls', falls: '2-1' });
    expect(hisPick(null, { winner: 'logan', finish: 'dq' }, undefined)).toBeNull();
  });
});

describe('the call (BACKLOG 78): the booker\'s main event with the player\'s winner and finish', () => {
  const main: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'dq', minutes: 20, stip: 'falls', falls: '2-1' };
  it('starts from the guided slot, nothing picked', () => {
    expect(callSlot(main, null)).toEqual(guideSlot(main));
    expect(callSlot(main, null).plannedWinner).toBeUndefined();
  });
  it('keeps his blowoff as his', () => {
    expect(callSlot({ ...main, blowoff: true }, null)).toMatchObject({ blowoff: true, blowoffBy: 'booker' });
  });
  it('starts ticked from the player\'s own plan', () => {
    expect(callSlot(main, { winner: 'rourke', finish: 'clean' })).toMatchObject({ plannedWinner: 'rourke', finish: 'clean' });
  });
  it('keeps a future payoff out of the call and drops a rule that would end the feud (I447)', () => {
    const proposed: MatchBooking = { ...main, blowoff: true, stip: 'llt', minutes: 24 };
    const script = { winner: 'rourke', finish: 'clean' as const };
    const pick = callSlot(proposed, script, true);
    expect(pick).toMatchObject({ plannedWinner: 'rourke', finish: 'clean', minutes: 24, blowoff: false, blowoffBy: 'owner', stip: null });
    const locked = applyCall(card(proposed), pick).matches.at(-1)!;
    expect(locked.blowoff).toBeFalsy();
    expect(locked.stip).toBeUndefined();
    expect(callSlot(proposed, script, false)).toMatchObject({ blowoff: true, stip: 'llt' });
    expect(callSlot(proposed, null, true)).toMatchObject({ blowoff: false, stip: null });
  });
  it('a planned finish his stipulation turns away takes the stipulation off (I446)', () => {
    const nodq: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'dirty', minutes: 19, stip: 'nodq' };
    const pick = callSlot(nodq, { winner: 'rourke', finish: 'dq' });
    expect(pick).toMatchObject({ plannedWinner: 'rourke', finish: 'dq', stip: null });
    const booked = applyCall({ ...card(nodq), kind: 'big' }, pick).matches.at(-1)!;
    expect(booked).toMatchObject({ plannedWinner: 'rourke', finish: 'dq' });
    expect(stipulationProblems(booked, 'big', null, RULES)).toEqual([]);
    // One it allows leaves the stipulation on.
    expect(callSlot(nodq, { winner: 'rourke', finish: 'clean' })).toMatchObject({ finish: 'clean', stip: 'nodq' });
  });
  it('a planned draw takes his blowoff off and scores his falls one apiece (I446)', () => {
    const falls: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'clean', minutes: 24, stip: 'falls', falls: '2-1', blowoff: true };
    const booked = applyCall({ ...card(falls), kind: 'big' }, callSlot(falls, { winner: 'logan', finish: 'draw' })).matches.at(-1)!;
    expect(booked).toMatchObject({ finish: 'draw', stip: 'falls', falls: '1-1' });
    expect(booked.blowoff).toBeUndefined();
    expect(stipulationProblems(booked, 'big', null, RULES)).toEqual([]);
  });
  it('says when the plan took his stipulation off', () => {
    const nodq: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'dirty', minutes: 19, stip: 'nodq' };
    expect(planStipNote(nodq, 'dq', 'Mel')).toBe('Your plan ends this one by disqualification, so Mel\'s no disqualification rule is off.');
    expect(planStipNote(nodq, 'clean', 'Mel')).toBeNull();
    expect(planStipNote({ ...nodq, stip: 'llt' }, 'draw', 'Mel')).toBe('Your plan ends this one in a draw, so Mel\'s loser leaves town rule is off.');
    expect(planStipNote(main, 'dq', 'Mel')).toBeNull();
  });
  const bouts = (n: number): MatchBooking[] => Array.from({ length: n }, (_, k) => ({ id: `m${k}`, wrestlers: [`a${k}`, `b${k}`] as const, plannedWinner: `a${k}`, finish: 'clean' as const, minutes: 10 }));
  const card = (main: MatchBooking): Card => ({ id: 'C1-L', kind: 'loop', matches: [...bouts(5), main] }) as unknown as Card;
  it('writes the pick onto his main event and leaves his other bouts alone', () => {
    const plain: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'clean', minutes: 15 };
    const out = applyCall(card(plain), { wrestlers: ['logan', 'rourke'], finish: 'draw', minutes: 15, minutesBy: 'booker' });
    expect(out.matches.at(-1)).toMatchObject({ finish: 'draw', minutes: 20 });
    expect(out.matches.slice(0, 5)).toEqual(card(plain).matches.slice(0, 5));
  });
  it('takes the winner, finish and fall score', () => {
    const out = applyCall(card(main), { ...guideSlot(main), plannedWinner: 'rourke', finish: 'clean', falls: '2-0' });
    expect(out.matches.at(-1)).toMatchObject({ plannedWinner: 'rourke', finish: 'clean', falls: '2-0', stip: 'falls', minutes: 20 });
  });
  it('clears his blowoff when the player keeps the feud going', () => {
    const out = applyCall(card({ ...main, blowoff: true }), { ...guideSlot(main), plannedWinner: 'logan', finish: 'clean', blowoff: false });
    expect(out.matches.at(-1)!.blowoff).toBeUndefined();
  });
  it('drops his stipulation when the call drops it (Keep it going on a loser-leaves-town blowoff)', () => {
    const llt: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'clean', minutes: 20, stip: 'llt', blowoff: true };
    const kept = pickStip(callSlot(llt, null), null).slot;
    const out = applyCall(card(llt), { ...kept, plannedWinner: 'rourke', finish: 'clean', blowoff: false, blowoffBy: 'owner' });
    expect(out.matches.at(-1)!.stip).toBeUndefined();
    expect(out.matches.at(-1)!.blowoff).toBeUndefined();
  });
  it('keeps his stipulation when the call leaves it unset', () => {
    const out = applyCall(card(main), { wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'clean' });
    expect(out.matches.at(-1)!.stip).toBe(main.stip);
  });
  it('fits his undercard to the show when a called draw lengthens the main event (BACKLOG 79)', () => {
    const plain: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'clean', minutes: 15 };
    const c = { SHOW_MINUTES_LOOP: 68, SHOW_MINUTES_BIG: 90, PROMO_MINUTES: 3 } as unknown as Constants;
    const out = applyCall(card(plain), { wrestlers: ['logan', 'rourke'], finish: 'draw', minutes: 15, minutesBy: 'booker' }, c);
    expect(out.matches.at(-1)).toMatchObject({ finish: 'draw', minutes: 20 });
    expect(out.matches.reduce((a, m) => a + m.minutes, 0)).toBe(68);
    // A card that already fits comes back with its undercard as he booked it.
    const roomy = { ...c, SHOW_MINUTES_LOOP: 90 } as unknown as Constants;
    expect(applyCall(card(plain), { wrestlers: ['logan', 'rourke'], finish: 'draw' }, roomy).matches.slice(0, 5)).toEqual(card(plain).matches.slice(0, 5));
  });
  it('leaves the earlier game’s short openers alone when the original call already fits (763)', () => {
    const c = { SHOW_MINUTES_LOOP: 100, PROMO_MINUTES: 3 } as Constants;
    const his: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], plannedWinner: 'logan', finish: 'clean', minutes: 20 };
    const draft = { ...card(his), matches: [{ ...bouts(1)[0]!, minutes: 3 }, ...card(his).matches.slice(1)] };
    const pick = callSlot(his, { winner: 'logan', finish: 'clean' });
    expect(applyCall(draft, pick, c)).toEqual(draft);
    expect(callShortfall(draft, pick, c)).toBe(0);
  });
  it('holds the called draw and fits three automatic draws without one-minute bouts (territory 32, week 158)', () => {
    const c = { SHOW_MINUTES_LOOP: 100, PROMO_MINUTES: 3 } as Constants;
    const draft = { ...card(main), segments: [{}, {}], matches: [...bouts(5).map((m, i) => i < 3
      ? { ...m, minutes: 30, finish: 'draw' as const } : { ...m, minutes: 1 }), main] } as unknown as Card;
    const pick = { finish: 'draw' as const, minutes: 20 };
    const out = applyCall(draft, pick, c);
    expect(out.matches.reduce((n, m) => n + m.minutes, 6)).toBeLessThanOrEqual(100);
    expect(out.matches.at(-1)?.minutes).toBe(20);
    expect(out.matches.every(m => m.minutes >= (m.finish === 'draw' ? 20 : 5))).toBe(true);
    expect(callShortfall(draft, { ...pick, minutes: 30 }, c)).toBe(6);
    expect(callShortfall(draft, pick, c, new Set(['m0']))).toBe(6);
  });
  it('keeps the main event\'s keys in his order, so a call like his reads as his card', () => {
    const his: MatchBooking = { id: 'm5', wrestlers: ['logan', 'rourke'], stip: 'falls', falls: '2-1', blowoff: true, plannedWinner: 'logan', finish: 'dq', minutes: 20 };
    const out = applyCall(card(his), { ...callSlot(his, null), plannedWinner: his.plannedWinner, finish: his.finish, falls: his.falls });
    expect(Object.keys(out.matches.at(-1)!)).toEqual(Object.keys(his));
    expect(JSON.stringify(out.matches.at(-1))).toBe(JSON.stringify(his));
  });
  it('keeps a pick while the pairing is the same, either way round', () => {
    expect(keepCall({ wrestlers: ['logan', 'rourke'] }, { ...main, wrestlers: ['rourke', 'logan'] })).toBe(true);
    expect(keepCall({ wrestlers: ['logan', 'rourke'] }, { ...main, wrestlers: ['logan', 'vance'] })).toBe(false);
  });
  // The 0.66.0 playtest (proposal A): a call left on the old pair wrote its winner onto a new main event, an illegal card.
  it('applyCall refuses a call whose pair is not the main event', () => {
    expect(() => applyCall(card(main), { wrestlers: ['vance', 'boyle'], plannedWinner: 'vance', finish: 'clean' })).toThrow('The call is not on the main event');
  });
  it('applyCall takes the same pair either way round', () => {
    const out = applyCall(card(main), { wrestlers: ['rourke', 'logan'], plannedWinner: 'logan', finish: 'clean' });
    expect(out.matches.at(-1)!.plannedWinner).toBe('logan');
  });
});
