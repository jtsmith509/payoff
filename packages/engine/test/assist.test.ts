/**
 * The booker's help for an owner building a card bout by bout (D122, I120): feud options, suggestions that keep the
 * owner's pairing (or his one chosen wrestler), completion around locked bouts within the time and wrestlers left with
 * promos counted from the final pairings, the stock booker's blowoff rules, fixes that are checked to work, and slots that
 * are checked before anything is completed (I121).
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { pairKey } from '../src/rel/relationships';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, SQUEEZE_MINUTES, applyFix, autoWeek, boutsToMatches, buildProblem, cardMinutes, cardSizes, checkCard, completeCard, feudGrade,
  feudOptions, heldAttractions, keptSegments, positionLabel, promoCount, ringMinutes, runningPrograms, showMinutes, startRoadToDecember, stepWeek, suggestBout,
  type AssistCard, type BookerView, type BoutPlan, type Card, type WeekAnswers, type WeekCards, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

/** The world before week `week` of a territory, and that week's cards decision on the office's proposal. */
function cardsAt(seed: number, week: number): { world: World; view: BookerView; proposal: WeekCards; owner: WeekAnswers } {
  // Opening 2: these fixtures were found on its rosters (opening 3 adds the touring giant, D164 step 5).
  let w = startRoadToDecember(identity(seed), C, { opening: 2 }).world;
  while (w.week < week - 1) w = autoWeek(w, C).world;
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
const { world, view, proposal, owner } = cardsAt(7, 51);
const big = proposal.big!;
const tentpole: AssistCard = { view, kind: 'tentpole', segments: big.segments };
const size = big.matches.length;
const empty = (n = size): Array<BoutPlan | null> => new Array<BoutPlan | null>(n).fill(null);
const asCard = (base: Card, slots: readonly BoutPlan[]): Card => ({ ...base, matches: boutsToMatches(base.id, slots), segments: keptSegments(base.segments, slots), ...(base.allocation ? { allocation: slots.map((_, k) => ({ focus: k < 2 ? 0.5 : 0, production: k < 2 ? 0.5 : 0, hype: k < 2 ? 0.5 : 0 })).reverse() } : {}) });
const total = (slots: readonly BoutPlan[]) => slots.reduce((a, s) => a + (s.minutes ?? 0), 0);

describe('the booker\'s help with building a card (D122, I120)', () => {
  it('lists running feuds with his heat estimate, weeks and whether they can end on this show', () => {
    const feuds = feudOptions(tentpole, C);
    expect(feuds.length).toBeGreaterThan(0);
    expect(feuds.map((f) => f.estHeat)).toEqual([...feuds.map((f) => f.estHeat)].sort((a, b) => b - a));
    for (const f of feuds) expect(f.canBlowoff).toBe(f.weeks >= C.BLOWOFF_MIN_WEEKS);
    expect(feudOptions({ ...tentpole, kind: 'loop' }, C).every((f) => !f.canBlowoff)).toBe(true);
    expect([feudGrade(1), feudGrade(2), feudGrade(3), feudGrade(6)]).toEqual(['F-', 'D+', 'B-', 'A+']);
  });

  it('suggests a bout, keeping the owner\'s pairing, or finding an opponent for his one wrestler', () => {
    const f = feudOptions(tentpole, C).find((x) => x.canBlowoff)!;
    const slots = empty();
    slots[0] = { wrestlers: [f.a, f.b] };
    const s = suggestBout(tentpole, slots, 0, C)!;
    expect(s.wrestlers).toEqual([f.a, f.b]);
    expect(s.minutesBy).toBe('booker');
    slots[0] = { one: f.a };
    const one = suggestBout(tentpole, slots, 0, C)!;
    expect(one.wrestlers).toContain(f.a);
    expect(one.wrestlers!.every((w) => w.length > 0)).toBe(true);
    expect(suggestBout(tentpole, slots, 0, C)).toEqual(one); // deterministic
  });

  it('completes the card around a locked 24-minute blowoff, legally and within the time, accepted by the engine', () => {
    const f = feudOptions(tentpole, C).find((x) => x.canBlowoff)!;
    const slots = empty();
    slots[0] = { wrestlers: [f.a, f.b], plannedWinner: f.a, finish: 'clean', minutes: 24, minutesBy: 'owner', blowoff: true, blowoffBy: 'owner', locked: true };
    const done = completeCard(tentpole, slots, C);
    expect(done.problems).toEqual([]);
    expect(done.slots).toHaveLength(size);
    expect(done.slots[0]).toEqual(slots[0]);
    const card = asCard(big, done.slots);
    expect(checkCard(card.matches, C).problems).toEqual([]);
    expect(cardMinutes(card, C)).toBeLessThanOrEqual(showMinutes('tentpole', C));
    const s = stepWeek(world, C, { ...owner, cards: { ...proposal, big: card } });
    expect(s.kind === 'invalid' ? s.message : 'ok').toBe('ok');
  });

  it('completes a single chosen wrestler with an opponent, and turns away an invalid length the owner typed (Codex)', () => {
    const slots = empty();
    slots[0] = { one: view.roster[0]!.id };
    const done = completeCard(tentpole, slots, C);
    expect(done.problems).toEqual([]);
    expect(done.slots[0]!.wrestlers).toContain(view.roster[0]!.id);
    expect(done.slots.every((x) => x.wrestlers!.every((w) => w.length > 0))).toBe(true);
    for (const bad of [61, 12.5, Number.NaN]) {
      const b = empty();
      b[0] = { ...suggestBout(tentpole, b, 0, C)!, minutes: bad, minutesBy: 'owner' };
      const r = completeCard(tentpole, b, C);
      expect(r.problems.join(' ')).toMatch(/main event needs a length in whole minutes/);
      expect(r.slots).toEqual([]);
    }
  });

  it('only shortens lengths the booker chose: a suggested length is his until the owner types one (Codex)', () => {
    const slots = empty();
    slots[0] = { ...suggestBout(tentpole, slots, 0, C)!, minutes: 45, minutesBy: 'owner', locked: true };
    slots[1] = { ...suggestBout(tentpole, slots, 1, C)!, locked: false };
    const done = completeCard(tentpole, slots, C);
    expect(done.problems).toEqual([]);
    expect(done.slots[0]!.minutes).toBe(45);
    expect(total(done.slots)).toBeLessThanOrEqual(ringMinutes(tentpole, C, keptSegments(big.segments, done.slots).length));
    expect(done.slots.slice(1).every((x) => (x.minutes ?? 0) >= SQUEEZE_MINUTES)).toBe(true);
  });

  it('counts promos from the final pairings, not the proposal (Codex)', () => {
    const loopCtx = cardsAt(2, 40);
    const loop = loopCtx.proposal.loop;
    const ctx: AssistCard = { view: loopCtx.view, kind: 'loop', segments: loop.segments };
    // Eight wrestlers that leave every promo short of its speaker or its target.
    const quiet: string[] = [];
    for (const r of loopCtx.view.roster) {
      const breaks = (loop.segments ?? []).every((x) => { const people = [x.wrestlerId, x.targetId].filter(Boolean) as string[]; return !people.every((w) => w === r.id || quiet.includes(w)); });
      if (breaks && quiet.length < 8) quiet.push(r.id);
    }
    expect(quiet.length).toBe(8);
    const slots: BoutPlan[] = [0, 1, 2, 3].map((k) => ({ wrestlers: [quiet[2 * k]!, quiet[2 * k + 1]!] as [string, string], plannedWinner: quiet[2 * k]!, finish: 'clean' as const, minutes: 25, minutesBy: 'owner' as const, locked: true }));
    const done = completeCard(ctx, slots, C);
    expect(done.problems).toEqual([]);
    const card = asCard(loop, done.slots);
    expect(card.segments).toEqual([]);
    expect(cardMinutes(card, C)).toBe(100);
    const s = stepWeek(loopCtx.world, C, { ...loopCtx.owner, cards: { ...loopCtx.proposal, loop: card } });
    expect(s.kind === 'invalid' ? s.message : 'ok').toBe('ok');
  });

  it('offers only fixes that work, indexed against the slots given, never dropping a locked bout (Codex)', () => {
    const over = empty();
    over[0] = { ...suggestBout(tentpole, over, 0, C)!, minutes: 45, minutesBy: 'owner', locked: true };
    over[1] = { ...suggestBout(tentpole, over, 1, C)!, minutes: 45, minutesBy: 'owner', locked: true };
    over[2] = { ...suggestBout(tentpole, over, 2, C)!, minutes: 40, minutesBy: 'owner', locked: true };
    const stuck = completeCard(tentpole, over, C);
    expect(stuck.problems.join(' ')).toMatch(/Cut \d+ minute/);
    expect(stuck.fixes.length).toBeGreaterThan(0);
    for (const f of stuck.fixes) {
      if (f.kind === 'shorten') expect(over[f.index]?.locked).toBe(true);
      if (f.kind === 'size') {
        expect(f.size).toBeGreaterThanOrEqual(3);
        for (let k = 0; k < 3; k++) expect(positionLabel(f.size - 1 - k, f.size)).toBe(positionLabel(size - 1 - k, size)); // no locked bout changes position
      }
      expect(completeCard(tentpole, applyFix(over, f), C).problems).toEqual([]);
    }
  });

  it('when wrestlers run out, says so and offers a smaller legal card; in a roster shortage, the emergency size', () => {
    const few: AssistCard = { ...tentpole, view: { ...view, roster: view.roster.slice(0, 9) } };
    const done = completeCard(few, empty(), C);
    expect(done.problems.join(' ')).toMatch(/Only 4 bouts can be filled/);
    expect(done.fixes).toContainEqual({ kind: 'size', size: 4 });
    const shortage: AssistCard = { ...tentpole, view: { ...view, roster: view.roster.slice(0, 6) } };
    const r = completeCard(shortage, empty(), C);
    expect(r.fixes).toContainEqual({ kind: 'size', size: 3 });
    expect(completeCard(shortage, applyFix(empty(), { kind: 'size', size: 3 }), C).problems).toEqual([]);
  });

  it('blows off no more feuds than the stock booker would, counting the owner\'s own blowoff (Codex)', () => {
    for (const [seed, week] of [[2, 43], [7, 51], [2, 47]] as const) {
      const at = cardsAt(seed, week);
      const ctx: AssistCard = { view: at.view, kind: at.proposal.big!.kind, segments: at.proposal.big!.segments };
      const stock = runningPrograms(at.view, C).filter((p) => p.blowoff).length;
      const done = completeCard(ctx, empty(at.proposal.big!.matches.length), C);
      expect(done.slots.filter((x) => x.blowoff).length, `territory ${seed}, week ${week}`).toBeLessThanOrEqual(stock);
      const f = feudOptions(ctx, C).find((x) => x.canBlowoff);
      if (!f) continue;
      const mine = empty(at.proposal.big!.matches.length);
      mine[0] = { ...suggestBout(ctx, mine, 0, C)!, wrestlers: [f.a, f.b], blowoff: true, blowoffBy: 'owner', locked: true, plannedWinner: f.a, finish: 'clean' };
      const withMine = completeCard(ctx, mine, C);
      expect(withMine.slots.filter((x) => x.blowoff).length).toBeLessThanOrEqual(Math.max(1, stock));
    }
  });
  it('recomputes the booker\'s blowoff on a draft when the owner\'s own blowoff uses up the allowance (Codex, I121)', () => {
    const at = cardsAt(8, 47);
    const ctx: AssistCard = { view: at.view, kind: at.proposal.big!.kind, segments: at.proposal.big!.segments };
    const stock = runningPrograms(at.view, C).filter((p) => p.blowoff);
    expect(stock).toHaveLength(1);
    const other = feudOptions(ctx, C).find((f) => f.canBlowoff && pairKey(f.a, f.b) !== pairKey(stock[0]!.a, stock[0]!.b))!;
    const slots = empty(at.proposal.big!.matches.length);
    slots[0] = { ...suggestBout(ctx, slots, 0, C)!, wrestlers: [other.a, other.b], plannedWinner: other.a, blowoff: false, blowoffBy: 'owner', locked: true };
    slots[1] = suggestBout(ctx, (() => { const x = [...slots]; x[1] = { wrestlers: [stock[0]!.a, stock[0]!.b] }; return x; })(), 1, C);
    expect(slots[1]!.blowoff).toBe(true); // the booker's call, while the owner isn't blowing anything off
    slots[0] = { ...slots[0], blowoff: true, blowoffBy: 'owner' };
    const done = completeCard(ctx, slots, C);
    expect(done.problems).toEqual([]);
    expect(done.slots.filter((x) => x.blowoff)).toHaveLength(1);
    expect(done.slots[0]!.blowoff).toBe(true);
    expect(done.slots[1]!.blowoff).toBe(false);
  });

  it('turns away a damaged build before completing it, and never converts a bout without a pairing (Codex, I121)', () => {
    const cases: Array<[string, Array<BoutPlan | null>]> = [
      ['locked without a pairing', [{ locked: true }, ...empty(size - 1)]],
      ['isn\'t available', [{ wrestlers: ['C0001', 'nobody'] }, ...empty(size - 1)]],
      ['already on the card', [{ wrestlers: [view.roster[0]!.id, view.roster[1]!.id] }, { one: view.roster[0]!.id }, ...empty(size - 2)]],
      ['winner who isn\'t in the match', [{ wrestlers: [view.roster[0]!.id, view.roster[1]!.id], plannedWinner: view.roster[2]!.id }, ...empty(size - 1)]],
    ];
    for (const [why, slots] of cases) {
      expect(buildProblem(tentpole, slots, C)).toMatch(new RegExp(why));
      const r = completeCard(tentpole, slots, C);
      expect(r.problems.join(' ')).toMatch(new RegExp(why));
      expect(r.slots).toEqual([]);
    }
    expect(buildProblem(tentpole, empty(), C)).toBeNull();
    expect(() => boutsToMatches('x', [{ locked: true }])).toThrow(/no pairing/);
  });

  it('offers the largest smaller size that works, not just the next one down (Codex, I121)', () => {
    const loopCard: AssistCard = { view, kind: 'loop', segments: [] };
    const ids = view.roster.map((r) => r.id);
    const five = empty(5);
    five[0] = { wrestlers: [ids[0]!, ids[1]!], plannedWinner: ids[0]!, finish: 'clean', minutes: 60, minutesBy: 'owner', locked: true };
    five[1] = { wrestlers: [ids[2]!, ids[3]!], plannedWinner: ids[2]!, finish: 'clean', minutes: 30, minutesBy: 'owner', locked: true };
    const room = ringMinutes(loopCard, C, 0);
    expect(room).toBe(100);
    const r = completeCard(loopCard, five, C);
    expect(r.problems.join(' ')).toMatch(/Cut 5 minutes/);
    expect(r.fixes).toContainEqual({ kind: 'size', size: 4 });
    expect(r.fixes.filter((f) => f.kind === 'size')).toHaveLength(1);
    expect(completeCard(loopCard, applyFix(five, { kind: 'size', size: 4 }), C).problems).toEqual([]);
  });

  it('fits the bouts to the owner\'s promo rows when the card has them (D211)', () => {
    // Under the promo rules every promo row takes its minutes, whoever speaks: five rows leave 85 minutes on a loop card.
    const rows: AssistCard = { view, kind: 'loop', segments: [], promoRows: 5 };
    expect(promoCount(rows, empty(5))).toBe(5);
    expect(promoCount(rows, empty(5), true)).toBe(5);
    const done = completeCard(rows, empty(5), C);
    expect(done.problems).toEqual([]);
    expect(total(done.slots)).toBeLessThanOrEqual(ringMinutes(rows, C, 5));
    expect(ringMinutes(rows, C, 5)).toBe(85);
  });

  it('gives the builder and the booker one list of legal sizes, down to one bout in a shortage', () => {
    expect(cardSizes(tentpole, C)).toEqual(Array.from({ length: C.MAX_CARD_MATCHES - C.MIN_CARD_MATCHES + 1 }, (_, k) => C.MIN_CARD_MATCHES + k));
    const six: AssistCard = { ...tentpole, view: { ...view, roster: view.roster.slice(0, 6) } };
    expect(cardSizes(six, C)).toEqual([1, 2, 3]);
  });
  it('short of time, drops promos no one has booked yet rather than asking the owner to cut (Codex, I121)', () => {
    const at = cardsAt(2, 40);
    const loop = at.proposal.loop;
    const ctx: AssistCard = { view: at.view, kind: 'loop', segments: loop.segments };
    const inPromo = new Set((loop.segments ?? []).flatMap((x) => [x.wrestlerId, ...(x.targetId ? [x.targetId] : [])]));
    const quiet = at.view.roster.map((r) => r.id).filter((id) => !inPromo.has(id));
    const slots: Array<BoutPlan | null> = [45, 42].map((m, k) => ({ wrestlers: [quiet[2 * k]!, quiet[2 * k + 1]!] as [string, string], plannedWinner: quiet[2 * k]!, finish: 'clean' as const, minutes: m, minutesBy: 'owner' as const, locked: true }));
    slots.push(null, null);
    // Three promos leave 91 minutes for bouts; 87 owner minutes and two booker bouts at 5 need 97, so two must go.
    expect(loop.segments).toHaveLength(3);
    expect(ringMinutes(ctx, C, 3)).toBe(91);
    const done = completeCard(ctx, slots, C);
    expect(done.problems).toEqual([]);
    const card = asCard(loop, done.slots);
    expect(card.segments!.length).toBeLessThanOrEqual(1);
    expect(cardMinutes(card, C)).toBeLessThanOrEqual(100);
    const s = stepWeek(at.world, C, { ...at.owner, cards: { ...at.proposal, loop: card } });
    expect(s.kind === 'invalid' ? s.message : 'ok').toBe('ok');
  });

  it('drops either participant of an unset promo, not both, before asking the owner to cut (Codex, I126)', () => {
    const at = cardsAt(20, 47);
    const loop = at.proposal.loop;
    const ctx: AssistCard = { view: at.view, kind: 'loop', segments: loop.segments };
    const id = (part: string) => at.view.roster.find((r) => r.name.includes(part))!.id;
    const slots: Array<BoutPlan | null> = [
      { wrestlers: [id('Steiger'), id('Farrell')], plannedWinner: id('Steiger'), finish: 'clean', minutes: 37, minutesBy: 'owner', locked: true },
      { wrestlers: [id('Marsh'), id('Midnight Phantom')], plannedWinner: id('Marsh'), finish: 'clean', minutes: 37, minutesBy: 'owner', locked: true },
      null, null, null, null,
    ];
    expect(slots.length).toBe(6);
    const done = completeCard(ctx, slots, C);
    expect(done.problems).toEqual([]);
    expect(done.slots).toHaveLength(6);
    const card = asCard(loop, done.slots);
    expect(cardMinutes(card, C)).toBeLessThanOrEqual(100);
    const st = stepWeek(at.world, C, { ...at.owner, cards: { ...at.proposal, loop: card } });
    expect(st.kind === 'invalid' ? st.message : 'ok').toBe('ok');
  });
});

describe('card sizes on a Saturday week with a visiting star (D192)', () => {
  // Seven locals and the visitor: four pairs on the Saturday, three on the loop, which he doesn't work.
  const roster = [...Array.from({ length: 7 }, (_, k) => ({ id: `L${k}` })), { id: 'V', attraction: { terms: true } }];
  const card = (kind: 'loop' | 'big', isBigShowWeek: boolean): AssistCard => ({ view: { roster, calendar: { isBigShowWeek } } as unknown as BookerView, kind });
  it('counts the loop short without him, so a smaller loop is legal; the Saturday keeps its four', () => {
    expect(cardSizes(card('loop', true), C)).toEqual([1, 2, 3]);
    expect(cardSizes(card('big', true), C)[0]).toBe(C.MIN_CARD_MATCHES);
  });
  it('counts him on a week without a Saturday', () => {
    expect(cardSizes(card('loop', false), C)[0]).toBe(C.MIN_CARD_MATCHES);
  });
});

describe('the booker fill keeps a special attraction for his dates (the 0.64.0 playtest)', () => {
  // Road's touring giant has few dates: on an ordinary week the booker's own card holds him for a big show, and
  // finishing the owner's card must too, so "Let the booker finish" never spends a date the booker wouldn't.
  // Territory 2, as the playtest played it: Professor Kruger is held at week 40.
  let w = startRoadToDecember(identity(2), C).world;
  let found: { view: BookerView; held: Set<string> } | null = null;
  for (let k = 0; k < 12 && !found; k++) {
    let answers: WeekAnswers = {};
    for (let g = 0; g < 10; g++) {
      const s = stepWeek(w, C, answers);
      if (s.kind !== 'decision') break;
      const d = s.decision;
      if (d.kind === 'cards') { const held = heldAttractions(d.view, C); if (held.size && !d.view.calendar.isBigShowWeek) found = { view: d.view, held }; break; }
      if (d.kind === 'owner') answers = { ...answers, owner: d.proposal };
      else if (d.kind === 'recovery') answers = { ...answers, recoveries: { ...answers.recoveries, [d.key]: d.proposal } };
      else break;
    }
    if (!found) w = autoWeek(w, C).world;
  }
  it('finds an ordinary week the booker holds him', () => { expect(found).not.toBeNull(); });
  it('leaves him off a card it completes, unless the owner booked him', () => {
    const card: AssistCard = { view: found!.view, kind: 'loop' };
    for (const n of cardSizes(card, C)) {
      const filled = completeCard(card, empty(n), C).slots.flatMap((s) => s.wrestlers ?? []);
      for (const id of found!.held) expect(filled).not.toContain(id);
    }
    const [v] = [...found!.held];
    const mine = completeCard(card, [{ one: v! }, ...empty(C.MIN_CARD_MATCHES - 1)], C).slots.flatMap((s) => s.wrestlers ?? []);
    expect(mine).toContain(v);
  });
  it('suggests no bout with him', () => {
    const card: AssistCard = { view: found!.view, kind: 'loop' };
    for (let k = 0; k < 6; k++) {
      const s = suggestBout(card, empty(6), k, C);
      for (const id of found!.held) expect(s?.wrestlers ?? []).not.toContain(id);
    }
  });
});
