import type { Constants } from '@payoff/constants';
import { renewalPolicy, type OwnerDecisions } from '../ai/owner';
import type { BookerView, OwnerView } from '../ai/view';
import type { Incident } from '../ai/backstage';
import type { InboxItem } from '../info/channels';
import type { WeekCards } from '../model/types';
import type { World } from '../model/world';
import type { RefusalSituation } from '../ai/backstage';
import type { RecoveryPlan, RefusalResponse } from '../sim/refusal';
import { DEFAULT_HOOKS, type SimHooks } from '../sim/hooks';
import { keptPremises } from '../rel/premise';
import { tick, type TickResult } from '../sim/tick';
import { DecisionRejected } from '../sim/errors';
import type { RenewalAnswer, RenewalSituation } from '../econ/payroll';
import type { Card } from '../model/types';
import { bookerBroadcast, talkOf, type BroadcastPick, type Television } from '../sim/tv';
import type { AirChoice, AirOffer, AirOption, AirWhy } from '../sim/broadcast-offers';
import type { MomentAnswer } from '../sim/broadcast-moments';
import { greedyBooker } from '../ai/booker';
import { RngRecorder, RngReplay } from '../core/rng';

/**
 * The playable owner (D102): one week per turn. The player owns the owner's decisions; the AI booker proposes every
 * card and the player approves or edits it (E4); refusals and broken finishes come to the player's desk (E1).
 *
 * A week is played by replay, the same deterministic way `sim incident` captures a decision: `stepWeek` runs the tick
 * with the answers given so far; the first decision without an answer stops it and is returned with the AI's own
 * proposal. `tick` is pure, so a replay with the same answers reaches the same decision with the same information. The AI's
 * proposal is always computed (the booker draws from the `ai` stream). Different answers may legitimately draw differently
 * later in the week (paying off a refusal and changing a finish use the refusal stream differently).
 */

export type Decision =
  | { readonly kind: 'owner'; readonly key: 'owner'; readonly view: OwnerView; readonly proposal: OwnerDecisions }
  | {
    readonly kind: 'cards'; readonly key: 'cards'; readonly view: BookerView;
    /** The booker's cards, without his notes: the answer the player approves as it stands. */
    readonly proposal: WeekCards;
    /** The booker's one line for each card his style changed (D158), kept out of the cards so no save stores it. */
    readonly notes?: NonNullable<WeekCards['notes']>;
    /** What he did to win over the town the owner named (I418), kept out of the cards like his notes. */
    readonly lean?: NonNullable<WeekCards['lean']>;
    /**
     * The cards the booker would have booked on the same draws without his style (D158, the style plan's step 3): set
     * only when his style changed a card (the proposal carries his line for it), so the page can say what it cost or earned.
     */
    readonly usual?: WeekCards;
    /**
     * The rule his proposal breaks (I245), when it is well formed but illegal: the week is still offered, so the player
     * can build or change the cards, and the proposal taken as it stands is refused like any illegal answer.
     */
    readonly fault?: string;
  }
  | { readonly kind: 'refusal'; readonly key: string; readonly view: OwnerView; readonly situation: RefusalSituation; readonly proposal: RefusalResponse }
  | { readonly kind: 'recovery'; readonly key: string; readonly view: OwnerView; readonly incident: Incident; readonly items: readonly InboxItem[]; readonly proposal: RecoveryPlan }
  /** A deal that ends this week (D156, D157): accept his ask, counter or let him go. Keyed by the expiring deal's key. */
  | { readonly kind: 'renewal'; readonly key: string; readonly view: OwnerView; readonly situation: RenewalSituation; readonly proposal: RenewalAnswer }
  /** A broadcast week (D166): the bout and the interview the station features from the locked loop card; the booker's pick proposed. */
  | { readonly kind: 'broadcast'; readonly key: 'broadcast'; readonly card: Card; readonly tv: Television; readonly proposal: BroadcastPick; /** How well each wrestler on the card talks on the air, 0–1. */ readonly talk: Readonly<Record<string, number>> }
  /** A broadcast week under the offers' rules (I439): what the show is for and who's on it; the booker's pick proposed, and why. */
  | { readonly kind: 'air'; readonly key: 'broadcast'; readonly card: Card; readonly tv: Television; readonly offers: readonly AirOffer[]; readonly proposal: AirChoice; readonly why: AirWhy }
  /** The show has stopped and asks (I439): bold or safe, which way the office leans, and the booker's answer proposed. */
  | { readonly kind: 'moment'; readonly key: 'moment'; readonly id: string; readonly offer: AirOffer; readonly option: AirOption; readonly lean: MomentAnswer | null; readonly proposal: MomentAnswer };

