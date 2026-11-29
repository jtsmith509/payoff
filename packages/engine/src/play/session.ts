import type { Constants } from '@payoff/constants';
import type { OwnerDecisions } from '../ai/owner';
import type { BookerView, OwnerView } from '../ai/view';
import type { Incident } from '../ai/backstage';
import type { InboxItem } from '../info/channels';
import type { WeekCards } from '../model/types';
import type { World } from '../model/world';
import type { RefusalSituation } from '../ai/backstage';
import type { RecoveryPlan, RefusalResponse } from '../sim/refusal';
import { DEFAULT_HOOKS, type SimHooks } from '../sim/hooks';
import { tick, type TickResult } from '../sim/tick';

/**
 * The playable owner (D102): one week per turn. The player owns the owner's decisions; the AI booker proposes every
 * card and the player approves or edits it (E4); refusals and broken finishes come to the player's desk (E1).
 *
 * A week is played by replay, the same deterministic way `sim incident` captures a decision: `stepWeek` runs the tick
 * with the answers given so far; the first decision without an answer stops it and is returned with the AI's own
 * proposal. `tick` is pure, so every replay reaches the same decision with the same information. The AI's proposal is
 * always computed (the booker draws from the `ai` stream), so a player's answer never shifts the random streams.
 */

export type Decision =
  | { readonly kind: 'owner'; readonly key: 'owner'; readonly view: OwnerView; readonly proposal: OwnerDecisions }
  | { readonly kind: 'cards'; readonly key: 'cards'; readonly view: BookerView; readonly proposal: WeekCards }
  | { readonly kind: 'refusal'; readonly key: string; readonly view: OwnerView; readonly situation: RefusalSituation; readonly proposal: RefusalResponse }
  | { readonly kind: 'recovery'; readonly key: string; readonly view: OwnerView; readonly incident: Incident; readonly items: readonly InboxItem[]; readonly proposal: RecoveryPlan };

/** The player's answers for one week, by decision key. */
export interface WeekAnswers {
  readonly owner?: OwnerDecisions;
  readonly cards?: WeekCards;
  readonly refusals?: Readonly<Record<string, RefusalResponse>>;
  readonly recoveries?: Readonly<Record<string, RecoveryPlan>>;
}

export type StepResult =
  | { readonly kind: 'decision'; readonly decision: Decision }
  | { readonly kind: 'invalid'; readonly key: string; readonly message: string }
  | { readonly kind: 'done'; readonly result: TickResult };

export const refusalKey = (s: RefusalSituation): string => `refusal:${s.matchId}:${s.wrestlerId}`;
export const recoveryKey = (i: Incident): string => `recovery:${i.id}:${i.phase}`;

class NeedDecision extends Error {
  constructor(readonly decision: Decision) {
    super(`decision needed: ${decision.key}`);
  }
}

/** The hooks a played week runs with: the real systems, except that the player's decisions come from `answers`. */
export function playerHooks(answers: WeekAnswers, base: SimHooks = DEFAULT_HOOKS): { hooks: SimHooks; lastKey: () => string | null } {
  let last: string | null = null;
  const hooks: SimHooks = {
    ...base,
    recoveryDecision: (input) => {
      const proposal = base.recoveryDecision(input);
      const key = recoveryKey(input.incident);
      last = key;
      const a = answers.recoveries?.[key];
      if (!a) throw new NeedDecision({ kind: 'recovery', key, view: input.view, incident: input.incident, items: input.items, proposal });
      return a;
    },
    ownerDecisions: (input) => {
      const proposal = base.ownerDecisions(input);
      last = 'owner';
      if (!answers.owner) throw new NeedDecision({ kind: 'owner', key: 'owner', view: input.view, proposal });
      return answers.owner;
    },
    bookCards: (input) => {
      const proposal = base.bookCards(input); // always drawn, so the ai stream advances the same way
      last = 'cards';
      if (!answers.cards) throw new NeedDecision({ kind: 'cards', key: 'cards', view: input.view, proposal });
      return answers.cards;
    },
    refusalResponse: (input) => {
      const proposal = base.refusalResponse(input);
      const key = refusalKey(input.situation);
      last = key;
      const a = answers.refusals?.[key];
      if (!a) throw new NeedDecision({ kind: 'refusal', key, view: input.view, situation: input.situation, proposal });
      return a;
    },
  };
  return { hooks, lastKey: () => last };
}

/**
 * Plays the world's next week with the player's answers so far. Returns the next decision the player owes, an answer
 * the engine rejected (with the key it belongs to, so the player can change it), or the finished week.
 */
export function stepWeek(world: World, c: Constants, answers: WeekAnswers, base: SimHooks = DEFAULT_HOOKS): StepResult {
  const { hooks, lastKey } = playerHooks(answers, base);
  try {
    return { kind: 'done', result: tick(world, { constants: c, hooks }) };
  } catch (e) {
    if (e instanceof NeedDecision) return { kind: 'decision', decision: e.decision };
    const message = e instanceof Error ? e.message : String(e);
    return { kind: 'invalid', key: lastKey() ?? 'week', message };
  }
}

/** Plays a whole week with the AI's proposal for every decision (skip-ahead, E3). */
export function autoWeek(world: World, c: Constants, base: SimHooks = DEFAULT_HOOKS): TickResult {
  return tick(world, { constants: c, hooks: base });
}
