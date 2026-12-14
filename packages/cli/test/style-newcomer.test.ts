/** `sim style` under Develop prospects' bookable newcomer (BACKLOG 52a, I331): on as a new game has it, off as before. */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, bookerViewOf, generateWorld, runningPrograms, tick, type Card, type World } from '@payoff/engine';
import { armWorld, namesBookedNewcomer, setStyleNewcomerCheck } from '../src/style-harness';

const c = loadPinnedConstants();
const world = generateWorld({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);

describe('the style harness\'s Develop arm (BACKLOG 52a)', () => {
  it('takes the bookable newcomer by default, and not when asked off; no other arm takes it', () => {
    expect(armWorld(world, 'develop').bookableNewcomer).toEqual({ version: 1 });
    expect(armWorld(world, 'veteran').bookableNewcomer).toBeUndefined();
    expect(armWorld(world, 'legacy').bookableNewcomer).toBeUndefined();
    setStyleNewcomerCheck(false);
    try { expect(armWorld(world, 'develop').bookableNewcomer).toBeUndefined(); } finally { setStyleNewcomerCheck(true); }
  });

  it('counts a newcomer\'s line as explained only when it names a man booked outside a running feud (the 52a review)', () => {
    let w: World = world;
    for (let k = 0; k < 6; k++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const view = bookerViewOf(w, c)!;
    const feud = runningPrograms(view, c)[0]!;
    const free = view.roster.filter((r) => r.id !== feud.a && r.id !== feud.b && !runningPrograms(view, c).some((p) => p.a === r.id || p.b === r.id));
    const [x, y] = free;
    const card: Card = { id: 'C1-L', kind: 'loop', matches: [
      { id: 'C1-L-1', wrestlers: [x!.id, y!.id], plannedWinner: x!.id, finish: 'clean', minutes: 10 },
      { id: 'C1-L-2', wrestlers: [feud.a, feud.b], plannedWinner: feud.a, finish: 'clean', minutes: 12 },
    ] } as Card;
    const name = (id: string) => view.roster.find((r) => r.id === id)!.name;
    expect(namesBookedNewcomer(view, card, `${x!.name} gets his regular spot on the undercard, against ${y!.name}.`, c)).toBe(true);
    expect(namesBookedNewcomer(view, card, `${name(feud.a)} gets his regular spot on the undercard, against ${name(feud.b)}.`, c)).toBe(false);
    expect(namesBookedNewcomer(view, card, 'Proven hands first: someone and someone get the spot ahead of a newcomer.', c)).toBe(true);
    expect(namesBookedNewcomer(view, card, undefined, c)).toBe(true);
  });
});
