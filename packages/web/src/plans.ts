/**
 * The owner's pinned plans (D132 K3): a few promises he keeps across weeks, set against each week's cards before they
 * run and settled by what happened after. The live desk supplies known payoff dates through plan-status.
 *
 * Four kinds, each with the show it runs to (an absolute week, always a big show or the tentpole):
 *  - keep:      a feud isn't ended before that show (ending it at the show is fine);
 *  - end:       a feud ends at that show, not before;
 *  - protect:   a wrestler doesn't lose, through that show;
 *  - clean-win: a wrestler wins clean at least once, by that show.
 */
import { payoffWarning } from './plan-status';
import { minutesFloor, planFits } from './finishes';
import { dateShort, saturdayOf } from './civil';
import { matchesShort } from './repeat-words';
import { FEUD_LAPSE_WEEKS, pronouns, type Card, type MatchBooking, type Pronouns, type RefusalResponse, type WeekCards } from '@payoff/engine';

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
  /** An end plan nominated as the Classic's headline feud (D133 L1): one at a time, tracked toward the Classic. */
  headliner?: boolean;
}

/** What a plan needs from the page: names, whether a pair's feud may be blown off on a card, and who can be booked. */
export interface PlanContext {
  name: (id: string) => string;
  /** A wrestler's words in prose (backlog 34): from the division. Default: the men's, as plans always read. */
  pronouns?: (id: string) => Pronouns;
  /** The pair has a running feud that may be blown off on this card (a big show or the tentpole, built long enough). */
  canBlowoff: (a: string, b: string, card: Card) => boolean;
  /** On the roster this week, as it stands after the Office (a released wrestler can't be booked). Default: everyone. */
  available?: (id: string) => boolean;
  /**
   * Why a wrestler can't work this week, if known (Codex R10): "has left the promotion", "is suspended", "isn't fit to
   * work this week". A plan he's in says so at the Office and the Cards, not as a card that left him off.
   */
  unavailable?: (id: string) => string | null;
  /** The pair has a running feud. Default: yes. A pair that hasn't started has nothing to lose by waiting a week, until it's the last week it can start (D133 L1). */
  running?: (a: string, b: string) => boolean;
  /** Completed weeks a feud needs before it can be blown off (BLOWOFF_MIN_WEEKS). */
  minWeeks?: number;
  /** Completed weeks of the pair's running feud, 0 if none (for a script's blowoff, D135 H). Default: always enough. */
  built?: (a: string, b: string) => number;
  /** Weeknight matches the pair's running feud still needs before a blowoff, under the rotate rules (I410). Default: none. */
  short?: (a: string, b: string) => number;
  /** The feud rules are on (D216): a pair starts its feud only when declared on the cards, not by working together. */
  feudRules?: boolean;
  /**
   * Why the pair can't be declared yet, if either is still in another feud ("A is still feuding with C"), else null. Under
   * the feud rules such a pair gets no start fix (the engine would refuse the declaration): the reason, and the
   * one-click end (`act`, its label), instead. Default: never blocked.
   */
  blocked?: (a: string, b: string) => { why: string; act: string } | null;
}

/** One bout's change, by its match ID, applied to whatever the cards are when the fix is clicked (Codex, I141). */
export interface BoutEdit { id: string; set: Partial<Pick<MatchBooking, 'wrestlers' | 'plannedWinner' | 'finish' | 'minutes' | 'blowoff' | 'stip' | 'falls'>> }
/** A way to keep the plan with one click: edits to named bouts, or (when the feud isn't booked) a pair to book. */
export type PlanFix = { label: string; take: [string, string] } | { label: string; edits: BoutEdit[] } | { label: string; book: [string, string]; /** Start the feud (a loop bout), rather than book its blowoff. */ start?: boolean }
  | { label: string; /** End the owner's feuds that keep this pair's from starting (I498). */ clear: [string, string] }
  | { label: string; /** Move a feud script's blowoff to the next show the feud can reach (D135 H). */ reschedule: string }
  | { label: string; /** Keep this week's booked result and lay out the script's later weeks from it (D209). */ replan: { script: string; week: number; beat: ScriptBeat } }
  | { label: string; /** Take back the answer to this refusal, which changed the finish the plan needs (I501). */ settle: string };

/** Apply a fix's bout edits to the cards as they are now; bouts the edits don't name are left exactly as they are. A field set to undefined comes off. */
export function applyEdits(cards: WeekCards, edits: readonly BoutEdit[]): WeekCards {
  return mapMatches(cards, (m) => { const e = edits.find((x) => x.id === m.id); return e ? Object.fromEntries(Object.entries({ ...m, ...e.set }).filter(([, v]) => v !== undefined)) as unknown as MatchBooking : m; });
}

export interface PlanConflict {
  plan: Plan;
  text: string;
  fix?: PlanFix;
  /** Re-plan from here (D209), or fix only an early payoff when the result is wrong too. */
  alt?: PlanFix;
}

