import type { World } from '../model/world';

/**
 * A payoff settles something (D187, docs/SETTLED-PLAN.md): when a feud's blowoff ends clean, the pair keeps what it
 * settled (the week, the winner and who held the championship that night), and for SETTLED_WEEKS weeks the crowd has seen
 * how it ends: a rematch's appeal loses a share that starts at SETTLED_COST and fades evenly to nothing. The booker knows
 * it: his forecast of the bout's draw and his value of the pair take the same share off. So a settled pair returns to a
 * main event, or to the title, only when it's worth clearly more than the next pairing.
 *
 * - **Settled:** a planned blowoff with a clean winner. A dirty win, a DQ, a draw or a no contest is a disputed result: it
 *   settles nothing, and it clears what an earlier blowoff settled.
 * - **Reopened** (no cost): either of them has turned since, or one of them holds the championship now and its holder has
 *   changed since the night they settled it (a new champion against the man he settled with is a new story).
 *
 * A world carries the settled rules (`World.settledMemory`) or doesn't; without them nothing here is read and every older
 * world plays as before. Pure: no draws.
 */
export interface Settlement {
  /** The absolute week of the blowoff. */
  readonly week: number;
  readonly winner: string;
  /** The championship's holder after that week's cards (null: vacant, or no title). */
  readonly holder: string | null;
}

/**
 * The settled rules' version (D187). For `sim settled`'s arms only: `cost` and `weeks` override SETTLED_COST and
 * SETTLED_WEEKS, and `booker: false` leaves the booker's choices alone (the crowd still withholds its share).
 */
export interface SettledRules {
  readonly version: 1;
  readonly cost?: number;
  readonly weeks?: number;
  readonly booker?: false;
}

/** The share of a settled pair's value the booker takes off the week after the blowoff (D187: `sim settled` tunes it). */
export const SETTLED_COST = 0.5;
/** Weeks over which that cost fades to nothing (D187). */
export const SETTLED_WEEKS = 26;

/** The settled rules' tuning (`sim settled`'s arms), which a rebuild carries from the save as it carries the hall rate. */
export type SettledTune = Omit<SettledRules, 'version'>;

/** A start's settled option: on (the shipped tuning), or on with the given tuning. */
export const settledTuneOf = (x: true | SettledTune): SettledTune => (x === true ? {} : x);

export function withSettledMemory<T extends Pick<World, 'settledMemory'>>(world: T, tune: SettledTune = {}): T {
  return Object.freeze({ ...world, settledMemory: Object.freeze({ version: 1 as const, ...tune }) });
}

/** What a blowoff settles: a clean winner, or nothing (a disputed result). */
export function settlementOf(week: number, finish: string, winner: string | null | undefined, holder: string | null): Settlement | null {
  return finish === 'clean' && winner ? Object.freeze({ week, winner, holder }) : null;
}

/** Whether a settlement has run its course by `week` (the pair can forget it). */
export function settlementExpired(s: Pick<Settlement, 'week'>, week: number, rules: SettledRules): boolean {
  return week - s.week >= (rules.weeks ?? SETTLED_WEEKS);
}

/** What reopens a settled pair, if anything: a turn since, or one of them holding a championship that has changed hands since. */
export function reopened(s: Settlement, pair: readonly [string, string], turnedWeek: (id: string) => number | undefined, holder: string | null): 'turn' | 'title' | null {
  if (pair.some((id) => (turnedWeek(id) ?? -Infinity) > s.week)) return 'turn';
  if (holder !== null && holder !== s.holder && pair.includes(holder)) return 'title';
  return null;
}

/**
 * The share of the pair's value the booker takes off in `week` (0: none): SETTLED_COST the week after the blowoff, fading
 * evenly to nothing over SETTLED_WEEKS; nothing once the pair is reopened.
 */
export function settledCost(s: Settlement | undefined, week: number, rules: SettledRules, pair: readonly [string, string], turnedWeek: (id: string) => number | undefined, holder: string | null): number {
  if (!s || settlementExpired(s, week, rules) || reopened(s, pair, turnedWeek, holder)) return 0;
  const span = rules.weeks ?? SETTLED_WEEKS;
  const since = Math.max(1, week - s.week);
  return (rules.cost ?? SETTLED_COST) * Math.max(0, 1 - (since - 1) / span);
}

/** What a settled pair is worth to the booker (D187): his value less the share the crowd withholds (`BookerPair.settledCost`). */
export function settledValue(value: number, cost: number | undefined): number {
  return cost ? value * (1 - cost) : value;
}

/** Public evidence for the next meeting, read before the cards run. A disputed
 * payoff clears settled, so both dates must still be in the meeting record. */
interface ReturnPair {
  a: string; b: string; settled?: Settlement;
  meetings?: readonly { week: number; blowoff: boolean; winner: string | null; finish: string }[];
}
export type ReturnReason = { week: number; winner: string } & (
  { kind: 'turn'; who: string } | { kind: 'title'; who: string } | { kind: 'dispute'; finish: string } | { kind: 'settled' }
);

export function returnReason(pair: ReturnPair, week: number, rules: SettledRules | undefined,
  turned: (id: string) => number | undefined, title?: { holder: string; won: number }): ReturnReason | null {
  if (!rules) return null;
  const ids: [string, string] = [pair.a, pair.b];
  const last = pair.meetings?.at(-1);
  const s = pair.settled;
  if (!s) {
    if (!last?.blowoff || last.week >= week || last.finish === 'clean') return null;
    const paid = pair.meetings?.slice(0, -1).reverse().find(m => m.blowoff);
    if (!paid || paid.finish !== 'clean' || !paid.winner || !ids.includes(paid.winner) ||
        last.week <= paid.week || settlementExpired(paid, week, rules)) return null;
    return { kind: 'dispute', week: paid.week, winner: paid.winner, finish: last.finish };
  }
  if (!ids.includes(s.winner) || week <= s.week || settlementExpired(s, week, rules)) return null;
  const fact = { week: s.week, winner: s.winner };
  const since = Math.max(s.week, last?.week ?? 0);
  const who = ids.find(id => (turned(id) ?? 0) > since && (turned(id) ?? 0) <= week);
  if (who) return { ...fact, kind: 'turn', who };
  if (title && title.won > since && title.won < week && reopened(s, ids, () => undefined, title.holder) === 'title') {
    return { ...fact, kind: 'title', who: title.holder };
  }
  // Never sell the same change again after the two have already met.
  return since === s.week && !reopened(s, ids, turned, title?.holder ?? null) ? { ...fact, kind: 'settled' } : null;
}
