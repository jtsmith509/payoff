/**
 * The card builder under the finishes rules (D207): the booker makes his finishes call on the bouts the owner leaves
 * open, never past the owner's finish, stipulation, winner or length; the owner's stipulation narrows the booker's
 * finish and length; a draw and a stipulation keep their floor when the card is squeezed; and a build is checked as the
 * tick will check it.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, boutsToMatches, buildProblem, completeCard, keptSegments, ringMinutes, startRoadToDecember, stepWeek, stipulationProblems, suggestBout,
  type AssistCard, type BookerView, type BoutPlan, type WeekAnswers, type WeekCards,
} from '../src';

const C = loadPinnedConstants();

function cardsAt(seed: number, week: number, finishes = false): { view: BookerView; proposal: WeekCards } {
  let w = startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C, { opening: 2, finishes }).world;
  while (w.week < week - 1) w = autoWeek(w, C).world;
  let a: WeekAnswers = {};
  for (let g = 0; g < 10; g++) {
    const s = stepWeek(w, C, a);
    if (s.kind !== 'decision') throw new Error(s.kind);
    if (s.decision.kind === 'cards') return { view: s.decision.view, proposal: s.decision.proposal };
    if (s.decision.kind === 'owner') a = { ...a, owner: s.decision.proposal };
    else if (s.decision.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [s.decision.key]: s.decision.proposal } };
  }
  throw new Error('no cards decision');
}
const { view: plain, proposal } = cardsAt(7, 51);
const ruled = (seed: number): BookerView => ({ ...plain, finishes: { version: 1 }, seed, stipFresh: { falls: 1, nodq: 1, cage: 1, llt: 1 } });
const size = proposal.big!.matches.length;
const tentpole = (view: BookerView): AssistCard => ({ view, kind: 'tentpole', segments: proposal.big!.segments });
const loop = (view: BookerView): AssistCard => ({ view, kind: 'loop', segments: proposal.loop.segments });
const empty = (n = size): Array<BoutPlan | null> => new Array<BoutPlan | null>(n).fill(null);
const legal = (card: AssistCard, slots: readonly BoutPlan[]) => boutsToMatches('x', slots).flatMap((m) => stipulationProblems(m, card.kind, card.view.title?.holder ?? null, card.view.finishes));

describe('the builder under the finishes rules (D207)', () => {
  it('books no stipulation, falls or draw without the rules', () => {
    const r = completeCard(tentpole(plain), empty(), C);
    expect(r.problems).toEqual([]);
    for (const s of r.slots) { expect(s.stip).toBeUndefined(); expect(s.falls).toBeUndefined(); expect(s.finish).not.toBe('draw'); }
  });

  it('makes the booker\'s finishes call on open bouts, legal and the same each time: falls on about half the mains', () => {
    let falls = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const card = tentpole(ruled(seed));
      const r = completeCard(card, empty(), C);
      expect(r.problems).toEqual([]);
      expect(legal(card, r.slots)).toEqual([]);
      expect(completeCard(card, empty(), C).slots).toEqual(r.slots);
      if (r.slots[0]!.stip === 'falls') falls++;
    }
    expect(falls).toBeGreaterThan(4);
    expect(falls).toBeLessThan(20);
  });

  it('never calls over the owner\'s finish or stipulation, and his "none" stays none', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const card = tentpole(ruled(seed));
      const first = completeCard(card, empty(), C).slots;
      const slots = first.map((s) => ({ wrestlers: s.wrestlers! }) as BoutPlan);
      const owned = completeCard(card, slots.map((s, k) => (k === 0 ? { ...s, finish: 'clean' as const } : k === 1 ? { ...s, stip: null } : s)), C).slots;
      expect(owned[0]!.stip).toBeUndefined();
      expect(owned[0]!.finish).toBe('clean');
      expect(owned[1]!.stip).toBeNull();
      expect(boutsToMatches('x', owned)[size - 2]).not.toHaveProperty('stip');
    }
  });

  it('narrows the booker\'s finish and length to the owner\'s stipulation', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const card = tentpole(ruled(seed));
      const pairs = completeCard(card, empty(), C).slots.map((s) => s.wrestlers!);
      const r = completeCard(card, pairs.map((w, k): BoutPlan => (k === 0 ? { wrestlers: w, stip: 'falls', falls: '2-1' } : k === 1 ? { wrestlers: w, stip: 'cage' } : { wrestlers: w })), C);
      expect(r.problems).toEqual([]);
      expect(r.slots[0]!.minutes).toBeGreaterThanOrEqual(20);
      expect(r.slots[1]!.finish).not.toBe('dq');
    }
  });

  it('keeps a draw\'s time limit and falls\' 20 minutes when the card is squeezed, cutting the other bouts instead', () => {
    const card = tentpole(ruled(3));
    const pairs = completeCard(card, empty(), C).slots.map((s) => s.wrestlers!);
    // The owner's bouts leave 45 minutes for three of the booker's: a draw, a falls match and a plain bout.
    const room = ringMinutes(card, C, keptSegments(card.segments, pairs.map((w) => ({ wrestlers: w }))).length);
    const owned = [0, ...pairs.keys()].filter((k, i, a) => k > 3 || (k === 0 && a.indexOf(k) === i));
    const share = room - 45, each = Math.floor(share / owned.length);
    const mins = new Map(owned.map((k, i) => [k, each + (i < share - each * owned.length ? 1 : 0)] as const));
    const slots = pairs.map((w, k): BoutPlan => (k === 1 ? { wrestlers: w, plannedWinner: w[0], finish: 'draw' } : k === 2 ? { wrestlers: w, stip: 'falls' } : k === 3 ? { wrestlers: w, finish: 'clean' } : { wrestlers: w, minutes: mins.get(k)!, minutesBy: 'owner' }));
    const r = completeCard(card, slots, C);
    expect(r.problems).toEqual([]);
    expect(r.slots.slice(1, 4).map((s) => s.minutes)).toEqual([20, 20, 5]);
  });

  it('gives up his own falls or draw when the owner\'s lengths leave no room, so his bout can be cut to fit (final review)', () => {
    // A card where the booker calls falls or a draw on a bout below the main event; the owner books every other bout
    // (plain, his own lengths) so that the booker's bout has 5 minutes left.
    // Seed 7's week 50 under the rules: the booker calls a 20-minute draw in the fifth bout.
    const at = cardsAt(7, 50, true), card = loop(at.view), n = at.proposal.loop.matches.length;
    const done = completeCard(card, empty(n), C).slots, p = done.findIndex((s, k) => k > 0 && (s.stip === 'falls' || s.finish === 'draw'));
    expect(p).toBeGreaterThan(0);
    const room = ringMinutes(card, C, keptSegments(card.segments, done).length), share = room - 5, each = Math.floor(share / (n - 1));
    const others = done.map((_, k) => k).filter((k) => k !== p);
    const slots = done.map((s, k): BoutPlan => (k === p ? { wrestlers: s.wrestlers! }
      : { wrestlers: s.wrestlers!, finish: 'clean', stip: null, minutes: each + (others.indexOf(k) < share - each * (n - 1) ? 1 : 0), minutesBy: 'owner' }));
    expect(completeCard(card, slots.map((s, k) => (k === p ? s : { ...s, minutes: 5 })), C).slots[p]).toMatchObject(done[p]!.stip === 'falls' ? { stip: 'falls' } : { finish: 'draw' });
    const r = completeCard(card, slots, C);
    expect(r.problems).toEqual([]);
    expect(r.slots[p]!.minutes).toBe(5);
    expect(r.slots[p]!.stip === 'falls' || r.slots[p]!.finish === 'draw').toBe(false);
    expect(legal(card, r.slots)).toEqual([]);
  });

  it('suggests a bout no shorter than its finish and stipulation allow', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const card = loop(ruled(seed));
      const n = proposal.loop.matches.length;
      for (let k = 0; k < n; k++) {
        const s = suggestBout(card, empty(n), k, C);
        if (!s) continue;
        if (s.finish === 'draw') expect(s.minutes).toBeGreaterThanOrEqual(20);
        if (s.stip === 'falls') expect(s.minutes).toBeGreaterThanOrEqual(20);
        expect(s.stip === undefined || s.stip === 'falls').toBe(true);
      }
    }
  });

  it('checks a build\'s stipulation and score, and a card\'s stipulations as the tick will', () => {
    const card = loop(ruled(1));
    const pairs = completeCard(card, empty(proposal.loop.matches.length), C).slots.map((s) => s.wrestlers!);
    const at = (x: Partial<BoutPlan>) => pairs.map((w, k): BoutPlan => (k === 0 ? { wrestlers: w, ...x } : { wrestlers: w }));
    expect(buildProblem(card, at({ stip: 'ladder' as never }), C)).toMatch(/unknown stipulation/);
    expect(buildProblem(card, at({ falls: '2-0' }), C)).toMatch(/fall score/);
    expect(buildProblem(card, at({ finish: 'draw', minutes: 20, minutesBy: 'owner' }), C)).toBeNull();
    expect(completeCard(card, at({ stip: 'cage' }), C).problems.join(' ')).toMatch(/^The main event: a steel cage match belongs on a big show/);
  });

  it('makes the booker\'s call afresh each week: the same pairing in the same slot is not called the same way all year', () => {
    let differ = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const at = (week: number) => completeCard(loop({ ...ruled(seed), calendar: { ...plain.calendar, week } }), empty(proposal.loop.matches.length), C).slots;
      const pairsAt = (slots: readonly BoutPlan[]) => slots.map((s) => s.wrestlers!.join('|')).join(',');
      const a = at(40), b = at(41);
      if (pairsAt(a) !== pairsAt(b)) continue;
      if (a.some((s, k) => s.finish !== b[k]!.finish || s.stip !== b[k]!.stip || s.minutes !== b[k]!.minutes)) differ++;
    }
    expect(differ).toBeGreaterThan(0);
  });

  it('never calls a vacant belt\'s main event a draw: the crowning needs a winner', () => {
    // A feud kept going in the main (a build), as a fall apiece needs, at a big show with the belt vacant.
    const feuds = [...plain.pairs.entries()].filter(([, p]) => p.program).map(([k]) => k.split('|') as [string, string]);
    let draws = 0, tried = 0;
    for (const [x, y] of feuds) {
      for (let seed = 1; seed <= 80; seed++) {
        // Even on Star Power, as a fall apiece needs.
        const roster = plain.roster.map((r) => (r.id === x || r.id === y ? { ...r, starPower: 50 } : r));
        const view: BookerView = { ...ruled(seed), roster, title: { id: 'belt', holder: null } };
        const slots = empty(); slots[0] = { wrestlers: [x, y], blowoff: false, blowoffBy: 'owner' };
        const r = completeCard({ view, kind: 'big', segments: proposal.big!.segments }, slots, C);
        tried++;
        if (r.slots[0]!.finish === 'draw') draws++;
      }
    }
    expect(tried).toBeGreaterThan(100);
    expect(draws).toBe(0);
  });
});