export const pairKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
const isPair = (m: MatchBooking, who: readonly string[]) => who.length === 2 && pairKey(m.wrestlers[0], m.wrestlers[1]) === pairKey(who[0]!, who[1]!);
const cardsOf = (c: WeekCards): Array<['loop' | 'big', Card]> => (c.big ? [['big', c.big], ['loop', c.loop]] : [['loop', c.loop]]);
const mapMatches = (c: WeekCards, f: (m: MatchBooking, card: Card) => MatchBooking): WeekCards =>
  ({ ...c, loop: { ...c.loop, matches: c.loop.matches.map((m) => f(m, c.loop)) }, ...(c.big ? { big: { ...c.big, matches: c.big.matches.map((m) => f(m, c.big!)) } } : {}) });

/** Swap two bouts' pairings and bookings, stipulations included (I446), each keeping its place on the card: the main event's slot gets the other's bout. */
function swapBouts(x: MatchBooking, y: MatchBooking): BoutEdit[] {
  const of = (m: MatchBooking): BoutEdit['set'] => ({ wrestlers: m.wrestlers, plannedWinner: m.plannedWinner, finish: m.finish, minutes: m.minutes, blowoff: m.blowoff === true, stip: m.stip, falls: m.falls });
  return [{ id: x.id, set: of(y) }, { id: y.id, set: of(x) }];
}

/** The stipulation and fall score a bout keeps when a fix gives it this finish: only those that still fit (I446). */
function ruled(m: MatchBooking, finish: MatchBooking['finish'], ends: boolean): BoutEdit['set'] {
  if (!m.stip) return {};
  const { stip, falls } = planFits(m, finish, ends);
  return { stip, falls };
}

/** The cards with these pairs' matches ending no feud (I498): the payoff comes off, and a stipulation only a payoff carries. */
export function withoutPayoff(cards: WeekCards, pairs: ReadonlyArray<{ a: string; b: string }>): WeekCards {
  const edits = cardsOf(cards).flatMap(([, cd]) => cd.matches).filter((m) => m.blowoff && pairs.some((x) => isPair(m, [x.a, x.b]))).map((m) => ({ id: m.id, set: { blowoff: false, ...ruled(m, m.finish, false) } }));
  return edits.length ? applyEdits(cards, edits) : cards;
}

/** Plans still running on `week` (not settled, and the show not past). */
export const activePlans = (plans: readonly Plan[], week: number): Plan[] => plans.filter((p) => !p.result && week <= p.until);

/** A plan in a line: "Keep Hale vs Boyle going until week 48". `show` names its show. */
export function planText(p: Plan, ctx: Pick<PlanContext, 'name'>, show: (week: number) => string): string {
  const [x, y] = p.who.map(ctx.name);
  switch (p.kind) {
    case 'keep': return `Keep ${x} vs ${y} going until ${show(p.until)}`;
    case 'end': return p.headliner ? `Headline ${show(p.until)} with ${x} vs ${y}, ending it there` : `End ${x} vs ${y} at ${show(p.until)}`;
    case 'protect': return `${x} doesn't lose through ${show(p.until)}`;
    case 'clean-win': return `Give ${x} a clean win by ${show(p.until)}`;
  }
}

/** Leaving or gone for good, as a one-wrestler plan reads it; anything else is a week out. */
const DEPARTED = /left|leaving|retired|released|finished/;
/**
 * A plan a wrestler can't work for this week (Codex R10): a feud plan can't be kept, and a wrestler who has left can't be
 * protected or given a win. Known at the Office as well as the Cards.
 */
export function unavailableConflict(p: Plan, ctx: Pick<PlanContext, 'name' | 'unavailable'>, cards?: WeekCards): PlanConflict | null {
  const warning = payoffWarning(p, cards);
  if (warning) return { plan: p, text: warning };
  const out1 = p.who.map((id) => [id, ctx.unavailable?.(id) ?? null] as const).find(([, why]) => why !== null);
  if (!out1 || !(p.who.length === 2 || DEPARTED.test(out1[1]!))) return null;
  const [x, y] = p.who.map(ctx.name);
  return { plan: p, text: p.who.length === 2 ? `${ctx.name(out1[0])} ${out1[1]}, so ${x} and ${y} can't be booked together and this plan can't be kept.` : `${ctx.name(out1[0])} ${out1[1]}, so this plan can't be kept.` };
}
/**
 * Why the headliner's pair can't headline, in the big-date tile's words, or null while it still can: a wrestler who has
 * left ("Hale has left") or is leaving this week ("Hale is leaving"), or both gone ("Hale and Boyle can no longer be
 * booked"). A week out (hurt, suspended, away) is no reason: the plan still stands. The 0.66.0 playtest (proposal A): the
 * tile said "Headliner chosen" over a plan whose wrestler had left. Stopgap: proposal B's plan check replaces this.
 */