/** The player's answers for one week, by decision key. */
export interface WeekAnswers {
  readonly owner?: OwnerDecisions;
  readonly cards?: WeekCards;
  readonly refusals?: Readonly<Record<string, RefusalResponse>>;
  readonly recoveries?: Readonly<Record<string, RecoveryPlan>>;
  /** Renewals by `renewalKey` (D157). */
  readonly renewals?: Readonly<Record<string, RenewalAnswer>>;
  /** The week's broadcast (D166). */
  readonly broadcast?: BroadcastPick;
  /** What the week's broadcast is for, under the offers' rules (I439), with the answer to a live moment once it's given. */
  readonly air?: AirChoice;
}

export type StepResult =
  | { readonly kind: 'decision'; readonly decision: Decision }
  /** The engine refused one of the player's answers: `key` names the decision to change (D114). */
  | { readonly kind: 'invalid'; readonly key: string; readonly message: string }
  /** Something went wrong that no answer caused: a simulation fault, reported as such. */
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'done'; readonly result: TickResult };

export const refusalKey = (s: RefusalSituation): string => `refusal:${s.matchId}:${s.wrestlerId}`;
export const recoveryKey = (i: Incident): string => `recovery:${i.id}:${i.phase}`;
export const renewalKey = (s: Pick<RenewalSituation, 'deal'>): string => `renewal:${s.deal.key}`;

/** A proposal from the AI that the rules reject: reported as a simulation fault (I116). */
class ProposalFault extends Error {}

/** Cards shaped as the page expects: a loop card, a big card or none, each with its bouts. */
function wellFormed(cards: WeekCards | null | undefined): boolean {
  const card = (cd: unknown, kind: 'loop' | 'big') => typeof cd === 'object' && cd !== null && (cd as { kind?: unknown }).kind === kind && Array.isArray((cd as { matches?: unknown }).matches)
    && (cd as { matches: unknown[] }).matches.every((m) => typeof m === 'object' && m !== null && Array.isArray((m as { wrestlers?: unknown }).wrestlers));
  return typeof cards === 'object' && cards !== null && card(cards.loop, 'loop') && (cards.big === undefined || card(cards.big, 'big'));
}

class NeedDecision extends Error {
  constructor(readonly decision: Decision) {
    super(`decision needed: ${decision.key}`);
  }
}

/** The hooks a played week runs with: the real systems, except that the player's decisions come from `answers`. */
export function playerHooks(answers: WeekAnswers, base: SimHooks = DEFAULT_HOOKS): { hooks: SimHooks } {
  const hooks: SimHooks = {
    ...base,
    recoveryDecision: (input) => {
      const proposal = base.recoveryDecision(input);
      const key = recoveryKey(input.incident);
      const a = answers.recoveries?.[key];
      if (!a) throw new NeedDecision({ kind: 'recovery', key, view: input.view, incident: input.incident, items: input.items, proposal });
      return a;
    },
    renewalDecision: (input) => {
      const proposal = base.renewalDecision ? base.renewalDecision(input) : renewalPolicy(input.view, input.situation, input.constants);
      const key = renewalKey(input.situation);
      const a = answers.renewals?.[key];
      // His last price (D253) is answered on the same letter: the offer stays, with the word on it.
      const said = input.situation.last ? (a?.kind === 'counter' ? a.last : undefined) : a;
      if (!said) throw new NeedDecision({ kind: 'renewal', key, view: input.view, situation: input.situation, proposal });
      return said === 'pay' ? { kind: 'accept' } : said === 'let_go' ? { kind: 'let_go' } : said;
    },
    ownerDecisions: (input) => {
      // A raise mid-term is the player's to give (D163): the office proposes none, so a played or delegated run keeps
      // its deals, Road's authored renewal among them, until the player raises someone. The AI owner's runs raise.
      const { raises: _raises, ...proposal } = base.ownerDecisions(input);
      if (!answers.owner) throw new NeedDecision({ kind: 'owner', key: 'owner', view: input.view, proposal });
      return answers.owner;
    },
    bookCards: (input) => {
      // Always drawn, so the ai stream advances the same way. Under a style the draws are recorded (passed through
      // unchanged), so the usual cards can be booked again on them.
      const rec = !answers.cards && (input.view.style || input.view.rosterStyle) ? new RngRecorder(input.rng) : null;
      const proposal = base.bookCards(rec ? { ...input, rng: rec } : input);
      if (!answers.cards) {
        // The booker's proposal is checked against the week's rules before it is offered: if it breaks them, that's a
        // simulation fault, not the player's (I114, I116).
        // A proposal that is well formed but breaks a rule is still offered with the fault (I245), so a failed proposal
        // never takes the player's own booking controls away; a malformed one has no cards to offer.
        let fault: string | undefined;
        try { input.check?.(proposal); } catch (e) {
          if (!(e instanceof DecisionRejected)) throw e;
          if (!wellFormed(proposal)) throw new ProposalFault(`the booker proposed cards the rules don't allow: ${e.message}`);
          fault = e.message.replace(/^tick: /, '');
        }
        const { notes, lean, ...cards } = proposal;
        const usual = rec && notes ? greedyBooker({ ...input.view, style: undefined, rosterStyle: undefined }, input.constants, new RngReplay(rec.log), input.check) : undefined;
        throw new NeedDecision({ kind: 'cards', key: 'cards', view: input.view, proposal: cards, ...(notes ? { notes } : {}), ...(lean ? { lean } : {}), ...(usual ? { usual } : {}), ...(fault ? { fault } : {}) });
      }
      // A premise follows its pair (D178): rebooking a pairing away drops its premise rather than refusing the cards.
      return keptPremises(answers.cards);
    },
    chooseBroadcast: (input) => {
      // A network's hour (D197) holds two bouts, so the booker proposes its second too.
      const bouts = input.tv.network?.slot.bouts ?? 1;
      const proposal = base.chooseBroadcast?.(input) ?? bookerBroadcast(input.card, input.frozen, input.protect, bouts);
      if (!answers.broadcast) {
        const talk = Object.fromEntries([...new Set(input.card.matches.flatMap((m) => [...m.wrestlers]))].map((id) => [id, talkOf(input.frozen, id)]));
        throw new NeedDecision({ kind: 'broadcast', key: 'broadcast', card: input.card, tv: input.tv, proposal, talk });
      }
      // The booker's own pick, kept, airs as his (the episode records who chose it).
      const own = answers.broadcast, his = bookerBroadcast(input.card, input.frozen, input.protect, bouts);
      return own.matchId === his.matchId && own.interview === his.interview && (own.second ?? null) === (his.second ?? null) && !base.chooseBroadcast ? null : own;
    },
    chooseAir: (input) => {
      const proposal = base.chooseAir?.(input) ?? input.proposal;
      if (!answers.air) {
        throw new NeedDecision({ kind: 'air', key: 'broadcast', card: input.context.card, tv: input.context.tv, offers: input.offers, proposal, why: input.why });
      }
      const own = answers.air;
      return own.reason === proposal.reason && own.option === proposal.option && !base.chooseAir ? null : own;
    },
    answerMoment: (input) => {
      const proposal = base.answerMoment?.(input) ?? input.proposal;
      if (!answers.air?.moment) throw new NeedDecision({ kind: 'moment', key: 'moment', id: input.id, offer: input.offer, option: input.option, lean: input.lean, proposal });
      return answers.air.moment;
    },
    refusalResponse: (input) => {
      const proposal = base.refusalResponse(input);
      const key = refusalKey(input.situation);
      const a = answers.refusals?.[key];
      if (!a) throw new NeedDecision({ kind: 'refusal', key, view: input.view, situation: input.situation, proposal });
      return a;
    },
  };
  return { hooks };
}

