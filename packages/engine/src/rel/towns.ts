import type { FinishType, Relationship } from '../model/types';
import type { World } from '../model/world';
import { defineEntry } from '../registry/types';

/**
 * A town remembers a feud (D182 release 2, docs/VARIETY-PLAN.md): each pair keeps, for every town it has worked in the
 * last TOWN_MEMORY_WEEKS weeks, the beat that town saw last in a featured bout (a card's main event or semi-main: the
 * feuds a town pays to see; the undercard's squashes aren't remembered) (the winner and the kind of finish) and how many of the
 * town's visits in a row it has seen it. A visit is a week: the town's last night with the pair that week.
 *
 * - **A beat** is a winner and a kind: a clean win, or an escape (a dirty win or a DQ, one kind, so swapping them doesn't
 *   dodge it). A draw or a no contest is no beat, and clears the town's memory of the pair.
 * - **A repeat** is a visit that shows the town the beat it saw last time. It costs the pair's heat REPEAT_BEAT for each
 *   time the town has seen it before in a row (the second time 1×, the third 2×): small, and growing.
 * - **A reset:** a promo between them in that town, or a different result. A blowoff settles the feud: it costs nothing
 *   and the pair's towns forget it.
 *
 * A world carries the town rules (`World.townMemory`) or doesn't; without them nothing here is read and every older world
 * plays as before. Pure: no draws.
 */
export type BeatKind = 'clean' | 'escape';

export interface TownBeat {
  readonly townId: string;
  /** The week of the town's last visit. */
  readonly week: number;
  readonly winner: string;
  readonly kind: BeatKind;
  /** Visits in a row this town has seen this beat (1: once). */
  readonly count: number;
}

/** The town rules' version (D182 release 2). */
export interface TownRules {
  readonly version: 1;
}

/** Heat (exponent) a repeat costs for each earlier time in a row the town saw it (D182: start 0.03; `sim towns` tunes it). */
export const REPEAT_BEAT = 0.03;
/** A town forgets a pair it hasn't seen in this many weeks (the cards the world keeps, D182). */
export const TOWN_MEMORY_WEEKS = 8;

export function withTownMemory<T extends Pick<World, 'townMemory'>>(world: T): T {
  return Object.freeze({ ...world, townMemory: Object.freeze({ version: 1 as const }) });
}

/** The kind of beat a finish makes: clean, an escape (dirty or DQ), or none (a draw or a no contest). */
export function beatKind(finish: FinishType | 'no_contest'): BeatKind | null {
  return finish === 'clean' ? 'clean' : finish === 'dirty' || finish === 'dq' ? 'escape' : null;
}

/** One night of the pair in a town, as the week's record keeps it. */
export interface TownNight {
  readonly townId: string;
  readonly winner?: string | null;
  readonly finish: FinishType | 'no_contest';
  readonly blowoff: boolean;
  /** A card's main event or semi-main: only these are remembered. */
  readonly featured?: boolean;
}

export interface TownWeek {
  /** The pair's towns after the week, sorted by town. */
  readonly towns: readonly TownBeat[];
  /** Σ (count − 1) over the week's repeated visits: the cost is REPEAT_BEAT × this. */
  readonly repeats: number;
  /** Each repeated visit: the town, the beat and how many times in a row it has now seen it. */
  readonly seen: readonly TownBeat[];
}

/**
 * The pair's towns after a week (`nights` in running order, `promoTowns` where they cut a promo this week). Each town's
 * visit is its last night with the pair; a promo there clears what it remembered first.
 */
export function townWeek(prev: readonly TownBeat[] | undefined, nights: readonly TownNight[], promoTowns: readonly string[], week: number): TownWeek {
  const mem = new Map<string, TownBeat>();
  for (const t of prev ?? []) if (week - t.week <= TOWN_MEMORY_WEEKS) mem.set(t.townId, t);
  for (const id of promoTowns) mem.delete(id);
  if (nights.some((n) => n.blowoff)) return { towns: [], repeats: 0, seen: [] };
  const visit = new Map<string, TownNight>();
  for (const n of nights) if (n.featured) visit.set(n.townId, n);
  let repeats = 0;
  const seen: TownBeat[] = [];
  for (const [townId, n] of visit) {
    const kind = beatKind(n.finish);
    if (!kind || !n.winner) { mem.delete(townId); continue; }
    const before = mem.get(townId);
    const count = before && before.winner === n.winner && before.kind === kind ? before.count + 1 : 1;
    const beat = Object.freeze({ townId, week, winner: n.winner, kind, count });
    mem.set(townId, beat);
    if (count > 1) { repeats += count - 1; seen.push(beat); }
  }
  const towns = [...mem.values()].sort((x, y) => (x.townId < y.townId ? -1 : x.townId > y.townId ? 1 : 0));
  return { towns: Object.freeze(towns), repeats, seen: Object.freeze(seen.sort((x, y) => (x.townId < y.townId ? -1 : 1))) };
}

/**
 * How many visits in a row `townId` will have seen this beat if the pair shows it there again (1: it would be new). Reads
 * the pair's towns as of `week` (the week the bout would run).
 */
export function wouldSee(rel: Pick<Relationship, 'townBeats'> | undefined, townId: string, winner: string, finish: FinishType | 'no_contest', week: number): number {
  const kind = beatKind(finish);
  const t = rel?.townBeats?.find((x) => x.townId === townId);
  if (!kind || !t || week - t.week > TOWN_MEMORY_WEEKS || t.winner !== winner || t.kind !== kind) return 1;
  return t.count + 1;
}

export const townRepeatEntry = defineEntry<{ exponent: number; repeats: number }, number>({
  id: 'rel.heat.town_repeat',
  specSection: '3.2',
  description: 'Under the town rules (D182), a town that sees a pair\'s same beat again on its next visit (the same winner, clean or escaping) cools the feud a little, more each time in a row.',
  formulaText: [
    'beat = winner + kind (clean; escape = dirty or DQ); a draw or no contest is no beat',
    'each town\'s visit (its last night with the pair that week, in a main event or semi-main) showing the beat it saw last: count += 1, else count = 1',
    'E −= REPEAT_BEAT × Σ (count − 1);  REPEAT_BEAT = 0.03; then clamp E ≥ 0',
    'a promo in that town clears it; a blowoff costs nothing and clears every town; a town forgets after 8 weeks',
  ].join('\n'),
  constants: [],
  compute: ({ exponent, repeats }) => Math.max(0, exponent - REPEAT_BEAT * repeats),
  boundaryCases: [
    { input: { exponent: 5, repeats: 0 }, expected: 5, note: 'every town saw something new' },
    { input: { exponent: 5, repeats: 5 }, expected: 5 - 5 * REPEAT_BEAT, note: 'the loop\'s five towns see the same escape a second time' },
    { input: { exponent: 5, repeats: 10 }, expected: 5 - 10 * REPEAT_BEAT, note: 'and a third time: twice the cost' },
    { input: { exponent: 0.05, repeats: 5 }, expected: 0, note: 'E never goes below 0' },
  ],
});
