/**
 * The booker's help for an owner building a card bout by bout (D122): feud options with the booker's feud grade,
 * suggestions that keep the owner's pairing, completion around locked bouts within the time and wrestlers left, and a
 * stated way forward when the card can't be filled.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, SQUEEZE_MINUTES, autoWeek, boutsToMatches, cardMinutes, checkCard, completeCard, feudGrade, feudOptions, keptSegments, ringMinutes,
  showMinutes, startRoadToDecember, stepWeek, suggestBout,
  type AssistCard, type BookerView, type BoutPlan, type Card, type WeekAnswers, type WeekCards, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

/** The world before the tentpole week of territory 7, and that week's cards decision on the office's proposal. */
function tentpoleCards(): { world: World; view: BookerView; proposal: WeekCards; owner: WeekAnswers } {
  let w = startRoadToDecember(identity(7), C).world;
  while (w.week < 50) w = autoWeek(w, C).world;
  let answers: WeekAnswers = {};
  for (let g = 0; g < 10; g++) {
    const s = stepWeek(w, C, answers);
    if (s.kind !== 'decision') throw new Error(s.kind);
    const d = s.decision;
    if (d.kind === 'cards') return { world: w, view: d.view, proposal: d.proposal, owner: answers };
    if (d.kind === 'owner') answers = { ...answers, owner: d.proposal };
    else if (d.kind === 'recovery') answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
    else throw new Error(`unexpected ${d.kind} before the cards`);
  }
  throw new Error('no cards decision');
}
const { world, view, proposal, owner } = tentpoleCards();
const big = proposal.big!;
const tentpole: AssistCard = { view, kind: 'tentpole', promos: big.segments?.length ?? 0 };
const size = big.matches.length;
const empty = (): Array<BoutPlan | null> => new Array<BoutPlan | null>(size).fill(null);
const asCard = (slots: readonly BoutPlan[]): Card => ({ ...big, matches: boutsToMatches(big.id, slots), segments: keptSegments(big.segments, slots), ...(big.allocation ? { allocation: slots.map((_, k) => ({ focus: k < 2 ? 0.5 : 0, production: k < 2 ? 0.5 : 0, hype: k < 2 ? 0.5 : 0 })).reverse() } : {}) });

describe('the booker\'s help with building a card (D122)', () => {
  it('lists running feuds with the booker\'s grade, weeks and whether they can end on this show', () => {
    const feuds = feudOptions(tentpole, C);
    expect(feuds.length).toBeGreaterThan(0);
    expect(feuds.map((f) => f.estHeat)).toEqual([...feuds.map((f) => f.estHeat)].sort((a, b) => b - a));
    for (const f of feuds) expect(f.canBlowoff).toBe(f.weeks >= C.BLOWOFF_MIN_WEEKS);
    expect(feudOptions({ ...tentpole, kind: 'loop' }, C).every((f) => !f.canBlowoff)).toBe(true);
    expect(feudGrade(1)).toBe('F-');
    expect(feudGrade(6)).toBe('A+');
  });

  it('suggests a bout, keeping the owner\'s pairing and filling in the rest', () => {
    const f = feudOptions(tentpole, C).find((x) => x.canBlowoff)!;
    const slots = empty();
    slots[0] = { wrestlers: [f.a, f.b] };
    const s = suggestBout(tentpole, slots, 0, C)!;
    expect(s.wrestlers).toEqual([f.a, f.b]);
    expect([f.a, f.b]).toContain(s.plannedWinner);
    expect(s.blowoff).toBe(true); // the tentpole ends an eligible feud
    expect(s.finish).toBe('clean');
    // An open slot gets a pair from the wrestlers not already on the card.
    slots[0] = { ...s, locked: true };
    const semi = suggestBout(tentpole, slots, 1, C)!;
    expect(semi.wrestlers!.some((w) => w === f.a || w === f.b)).toBe(false);
    expect(suggestBout(tentpole, slots, 1, C)).toEqual(semi); // deterministic
  });

  it('completes the card around a locked 24-minute blowoff, legally and within the time', () => {
    const f = feudOptions(tentpole, C).find((x) => x.canBlowoff)!;
    const slots = empty();
    slots[0] = { wrestlers: [f.a, f.b], plannedWinner: f.a, finish: 'clean', minutes: 24, blowoff: true, locked: true };
    const done = completeCard(tentpole, slots, C);
    expect(done.problems).toEqual([]);
    expect(done.slots).toHaveLength(size);
    expect(done.slots[0]).toEqual(slots[0]);
    const card = asCard(done.slots);
    expect(checkCard(card.matches, C).problems).toEqual([]);
    expect(cardMinutes(card, C)).toBeLessThanOrEqual(showMinutes('tentpole', C));
    // The engine takes it: the week runs (or asks a refusal), it doesn't reject the cards.
    const s = stepWeek(world, C, { ...owner, cards: { ...proposal, big: card } });
    expect(s.kind === 'invalid' ? s.message : 'ok').toBe('ok');
  });

  it('shortens its own bouts when the owner books long, and says how to fix a card that can\'t fit', () => {
    const room = ringMinutes(tentpole, C);
    const slots = empty();
    const fs = feudOptions(tentpole, C);
    slots[0] = { ...suggestBout(tentpole, slots, 0, C)!, minutes: 45, locked: true };
    const fits = completeCard(tentpole, slots, C);
    const total = fits.slots.reduce((a, s) => a + (s.minutes ?? 0), 0);
    expect(fits.problems).toEqual([]);
    expect(total).toBeLessThanOrEqual(room);
    expect(fits.slots.slice(1).every((s) => (s.minutes ?? 0) >= SQUEEZE_MINUTES)).toBe(true);
    // Lock three long bouts: the rest can't fit even squeezed.
    const over = empty();
    over[0] = { ...suggestBout(tentpole, over, 0, C)!, minutes: 45, locked: true };
    over[1] = { ...suggestBout(tentpole, over, 1, C)!, minutes: 45, locked: true };
    over[2] = { ...suggestBout(tentpole, over, 2, C)!, minutes: 40, locked: true };
    const stuck = completeCard(tentpole, over, C);
    expect(stuck.problems.join(' ')).toMatch(/Cut \d+ minute/);
    expect(stuck.fixes.length).toBeGreaterThan(0);
    const shorten = stuck.fixes.find((x) => x.kind === 'shorten');
    if (shorten && shorten.kind === 'shorten') {
      const fixed = [...over];
      fixed[shorten.index] = { ...fixed[shorten.index]!, minutes: shorten.to };
      expect(completeCard(tentpole, fixed, C).problems).toEqual([]);
    }
    expect(fs.length).toBeGreaterThan(0);
  });

  it('says so when wrestlers run out, and offers a smaller legal card', () => {
    const few: AssistCard = { ...tentpole, view: { ...view, roster: view.roster.slice(0, 9) } };
    const done = completeCard(few, empty(), C);
    expect(done.slots.length).toBe(4);
    expect(done.problems.join(' ')).toMatch(/Only 4 bouts can be filled/);
    expect(done.fixes).toContainEqual({ kind: 'size', size: 4 });
  });
});
