/**
 * D138 on the page: a new sandbox run opens with a vacant title and records it in its draft; a run drafted before
 * titles rebuilds without one; the owner's cards keep the title match legal; the week's results and the year's review
 * say what happened to it; a save keeps it.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, newTitle, resolveTitleMatch, tick, type Card, type MatchBooking, type SimEvent, type World } from '@payoff/engine';
import { SANDBOX } from '../src/scenarios';
import { canBeTitleBout, keepTitleLegal, setTitleBout, titleLine, withTitleMatch } from '../src/title';
import { weekReport } from '../src/report';
import { closeYear, packWeek, recordWeek, unpackWeek, validReviews } from '../src/year';

const C = loadPinnedConstants();
const bout = (id: string, a: string, b: string, title = false): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 10, ...(title ? { title: true as const } : {}) });
const held = resolveTitleMatch(newTitle(), { wrestlers: ['A', 'B'], winnerId: 'A', finish: 'clean', starsRaw: 3, week: 4, day: 'Sat', townId: 'T1' }).title;

describe('a sandbox run and its title', () => {
  it('opens with a vacant title, recorded in its draft; a rebuild follows the record', () => {
    const a = SANDBOX.start(2, C);
    expect(a.world.promotion!.title).toEqual(newTitle());
    expect(a.drafted!.title).toBe(true);
    expect(SANDBOX.start(2, C, { drafted: a.drafted! }).world.promotion!.title).toEqual(newTitle());
    const { title: _t, ...before } = a.drafted!;
    const old = SANDBOX.start(2, C, { drafted: before });
    expect(old.world.promotion!.title).toBeUndefined();
    expect(old.drafted!.title).toBeUndefined();
  });
});

describe('the owner\'s title match', () => {
  it('can be any bout of a big card while vacant, and only the champion\'s once held', () => {
    expect(canBeTitleBout(newTitle(), 'big', bout('1', 'X', 'Y'))).toBe(true);
    expect(canBeTitleBout(held, 'big', bout('1', 'X', 'Y'))).toBe(false);
    expect(canBeTitleBout(held, 'tentpole', bout('1', 'A', 'Y'))).toBe(true);
    expect(canBeTitleBout(held, 'loop', bout('1', 'A', 'Y'))).toBe(false);
    expect(canBeTitleBout(undefined, 'big', bout('1', 'A', 'Y'))).toBe(false);
  });
  it('follows the champion when he\'s swapped into another bout, and comes off when he leaves the card', () => {
    const moved = keepTitleLegal('big', [bout('1', 'A', 'C'), bout('2', 'X', 'Y', true)], held);
    expect(moved.map((m) => m.title === true)).toEqual([true, false]);
    const gone = keepTitleLegal('big', [bout('1', 'Z', 'C'), bout('2', 'X', 'Y', true)], held);
    expect(gone.some((m) => m.title)).toBe(false);
    expect(keepTitleLegal('loop', [bout('1', 'A', 'C', true)], held).some((m) => m.title)).toBe(false);
    expect(keepTitleLegal('big', [bout('1', 'A', 'C', true)], undefined).some((m) => m.title)).toBe(false);
    // it never puts one on a card that had none: the owner may book a card without a title match
    expect(keepTitleLegal('big', [bout('1', 'A', 'C')], held).some((m) => m.title)).toBe(false);
  });
  it('the booker\'s way on a new card: the champion\'s bout, or the main event while vacant', () => {
    const card = (ms: MatchBooking[]): Card => ({ id: 'C4-B', kind: 'big', matches: ms });
    expect(withTitleMatch(card([bout('1', 'A', 'C'), bout('2', 'X', 'Y')]), held).matches.map((m) => m.title === true)).toEqual([true, false]);
    expect(withTitleMatch(card([bout('1', 'P', 'C'), bout('2', 'X', 'Y')]), newTitle()).matches.map((m) => m.title === true)).toEqual([false, true]);
    expect(withTitleMatch({ ...card([bout('1', 'A', 'C')]), kind: 'loop' }, held).matches[0]!.title).toBeUndefined();
  });
  it('one at a time', () => {
    expect(setTitleBout([bout('1', 'A', 'B', true), bout('2', 'C', 'D')], '2', true).map((m) => m.title === true)).toEqual([false, true]);
    expect(setTitleBout([bout('1', 'A', 'B', true)], '1', false)[0]!.title).toBeUndefined();
  });
});

/** Plays the sandbox's AI weeks through week `to`. */
function play(w: World, to: number): { world: World; results: ReturnType<typeof tick>[] } {
  const results: ReturnType<typeof tick>[] = [];
  while (w.week < to) { const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }); results.push(r); w = r.world; }
  return { world: w, results };
}

describe('the results and the review', () => {
  const start = SANDBOX.start(2, C).world;
  const { world, results } = play(start, 52);
  it('the week of the crowning says who won the vacant title, and how', () => {
    const r = results[3]!;
    const rep = weekReport(results[2]!.world, r);
    expect(rep.title).toHaveLength(1);
    expect(rep.title![0]).toMatch(/won the vacant Heavyweight Championship, beating .+ in .+: a new champion\./);
    // archived weeks keep the line
    expect(unpackWeek(packWeek({ ...rep, archived: true })).title).toEqual(rep.title);
  });
  it('a DQ, a no contest, a vacancy each read as they should', () => {
    const at = (type: SimEvent['type'], payload: Record<string, unknown>, participants = ['A', 'B']): SimEvent => ({ id: 'E1', week: 8, day: 'Sat', townId: null, showId: null, phase: 'night', type, participants, payload: { title: 'Heavyweight Championship', ...payload } });
    expect(titleLine(world, at('title_defense', { holder: 'A', challenger: 'B', finish: 'dq' }))).toMatch(/won by disqualification, but a title doesn't change hands on a DQ: .+ is still champion/);
    expect(titleLine(world, at('title_defense', { holder: 'A', challenger: 'B', finish: 'no_contest' }))).toMatch(/ended in a no contest: .+ is still champion/);
    expect(titleLine(world, at('title_defense', { holder: null, challenger: null, finish: 'dq' }))).toMatch(/^The Heavyweight Championship is still vacant/);
    expect(titleLine(world, at('title_vacated', { holder: 'A', reason: 'departed' }, ['A']))).toMatch(/left the promotion: the Heavyweight Championship is vacant/);
  });
  it('the year\'s review names the champion, his new champions that year and the title\'s Prestige; a save keeps it', () => {
    let facts;
    for (let k = 0; k < results.length; k++) facts = recordWeek(facts, weekReport(k ? results[k - 1]!.world : start, results[k]!));
    const review = closeYear(facts!, world);
    const t = world.promotion!.title!;
    expect(review.title).toEqual({ name: t.name, holder: t.holder ? expect.any(String) : null, since: t.holder ? t.lineage.at(-1)!.won : null, changes: t.lineage.length, prestige: t.prestige });
    expect(validReviews([review])).toBe(true);
    expect(validReviews([{ ...review, title: { ...review.title!, changes: 'two' } }])).toBe(false);
    const { title: _t, ...old } = review;
    expect(validReviews([old])).toBe(true);
  });
});
