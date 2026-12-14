/**
 * The booker's judgment (D165): each bout gets a job inferred from the matchup, the pair's recent meetings, the feud's
 * stage and the show; what happened last week changes the advice, for a reason the page can read; he offers two
 * materially different ideas; and the greedy booker and the booking assistant book the same bout the same way.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { pairKey } from '../src/rel/relationships';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, boutIdeas, escapesInARow, startRoadToDecember, stepWeek, suggestBout,
  syntheticBookerView, type AssistCard, type BookerView, type BoutContext, type BoutPlan, type Meeting, type WeekAnswers,
} from '../src';

const C = loadPinnedConstants();

// Three stars on top (protected), then the feud: W13 (face, the better prospect) and W14 (heel); W15 a close peer of
// W13's outside any program, W16 well below him.
const base = syntheticBookerView({
  week: 10,
  roster: [['face', 60, 60, 50], ['heel', 55, 60, 50], ['face', 50, 60, 50], ['face', 20, 60, 70], ['heel', 15, 60, 62], ['heel', 12, 60, 66], ['heel', 5, 60, 40], ['face', 4, 60, 45]],
  programs: [[3, 4, 3, 1.6]],
});
/** The view with the pair's meetings on record. */
const withMeetings = (a: string, b: string, recent: readonly Meeting[], view: BookerView = base): BookerView => {
  const pairs = new Map(view.pairs);
  pairs.set(pairKey(a, b), { ...pairs.get(pairKey(a, b))!, recent });
  return { ...view, pairs };
};
const met = (week: number, winner: string, finish: Meeting['finish']): Meeting => ({ week, winner, finish, minutes: 18, big: false, blowoff: false });
const loopMain: BoutContext = { label: 'main', kind: 'loop', program: true, blowoff: false };

describe('the booker\'s judgment of a bout (D165)', () => {
  it('builds one feud over four weeks, each week\'s advice following the last', () => {
    // Week 1: nothing on record: a protected finish for the better prospect (the DQ, in the main event).
    const [w1] = boutIdeas(base, 'W13', 'W14', loopMain, C);
    expect(w1).toMatchObject({ job: 'build', winner: 'W13', finish: 'dq', why: { code: 'build_protect' } });
    // Week 2: he escaped by DQ; not the same escape again: a dirty win.
    const [w2] = boutIdeas(withMeetings('W13', 'W14', [met(9, 'W13', 'dq')]), 'W13', 'W14', loopMain, C);
    expect(w2).toMatchObject({ winner: 'W13', finish: 'dirty', why: { code: 'build_protect' } });
    // Week 3: two escapes in a row: the other side wins, and the reason counts them. In the loop's main event the turn
    // comes with a dirty finish (a clean loss there is the week's biggest ask); below it, the turn is clean.
    const escaped = withMeetings('W13', 'W14', [met(8, 'W13', 'dq'), met(9, 'W13', 'dirty')]);
    const [w3] = boutIdeas(escaped, 'W13', 'W14', loopMain, C);
    expect(w3).toMatchObject({ winner: 'W14', finish: 'dirty', why: { code: 'build_turn', escapes: 2, winner: 'W14', loser: 'W13' } });
    const [w3semi] = boutIdeas(escaped, 'W13', 'W14', { ...loopMain, label: 'semi' }, C);
    expect(w3semi).toMatchObject({ winner: 'W14', finish: 'clean', why: { code: 'build_turn', escapes: 2 } });
    expect(w3.minutes).toBeLessThan(w1.minutes);
    // Week 4: the challenger won clean: the other side steals one back.
    const [w4] = boutIdeas(withMeetings('W13', 'W14', [met(7, 'W13', 'dq'), met(8, 'W13', 'dirty'), met(9, 'W14', 'clean')]), 'W13', 'W14', loopMain, C);
    expect(w4).toMatchObject({ winner: 'W13', finish: 'dirty', why: { code: 'build_steal' } });
  });

  it('changes its advice when last week\'s result changes', () => {
    const [escaped] = boutIdeas(withMeetings('W13', 'W14', [met(8, 'W13', 'dq'), met(9, 'W13', 'dirty')]), 'W13', 'W14', loopMain, C);
    const [beaten] = boutIdeas(withMeetings('W13', 'W14', [met(8, 'W13', 'dq'), met(9, 'W14', 'clean')]), 'W13', 'W14', loopMain, C);
    expect(escaped.why.code).not.toBe(beaten.why.code);
    expect([escaped.winner, beaten.winner]).toEqual(['W14', 'W13']);
  });

  it('never calls a visiting star the better prospect: the star leaves when the dates are done (the 0.66.0 playtest)', () => {
    const over: BoutContext = { label: 'semi', kind: 'loop', program: false, blowoff: false };
    // W13 is the better prospect of W13 and W16; make W13 a visitor with terms.
    const visit = (lossAgreed: boolean): BookerView => ({ ...base, roster: base.roster.map((r) => (r.id === 'W13' ? { ...r, attraction: { hook: 'a visiting star', from: 5, to: 15, datesLeft: 1, terms: true as const, ...(lossAgreed ? { lossAgreed: true as const } : {}) } } : r)) });
    // His manager agreed the loss: the local wrestler is the one to build.
    const [agreed] = boutIdeas(visit(true), 'W13', 'W16', over, C);
    expect(agreed).toMatchObject({ winner: 'W16', finish: 'clean', why: { code: 'over_better', winner: 'W16' } });
    // No agreement: the visitor wins on the manager's terms, and the reason says so.
    const [terms] = boutIdeas(visit(false), 'W13', 'W16', over, C);
    expect(terms).toMatchObject({ winner: 'W13', why: { manager: true } });
  });

  it('changes its advice when the opponent changes: a close rematch goes back to last week\'s loser, a wide one doesn\'t', () => {
    const over: BoutContext = { label: 'semi', kind: 'loop', program: false, blowoff: false };
    const close = withMeetings('W13', 'W15', [met(9, 'W13', 'clean')]);
    const [rematch] = boutIdeas(close, 'W13', 'W15', over, C);
    expect(rematch).toMatchObject({ job: 'over', winner: 'W15', finish: 'clean', why: { code: 'over_rematch' } });
    const wide = withMeetings('W13', 'W16', [met(9, 'W13', 'clean')], close);
    const [again] = boutIdeas(wide, 'W13', 'W16', over, C);
    expect(again).toMatchObject({ winner: 'W13', why: { code: 'over_again' } });
    // A squash: the gap is wide, so the win is short.
    expect(again.minutes).toBeLessThan(rematch.minutes);
  });

  it('keeps a blowoff clean, and pays off the side that was escaped from', () => {
    const big: BoutContext = { label: 'main', kind: 'big', program: true, blowoff: true };
    const view = withMeetings('W13', 'W14', [met(8, 'W13', 'dq'), met(9, 'W13', 'dirty')]);
    const [rec, alt] = boutIdeas(view, 'W13', 'W14', big, C);
    expect(rec).toMatchObject({ job: 'settle', winner: 'W14', finish: 'clean', why: { code: 'settle_payback', escapes: 2 } });
    expect(alt).toMatchObject({ winner: 'W13', finish: 'clean', why: { code: 'settle_upset' } });
    expect(escapesInARow(view.pairs.get(pairKey('W13', 'W14'))!.recent!)).toEqual({ by: 'W13', n: 2 });
  });

  it('gives two ideas that differ in winner or kind of finish, never only in length', () => {
    const histories: Meeting[][] = [[], [met(9, 'W13', 'dq')], [met(9, 'W14', 'clean')], [met(8, 'W14', 'dirty'), met(9, 'W14', 'dq')], [met(9, 'W13', 'clean')]];
    const pairs: Array<[string, string]> = [['W13', 'W14'], ['W13', 'W15'], ['W10', 'W14'], ['W11', 'W16'], ['W12', 'W17']];
    for (const [a, b] of pairs) for (const h of histories) for (const label of ['main', 'semi', 'opener'] as const) for (const kind of ['loop', 'big'] as const) for (const program of [true, false]) for (const blowoff of kind === 'big' && program ? [false, true] : [false]) {
      const recent = h.map((m) => ({ ...m, winner: m.winner === 'W13' ? a : b }));
      const [rec, alt] = boutIdeas(withMeetings(a, b, recent), a, b, { label, kind, program, blowoff }, C);
      expect(rec.winner !== alt.winner || rec.finish !== alt.finish, `${a}–${b} ${label} ${kind} ${program} ${blowoff} ${JSON.stringify(h)}`).toBe(true);
      if (blowoff) expect([rec.finish, alt.finish]).toEqual(['clean', 'clean']);
    }
  });
});

