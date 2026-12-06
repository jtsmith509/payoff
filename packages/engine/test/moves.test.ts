/**
 * Signature moves (D196): Stan's two suggestions by style, a veteran's known move and a green man's new one, the
 * booker's routine, what a bout does to the move, the owner's switch and calls, and nothing without the rules.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, MOVES, MOVE_KNOWN, MOVE_PAYOFF, MOVE_POP, MOVE_RELIABILITY_START, MOVE_RELIABILITY_VETERAN, MOVE_RECOGNITION_VETERAN, MOVE_SPOIL,
  MOVE_VETERAN_MATCHES, RING_STYLES, RULESET_VERSION, STANDARD_SCENARIO, STYLE_KINDS, generateWorld, moveAfter, moveChoicesOf, moveDef, moveHitChance, moveLift,
  movePayoffLift, moveSetup, opponentWeight, ringStyleOf, routineCall, seedMove, startRoadToDecember, stepWeek, switchMove, tick, townCrossing, withMoves,
  type SignatureMove, type SimEvent, type WeekAnswers, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

const play = (world: World, weeks: number) => {
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS }); events.push(...r.events); world = r.world; }
  return { world, events };
};

/** One week on the office's and booker's proposals, with the owner's decision and the cards changed. */
function weekWith(w: World, owner: Record<string, unknown>, cards?: (c: Record<string, unknown>) => Record<string, unknown>) {
  let a: WeekAnswers = {};
  for (let g = 0; g < 20; g++) {
    const s = stepWeek(w, C, a);
    if (s.kind !== 'decision') return s;
    const d = s.decision;
    if (d.kind === 'owner') a = { ...a, owner: { ...d.proposal, ...owner } };
    else if (d.kind === 'cards') a = { ...a, cards: (cards ? cards(d.proposal as unknown as Record<string, unknown>) : d.proposal) as never };
    else if (d.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
    else if (d.kind === 'refusal') a = { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
  }
  throw new Error('no end to the week');
}

describe('Stan\'s two suggestions', () => {
  it('two different moves of the kinds his style suits, the same every time', () => {
    const w = generateWorld(id(3), C);
    for (const cid of Object.keys(w.wrestlers)) {
      const ch = w.characters[cid]!;
      const style = ringStyleOf(w.identity.seed, ch, false);
      const [a, b] = moveChoicesOf(w.identity.seed, ch, style);
      expect(a).not.toBe(b);
      for (const m of [a, b]) expect(STYLE_KINDS[style]).toContain(moveDef(m)!.kind);
      expect(moveChoicesOf(w.identity.seed, ch, style)).toEqual([a, b]);
    }
  });
  it('every style has at least two moves to choose from', () => {
    for (const s of RING_STYLES) expect(MOVES.filter((m) => STYLE_KINDS[s].includes(m.kind)).length).toBeGreaterThanOrEqual(2);
  });
});

describe('a move as the rules first see him', () => {
  it('a veteran\'s is reliable and known in every town; a green man\'s is neither', () => {
    const vet = seedMove(['airplane_spin', 'piledriver'], MOVE_VETERAN_MATCHES, ['T2', 'T1'], 1);
    expect(vet.id).toBe('airplane_spin');
    expect(vet.reliability).toBeCloseTo(MOVE_RELIABILITY_VETERAN, 12);
    expect(vet.towns).toEqual({ T1: MOVE_RECOGNITION_VETERAN, T2: MOVE_RECOGNITION_VETERAN });
    const green = seedMove(['dropkick', 'flying_tackle'], 0, ['T1'], 5);
    expect(green.reliability).toBe(MOVE_RELIABILITY_START);
    expect(green.towns).toEqual({});
    expect(green.since).toBe(5);
  });
  it('switching to the other suggestion starts it over, with half his experience', () => {
    const vet = seedMove(['boston_crab', 'sleeper'], MOVE_VETERAN_MATCHES, ['T1'], 1);
    const s = switchMove({ ...vet, tries: 9, hits: 7, wins: 3 }, 'sleeper', MOVE_VETERAN_MATCHES, 12);
    expect(s).toMatchObject({ id: 'sleeper', towns: {}, tries: 0, hits: 0, wins: 0, since: 12 });
    expect(s.reliability).toBeCloseTo((MOVE_RELIABILITY_START + MOVE_RELIABILITY_VETERAN) / 2, 12);
    expect(() => switchMove(vet, 'piledriver', 0, 2)).toThrow();
    expect(() => switchMove(vet, 'boston_crab', 0, 2)).toThrow();
  });
});

describe('in the ring', () => {
  it('a reliable opponent and time set it up; it\'s never certain', () => {
    expect(moveSetup(100, 10)).toBe(1);
    expect(moveSetup(0, 4)).toBeCloseTo(0.75 * 0.7, 12);
    expect(moveHitChance(1, 1)).toBe(0.97);
    expect(moveHitChance(0.5, moveSetup(50, 7))).toBeCloseTo(0.5 * 0.875 * 0.85, 12);
  });
  it('a hit lifts the bout by what the town knows and who he hits it on; a miss costs a little; a saved move nothing', () => {
    expect(moveLift(true, true, 1, 1)).toBeCloseTo(1 + MOVE_POP, 12);
    expect(moveLift(true, true, 0, 1)).toBe(1);
    expect(moveLift(true, true, 1, opponentWeight(800, 200))).toBeCloseTo(1 + MOVE_POP * 0.625, 12);
    expect(moveLift(true, false, 1, 1)).toBeLessThan(1);
    expect(moveLift(false, false, 1, 1)).toBe(1);
    expect(movePayoffLift(0.5)).toBeCloseTo(1 + MOVE_PAYOFF / 2, 12);
  });
  it('the booker tries a move the town doesn\'t know as a finish, and saves a known finish for a clean win', () => {
    expect(routineCall(0.3, 0.9, false)).toBe('try');
    expect(routineCall(0.9, 0.2, false)).toBe('try');
    expect(routineCall(0.9, 0.6, true)).toBe('try');
    expect(routineCall(0.9, 0.6, false)).toBe('save');
  });
  it('every try teaches him; a hit teaches the town, more in a featured bout; a known finish that doesn\'t finish loses a little', () => {
    const m: SignatureMove = { id: 'airplane_spin', choices: ['airplane_spin', 'piledriver'], reliability: 0.3, towns: {}, tries: 0, hits: 0, wins: 0, since: 0 };
    const miss = moveAfter(m, { townId: 'T1', tried: true, hit: false, deciding: false, featured: true, setup: 1 });
    expect(miss.reliability).toBeGreaterThan(m.reliability);
    expect(miss.towns).toEqual({});
    const main = moveAfter(m, { townId: 'T1', tried: true, hit: true, deciding: false, featured: true, setup: 1 }).towns.T1!;
    const under = moveAfter(m, { townId: 'T1', tried: true, hit: true, deciding: false, featured: false, setup: 1 }).towns.T1!;
    expect(main).toBeGreaterThan(under);
    expect(moveAfter(m, { townId: 'T1', tried: false, hit: false, deciding: false, featured: true, setup: 1 })).toBe(m);
    const finish: SignatureMove = { ...m, reliability: 0.9, towns: { T1: 0.7 } };
    expect(moveAfter(finish, { townId: 'T1', tried: true, hit: true, deciding: false, featured: true, setup: 1 }).towns.T1).toBeCloseTo(0.7 * (1 - MOVE_SPOIL), 12);
    const won = moveAfter(finish, { townId: 'T1', tried: true, hit: true, deciding: true, featured: true, setup: 1 });
    expect(won.towns.T1).toBeGreaterThan(0.7);
    expect(won.wins).toBe(1);
  });
  it('the road says when a town catches on and when it knows it', () => {
    expect(townCrossing(0.2, 0.3)).toBe('catching');
    expect(townCrossing(0.45, MOVE_KNOWN)).toBe('known');
    expect(townCrossing(0.3, 0.4)).toBeNull();
    expect(townCrossing(0.6, 0.55)).toBeNull();
  });
});

describe('the week under the move rules', () => {
  it('without the rules nothing changes: no moves, no new draws', () => {
    const w0 = generateWorld(id(2), C);
    const r = play(w0, 2);
    expect(Object.values(r.world.wrestlers).some((x) => x.move)).toBe(false);
    expect(r.events.some((e) => e.type === 'match_result' && 'moves' in e.payload)).toBe(false);
  });
  it('every man on the roster has a move from the first week; the bouts record the tries, and the towns learn them', () => {
    const w0 = withMoves(generateWorld(id(2), C));
    const r = play(w0, 6);
    for (const x of r.world.promotion!.roster) expect(r.world.wrestlers[x]!.move).toBeDefined();
    const rows = r.events.filter((e) => e.type === 'match_result').flatMap((e) => (e.payload.moves as { id: string; move: string; hit: boolean; deciding: boolean }[] | undefined) ?? []);
    expect(rows.length).toBeGreaterThan(20);
    expect(rows.some((x) => x.hit)).toBe(true);
    expect(rows.some((x) => !x.hit)).toBe(true);
    for (const x of rows) if (x.deciding) expect(x.hit).toBe(true);
    const tried = Object.values(r.world.wrestlers).filter((x) => x.move && x.move.tries > 0);
    expect(tried.length).toBeGreaterThan(4);
    // Deterministic: the same start plays the same.
    expect(play(w0, 6).world.wrestlers).toEqual(r.world.wrestlers);
  });
  it('a hit the town knows lifts the bout: the stars move only where a move was tried', () => {
    const w0 = generateWorld(id(5), C);
    const off = play(w0, 1).events.filter((e) => e.type === 'match_result');
    const on = play(withMoves(w0), 1).events.filter((e) => e.type === 'match_result');
    expect(on.map((e) => e.participants.join())).toEqual(off.map((e) => e.participants.join()));
    let lifted = 0;
    on.forEach((e, k) => {
      const p = e.payload, q = off[k]!.payload;
      expect(p.choices).toEqual(q.choices);
      if (!p.moves) { expect(p.starsRaw).toBe(q.starsRaw); return; }
      if ((p.starsRaw as number) > (q.starsRaw as number)) lifted++;
    });
    expect(lifted).toBeGreaterThan(0);
  });
});

describe('the owner\'s word on a move', () => {
  const start = () => withMoves(startRoadToDecember(id(2), C).world);
  const done = (s: ReturnType<typeof weekWith>) => { if (s.kind !== 'done') throw new Error(`week ${s.kind}`); return s.result; };

  it('switches a man to Stan\'s other suggestion, and only that', () => {
    const w0 = done(weekWith(start(), {})).world;
    const x = w0.promotion!.roster.find((r) => w0.wrestlers[r]!.status === 'active')!;
    const m = w0.wrestlers[x]!.move!;
    const other = m.choices.find((c) => c !== m.id)!;
    const r = done(weekWith(w0, { moves: [{ id: x, move: other }] }));
    expect(r.world.wrestlers[x]!.move!.id).toBe(other);
    expect(r.world.wrestlers[x]!.move!.since).toBe(w0.week + 1);
    expect(r.events.some((e) => e.type === 'move_change' && e.payload.wrestlerId === x && e.payload.to === other)).toBe(true);
    expect(weekWith(w0, { moves: [{ id: x, move: m.id }] }).kind).toBe('invalid');
    expect(weekWith(w0, { moves: [{ id: x, move: MOVES.find((d) => !m.choices.includes(d.id))!.id }] }).kind).toBe('invalid');
    expect(weekWith(w0, { moves: [{ id: x, move: other }, { id: x, move: other }] }).kind).toBe('invalid');
    // And not without the rules.
    const plain = startRoadToDecember(id(2), C).world;
    expect(weekWith(plain, { moves: [{ id: x, move: other }] }).kind).toBe('invalid');
  });
  it('saving a man\'s move keeps it out of the bout; a call for a man not in it is refused', () => {
    const w0 = start();
    type M = { id: string; wrestlers: string[]; moves?: Record<string, string> };
    const withCall = (call: (m: M) => Record<string, string>) => (cards: Record<string, unknown>) => {
      const loop = cards.loop as { matches: M[] };
      return { ...cards, loop: { ...loop, matches: loop.matches.map((m, k) => (k === 0 ? { ...m, moves: call(m) } : m)) } };
    };
    const r = done(weekWith(w0, {}, withCall((m) => ({ [m.wrestlers[0]!]: 'save', [m.wrestlers[1]!]: 'save' }))));
    const first = r.events.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'loop' && e.payload.index === 0);
    expect(first.length).toBeGreaterThan(0);
    for (const e of first) expect(e.payload.moves).toBeUndefined();
    expect(weekWith(w0, {}, withCall(() => ({ nobody: 'try' }))).kind).toBe('invalid');
    expect(weekWith(w0, {}, withCall((m) => ({ [m.wrestlers[0]!]: 'later' }))).kind).toBe('invalid');
  });
});
