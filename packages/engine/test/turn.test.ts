/**
 * Turns (D128 H4, O108): the owner switches a wrestler's side on this week's cards; the new side starts at
 * TURN_START_SHARE of its skill and comes round over TURN_RAMP_WEEKS; another turn waits TURN_COOLDOWN_WEEKS.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, autoWeek, canTurn, startRoadToDecember, stepWeek, turnShare, type World, type WeekAnswers } from '../src';

const C = loadPinnedConstants();
const start = (seed: number) => startRoadToDecember({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C).world;

/** Run one week on the office's and booker's proposals, with the owner's decision changed by `change`. */
function weekWith(w: World, change: Record<string, unknown>) {
  let a: WeekAnswers = {};
  let seen: { roster: readonly { id: string; sides?: unknown; turnShare?: number }[] } | null = null;
  let booker: readonly { id: string; turnShare?: number; alignment: string }[] = [];
  for (let g = 0; g < 20; g++) {
    const s = stepWeek(w, C, a);
    if (s.kind !== 'decision') return { s, seen, booker };
    const d = s.decision;
    if (d.kind === 'owner') { seen = d.view; a = { ...a, owner: { ...d.proposal, ...change } }; }
    else if (d.kind === 'cards') { booker = d.view.roster; a = { ...a, cards: d.proposal }; }
    else if (d.kind === 'recovery') a = { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
    else if (d.kind === 'refusal') a = { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
  }
  throw new Error('no end to the week');
}

describe('turns', () => {
  it('the share of the new side ramps from the start share to full', () => {
    expect(turnShare(undefined, 40, C)).toBe(1);
    expect(turnShare(40, 40, C)).toBeCloseTo(C.TURN_START_SHARE, 12);
    expect(turnShare(40, 40 + C.TURN_RAMP_WEEKS / 2, C)).toBeCloseTo((1 + C.TURN_START_SHARE) / 2, 12);
    expect(turnShare(40, 40 + C.TURN_RAMP_WEEKS, C)).toBe(1);
    expect(canTurn(40, 40 + C.TURN_COOLDOWN_WEEKS - 1, C)).toBe(false);
    expect(canTurn(40, 40 + C.TURN_COOLDOWN_WEEKS, C)).toBe(true);
  });

  it('a turn flips the side on this week\'s cards, at the start share, and waits out its cooldown', () => {
    const w0 = start(2);
    const id = w0.promotion!.roster.find((x) => w0.wrestlers[x]!.status === 'active')!;
    const was = w0.wrestlers[id]!.alignment;
    const r = weekWith(w0, { turns: [id] });
    expect(r.s.kind).toBe('done');
    if (r.s.kind !== 'done') return;
    const w1 = r.s.result.world;
    expect(w1.wrestlers[id]!.alignment).not.toBe(was);
    expect(w1.wrestlers[id]!.turnedWeek).toBe(w0.week + 1);
    const inView = r.booker.find((x) => x.id === id);
    if (inView) { expect(inView.alignment).not.toBe(was); expect(inView.turnShare).toBeCloseTo(C.TURN_START_SHARE, 12); }
    expect(r.s.result.events.some((e) => e.type === 'turn' && e.payload.wrestlerId === id && e.payload.from === was)).toBe(true);
    // Too soon to turn back.
    expect(weekWith(w1, { turns: [id] }).s.kind).toBe('invalid');
    expect(weekWith(w0, { turns: [id, id] }).s.kind).toBe('invalid');
    expect(weekWith(w0, { turns: ['nobody'] }).s.kind).toBe('invalid');
  });

  it('the office sees the booker\'s face and heel read for its roster, and a turn\'s progress', () => {
    let w = start(2);
    const id = w.promotion!.roster.find((x) => w.wrestlers[x]!.status === 'active')!;
    w = (weekWith(w, { turns: [id] }).s as { result: { world: World } }).result.world;
    const r = weekWith(w, {});
    const entry = r.seen!.roster.find((x) => x.id === id)!;
    expect(entry.sides).toBeDefined();
    expect(entry.turnShare).toBeCloseTo(turnShare(w.week, w.week + 1, C), 12);
  });

  it('a territory nobody turns runs exactly as before: autoWeek and a no-turn decision give the same world', () => {
    const w0 = start(3);
    const a = autoWeek(w0, C).world;
    const b = (weekWith(w0, { turns: [] }).s as { result: { world: World } }).result.world;
    expect(JSON.stringify(b.wrestlers)).toBe(JSON.stringify(a.wrestlers));
    expect(b.promotion!.cash).toBe(a.promotion!.cash);
  });
});
