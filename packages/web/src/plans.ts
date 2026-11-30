/**
 * The owner's pinned plans (D132 K3): a few promises he keeps across weeks, set against each week's cards before they
 * run and settled by what happened after. Pure: no DOM, tested directly.
 *
 * Four kinds, each with the show it runs to (an absolute week, always a big show or the tentpole):
 *  - keep:      a feud isn't ended before that show (ending it at the show is fine);
 *  - end:       a feud ends at that show, not before;
 *  - protect:   a wrestler doesn't lose, through that show;
 *  - clean-win: a wrestler wins clean at least once, by that show.
 */
import type { Card, MatchBooking, WeekCards } from '@payoff/engine';

export type PlanKind = 'keep' | 'end' | 'protect' | 'clean-win';
export const PLAN_KINDS: readonly PlanKind[] = ['keep', 'end', 'protect', 'clean-win'];

export interface Plan {
  id: string;
  kind: PlanKind;
  /** The feud's two wrestlers (keep, end) or the one wrestler (protect, clean-win), by ID. */
  who: string[];
  /** The show it runs to: an absolute week. */
  until: number;
  /** The week it was pinned. */
  made: number;
  /** Set once the plan is settled. */
  result?: { week: number; met: boolean; why: string };
}

/** What a plan needs from the page: names, and whether a pair's feud may be blown off on a card. */
export interface PlanContext {
  name: (id: string) => string;
  /** The pair has a running feud that may be blown off on this card (a big show or the tentpole, built long enough). */
  canBlowoff: (a: string, b: string, card: Card) => boolean;
}

/** A way to keep the plan with one click: edited cards, or (when the feud isn't booked) a pair to book. */
export type PlanFix = { label: string; cards: WeekCards } | { label: string; book: [string, string] };

export interface PlanConflict {
  plan: Plan;
  text: string;
  fix?: PlanFix;
}

export const pairKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
const isPair = (m: MatchBooking, who: readonly string[]) => who.length === 2 && pairKey(m.wrestlers[0], m.wrestlers[1]) === pairKey(who[0]!, who[1]!);
const cardsOf = (c: WeekCards): Array<['loop' | 'big', Card]> => (c.big ? [['big', c.big], ['loop', c.loop]] : [['loop', c.loop]]);
const mapMatches = (c: WeekCards, f: (m: MatchBooking, card: Card) => MatchBooking): WeekCards =>
  ({ ...c, loop: { ...c.loop, matches: c.loop.matches.map((m) => f(m, c.loop)) }, ...(c.big ? { big: { ...c.big, matches: c.big.matches.map((m) => f(m, c.big!)) } } : {}) });

/** Plans still running on `week` (not settled, and the show not past). */
export const activePlans = (plans: readonly Plan[], week: number): Plan[] => plans.filter((p) => !p.result && week <= p.until);

/** A plan in a line: "Keep Hale vs Boyle going until week 48". `show` names its show. */
export function planText(p: Plan, ctx: Pick<PlanContext, 'name'>, show: (week: number) => string): string {
  const [x, y] = p.who.map(ctx.name);
  switch (p.kind) {
    case 'keep': return `Keep ${x} vs ${y} going until ${show(p.until)}`;
    case 'end': return `End ${x} vs ${y} at ${show(p.until)}`;
    case 'protect': return `${x} doesn't lose through ${show(p.until)}`;
    case 'clean-win': return `Give ${x} a clean win by ${show(p.until)}`;
  }
}

/**
 * Where this week's cards break a running plan, each with a one-click fix when there is one. `week` is the week the
 * cards are for (absolute).
 */