describe('one judgment for the booker and the assistant (D165)', () => {
  const identity = { seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
  let w = startRoadToDecember(identity, C, { opening: 2 }).world;
  while (w.week < 11) w = autoWeek(w, C).world;
  let answers: WeekAnswers = {};
  let decision = null as null | Extract<ReturnType<typeof stepWeek>, { kind: 'decision' }>['decision'];
  for (let g = 0; g < 10 && !decision; g++) {
    const s = stepWeek(w, C, answers);
    if (s.kind !== 'decision') throw new Error(s.kind);
    const d = s.decision;
    if (d.kind === 'cards') decision = d;
    else if (d.kind === 'owner') answers = { ...answers, owner: d.proposal };
    else if (d.kind === 'recovery') answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
    else throw new Error(`unexpected ${d.kind}`);
  }

  it('suggests the winner and finish the booker booked, for every bout of his loop card', () => {
    const d = decision as Extract<typeof decision, { kind: 'cards' }>;
    const loop = d.proposal.loop, n = loop.matches.length;
    const card: AssistCard = { view: d.view, kind: 'loop', segments: loop.segments };
    // The assistant's slots run top-down; the booker's card runs from the opener.
    const slots: BoutPlan[] = [...loop.matches].reverse().map((m) => ({ wrestlers: m.wrestlers }));
    expect(d.view.pairs.size).toBeGreaterThan(0);
    for (let k = 0; k < n; k++) {
      const m = loop.matches[k]!, s = suggestBout(card, slots, n - 1 - k, C)!;
      expect([s.plannedWinner, s.finish], m.id).toEqual([m.plannedWinner, m.finish]);
      expect(s.minutes, m.id).toBeLessThanOrEqual(m.minutes);
    }
    // Some pair on the card has met before: the judgment read their meetings.
    expect(loop.matches.some((m) => d.view.pairs.get(pairKey(m.wrestlers[0], m.wrestlers[1]))?.recent?.length)).toBe(true);
  });
});