/** The wrestlers of a pair who have left or are leaving; a week out (hurt, suspended, away) is not one (final review M4). */
export function departedOf(who: readonly string[], unavailable: (id: string) => string | null): string[] {
  return who.filter((id) => DEPARTED.test(unavailable(id) ?? ''));
}
export function headlinerOut(who: readonly string[], name: (id: string) => string, unavailable: (id: string) => string | null): string | null {
  const gone = who.map((id) => [id, unavailable(id)] as const).filter((x): x is readonly [string, string] => x[1] !== null && DEPARTED.test(x[1]));
  if (!gone.length) return null;
  if (gone.length > 1) return `${who.map(name).join(' and ')} can no longer be booked`;
  const [id, why] = gone[0]!;
  return `${name(id)} ${/^is /.test(why) ? 'is leaving' : 'has left'}`;
}
function earlyPayoff(plan: Plan, week: number, ends: MatchBooking[]): PlanConflict {
  const date = dateShort(saturdayOf(plan.until));
  const text = `This ends it on ${dateShort(saturdayOf(week))}. ` +
    (plan.kind === 'end' ? `The plan pays it off on ${date}.` : `The plan keeps it going until ${date}.`);
  const edits = ends.map(m => ({ id: m.id, set: { blowoff: false, ...ruled(m, m.finish, false) } }));
  return { plan, text, fix: { label: 'Keep it going', edits } };
}

/** A booked match doesn't save a feud the office has marked to drop (I478). Keep is fulfilled on its date. */
export function officeDrop(plan: Plan, cards: WeekCards | null, week: number, ctx: Pick<PlanContext, 'name'>): PlanConflict | null {
  if (plan.kind !== 'end' && !(plan.kind === 'keep' && week < plan.until)) return null;
  const a = plan.who[0]!, b = plan.who[1]!;
  if (!cards?.feuds?.drop?.some(d => d.by === 'booker' && pairKey(d.a, d.b) === pairKey(a, b))) return null;
  return { plan, text: `The office will drop the feud between ${ctx.name(a)} and ${ctx.name(b)} this week.`,
    fix: { label: 'Take it over', take: [a, b] } };
}

/**
 * Where this week's cards break a running plan, each with a one-click fix when there is one. `week` is the week the
 * cards are for (absolute).
 */
