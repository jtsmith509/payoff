/**
 * D138 on the page: a new sandbox run opens with a vacant title and records it in its draft; a run drafted before
 * titles rebuilds without one; the owner's cards keep the title match legal; the week's results and the year's review
 * say what happened to it; a save keeps it.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, newTitle, resolveTitleMatch, tick, type Card, type MatchBooking, type SimEvent, type World } from '@payoff/engine';
import { SANDBOX } from '../src/scenarios';
import { bookingBelt, canBeTitleBout, carriesTitle, keepTitleLegal, legacyDqLine, setTitleBout, titleLine, titleNote, withTitleMatch } from '../src/title';
import { weekReport, type MatchLine, type WeekReport } from '../src/report';
import { closeYear, packWeek, recordWeek, unpackWeek, validReviews } from '../src/year';

const C = loadPinnedConstants();
const bout = (id: string, a: string, b: string, title = false): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 10, ...(title ? { title: 'heavyweight' } : {}) });
const on = (ms: readonly MatchBooking[]) => ms.map((m) => m.title === 'heavyweight');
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
    expect(on(moved)).toEqual([true, false]);
    const gone = keepTitleLegal('big', [bout('1', 'Z', 'C'), bout('2', 'X', 'Y', true)], held);
    expect(gone.some((m) => m.title)).toBe(false);
    expect(keepTitleLegal('loop', [bout('1', 'A', 'C', true)], held).some((m) => m.title)).toBe(false);
    expect(keepTitleLegal('big', [bout('1', 'A', 'C', true)], undefined).some((m) => m.title)).toBe(false);
    // it never puts one on a card that had none: the owner may book a card without a title match
    expect(keepTitleLegal('big', [bout('1', 'A', 'C')], held).some((m) => m.title)).toBe(false);
  });
  it('the booker\'s way on a new card: the champion\'s bout, or the highest eligible bout while vacant, by the belt\'s ID', () => {
    const card = (ms: MatchBooking[]): Card => ({ id: 'C4-B', kind: 'big', matches: ms });
    expect(on(withTitleMatch(card([bout('1', 'A', 'C'), bout('2', 'X', 'Y')]), held).matches)).toEqual([true, false]);
    expect(on(withTitleMatch(card([bout('1', 'P', 'C'), bout('2', 'X', 'Y')]), newTitle()).matches)).toEqual([false, true]);
    // a main event with someone who can't compete leaves the vacant belt to the next eligible bout down
    expect(on(withTitleMatch(card([bout('1', 'P', 'C'), bout('2', 'X', 'Y')]), { ...newTitle(), eligible: ['P', 'C', 'X'] }).matches)).toEqual([true, false]);
    expect(withTitleMatch({ ...card([bout('1', 'A', 'C')]), kind: 'loop' }, held).matches[0]!.title).toBeUndefined();
  });
  it('one at a time; 0.19.0\'s true still counts as the belt', () => {
    expect(on(setTitleBout([bout('1', 'A', 'B', true), bout('2', 'C', 'D')], '2', true, held))).toEqual([false, true]);
    expect(setTitleBout([bout('1', 'A', 'B', true)], '1', false, held)[0]!.title).toBeUndefined();
    expect(carriesTitle({ title: true }, held)).toBe(true);
    expect(carriesTitle({ title: 'tag-team' }, held)).toBe(false);
  });
  it('follows the booking-stage view: a champion released at the Office has already left it vacant (Codex R11)', () => {
    const belt = bookingBelt(held, { title: { id: 'heavyweight', holder: null } })!;
    expect(belt.holder).toBeNull();
    // his old bout can still carry the vacant belt, and an edit keeps it
    expect(on(keepTitleLegal('big', [bout('1', 'X', 'Y', true)], belt))).toEqual([true]);
    expect(canBeTitleBout(belt, 'big', bout('2', 'P', 'Q'))).toBe(true);
    expect(bookingBelt(held, null)).toBe(held);
  });
});

/** Plays the sandbox's AI weeks through week `to`. */
function play(w: World, to: number): { world: World; results: ReturnType<typeof tick>[] } {
  const results: ReturnType<typeof tick>[] = [];
  while (w.week < to) { const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }); results.push(r); w = r.world; }
  return { world: w, results };
}