export function planConflicts(plans: readonly Plan[], cards: WeekCards, week: number, ctx: PlanContext): PlanConflict[] {
  const out: PlanConflict[] = [];
  const all = cardsOf(cards).flatMap(([, cd]) => cd.matches.map((m) => ({ m, cd })));
  for (const p of activePlans(plans, week)) {
    const [x, y] = p.who.map(ctx.name);
    if (p.kind === 'keep' || p.kind === 'end') {
      const ends = all.filter(({ m }) => isPair(m, p.who) && m.blowoff);
      const keepOn = (label: string): PlanFix => ({ label, cards: mapMatches(cards, (m) => (isPair(m, p.who) && m.blowoff ? { ...m, blowoff: false } : m)) });
      if (ends.length && week < p.until) {
        out.push({ plan: p, text: `The card ends ${x} vs ${y} now, before your plan's show.`, fix: keepOn('Keep it going') });
        continue;
      }
      if (p.kind === 'end' && week === p.until && !ends.length) {
        const booked = all.find(({ m, cd }) => isPair(m, p.who) && ctx.canBlowoff(p.who[0]!, p.who[1]!, cd));
        out.push({
          plan: p, text: booked ? `${x} vs ${y} is booked tonight but not as its blowoff.` : `${x} vs ${y} isn't booked to end tonight.`,
          ...(booked
            ? { fix: { label: 'Make it the blowoff', cards: mapMatches(cards, (m) => (m === booked.m ? { ...m, blowoff: true, finish: 'clean' } : m)) } }
            : ctx.canBlowoff(p.who[0]!, p.who[1]!, cards.big ?? cards.loop) ? { fix: { label: 'Book it as the main event', book: [p.who[0]!, p.who[1]!] as [string, string] } } : {}),
        });
      }
      continue;
    }
    const me = p.who[0]!;
    if (p.kind === 'protect') {
      const losses = all.filter(({ m }) => m.wrestlers.includes(me) && m.plannedWinner !== me);
      if (losses.length) {
        const opp = (m: MatchBooking) => ctx.name(m.wrestlers[0] === me ? m.wrestlers[1] : m.wrestlers[0]);
        out.push({ plan: p, text: `${x} is booked to lose to ${losses.map(({ m }) => opp(m)).join(' and ')}.`, fix: { label: `Put ${x} over`, cards: mapMatches(cards, (m) => (m.wrestlers.includes(me) && m.plannedWinner !== me ? { ...m, plannedWinner: me } : m)) } });
      }
      continue;
    }
    // clean-win: only the last show is a problem; until then there's time.
    if (week !== p.until) continue;
    if (all.some(({ m }) => m.plannedWinner === me && m.finish === 'clean')) continue;
    const mine = all.filter(({ m }) => m.wrestlers.includes(me));
    // His biggest booking: on the big card if he's on it, and the highest there (a card's main event is its last match).
    const onBig = mine.filter(({ cd }) => cd === cards.big);
    const best = (onBig.length ? onBig : mine).at(-1);
    out.push({
      plan: p, text: mine.length ? `This is the last show for ${x}'s clean win, and he isn't booked to win clean.` : `This is the last show for ${x}'s clean win, and he isn't booked.`,
      ...(best ? { fix: { label: `Give ${x} the clean win`, cards: mapMatches(cards, (m) => (m === best.m ? { ...m, plannedWinner: me, finish: 'clean', blowoff: m.blowoff ?? false } : m)) } } : {}),
    });
  }
  return out;
}

/** A played match, by wrestler ID, as the plans read it. */
export interface PlayedMatch { a: string; b: string; winner: string | null; finish: string }

/**
 * Settle plans after week `week` ran: `played` is every match of the week, `ended` each feud that ended (by pair), and
 * `onRoster` who is still on the roster. Returns the plans with results set, and those settled this week.
 */
export function settlePlans(plans: readonly Plan[], week: number, played: readonly PlayedMatch[], ended: ReadonlyArray<readonly [string, string]>, onRoster: (id: string) => boolean, ctx: Pick<PlanContext, 'name'>): { plans: Plan[]; settled: Plan[] } {
  const settled: Plan[] = [];
  const next = plans.map((p) => {
    if (p.result || week > p.until || week < p.made) return p;
    const [x, y] = p.who.map(ctx.name);
    const done = (met: boolean, why: string): Plan => { const q = { ...p, result: { week, met, why } }; settled.push(q); return q; };
    const gone = p.who.find((id) => !onRoster(id));
    const isEnded = ended.some(([a, b]) => p.who.length === 2 && pairKey(a, b) === pairKey(p.who[0]!, p.who[1]!));
    if (p.kind === 'keep') {
      if (isEnded && week < p.until) return done(false, `${x} vs ${y} ended early.`);
      if (gone) return done(false, `${ctx.name(gone)} left the roster.`);
      if (week === p.until) return done(true, `${x} vs ${y} kept going to the show.`);
      return p;
    }
    if (p.kind === 'end') {
      if (isEnded) return done(week === p.until, week === p.until ? `${x} vs ${y} ended at the show, as planned.` : `${x} vs ${y} ended early.`);
      if (gone) return done(false, `${ctx.name(gone)} left the roster.`);
      if (week === p.until) return done(false, `${x} vs ${y} didn't end at the show.`);
      return p;
    }
    const me = p.who[0]!;
    const mine = played.filter((m) => m.a === me || m.b === me);
    if (p.kind === 'protect') {
      const loss = mine.find((m) => m.winner !== null && m.winner !== me);
      if (loss) return done(false, `${x} lost to ${ctx.name(loss.winner!)}.`);
      if (gone) return done(false, `${x} left the roster.`);
      if (week === p.until) return done(true, `${x} didn't lose.`);
      return p;
    }
    if (mine.some((m) => m.winner === me && m.finish === 'clean')) return done(true, `${x} won clean.`);
    if (gone) return done(false, `${x} left the roster.`);
    if (week === p.until) return done(false, `${x} didn't get his clean win.`);
    return p;
  });
  return { plans: next, settled };
}

/** A save's plans, kept only if well formed. */
export function validPlans(raw: unknown): raw is Plan[] {
  return Array.isArray(raw) && raw.every((p) => p && typeof p === 'object' && typeof p.id === 'string' && PLAN_KINDS.includes(p.kind)
    && Array.isArray(p.who) && p.who.length === (p.kind === 'keep' || p.kind === 'end' ? 2 : 1) && p.who.every((x: unknown) => typeof x === 'string')
    && Number.isInteger(p.until) && Number.isInteger(p.made)
    && (p.result === undefined || (typeof p.result === 'object' && Number.isInteger(p.result.week) && typeof p.result.met === 'boolean' && typeof p.result.why === 'string')));
}