export function planConflicts(plans: readonly Plan[], cards: WeekCards, week: number, ctx: PlanContext): PlanConflict[] {
  const out: PlanConflict[] = [];
  const all = cardsOf(cards).flatMap(([, cd]) => cd.matches.map((m) => ({ m, cd })));
  const segs = [cards.loop, cards.big].flatMap((cd) => cd?.segments ?? []);
  const live = activePlans(plans, week);
  const available = ctx.available ?? (() => true);
  const protectedHere = new Set(live.filter((p) => p.kind === 'protect').map((p) => p.who[0]!));
  for (const p of live) {
    const drop = officeDrop(p, cards, week, ctx);
    if (drop) { out.push(drop); continue; }
    const [x, y] = p.who.map(ctx.name);
    const gone = unavailableConflict(p, ctx, cards);
    if (gone) { out.push(gone); continue; }
    if (p.kind === 'keep' || p.kind === 'end') {
      const ends = all.filter(({ m }) => isPair(m, p.who) && m.blowoff);
      // A headliner ends as the big show's main event, its last bout (Codex R8): anywhere lower on the card, it's moved up.
      if (p.headliner && week === p.until && ends.length && cards.big) {
        const main = cards.big.matches.at(-1);
        const there = ends.find(({ cd }) => cd === cards.big);
        if (main && !isPair(main, p.who)) {
          out.push({
            plan: p, text: `${x} vs ${y} is booked to end tonight, but not as the main event.`,
            ...(there ? { fix: { label: 'Make it the main event', edits: swapBouts(there.m, main) } } : {}),
          });
          continue;
        }
      }
      if (ends.length && week < p.until) {
        out.push(earlyPayoff(p, week, ends.map(({ m }) => m)));
        continue;
      }
      // A feud keeps only while the pair works together each week: a match, or a promo one cuts on the other (Codex, I141).
      const worked = all.some(({ m }) => isPair(m, p.who)) || segs.some((g) => g.targetId !== undefined && pairKey(g.wrestlerId, g.targetId) === pairKey(p.who[0]!, p.who[1]!));
      const running = ctx.running ? ctx.running(p.who[0]!, p.who[1]!) : true;
      if (week < p.until && running && !worked) {
        out.push({ plan: p, text: `${x} and ${y} aren't booked together this week, so their feud ends: it keeps only while they have a match or a promo together each week.` });
        continue;
      }
      // Under the feud rules a pair starts only when declared on the cards; before them, working together started it.
      const declared = !!cards.feuds?.declare?.some((d) => pairKey(d.a, d.b) === pairKey(p.who[0]!, p.who[1]!));
      if (week < p.until && !running && !(ctx.feudRules ? declared : worked)) {
        // Not started yet: waiting a week costs nothing until this is the last week it can start and still be ready by its show.
        if (p.kind === 'end' && ctx.minWeeks !== undefined) {
          const last = p.until - ctx.minWeeks, show = p.headliner ? 'the Classic' : 'its show';
          if (week === last) {
            const block = ctx.feudRules ? ctx.blocked?.(p.who[0]!, p.who[1]!) ?? null : null;
            out.push({ plan: p, text: `${x} and ${y} haven't started their feud, and this is the last week it can start: a blowoff needs ${ctx.minWeeks} weeks, so if it doesn't start this week it can't end at ${show}${p.headliner ? ', and the Classic loses its headliner' : ''}.${block ? ` ${block.why}: end that feud first.` : ''}`, ...(block ? { fix: { label: block.act, clear: [p.who[0]!, p.who[1]!] as [string, string] } } : p.who.every(available) ? { fix: { label: 'Book this pairing', book: [p.who[0]!, p.who[1]!] as [string, string], start: true } } : {}) });
          } else if (week > last) {
            out.push({ plan: p, text: `${x} vs ${y} can no longer be ready for ${show}: started now it would have ${p.until - week} of ${ctx.minWeeks} weeks. ${p.headliner ? 'Choose another headliner' : 'Move the blowoff to a later show'}.` });
          }
        }
        continue;
      }
      if (p.kind === 'end' && week === p.until && !ends.length) {
        const booked = all.find(({ m, cd }) => isPair(m, p.who) && ctx.canBlowoff(p.who[0]!, p.who[1]!, cd));
        const canBook = !booked && p.who.every(available) && cards.big !== undefined && ctx.canBlowoff(p.who[0]!, p.who[1]!, cards.big);
        out.push({
          plan: p, text: booked ? `${x} vs ${y} is booked tonight but not as its blowoff.` : `${x} vs ${y} isn't booked to end tonight.`,
          ...(booked ? { fix: { label: 'Make it the blowoff', edits: [{ id: booked.m.id, set: { blowoff: true, finish: 'clean', ...ruled(booked.m, 'clean', true) } }] } }
            : canBook ? { fix: { label: 'Book it as the main event', book: [p.who[0]!, p.who[1]!] as [string, string] } } : {}),
        });
      }
      continue;
    }
    const me = p.who[0]!;
    const oppOf = (m: MatchBooking) => (m.wrestlers[0] === me ? m.wrestlers[1] : m.wrestlers[0]);
    if (p.kind === 'protect') {
      const losses = all.filter(({ m }) => m.wrestlers.includes(me) && m.plannedWinner !== me);
      if (losses.length) {
        // Two protected wrestlers in one bout: say what putting one over costs the other (Codex, I141).
        const opps = [...new Set(losses.map(({ m }) => oppOf(m)))];
        const clash = opps.filter((o) => protectedHere.has(o));
        out.push({
          plan: p, text: `${x} is booked to lose to ${opps.map(ctx.name).join(' and ')}${losses.length > opps.length ? ' on both cards' : ''}.${clash.length ? ` ${clash.map(ctx.name).join(' and ')} ${clash.length === 1 ? 'is' : 'are'} protected too, so one of your plans has to give.` : ''}`,
          fix: { label: clash.length ? `Put ${x} over (${clash.map(ctx.name).join(' and ')} then lose${clash.length === 1 ? 's' : ''})` : `Put ${x} over`, edits: losses.map(({ m }) => ({ id: m.id, set: { plannedWinner: me } })) },
        });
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
    const costs = best && protectedHere.has(oppOf(best.m)) ? ` (${ctx.name(oppOf(best.m))}, protected too, then loses)` : '';
    out.push({
      plan: p, text: `This is the last show for ${x}'s clean win, and ${(ctx.pronouns?.(me) ?? pronouns(undefined)).he} isn't booked${mine.length ? ' to win clean' : ''}.`,
      ...(best ? { fix: { label: `Give ${x} the clean win${costs}`, edits: [{ id: best.m.id, set: { plannedWinner: me, finish: 'clean', ...ruled(best.m, 'clean', best.m.blowoff === true) } }] } } : {}),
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
/** How a feud ended: a blowoff, a week apart (the old rule), or under the feud rules (D209) lapsed, dropped, faded or left. */
export type FeudEndHow = 'blowoff' | 'apart' | 'lapsed' | 'dropped' | 'faded' | 'left';
export const FEUD_END_HOWS: readonly FeudEndHow[] = ['blowoff', 'apart', 'lapsed', 'dropped', 'faded', 'left'];
const NOT_BLOWOFF: readonly string[] = FEUD_END_HOWS.filter((h) => h !== 'blowoff');
/** A week's event as a feud's end, or null: a blowoff, or a program's end by any reason but its blowoff. */
export function feudEndOf(e: { readonly type: string; readonly payload: Readonly<Record<string, unknown>> }): FeudEndHow | null {
  if (e.type === 'blowoff') return 'blowoff';
  return e.type === 'program_end' && NOT_BLOWOFF.includes(String(e.payload.reason)) ? (e.payload.reason as FeudEndHow) : null;
}
/** Why a feud ended without its blowoff, as a clause. */
export function feudEndWhy(how: Exclude<FeudEndHow, 'blowoff'>): string {
  switch (how) {
    case 'apart': return "they weren't booked together";
    case 'lapsed': return `they went ${FEUD_LAPSE_WEEKS} weeks without a match`;
    case 'dropped': return 'it was dropped';
    case 'faded': return 'the heat ran out';
    case 'left': return 'one of them left the roster';
  }
}
/** Said once, the week the headliner's last start goes by (I498), so a plan that can't happen stops asking. Any other feud has a later show to move to. */
const TOO_LATE = "didn't start in time to end at the show.";
/** A pair whose feud isn't running after `week`, with too few weeks left to build it by `until`. False unless the page says both. */
const tooLate = (who: readonly string[], week: number, until: number, ctx: Pick<PlanContext, 'running' | 'minWeeks'>): boolean =>
  ctx.minWeeks !== undefined && ctx.running !== undefined && week >= until - ctx.minWeeks && !ctx.running(who[0]!, who[1]!);
export interface EndedFeud { a: string; b: string; how: FeudEndHow; /** A blowoff booked as a big show's main event (its last bout). */ main?: boolean }
export function settlePlans(plans: readonly Plan[], week: number, played: readonly PlayedMatch[], ended: readonly EndedFeud[], onRoster: (id: string) => boolean, ctx: Pick<PlanContext, 'name' | 'pronouns' | 'running' | 'minWeeks'> & { afterMiss?: (a: string, b: string) => string }): { plans: Plan[]; settled: Plan[] } {
  const settled: Plan[] = [];
  const next = plans.map((p) => {
    if (p.result || week > p.until || week < p.made) return p;
    const [x, y] = p.who.map(ctx.name);
    const done = (met: boolean, why: string): Plan => { const q = { ...p, result: { week, met, why } }; settled.push(q); return q; };
    const gone = p.who.find((id) => !onRoster(id));
    const end = p.who.length === 2 ? ended.find((e) => pairKey(e.a, e.b) === pairKey(p.who[0]!, p.who[1]!)) : undefined;
    const isEnded = end !== undefined;
    if (p.kind === 'keep') {
      if (isEnded && week < p.until) return done(false, end.how === 'apart' ? `${x} vs ${y} ended early, because they weren't booked together.` : end.how === 'blowoff' ? `${x} vs ${y} ended early.` : `${x} vs ${y} ended early: ${feudEndWhy(end.how)}.`);
      if (gone) return done(false, `${ctx.name(gone)} left the roster.`);
      if (week === p.until) return done(true, `${x} vs ${y} kept going to the show.`);
      return p;
    }
    if (p.kind === 'end') {
      // Only a blowoff at the show keeps it: a feud that went cold that week ended, but not as planned (Codex, I141).
      const missed = (line: string) => {
        const next = week === p.until && !gone ? ctx.afterMiss?.(p.who[0]!, p.who[1]!) : undefined;
        return done(false, next ? line + ' ' + next : line);
      };
      if (isEnded && end.how !== 'blowoff') return missed(`${x} vs ${y} ended because ${feudEndWhy(end.how)}, not with a blowoff.`);
      if (isEnded && week === p.until && p.headliner && !end.main) return done(false, `${x} vs ${y} ended at the show, but not as its main event.`);
      if (isEnded) return done(week === p.until, week === p.until ? `${x} vs ${y} ended at the show${p.headliner ? ' as its main event' : ''}, as planned.` : `${x} vs ${y} ended early.`);
      if (gone) return done(false, `${ctx.name(gone)} left the roster.`);
      if (week === p.until) {
        const miss = [x + ' vs ' + y + " didn't end at the show.", x + ' and ' + y + ' missed the payoff.', 'No payoff for ' + x + ' and ' + y + '.'];
        return missed(miss[ctx.afterMiss ? week % 3 : 0]!);
      }
      if (p.headliner && tooLate(p.who, week, p.until, ctx)) return done(false, `${x} vs ${y} ${TOO_LATE}`);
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
    if (week === p.until) return done(false, `${x} didn't get ${(ctx.pronouns?.(me) ?? pronouns(undefined)).his} clean win.`);
    return p;
  });
  return { plans: next, settled };
}

/** A save's plans, kept only if well formed. */
export function validPlans(raw: unknown): raw is Plan[] {
  return Array.isArray(raw) && raw.every((p) => p && typeof p === 'object' && typeof p.id === 'string' && PLAN_KINDS.includes(p.kind)
    && Array.isArray(p.who) && p.who.length === (p.kind === 'keep' || p.kind === 'end' ? 2 : 1) && p.who.every((x: unknown) => typeof x === 'string')
    && Number.isInteger(p.until) && Number.isInteger(p.made) && (p.headliner === undefined || p.headliner === true)
    && (p.result === undefined || (typeof p.result === 'object' && Number.isInteger(p.result.week) && typeof p.result.met === 'boolean' && typeof p.result.why === 'string')));
}

// ---- feud scripts (D134 M2) ----------------------------------------------------------------------------------------

/** One week of a feud script: who wins the pair's bout and how. The script's last week is the blowoff. */
export interface ScriptBeat { winner: string; finish: 'clean' | 'dirty' | 'dq' | 'draw' }
/**
 * A feud laid out week by week (D134 M2): the pairing, the first week it's booked, the show it ends at (a big show or the
 * Classic), and a beat for every week from `start` to `end`. The booker books each week's beat; the show is the blowoff.
 * Its companion End plan (`plan`, id `script-<id>`) carries the ending to the plan check and settlement.
 */
export interface FeudScript {
  id: string;
  who: [string, string];
  start: number;
  end: number;
  /** By absolute week, as a string key (JSON). */
  beats: Record<string, ScriptBeat>;
  /** The Classic's headliner (D133 L1): booked in the main event. */
  headliner?: true;
  /**
   * How the feud develops (D182): the route its weeks were laid out on, the booker's pick or the owner's. Absent on a
   * script laid out before routes (its beats stand as they are).
   */
  route?: 'escape' | 'trade' | 'hold';
  /**
   * Where it stands (D135 H): absent while it runs (active, or paused until `start`); `missed` once a week went unbooked,
   * the feud ended early or a wrestler left, and it books nothing more until it's rescheduled; `completed` once blown off.
   */
  state?: 'missed' | 'completed';
  /** The week it was missed or completed, and why. */
  settled?: { week: number; why: string };
}
const FINISHES = ['clean', 'dirty', 'dq', 'draw'] as const;
const ROUTES: readonly unknown[] = ['escape', 'trade', 'hold'];
/** A script still booking weeks. */
export const scriptActive = (s: FeudScript): boolean => s.state === undefined;

/**
 * A script re-planned from a week (D209): the weeks before it as they were, `week` as it was booked, and the later weeks
 * laid out afresh (`later`, by absolute week); its pairing, start and ending unchanged.
 */
export function replanScript(s: FeudScript, week: number, booked: ScriptBeat, later: Record<string, ScriptBeat>): FeudScript {
  const beats: Record<string, ScriptBeat> = {};
  for (const [k, v] of Object.entries(s.beats)) if (Number(k) < week) beats[k] = v;
  beats[String(week)] = booked;
  for (const [k, v] of Object.entries(later)) if (Number(k) > week) beats[k] = v;
  return { ...s, beats };
}

/** The scripts with a beat in `week`, and whether it's the blowoff. */
export function scriptBeats(scripts: readonly FeudScript[], week: number): Array<{ script: FeudScript; beat: ScriptBeat; blowoff: boolean }> {
  return scripts.filter((s) => scriptActive(s) && week >= s.start && week <= s.end && s.beats[String(week)]).map((s) => ({ script: s, beat: s.beats[String(week)]!, blowoff: week === s.end }));
}

/** A bout booked to a script's beat. The scripted finish always leaves a match that can run (I446): a stipulation that bars it comes off. */
function scriptedBout(m: MatchBooking, beat: ScriptBeat): BoutEdit {
  const minutes = minutesFloor({ finish: beat.finish });
  return { id: m.id, set: { plannedWinner: beat.winner, finish: beat.finish, blowoff: false, ...ruled(m, beat.finish, false), ...(minutes > m.minutes ? { minutes } : {}) } };
}
/**
 * The cards with each script's beat on every bout its pair has before the payoff's week (I498): a big show's card as well
 * as the road's, where the booker had written his own result, or paid the feud off early. Each bout keeps its place, and
 * no bout is added. The same cards when nothing strays.
 */
export function followBeats(cards: WeekCards, beats: ReturnType<typeof scriptBeats>): WeekCards {
  const edits = beats.filter((x) => !x.blowoff).flatMap(({ script, beat }) => cardsOf(cards).flatMap(([, cd]) => cd.matches)
    .filter((m) => isPair(m, script.who) && (m.plannedWinner !== beat.winner || m.finish !== beat.finish || m.blowoff)).map((m) => scriptedBout(m, beat)));
  return edits.length ? applyEdits(cards, edits) : cards;
}

/**
 * Where this week's cards stray from a script's beat before its last week (D134 M2): the pair not booked, or booked with
 * another winner or finish, or ended early. Each with a fix; the last week (the blowoff) is the companion End plan's.
 */
export function scriptConflicts(scripts: readonly FeudScript[], plans: readonly Plan[], cards: WeekCards, week: number, ctx: Pick<PlanContext, 'name' | 'available' | 'unavailable' | 'built' | 'short' | 'minWeeks' | 'feudRules' | 'blocked'>): PlanConflict[] {
  const out: PlanConflict[] = [];
  const all = cardsOf(cards).flatMap(([, cd]) => cd.matches);
  const available = ctx.available ?? (() => true);
  for (const { script, beat, blowoff } of scriptBeats(scripts, week)) {
    const plan = plans.find((p) => p.id === `script-${script.id}` && !p.result);
    if (!plan) continue;
    const [x, y] = script.who.map(ctx.name);
    // Said once, by the plan check (Codex R10): a script whose wrestler can't work adds no second warning.
    if (unavailableConflict(plan, ctx, cards)) continue;
    if (blowoff) {
      // The blowoff needs a running feud built long enough; one that slipped (a missed week restarts it) can't have it yet (D135 H).
      const built = ctx.built ? ctx.built(script.who[0], script.who[1]) : Infinity;
      if (ctx.minWeeks !== undefined && built < ctx.minWeeks) {
        out.push({ plan, text: `${x} vs ${y} has run ${built} week${built === 1 ? '' : 's'}, so it can't be blown off here: a blowoff needs ${ctx.minWeeks}. Move the blowoff to a later show, or run this week without it.`, fix: { label: 'Reschedule the blowoff', reschedule: script.id } });
      } else {
        const need = matchesShort(ctx.short?.(script.who[0], script.who[1]) ?? 0);
        if (need) out.push({ plan, text: `${x} vs ${y} can't be blown off here: the feud ${need} first. Move the blowoff to a later show, or run this week without it.`, fix: { label: 'Reschedule the blowoff', reschedule: script.id } });
      }
      continue;
    }
    const w = ctx.name(beat.winner), l = ctx.name(beat.winner === script.who[0] ? script.who[1] : script.who[0]);
    const said = beat.finish === 'draw' ? `this week's script has ${w} and ${l} go to a draw` : `this week's script has ${w} beat ${l}${beat.finish === 'clean' ? ' clean' : beat.finish === 'dq' ? ' by DQ' : ', dirty'}`;
    const bouts = all.filter((m) => isPair(m, script.who));
    if (!bouts.length) {
      const block = ctx.feudRules ? ctx.blocked?.(script.who[0], script.who[1]) ?? null : null;
      out.push({ plan, text: `${x} and ${y} aren't booked: ${said}.${block ? ` ${block.why}: end that feud first.` : ''}`, ...(block ? { fix: { label: block.act, clear: [script.who[0], script.who[1]] as [string, string] } } : script.who.every(available) ? { fix: { label: 'Book this pairing', book: [script.who[0], script.who[1]] as [string, string], start: true } } : {}) });
      continue;
    }
    // The companion plan gives both dates and offers Keep it going. Only a different result needs the script's fix.
    const stray = (m: MatchBooking) => m.plannedWinner !== beat.winner || m.finish !== beat.finish;
    const booked = bouts.find(stray);
    if (!booked) continue;
    const off = bouts.filter((m) => stray(m) || m.blowoff);
    const ends = bouts.filter(m => m.blowoff);
    const early = ends.length ? earlyPayoff(plan, week, ends) : null;
    const rule = off.map((m) => planFits(m, beat.finish, false).off).find(Boolean);
    const result = `The card strays from the script: ${said}.${rule ? ` Booking that takes off the ${rule}.` : ''}`;
    out.push({ plan, text: early ? `${early.text} ${result}` : result, fix: { label: 'Book it as scripted', edits: off.map((m) => scriptedBout(m, beat)) },
      alt: early ? early.fix : { label: 'Re-plan from here', replan: { script: script.id, week, beat: { winner: booked.plannedWinner, finish: booked.finish } } } });
  }
  return out;
}

/**
 * A week's plan and script conflicts together: where a script says its blowoff can't happen yet (with a reschedule),
 * that explains its End plan's own complaint, which is left out (D135 H).
 */
export function withScriptConflicts(plan: readonly PlanConflict[], script: readonly PlanConflict[]): PlanConflict[] {
  // One commitment, one warning (Codex R10): a script's own warning, with its fix, stands for its End plan's.
  // A script edit can't save a feud the office drops. Check the script again after the takeover.
  const drops = new Set(plan.filter(c => c.fix && 'take' in c.fix).map(c => c.plan.id));
  const beats = script.filter(c => !drops.has(c.plan.id));
  const explained = new Set(beats.map(c => c.plan.id));
  return [...plan.filter(c => !explained.has(c.plan.id)), ...beats];
}

/** A refusal answered by changing the finish: its key (`refusal:BOUT:WRESTLER`), the bout, and who wouldn't lose it. */
export interface ChangedFinish { readonly key: string; readonly bout: string; readonly who: string }
export const changedFinishes = (refusals: Readonly<Record<string, RefusalResponse>> | undefined): ChangedFinish[] =>
  Object.entries(refusals ?? {}).filter(([, r]) => r === 'change_finish').map(([key]) => ({ key, bout: key.split(':')[1] ?? '', who: key.split(':')[2] ?? '' }));
const bookedBout = (cards: WeekCards, id: string): MatchBooking | undefined => cardsOf(cards).flatMap(([, cd]) => cd.matches).find((m) => m.id === id);
const refusedWords = (m: MatchBooking, who: string, name: (id: string) => string): string =>
  `${name(who)} refused to lose${m.finish === 'clean' ? ' clean' : m.finish === 'dq' ? ' by DQ' : ''} to ${name(m.wrestlers[0] === who ? m.wrestlers[1] : m.wrestlers[0])}`;

/**
 * What a changed finish did to the plans (I501, the owner's testing): `found` is where the week that will run breaks one,
 * `before` where the cards as approved already did. A plan only the refusal broke says so, and its fix is to settle the
 * refusal another way: the cards were right, so booking them again brought the same refusal round for ever.
 */
export function refusedConflicts(found: readonly PlanConflict[], before: readonly PlanConflict[], approved: WeekCards, changed: readonly ChangedFinish[], name: (id: string) => string): PlanConflict[] {
  return found.map((c) => {
    if (before.some((b) => b.plan.id === c.plan.id && b.text === c.text)) return c;
    const hit = changed.map((x) => ({ x, m: bookedBout(approved, x.bout) })).find(({ m }) => m && c.plan.who.every((id) => m.wrestlers.includes(id)));
    if (!hit?.m) return c;
    const text = c.text.replace(/^The card strays from the script: this/, 'This');
    return { plan: c.plan, text: `${refusedWords(hit.m, hit.x.who, name)}, so the finish was changed. ${text}`, fix: { label: 'Settle the refusal another way', settle: hit.x.key },
      ...(c.alt && 'replan' in c.alt ? { alt: c.alt } : {}) };
  });
}

/**
 * The storylines that can take a changed finish as it went (I501): before the payoff, that week's beat becomes what ran
 * and every other week stands as it was laid out. A payoff, a clean win or a protected wrestler can't: the owner settles it.
 */
export function refusedStories(scripts: readonly FeudScript[], found: readonly PlanConflict[], name: (id: string) => string): { scripts: FeudScript[]; notes: string[] } {
  const notes: string[] = [];
  return { notes, scripts: scripts.map((s) => {
    const c = found.find((x) => x.fix && 'settle' in x.fix && x.alt && 'replan' in x.alt && x.alt.replan.script === s.id);
    if (!c?.alt || !('replan' in c.alt)) return s;
    const { week, beat } = c.alt.replan;
    notes.push(`${c.text.split(', so the finish was changed.')[0]}, so ${name(beat.winner)} won${beat.finish === 'dq' ? ' by DQ' : ''} instead. The storyline goes on from there.`);
    return { ...s, beats: { ...s.beats, [String(week)]: beat } };
  }) };
}

/**
 * Settle the scripts after week `week` ran (D135 H): one whose pair didn't work together that week, whose feud ended
 * early, or whose wrestler left is `missed`; one blown off in its last week is `completed`, and one that reached its last
 * week without the blowoff is `missed`. Returns the scripts, changed where settled.
 */
export function settleScripts(scripts: readonly FeudScript[], week: number, played: readonly PlayedMatch[], ended: readonly EndedFeud[], onRoster: (id: string) => boolean, ctx: Pick<PlanContext, 'name' | 'running' | 'minWeeks'>, feudRules = false): FeudScript[] {
  return scripts.map((s) => {
    if (!scriptActive(s) || week < s.start || week > s.end) return s;
    const [x, y] = s.who.map(ctx.name);
    const k = pairKey(s.who[0], s.who[1]);
    const end = ended.find((e) => pairKey(e.a, e.b) === k);
    const worked = played.some((m) => pairKey(m.a, m.b) === k);
    const miss = (why: string): FeudScript => ({ ...s, state: 'missed', settled: { week, why } });
    const gone = s.who.find((id) => !onRoster(id));
    // A headliner's script completes only as the main event, as its plan does (Codex R9).
    if (end?.how === 'blowoff' && week === s.end && s.headliner && !end.main) return miss(`${x} vs ${y} was blown off, but not as the main event.`);
    if (end?.how === 'blowoff') return week === s.end ? { ...s, state: 'completed', settled: { week, why: `${x} vs ${y} was blown off, as laid out.` } } : miss(`${x} vs ${y} was blown off early.`);
    if (gone) return miss(`${ctx.name(gone)} left the roster.`);
    if (week === s.end) return miss(`${x} vs ${y} wasn't blown off at its show.`);
    // Under the feud rules (D209) a week apart doesn't end a feud: only the engine's own ending misses the script.
    if (feudRules) return end && end.how !== 'apart' ? miss(`${x} vs ${y} ended: ${feudEndWhy(end.how)}.`)
      : s.headliner && tooLate(s.who, week, s.end, ctx) ? miss(`${x} vs ${y} ${TOO_LATE}`) : s;
    if (end?.how === 'apart' || !worked) return miss(`${x} and ${y} weren't booked together, so the feud stopped.`);
    return s;
  });
}

/** A save's scripts, kept only if well formed. */
export function validScripts(raw: unknown): raw is FeudScript[] {
  return Array.isArray(raw) && raw.every((s) => s && typeof s === 'object' && typeof s.id === 'string'
    && Array.isArray(s.who) && s.who.length === 2 && s.who.every((x: unknown) => typeof x === 'string')
    && Number.isInteger(s.start) && Number.isInteger(s.end) && s.end >= s.start && (s.headliner === undefined || s.headliner === true)
    && (s.state === undefined || s.state === 'missed' || s.state === 'completed') && (s.route === undefined || ROUTES.includes(s.route))
    && (s.settled === undefined || (typeof s.settled === 'object' && Number.isInteger(s.settled.week) && typeof s.settled.why === 'string'))
    && s.beats && typeof s.beats === 'object' && Object.entries(s.beats).every(([k, b]) => Number.isInteger(Number(k)) && b && typeof b === 'object'
      && typeof (b as ScriptBeat).winner === 'string' && s.who.includes((b as ScriptBeat).winner) && FINISHES.includes((b as ScriptBeat).finish)));
}
