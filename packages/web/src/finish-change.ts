/** One optional change to Saturday's private order. No match, refusal or payroll is settled here. */
import type { Constants } from '@payoff/constants';
import { DEFAULT_HOOKS, pairKey, protectedStarsOf, reliabilityBand, stepWeek,
  type BookerView, type MatchBooking, type WeekAnswers, type WeekCards, type World } from '@payoff/engine';
import { activePlans, scriptBeats, type FeudScript, type Plan } from './plans';
import { finishReview } from './running-order';

type Check = (cards: WeekCards) => void;

/** Ask for the cards decision, even from Ready. This stops at booking, when the Office's
 * signings and agreements are in effect. Keep the same validator that checks the proposal. */
export function reviewBooking(world: World, answers: WeekAnswers, c: Constants) {
  const { cards: _cards, ...before } = answers;
  let check: Check | undefined;
  const s = stepWeek(world, c, before, { ...DEFAULT_HOOKS, bookCards(input) {
    check = input.check;
    return DEFAULT_HOOKS.bookCards(input);
  } });
  if (!check || s.kind !== 'decision' || s.decision.kind !== 'cards') return null;
  return { view: s.decision.view, proposal: s.decision.proposal, check: check as Check };
}

export interface FinishContext {
  view: BookerView;
  check: Check;
  booker: (m: MatchBooking) => boolean;
  refusals?: WeekAnswers['refusals'];
  plans?: readonly Plan[];
  scripts?: readonly FeudScript[];
}
export interface FinishEdit {
  week: number;
  id: string;
  from: 'dq' | 'dirty';
  /** Only this precise bout may be undone. Other bouts and promos can still be edited. */
  clean: string;
  /** Return to Ready only if the delegated cards are otherwise untouched. */
  ready?: string;
}
type Block = 'locked' | 'script' | 'unavailable' | 'title' | 'protected' | 'refusal' | 'manager' | 'risk' | 'rules';
type Offer = { index: number; cards: WeekCards; edit: FinishEdit; closing: number };

function change(cards: WeekCards, index: number, finish: MatchBooking['finish']): WeekCards {
  const big = cards.big!;
  return { ...cards, big: { ...big, matches: big.matches.map((m, i) => i === index ? { ...m, finish } : m) } };
}

export function undoFinish(cards: WeekCards, edit: FinishEdit, week: number): WeekCards | null {
  if (edit.week !== week || (edit.from !== 'dirty' && edit.from !== 'dq')) return null;
  const index = cards.big?.matches.findIndex(m => m.id === edit.id && m.finish === 'clean' && JSON.stringify(m) === edit.clean) ?? -1;
  return index < 0 ? null : change(cards, index, edit.from);
}

export function finishOffer(cards: WeekCards, ctx: FinishContext, c: Constants): Offer | { reason: Block } | null {
  const matches = cards.big?.matches ?? [], { flag } = finishReview(matches);
  if (!flag) return null;
  const { view } = ctx, week = view.calendar.week, stars = protectedStarsOf(view);
  const roster = new Map(view.roster.map(w => [w.id, w]));
  const scripts = scriptBeats(ctx.scripts ?? [], week);
  const plans = activePlans(ctx.plans ?? [], week);
  const blocked = (m: MatchBooking): Block | null => {
    if (!ctx.booker(m)) return 'locked';
    if (scripts.some(({ script }) => pairKey(...script.who) === pairKey(...m.wrestlers))) return 'script';
    const winner = m.plannedWinner, loser = m.wrestlers.find(id => id !== winner);
    const other = loser && roster.get(loser);
    if (!other || !roster.has(winner)) return 'unavailable';
    // A DQ win cannot crown a champion or take the belt away. A clean win can.
    if (m.title && m.finish === 'dq' && view.title?.holder !== winner) return 'title';
    if (plans.some(p => p.kind === 'protect' && p.who.includes(other.id)) ||
        (!m.blowoff && stars.has(other.id) && !stars.has(winner))) return 'protected';
    if (ctx.refusals?.[`refusal:${m.id}:${other.id}`]) return 'refusal';
    if (other.attraction?.terms && !other.attraction.lossAgreed) return 'manager';
    if (!other.attraction?.terms && reliabilityBand(other.doBusiness, c) === 'trouble') return 'risk';
    return null;
  };
  let reason: Block = 'locked';
  for (let i = flag.at; i < flag.at + flag.length; i++) {
    const m = matches[i]!;
    if (m.finish !== 'dirty' && m.finish !== 'dq') continue;
    const why = blocked(m);
    if (why) { if (reason === 'locked') reason = why; continue; }
    // Only the finish changes. The advertised matches, allocations, payoff terms, scores,
    // calls, stipulations and promo positions are carried through as booked.
    const next = change(cards, i, 'clean');
    try { ctx.check(next); } catch { if (reason === 'locked') reason = 'rules'; continue; }
    const order = next.big!.matches;
    let closing = 0;
    while (order.at(-1 - closing)?.finish === 'dq') closing++;
    return { cards: next, index: i, closing, edit: { week, id: m.id, from: m.finish, clean: JSON.stringify(order[i]) } };
  }
  return { reason };
}