/**
 * Plays the world's next week with the player's answers so far. Returns the next decision the player owes, an answer
 * the engine rejected (with the key it belongs to, so the player can change it), or the finished week.
 */
export function stepWeek(world: World, c: Constants, answers: WeekAnswers, base: SimHooks = DEFAULT_HOOKS): StepResult {
  const { hooks } = playerHooks(answers, base);
  try {
    return { kind: 'done', result: tick(world, { constants: c, hooks }) };
  } catch (e) {
    if (e instanceof NeedDecision) return { kind: 'decision', decision: e.decision };
    if (e instanceof DecisionRejected) return { kind: 'invalid', key: e.key, message: e.message };
    return { kind: 'error', message: e instanceof Error ? e.message : String(e) };
  }
}

/** A renewal's answer with a decision's proposal on it: a word on his last price goes on the offer it answers. */
export function answerTo(before: RenewalAnswer | undefined, d: Extract<Decision, { kind: 'renewal' }>, answer: RenewalAnswer = d.proposal): RenewalAnswer {
  return d.situation.last && before?.kind === 'counter' && answer.kind !== 'counter' ? { ...before, last: answer.kind === 'accept' ? 'pay' : 'let_go' } : answer;
}

/** Plays a whole week with the AI's proposal for every decision (skip-ahead, E3). */
/** The answers with a decision's proposal taken as it stands (what delegating that decision does). */
export function takeProposal(a: WeekAnswers, d: Decision): WeekAnswers {
  switch (d.kind) {
    case 'owner': return { ...a, owner: d.proposal };
    case 'cards': return { ...a, cards: d.proposal };
    case 'refusal': return { ...a, refusals: { ...a.refusals, [d.key]: d.proposal } };
    case 'recovery': return { ...a, recoveries: { ...a.recoveries, [d.key]: d.proposal } };
    case 'renewal': return { ...a, renewals: { ...a.renewals, [d.key]: answerTo(a.renewals?.[d.key], d) } };
    case 'broadcast': return { ...a, broadcast: d.proposal };
    case 'air': return { ...a, air: d.proposal };
    case 'moment': return { ...a, air: { ...a.air!, moment: d.proposal } };
  }
}

export function autoWeek(world: World, c: Constants, base: SimHooks = DEFAULT_HOOKS): TickResult {
  return tick(world, { constants: c, hooks: base });
}