describe('the results and the review', () => {
  // Seed 3: its year has a title change whose clipping is still in the inbox at week 52 (recipe 4, D164).
  const start = SANDBOX.start(3, C).world;
  const { world, results } = play(start, 52);
  it('the week of the crowning says who won the vacant title, and how', () => {
    const r = results[3]!;
    const rep = weekReport(results[2]!.world, r);
    expect(rep.title).toHaveLength(1);
    expect(rep.title![0]).toMatch(/won the vacant Heavyweight Championship, beating .+ in .+: a new champion\./);
    // archived weeks keep the line
    expect(unpackWeek(packWeek({ ...rep, archived: true })).title).toEqual(rep.title);
  });
  it('a title change\'s clipping is in that week\'s paper, the next morning, and in no other week\'s (Codex R13)', () => {
    const reps = results.map((r, i) => weekReport(i ? results[i - 1]!.world : start, r));
    const clips = world.inbox.filter((it) => it.claim === 'title_change' && it.channel === 'sports_page' && it.deliveredWeek <= results.at(-1)!.summary.calendar.week);
    expect(clips.length).toBeGreaterThan(0);
    for (const it of clips) {
      const holders = reps.filter((rep) => rep.items.some((x) => x.id === it.id));
      expect(holders).toHaveLength(1);
      const changed = results.find((r) => r.events.some((e) => e.type === 'title_change' && e.id === it.eventRef));
      expect(holders[0]!.week).toBe(changed?.summary.calendar.week);
    }
    // nothing is shown twice across the year
    const ids = reps.flatMap((rep) => rep.items.map((x) => x.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('an old report\'s DQ line reads the title bout, never a loop night\'s (Codex R13)', () => {
    const line = 'Bo Ames won by disqualification in Lake City, but a title doesn\'t change hands on a DQ: Cy Reed is still champion.';
    const bout = (winner: string): MatchLine => ({ slot: 'main', a: 'Cy Reed', b: 'Bo Ames', winner, finish: 'dq', minutes: 12, blowoff: false, critic: null, official: null, broken: false });
    const rep = (loop: string | null, sat: string | null): WeekReport => ({ week: 8, label: 'Week 8', cancelled: [], cashBefore: 0, cashAfter: 0, budget: null, folded: false, items: [], feudsEnded: [],
      nights: [{ day: 'Tue', town: 'Ash', kind: 'loop', attendance: 0, capacity: 0, gate: 0, matches: loop ? [bout(loop)] : [] }, { day: 'Sat', town: 'Lake City', kind: 'saturday', attendance: 0, capacity: 0, gate: 0, matches: sat ? [bout(sat)] : [] }] } as WeekReport);
    expect(legacyDqLine(rep('Bo Ames', 'Cy Reed'), line)).toBe('Cy Reed kept the championship, beating Bo Ames by disqualification in Lake City.');
    expect(legacyDqLine(rep('Cy Reed', 'Bo Ames'), line)).toBe(line);
    // a loop night's DQ alone doesn't decide it: the champion is named, the winner isn't
    expect(legacyDqLine(rep('Cy Reed', null), line)).toBe('Cy Reed vs Bo Ames in Lake City ended in a disqualification, and a title doesn\'t change hands on a DQ: Cy Reed is still champion.');
    expect(legacyDqLine(rep(null, null), 'Anything else.')).toBe('Anything else.');
  });
  it('a DQ, a no contest, a vacancy each read as they should', () => {
    const at = (type: SimEvent['type'], payload: Record<string, unknown>, participants = ['A', 'B']): SimEvent => ({ id: 'E1', week: 8, day: 'Sat', townId: null, showId: null, phase: 'night', type, participants, payload: { title: 'Heavyweight Championship', ...payload } });
    // the night's winner from 0.19.1 (Codex R11): the champion's own DQ win isn't the challenger's
    expect(titleLine(world, at('title_defense', { holder: 'A', challenger: 'B', winnerId: 'B', finish: 'dq' }))).toMatch(/won by disqualification, but a title doesn't change hands on a DQ: .+ is still champion/);
    expect(titleLine(world, at('title_defense', { holder: 'A', challenger: 'B', winnerId: 'A', finish: 'dq' }))).toMatch(/kept the Heavyweight Championship, beating .+ by disqualification/);
    // a 0.19.0 event without the winner doesn't guess
    expect(titleLine(world, at('title_defense', { holder: 'A', challenger: 'B', finish: 'dq' }))).toMatch(/ended in a disqualification, and a title doesn't change hands on a DQ/);
    expect(titleLine(world, at('title_defense', { holder: 'A', challenger: 'B', finish: 'draw' }))).toMatch(/draw.*still champion/);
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

// The playtest's High (BACKLOG 95): an assisted card put the title on an undercard bout whose finish changes hands, and
// the preview said only "title match".
describe('the preview names what a title bout does to the belt', () => {
  const m = (plannedWinner: string, finish: MatchBooking['finish'], title = true) => ({ plannedWinner, finish, ...(title ? { title: 't' } : {}) });
  it('says when the planned result changes hands', () => {
    expect(titleNote(m('B', 'clean'), 'A')).toBe(' · title match: the title changes hands');
    expect(titleNote(m('B', 'dirty'), 'A')).toBe(' · title match: the title changes hands');
  });
  it('says when it crowns a first champion', () => {
    expect(titleNote(m('B', 'clean'), null)).toBe(' · title match: a first champion');
  });
  it('says a new champion when the empty belt has had one before (the Promotion Mode audit)', () => {
    expect(titleNote(m('B', 'clean'), null, true)).toBe(' · title match: a new champion');
  });
  it("says only 'title match' when the champion keeps it or the finish settles nothing", () => {
    expect(titleNote(m('A', 'clean'), 'A')).toBe(' · title match');
    expect(titleNote(m('B', 'dq'), 'A')).toBe(' · title match');
    expect(titleNote(m('B', 'draw'), null)).toBe(' · title match');
  });
  it('says nothing for a bout without the title', () => {
    expect(titleNote(m('B', 'clean', false), 'A')).toBe('');
  });
});
