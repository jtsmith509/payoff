import { settledValue } from '../rel/settled';
import { BOOKER_SELF_PUSH_GAP, PROMO_AFTER_LOSS_TERM, PROMO_BEFORE_LIFT, focusOf } from '../rel/promos';
import { heatForecast, repeatFor } from './forecast';
import { blowoffReady, weeksToward } from '../rel/repeat';
import { PROMO_FORECAST_STARS } from './promo-forecast';
import type { Constants } from '@payoff/constants';
import { RngRecorder, RngReplay, type RngSource } from '../core/rng';
import { clamp } from '../core/numeric';
import type { Alignment, AllocationShare, Card, CardKind, MatchBooking, SegmentBooking, WeekCards, FeudDeclaration, FeudDrop } from '../model/types';
import { defineEntry } from '../registry/types';
import { calendarWeek, weekNights } from '../sim/calendar';
import { ATTRACTION_APPEAL } from '../sim/attraction';
import { pairKey } from '../rel/relationships';
import { MATCH_MINUTES_MIN, cardMinutes, legalPairCount, positionLabel, sameDivision, showMinutes } from '../sim/card';
import { DRAW_MIN_MINUTES, STIPULATION_RULES } from '../sim/stipulation';
import { crowningBooking } from '../sim/title';
import { alignMult, heatMult, qbasePair } from '../match/quality';
import type { BookerPair, BookerRosterEntry, BookerView } from './view';
import { freeWinner, heldPairs, leanPromos, leanValues, leanedWeek, leansOn, restoreHeld, type BookedWeek, type Lean } from './leaning';
import { boutIdeas, protectedStarsOf, type BoutIdea, type IdeaWhyCode } from './judgment';
import { finishLine, finishesPass, fitFinishes } from './finishes';
import { PREMISE_TITLE, bookerPremise, openPremise, premiseIdea, type PremiseChoice, type PremiseKind, type PremiseSubject, type ProgramPremise } from '../rel/premise';
import { FEUD_SPEAKER_MARGIN, featuredSlots, feudRunsOn, firstSpot, newcomerSpot, promoSpeaker, rosterLift, styleNote, styledOrder } from './style';

/**
 * The M1a greedy booker (spec §7.2), a pure function of its view (brief §3.9).
 *
 * Each week [overrides O59–O63]:
 * Every pairing stays within a division (D144): `sameDivision`, the rule the tick validates.
 *
 *  1. Programs: keep the running programs among available wrestlers (best estimated heat first, at most
 *     PROGRAMS_MAX, nobody in two); drop any that reached MAX_RUN unless it blows off this week; start new ones until
 *     PROGRAMS_MIN, choosing disjoint opposite-alignment pairs by estimated heat Base × estimated match value.
 *  2. Fill the card to MAX_CARD_MATCHES (never below MIN_CARD_MATCHES while there are wrestlers) with the
 *     best remaining pairs by estimated match value: opposite alignments first, same-alignment if needed.
 *  3. Order: matches ranked by estimated value × estimated heat; the best is the main event.
 *  4. Finishes and winners (§7.2 Winners, Risk):
 *     - a program blows off at a big show once it has built BLOWOFF_MIN_WEEKS: long time, clean, the
 *       better prospect goes over; otherwise program matches get a protective finish (DQ for the main
 *       event, dirty below);
 *     - other matches are clean; the better prospect (estimated Persona + Storytelling) goes over,
 *       except that a top-3 Star Power wrestler never loses clean outside a blowoff;
 *     - nobody with Do Business < 40 is booked to lose a significant match: swap the winner when that
 *       doesn't put a protected star down clean; otherwise make it a DQ.
 *  5. Segments: each building program gets one segment (heel aimed at face) on the loop card.
 *  6. Allocation: default, except at the tentpole, where the main event and the semi-final (his two
 *     best-valued matches) split the focus, production and hype 50/50 [override O98].
 *  7. Building to December: on the big shows of the TENTPOLE_BUILD_MONTHS months before the tentpole, the
 *     booker saves at most TENTPOLE_SAVED_FEUDS of the hottest feuds that can reach the tentpole without going
 *     stale; the rest blow off on schedule. Saved feuds keep their promos [overrides O98, O100].
 *  8. Lengths: never past the pair's stamina as the booker estimates it [override O100].
 *  9. Running time (D116, I233): the card fits its show. While its bouts and promos run past it, a minute comes off the
 *     longest bout below the main event (the lower one on a tie), then off the main event.
 * Crowd Reading (§8): the booker's value estimates carry forecast noise
 * exp(σ_f × z), σ_f = 0.25 × (1.1 − CrowdReading/100), one `ai` draw per candidate pair.
 */
/** Weeks from `week` to this year's tentpole (0 if it is the tentpole; the next one's if this year's has passed). */
export function weeksToTentpole(week: number): number {
  for (let k = 0; k < 60; k++) if (calendarWeek(week + k).isTentpole) return k;
  return 0;
}

/** The rotate loop (I410): the booker's line for a feud he rests this week, its promo carrying it. */
export const feudRestLine = (a: string, b: string): string => `${a} and ${b} met last week; the feud gets a promo tonight.`;

/** A promo goes to the better talker by the booker's read when the two are this far apart in Talk (D164); closer, the heel. */
export const SPEAKER_MARGIN = 10;

// I467. Only the live proposal carries the evidence behind the booker's lines.
// Keep it off the enumerable card, so answers, saves and replays have their original shape.
const reasons = Symbol('booking reasons');
type Pair = readonly [string, string];
interface BookingReasons {
  readonly skipped: readonly Pair[];
  readonly choices: readonly { pair: Pair; text: string }[];
}
export function bookingReasons(card: Card): BookingReasons {
  return (card as Card & { [reasons]?: BookingReasons })[reasons] ?? { skipped: [], choices: [] };
}

export function greedyBooker(view: BookerView, c: Constants, rng: RngSource, check?: (cards: WeekCards) => void): WeekCards {
  if (!view.leaning) return bookWeek(view, c, rng).cards;
  // Winning over a town (I418): the usual week's draws, replayed for each leaned one, so leaning never moves them.
  const rec = new RngRecorder(rng);
  return leanedWeek(view, c, (lean) => bookWeek(view, c, lean ? new RngReplay(rec.log) : rec, lean), check);
}

/** One booking of the week: as usual, or leaned toward a town (I418), where what he leaves alone goes on first. */
function bookWeek(view: BookerView, c: Constants, rng: RngSource, lean?: Lean): BookedWeek {
  const cal = view.calendar;
  const roster = [...view.roster].sort((a, b) => (a.id < b.id ? -1 : 1));
  const byId = new Map(roster.map((r) => [r.id, r] as const));
  const sigmaF = 0.25 * (1.1 - clamp(view.booker.crowdReading, 0, 100) / 100);

  // Estimated value of every candidate pair (with the booker's forecast noise), drawn in sorted order.
  const value = new Map<string, number>();
  const heatOf = (a: string, b: string) => view.pairs.get(pairKey(a, b))?.estHeat ?? 1;
  for (let i = 0; i < roster.length; i++) {
    for (let j = i + 1; j < roster.length; j++) {
      const x = roster[i]!, y = roster[j]!;
      value.set(pairKey(x.id, y.id), matchValue(x, y, heatOf(x.id, y.id), c) * Math.exp(sigmaF * rng.normal()));
    }
  }
  // A Special Attraction (D164 step 5): his dates are few, so the booker spends one on a big-show week, or when he has
  // no more weeks in his window than dates left; otherwise he's held. On a week he works, the booker leans on him (his
  // pairs' value lifted by ATTRACTION_APPEAL, as the draw forecast reads). The values above are drawn for everyone, so
  // holding him never moves the draws. He never starts a program: he's only in for a few dates.
  const held = heldAttractions(view, c);
  for (const r of roster) {
    if (!r.attraction || held.has(r.id)) continue;
    for (const o of roster) if (o.id !== r.id) { const k = pairKey(r.id, o.id); value.set(k, value.get(k)! * (1 + (r.attraction.appeal ?? ATTRACTION_APPEAL))); }
  }
  // What a recent payoff settled (D187): the rematch is worth less to him while it lasts. After the draws, so it never moves them.
  const costs = new Map<string, number>();
  if (view.settledMemory === true) for (const [k, p] of view.pairs) if (p.settledCost && value.has(k)) {
    costs.set(k, p.settledCost);
    value.set(k, settledValue(value.get(k)!, p.settledCost));
  }
  // The rotate loop (I410): on a weeknight-only week, a pair that met on last week's weeknight card is worth the repeat
  // cost less, and every other pair, on record or never met, the fresh lift more. After the draws, so it never moves
  // them; a big week books as before (its loop and big cards share pairs).
  const rotating = view.repeatRules !== undefined && !cal.isBigShowWeek;
  if (rotating) {
    for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
      const k = pairKey(roster[i]!.id, roster[j]!.id);
      const r = repeatFor(view, roster[i]!.id, roster[j]!.id, 'loop', false);
      if (r) value.set(k, value.get(k)! * r.mult);
    }
  }
  if (lean) leanValues(view, lean, value);
  const val = (a: string, b: string) => value.get(pairKey(a, b)) ?? 0;

  // 1. Programs (shared with the owner's booking assistant, D122/I120).
  // A held attraction's pairing from last week doesn't run on (D164 step 5).
  // A big Saturday sold on the air (I439): the two it named meet in the main event, ahead of anything else he had for them.
  const sold = soldPair(view, held), isSold = (p: { a: string; b: string }) => !!sold && pairKey(p.a, p.b) === pairKey(...sold);
  const programs = runningPrograms(view, c).filter((p) => !held.has(p.a) && !held.has(p.b) && (isSold(p) || !sold?.some((id) => id === p.a || id === p.b)));
  // The bouts a leaned week keeps (I418): a feud he starts there still starts, and the rest go on as plain bouts.
  const kept = lean ? heldPairs(lean) : [];
  for (const [a, b] of kept) if (lean!.starts.has(pairKey(a, b)) && !programs.some((p) => p.a === a && p.b === b)) programs.push({ a, b, weeks: 0, blowoff: false });
  const fixed = [...kept, ...(sold && !kept.some(([a, b]) => isSold({ a, b })) ? [sold] : [])].filter(([a, b]) => !programs.some((p) => pairKey(p.a, p.b) === pairKey(a, b))).map(([a, b]) => ({ a, b, program: false, blowoff: false }));
  const used = new Set<string>([...programs.flatMap((p) => [p.a, p.b]), ...held, ...fixed.flatMap((p) => [p.a, p.b])]);
  // The feuds he rests this week under the rotate loop (I410), by pair key: they get a promo, not a bout.
  let resting: ReadonlySet<string> = new Set();
  const candidates = (opposite: boolean, taken: ReadonlySet<string> = used) => {
    const out: Array<[string, string, number]> = [];
    for (let i = 0; i < roster.length; i++) for (let j = i + 1; j < roster.length; j++) {
      const x = roster[i]!, y = roster[j]!;
      if (taken.has(x.id) || taken.has(y.id)) continue;
      if (resting.has(pairKey(x.id, y.id))) continue;
      if (opposite !== (x.alignment !== y.alignment)) continue;
      // Only within a division (D144). Every pair's value is still drawn above, so one-division worlds draw as before.
      if (!sameDivision(x.division, y.division)) continue;
      out.push([x.id, y.id, val(x.id, y.id)]);
    }
    return out;
  };
  // Under the feud rules (D209) he starts nothing with a wrestler in a feud he isn't dropping, nor with a cooling pair.
  const drops = feudDrops(view, c);
  const dropping = new Set(drops.map((d) => pairKey(d.a, d.b)));
  const inFeud = new Set<string>();
  if (view.feuds) {
    for (const [k, p] of view.pairs) if (p.program && !dropping.has(k)) inFeud.add(p.a).add(p.b);
    // A feud whose partner is out this week isn't among his pairs; its wrestler is still in it (one feud each).
    const freed = new Set(drops.flatMap((d) => [d.a, d.b]));
    for (const id of view.feuding ?? []) if (!freed.has(id)) inFeud.add(id);
  }
  const mayStart = (a: string, b: string) => !view.feuds || (!inFeud.has(a) && !inFeud.has(b) && !view.pairs.get(pairKey(a, b))?.cooling);
  // Observe the actual choice, before taking either wrestler. Every subsequent weight is
  // multiplicative. Count a loss only if removing this cost alone would win the spot outright.
  type Candidate = readonly [string, string, number];
  const skipped: Pair[] = [];
  const observe = (pool: readonly Candidate[], taken: ReadonlySet<string>, chosen: Candidate,
    last: boolean, score: (p: Candidate) => number = p => p[2]) => {
    if (!costs.size) return;
    for (const p of pool) {
      const [a, b] = p;
      if (taken.has(a) || taken.has(b) || (a === chosen[0] && b === chosen[1])) continue;
      if (!last && a !== chosen[0] && a !== chosen[1] && b !== chosen[0] && b !== chosen[1]) continue;
      const cost = costs.get(pairKey(a, b));
      if (cost && score(p) < score(chosen) && score(p) > settledValue(score(chosen), cost)) skipped.push([a, b]);
    }
  };
  const wanted = feudsWanted(view, c);
  if (programs.length < wanted) {
    const starts = candidates(true).filter(([a, b]) => !byId.get(a)!.attraction && !byId.get(b)!.attraction && mayStart(a, b)).map(([a, b, v]) => [a, b, v * (view.pairs.get(pairKey(a, b))?.estBase ?? 1)] as const).sort((p, q) => q[2] - p[2] || (p[0] < q[0] ? -1 : 1));
    for (const pick of starts) {
      const [a, b] = pick;
      if (programs.length >= wanted) break;
      if (used.has(a) || used.has(b)) continue;
      observe(starts, used, pick, programs.length + 1 === wanted);
      programs.push({ a, b, weeks: 0, blowoff: false });
      used.add(a).add(b);
    }
  }

  // Under the premise rules (D178), each program he starts is sold on a premise that fits it strongly, if any (else fairly), the least used one among equal fits (D182).
  const subject = (r: BookerRosterEntry): PremiseSubject => ({ id: r.id, alignment: r.alignment, starPower: r.starPower, careerMatches: r.careerMatches, est: r.est, ...(r.weightLb !== undefined ? { weightLb: r.weightLb } : {}), ...(r.division === 'women' ? { women: true } : {}) });
  const picked: PremiseChoice[] = [];
  const premiseOn = new Map<string, ProgramPremise>();
  if (view.premises) {
    // Among equally good fits he prefers a premise the promotion isn't already running (D182).
    const inUse = new Map<PremiseKind, number>();
    const use = (k: PremiseKind) => inUse.set(k, (inUse.get(k) ?? 0) + 1);
    for (const pr of view.pairs.values()) if (pr.program?.premise) use(pr.program.premise.kind);
    for (const p of programs) {
      const running = view.pairs.get(pairKey(p.a, p.b))?.program;
      if (running?.premise) { premiseOn.set(pairKey(p.a, p.b), running.premise); continue; }
      if (p.weeks !== 0 || running) continue;
      const read = bookerPremise(subject(byId.get(p.a)!), subject(byId.get(p.b)!), inUse, view.premises === 2 ? 2 : 1);
      if (!read) continue;
      use(read.kind);
      const [a, b] = p.a < p.b ? [p.a, p.b] : [p.b, p.a];
      picked.push({ a, b, kind: read.kind });
      premiseOn.set(pairKey(a, b), openPremise(read));
    }
  }

  // 2. Fill the card: a Special Attraction the booker isn't holding goes on first, against his best-valued opponent
  // (across the alignments if he can, D164 step 5), so a date he's spending is never left off. His opponent is someone
  // not in a feud, a stale one included, so a touring date never breaks up a story; anyone, if everyone is feuding.
  const pairs: Array<{ a: string; b: string; program: boolean; blowoff: boolean; waits?: true }> = [];
  const feuding = new Set([...view.pairs.values()].filter((p) => p.program).flatMap((p) => [p.a, p.b]));
  const usedBefore = new Set(used);
  const startLosses = skipped.length;
  /** The card with the given feuds rested (I410): their wrestlers go back in the pool, never against each other. */
  const assemble = (rest: ReadonlySet<string>) => {
    skipped.length = startLosses; // Discard the trial cards in the rotate loop.
    resting = rest;
    const off = new Set(programs.filter((p) => rest.has(pairKey(p.a, p.b))).flatMap((p) => [p.a, p.b]).filter((x) => !fixed.some((p) => p.a === x || p.b === x)));
    used.clear();
    for (const x of usedBefore) if (!off.has(x)) used.add(x);
    pairs.length = 0;
    for (const p of programs) if (!rest.has(pairKey(p.a, p.b))) pairs.push({ ...p, program: true });
    pairs.push(...fixed);
    placeAttractions();
    const filled = fillCard(!!view.rosterStyle);
    const usual = view.rosterStyle ? fillCard(false) : filled;
    for (const p of filled) { pairs.push(p); used.add(p.a).add(p.b); }
    return { filled, usual };
  };
  const placeAttractions = () => { for (const r of roster) {
    if (!r.attraction || used.has(r.id) || pairs.length >= c.MAX_CARD_MATCHES) continue;
    const all = [...candidates(true), ...candidates(false)].filter(([a, b]) => a === r.id || b === r.id);
    const free = all.filter(([a, b]) => !feuding.has(a === r.id ? b : a));
    const opts = free.length ? free : all;
    const best = opts.sort((p, q) => q[2] - p[2] || (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : 1))[0];
    const opposite = opts.filter(([a, b]) => byId.get(a)!.alignment !== byId.get(b)!.alignment)[0] ?? best;
    if (!opposite) continue;
    if (costs.size) {
      const across = ([a, b]: Candidate) => byId.get(a)!.alignment !== byId.get(b)!.alignment;
      observe(opts.filter(p => across(p) === across(opposite)), used, opposite, true);
    }
    pairs.push({ a: opposite[0], b: opposite[1], program: false, blowoff: false });
    used.add(opposite[0]).add(opposite[1]);
  } };
  // The rest of the card, best value first (across the alignments, then within them). The roster philosophy (D158, step
  // 2) weighs the undercard's close calls by experience (`rosterLift`); the usual fill is kept to name what it changed.
  const fillCard = (lifted: boolean) => {
    const taken = new Set(used);
    const out: typeof pairs = [];
    // Develop prospects keeps the credible newcomer's regular spot first (D158, I240), across the alignments if he can.
    // A new man's first spot (D253) comes before it, whatever the philosophy.
    const free = (id: string) => !taken.has(id), open = (opposite: boolean) => candidates(opposite, taken);
    const spot = pairs.length < c.MAX_CARD_MATCHES ? firstSpot(view, free, open) ?? (lifted ? newcomerSpot(view, free, open) : null) : null;
    if (spot) { out.push({ a: spot[0], b: spot[1], program: false, blowoff: false }); taken.add(spot[0]).add(spot[1]); }
    for (const opposite of [true, false]) {
      const weigh = ([a, b, v]: readonly [string, string, number]) => (lifted ? v * rosterLift(view, byId.get(a)!, byId.get(b)!) : v);
      const fill = candidates(opposite, taken).sort((p, q) => weigh(q) - weigh(p) || (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] < q[1] ? -1 : 1));
      for (const pick of fill) {
        const [a, b] = pick;
        if (pairs.length + out.length >= c.MAX_CARD_MATCHES) break;
        if (taken.has(a) || taken.has(b)) continue;
        if (lifted === !!view.rosterStyle) observe(fill, taken, pick, pairs.length + out.length + 1 === c.MAX_CARD_MATCHES, weigh);
        out.push({ a, b, program: false, blowoff: false });
        taken.add(a).add(b);
      }
    }
    return out;
  };
  // The rotate loop (I410): each running feud that met last week, the longest streak first, is weighed together and
  // apart, by the card's total (value × heat, as he orders it, without the program weight); apart only if it rates higher.
  let rest = new Set<string>(lean?.rests);
  let { filled, usual } = assemble(rest);
  if (rotating) {
    const total = () => pairs.reduce((a, p) => a + val(p.a, p.b) * heatOf(p.a, p.b), 0);
    let best = total();
    const tries = programs
      .filter((p) => !p.blowoff && view.pairs.get(pairKey(p.a, p.b))?.program && !(lean && (lean.busy.has(p.a) || lean.busy.has(p.b))))
      .map((p) => ({ k: pairKey(p.a, p.b), streak: repeatFor(view, p.a, p.b, 'loop', false)?.streak ?? 0 }))
      .filter((t) => t.streak > 0)
      .sort((p, q) => q.streak - p.streak || (p.k < q.k ? -1 : 1));
    for (const t of tries) {
      const trial = new Set([...rest, t.k]);
      assemble(trial);
      // A rested feud's promo needs both of them on the card, each in another bout; a card that leaves one off can't rest it.
      const booked = new Set(pairs.flatMap((p) => [p.a, p.b]));
      const both = programs.every((p) => !trial.has(pairKey(p.a, p.b)) || (booked.has(p.a) && booked.has(p.b)));
      const score = total();
      if (both && score > best) { rest = trial; best = score; }
    }
    ({ filled, usual } = assemble(rest));
  }
  const onCard = (x: string) => pairs.some((p) => p.a === x || p.b === x);
  const rested = programs.filter((p) => rest.has(pairKey(p.a, p.b)) && (!lean || (onCard(p.a) && onCard(p.b)))).map((p) => ({ ...p, program: true }));
  const rosterChanged = filled.filter((p) => !usual.some((q) => q.a === p.a && q.b === p.b)).map((p) => [p.a, p.b] as const);

  // 3. Order: best last (main event).
  const score = (p: (typeof pairs)[number]) => val(p.a, p.b) * heatOf(p.a, p.b) * (p.program ? 1.5 : 1);
  const base = [...pairs].sort((p, q) => score(p) - score(q) || (p.a < q.a ? 1 : -1));
  // A visiting star with terms works the Saturday only on a Saturday week (D192): on the loop, his opponent meets the
  // best-valued wrestler left off the card (his division), in his slot; with nobody left, the bout comes off the loop.
  const visitor = (id: string) => !!byId.get(id)!.attraction?.terms;
  const loopBase = cal.isBigShowWeek && base.some((p) => visitor(p.a) || visitor(p.b)) ? (() => {
    const bench = roster.filter((r) => !used.has(r.id) && !r.attraction?.terms).map((r) => r.id);
    const out: typeof pairs = [];
    for (const p of base) {
      if (!visitor(p.a) && !visitor(p.b)) { out.push(p); continue; }
      const stay = visitor(p.a) ? p.b : p.a;
      if (visitor(stay)) continue;
      const sub = bench.filter((id) => sameDivision(byId.get(id)!.division, byId.get(stay)!.division)).sort((x, y) => val(stay, y) - val(stay, x) || (x < y ? -1 : 1))[0];
      if (!sub) continue;
      bench.splice(bench.indexOf(sub), 1);
      out.push({ a: stay < sub ? stay : sub, b: stay < sub ? sub : stay, program: false, blowoff: false });
    }
    return out;
  })() : base;
  /**
   * A card's running order: the philosophy's featured bouts (D158; Balanced keeps the order as it is), then a Special
   * Attraction's date advertised (D164 step 5): his bout goes no lower than third from the top.
   */
  const lift = (p: (typeof pairs)[number]) => rosterLift(view, byId.get(p.a)!, byId.get(p.b)!);
  const orderFor = (kind: CardKind, from: typeof base) => {
    const n = from.length;
    const { order, decided } = styledOrder(view, from, score, kind);
    // The roster philosophy (D158, step 2) orders the undercard's close calls too, below the main event and the featured
    // bouts: Develop prospects moves the newcomer's bout up, Veteran-led a newcomer's down. The bouts it moved are named.
    const moved: Array<readonly [string, string]> = [];
    if (view.rosterStyle) {
      const keep = Math.min(n, Math.max(1, featuredSlots(view, kind)));
      const below = order.slice(0, n - keep);
      const lifted = [...below].sort((p, q) => score(p) * lift(p) - score(q) * lift(q) || (p.a < q.a ? 1 : -1));
      lifted.forEach((p, k) => { if (below[k] !== p && lift(p) !== 1) moved.push([p.a, p.b]); });
      order.splice(0, n - keep, ...lifted);
    }
    const featured = order.findIndex((p) => byId.get(p.a)!.attraction || byId.get(p.b)!.attraction);
    if (featured >= 0 && featured < n - 3) order.splice(n - 3, 0, ...order.splice(featured, 1));
    const promised = kind === 'loop' ? -1 : order.findIndex(isSold);
    if (promised >= 0) order.push(...order.splice(promised, 1));
    // The feud he's saving for December doesn't headline November over one he's settling (I489).
    if (kind !== 'loop' && order[n - 1]?.waits) {
      const top = order.findLastIndex((p) => p.blowoff);
      if (top >= 0) order.push(...order.splice(top, 1));
    }
    return { order, decided, moved };
  };
  // Feud-first's feuds run on past a due blowoff this week (D158), named in the booker's line.
  const extended = programs.filter((p) => p.runsOn).map((p) => [p.a, p.b] as const);

  // Protected stars: the top three by Star Power (public).
  const protectedStars = protectedStarsOf(view);

  const book = (kind: CardKind): { card: Card; note: string | null; why: ReadonlyMap<string, IdeaWhyCode> } => {
    const id = `C${cal.week}-${kind === 'loop' ? 'L' : 'B'}`;
    const from = kind === 'loop' ? loopBase : base;
    const n = from.length;
    const { order, decided, moved } = orderFor(kind, from);
    const speakers: Array<readonly [string, string]> = [];
    // Each bout's job, winner, finish and length: the booker's judgment (D165), shared with the booking assistant.
    const onTrack: Array<readonly [string, string]> = [];
    const chosen: BoutIdea[] = [], open: Array<readonly BoutIdea[]> = [];
    let matches: MatchBooking[] = order.map((p, k) => {
      const blowoff = kind !== 'loop' && p.blowoff;
      const ideas = boutIdeas(view, p.a, p.b, { label: positionLabel(k, n), kind, program: p.program, blowoff }, c, protectedStars);
      // A premise feud is booked to its route where his rules allow (D178); a program's loop week carries its promo.
      const prem = p.program ? premiseOn.get(pairKey(p.a, p.b)) : undefined;
      const pick = prem ? premiseIdea(prem, ideas, blowoff, kind === 'loop') : 0;
      if (pick) onTrack.push([p.a, p.b]);
      const idea = ideas[pick];
      chosen.push(idea);
      open.push(ideas);
      return { id: `${id}-${k + 1}`, wrestlers: [p.a, p.b], plannedWinner: idea.winner, finish: idea.finish, minutes: idea.minutes, ...(blowoff ? { blowoff: true } : {}) };
    });
    let segments: SegmentBooking[] = kind === 'loop'
      ? [...loopBase.filter((p) => p.program && !p.blowoff), ...rested].map((p, k) => {
          const x = byId.get(p.a)!, y = byId.get(p.b)!;
          // The better talker by the booker's read takes the microphone, even a face (D164); when they're close, the heel
          // does, and between two of a side the one with the better Talk. Feud-first decides on a smaller margin (D158).
          const usual = promoSpeaker(x, y, SPEAKER_MARGIN);
          const [talker, target] = view.style === 'feud' ? promoSpeaker(x, y, FEUD_SPEAKER_MARGIN) : usual;
          if (talker.id !== usual[0].id) speakers.push([talker.id, target.id]);
          return { id: `${id}-S${k + 1}`, wrestlerId: talker.id, targetId: target.id };
        })
      : [];
    // The championship (D138): on a big card, the champion's bout is the title match; while it's vacant, the highest
    // bout whose two wrestlers may compete for it is, with a decisive finish so someone wins it.
    if (kind !== 'loop' && view.title && matches.length && (view.title.crowning === undefined || cal.week >= view.title.crowning)) {
      const { id: titleId, holder, eligible } = view.title;
      const ok = (m: MatchBooking) => !eligible || m.wrestlers.every((x) => eligible.includes(x));
      const k = holder === null ? (matches.map((m, j) => (ok(m) ? j : -1)).filter((j) => j >= 0).at(-1) ?? -1) : matches.findIndex((m) => m.wrestlers.includes(holder) && ok(m));
      if (k >= 0) matches[k] = holder === null ? crowningBooking({ ...matches[k]!, title: titleId }) : { ...matches[k]!, title: titleId };
    }
    // For the town (I418): in a bout across the sides that's his to call, his own idea with the side it likes going over.
    const leaning = leansOn(lean, kind) ? lean : undefined;
    if (leaning) {
      const want = leaning.toward.side === undefined ? undefined : leaning.toward.side === 1 ? 'face' : 'heel';
      if (want) matches = matches.map((m, k) => {
        const [a, b] = m.wrestlers.map((x) => byId.get(x)!.alignment);
        if (a === b || byId.get(m.plannedWinner)!.alignment === want || !freeWinner(leaning, kind, m)) return m;
        const idea = open[k]!.find((i) => byId.get(i.winner)!.alignment === want);
        if (!idea) return m;
        chosen[k] = idea;
        const off = onTrack.findIndex((p) => pairKey(...p) === pairKey(...m.wrestlers));
        if (off >= 0) onTrack.splice(off, 1);
        return { ...m, plannedWinner: idea.winner, finish: idea.finish, minutes: idea.minutes };
      });
      matches = restoreHeld(leaning, kind, matches);
    }
    // His finishes habits (D207): draws, falls on the main event, a blowoff's stipulation; a draw the show can't fit goes back.
    const fin = finishesPass(view, kind, matches, chosen, c, view.finishes);
    if (fin.matches !== matches) matches = fitFinishes(leaning ? restoreHeld(leaning, kind, fin.matches) : fin.matches, matches, segments.length, kind, c);
    const reason = (m: MatchBooking): IdeaWhyCode | undefined => { const h = leaning?.held[kind === 'loop' ? 'loop' : 'big'].get(pairKey(...m.wrestlers)); return h ? h.why : fin.why[m.id]; };
    // Under the promo rules (D211): each feud's promo sells the match in the speaker's side's tone, after the pair's bout;
    // and at most one self push, for a top-slot wrestler with no feud who is well behind the others there.
    if (view.promos && kind === 'loop') segments = promoPlan(view, matches, segments, [...loopBase.filter((p) => p.program), ...rested].flatMap((p) => [p.a, p.b]), c);
    if (leaning) segments = leanPromos(view, leaning, kind, matches, segments, (promos) => cardMinutes({ matches: fitToShow(matches, promos, kind, c) }, c) + c.PROMO_MINUTES * promos <= showMinutes(kind, c), view.style === 'feud' ? FEUD_SPEAKER_MARGIN : SPEAKER_MARGIN);
    const card: Card = { id, kind, matches: fitToShow(matches, segments.length, kind, c), ...(segments.length ? { segments } : {}) };
    // Keep each style line with its pair as well as in the card's summary.
    const choices: { pair: Pair; text: string }[] = [];
    const styled = styleNote(view, { featured: decided.map((p) => [p.a, p.b] as const), extended, speakers, roster: [...rosterChanged, ...moved.filter((p) => !rosterChanged.some((q) => q[0] === p[0] && q[1] === p[1]))] }, (pair, text) => choices.push({ pair, text }));
    // His premise lines (D178): what he's selling a feud he starts on (on the loop), and a bout he booked to its route.
    const name = (id: string) => byId.get(id)?.name ?? id;
    const lines = [
      ...(kind === 'loop' ? picked.map((q) => `I'd sell ${name(q.a)} and ${name(q.b)} as ${PREMISE_TITLE[q.kind]}.`) : []),
      ...(kind === 'loop' ? rested.map((p) => feudRestLine(name(p.a), name(p.b))) : []),
      ...(kind !== 'loop' && sold ? [`We sold ${name(sold[0])} against ${name(sold[1])} on the air, so they go on last.`] : []),
      ...onTrack.map(([a, b]) => `I booked ${name(a)} and ${name(b)} to keep ${PREMISE_TITLE[premiseOn.get(pairKey(a, b))!.kind]} on track.`),
      ...matches.filter((m) => reason(m)).map((m) => finishLine(reason(m)!, m, name)),
    ];
    const note = lines.length ? [styled, ...lines].filter(Boolean).join(' ') : styled;
    const bill = kind === 'tentpole' ? { ...card, ...concentrate(n) } : card;
    const passed = skipped.filter(([a, b], i) => !matches.some(m => m.wrestlers.includes(a) && m.wrestlers.includes(b))
      && skipped.findIndex(([x, y]) => x === a && y === b) === i);
    if (choices.length || passed.length) Object.defineProperty(bill, reasons, { value: { choices, skipped: passed } });
    return { card: bill, note, why: new Map(matches.flatMap((m) => { const r = reason(m); return r ? [[pairKey(...m.wrestlers), r] as const] : []; })) };
  };

  // 6. Tentpole concentration: the main event and the semi-final split everything 50/50 [override O98].
  function concentrate(count: number): { allocation?: AllocationShare[] } {
    const share = new Array<number>(count).fill(0);
    if (count >= 2) { share[count - 1] = 0.5; share[count - 2] = 0.5; } else if (count === 1) share[0] = 1;
    return { allocation: share.map((x) => ({ focus: x, production: x, hype: x })) };
  }

  const loop = book('loop');
  const big = cal.isBigShowWeek ? book(cal.isTentpole ? 'tentpole' : 'big') : null;
  const notes = { ...(loop.note ? { loop: loop.note } : {}), ...(big?.note ? { big: big.note } : {}) };
  // Under the feud rules (D209): the programs he started this week are his declared feuds, where he booked them together.
  const cardsOf = [loop.card, ...(big ? [big.card] : [])];
  const together = (a: string, b: string) => cardsOf.some((cd) => cd.matches.some((m) => pairKey(m.wrestlers[0], m.wrestlers[1]) === pairKey(a, b)));
  const declare: FeudDeclaration[] = view.feuds
    ? programs.filter((p) => !view.pairs.get(pairKey(p.a, p.b))?.program && together(p.a, p.b)).map((p) => (p.a < p.b ? { a: p.a, b: p.b, by: 'booker' as const } : { a: p.b, b: p.a, by: 'booker' as const }))
    : [];
  const declaredKeys = new Set(declare.map((d) => pairKey(d.a, d.b)));
  const premises = view.feuds ? picked.filter((p) => declaredKeys.has(pairKey(p.a, p.b)) || view.pairs.get(pairKey(p.a, p.b))?.program) : picked;
  const feuds = declare.length || drops.length ? { feuds: { ...(declare.length ? { declare } : {}), ...(drops.length ? { drop: drops } : {}) } } : {};
  return {
    cards: { loop: loop.card, ...(big ? { big: big.card } : {}), ...(loop.note || big?.note ? { notes } : {}), ...(premises.length ? { premises } : {}), ...feuds },
    why: { loop: loop.why, big: big?.why ?? new Map() },
    started: programs.filter((p) => p.weeks === 0 && !view.pairs.get(pairKey(p.a, p.b))?.program).map((p) => pairKey(p.a, p.b)),
    rested: rested.map((p) => pairKey(p.a, p.b)),
  };
}

/** The tone a wrestler's own side wants (D211): a face gets over, a heel gets heat. */
const sideTone = (side: Alignment): 'over' | 'heat' => (side === 'face' ? 'over' : 'heat');

/**
 * The booker's promos under the promo rules (D211), on his loop card as it stands: each feud's promo sells the match in
 * the speaker's side's tone, after the pair's bout; and at most one self push, before his own bout, for a wrestler in the
 * main event or semi-main with no feud whose Star Power is at least BOOKER_SELF_PUSH_GAP below the mean of the other
 * three there, when the show still fits every bout with one promo more (the furthest behind; the lower ID on a tie).
 */
export function promoPlan(view: BookerView, matches: readonly MatchBooking[], segments: readonly SegmentBooking[], feuding: readonly string[], c: Constants): SegmentBooking[] {
  const side = (x: string) => view.roster.find((r) => r.id === x)?.alignment ?? 'face';
  const boutOf = (x: string) => matches.find((m) => m.wrestlers.includes(x));
  const out: SegmentBooking[] = segments.map((s) => {
    const m = s.targetId === undefined ? undefined : matches.find((x) => x.wrestlers.includes(s.wrestlerId) && x.wrestlers.includes(s.targetId!));
    const seg: SegmentBooking = { ...s, focus: 'match', tone: sideTone(side(s.wrestlerId)), ...(m ? { at: { after: m.id } } : {}) };
    // The promo ends (D218): a feud in the opener opens the show when the spot reads worth more than after the bout. A
    // feud in the main event is already after it: the closing spot.
    if (!view.promoEnds || !m || m !== matches[0]) return seg;
    const w = openingWorth(view, matches, seg, c);
    return w.opening > w.after ? { ...seg, at: { before: m.id } } : seg;
  });
  const topTwo = matches.slice(-2).flatMap((m) => [...m.wrestlers]);
  const sp = (x: string) => view.roster.find((r) => r.id === x)?.starPower ?? 0;
  const speaking = new Set(out.map((s) => s.wrestlerId));
  const behind = topTwo
    .filter((x) => !feuding.includes(x) && !speaking.has(x))
    .map((x) => { const others = topTwo.filter((y) => y !== x); return { x, gap: others.reduce((a, y) => a + sp(y), 0) / others.length - sp(x) }; })
    .filter((o) => o.gap >= BOOKER_SELF_PUSH_GAP)
    .sort((p, q) => q.gap - p.gap || (p.x < q.x ? -1 : 1));
  const who = behind[0]?.x;
  if (who === undefined || topTwo.length < 4) return out;
  const fitted = fitToShow(matches, out.length + 1, 'loop', c);
  if (fitted.reduce((a, m) => a + m.minutes, 0) + c.PROMO_MINUTES * (out.length + 1) > showMinutes('loop', c)) return out;
  const cardId = matches[0]!.id.replace(/-\d+$/, '');
  return [...out, { id: `${cardId}-SP`, wrestlerId: who, focus: 'self', tone: sideTone(side(who)), at: { before: boutOf(who)!.id } }];
}

/**
 * The opening spot against the place after the bout (D218), for a promo by one of the opener's two at the other, each as
 * a share of the bout's match value by the booker's read (`matchValue` is quality × alignment × heat, so a lift on the
 * heat multiplier is that share of it): before the opener, tonight's lift on its heat (PROMO_BEFORE_LIFT) and its rating
 * (the opener's lift); after it, a loser's heat promo's extra heat (PROMO_AFTER_LOSS_TERM) on the pair's heat multiplier
 * after the week, by his heat forecast at an average night's stars. Anything else after the bout reads nothing more, and
 * a drawn bout has no loser, whatever winner it stores.
 */
export function openingWorth(view: BookerView, matches: readonly MatchBooking[], s: SegmentBooking, c: Constants): { opening: number; after: number } {
  const lift = view.promoEnds?.opener ?? 1;
  const opening = PROMO_BEFORE_LIFT * lift - 1;
  const m = matches[0];
  const t = s.targetId;
  const tone = s.tone ?? sideTone(view.roster.find((r) => r.id === s.wrestlerId)?.alignment ?? 'face');
  if (!m || t === undefined || focusOf(s) !== 'match' || tone !== 'heat' || m.finish === 'draw' || m.plannedWinner === s.wrestlerId || !m.wrestlers.includes(s.wrestlerId) || !m.wrestlers.includes(t)) return { opening, after: 0 };
  const nights = weekNights(view.calendar).filter((n) => n.card === 'loop').length;
  const bookings = Array.from({ length: nights }, (_, j) => ({ stars: PROMO_FORECAST_STARS, finish: m.finish === 'draw' ? 'draw' as const : m.finish, blowoff: m.blowoff === true, townId: `town-${j}` }));
  const plain = heatForecast(view, s.wrestlerId, t, bookings, true, c, s.wrestlerId, { term: 1, showUp: 0 });
  const loss = heatForecast(view, s.wrestlerId, t, bookings, true, c, s.wrestlerId, { term: 1 + PROMO_AFTER_LOSS_TERM, showUp: 0 });
  if (!plain || !loss) return { opening, after: 0 };
  return { opening, after: heatMult(loss.after, c) / heatMult(plain.after, c) - 1 };
}

/**
 * The card's bouts fitted to its show's running time (D116, I233): each bout's length is judged on its own (D165), so
 * six long bouts and three promos can run a minute or two past the show. While they do, a minute comes off the longest
 * bout below the main event (the lower one on a tie), and only when every one of those is down to its shortest, off the
 * main event. A bout keeps MATCH_MINUTES_MIN and its stipulation's shortest; a draw keeps its time limit (D207). Bouts that
 * already fit come back unchanged.
 */
export function fitToShow(matches: readonly MatchBooking[], promos: number, kind: CardKind, c: Constants): MatchBooking[] {
  const minutes = matches.map((m) => m.minutes);
  // A draw keeps its time limit (D207), a stipulation its shortest; an old world's draw (none booked by him) DRAW_MIN_MINUTES.
  const floor = (k: number) => { const m = matches[k]!; return m.finish === 'draw' ? Math.max(DRAW_MIN_MINUTES, m.stip ? STIPULATION_RULES[m.stip].minMinutes : 0, m.minutes) : m.stip ? Math.max(MATCH_MINUTES_MIN, STIPULATION_RULES[m.stip].minMinutes) : MATCH_MINUTES_MIN; };
  let over = minutes.reduce((a, b) => a + b, 0) + c.PROMO_MINUTES * promos - showMinutes(kind, c);
  const main = matches.length - 1;
  while (over > 0) {
    let k = -1;
    for (let j = 0; j < main; j++) if (minutes[j]! > floor(j) && (k < 0 || minutes[j]! > minutes[k]!)) k = j;
    if (k < 0 && main >= 0 && minutes[main]! > floor(main)) k = main;
    if (k < 0) break;
    minutes[k]!--;
    over--;
  }
  return matches.map((m, k) => (m.minutes === minutes[k] ? m : { ...m, minutes: minutes[k]! }));
}

/**
 * The Special Attractions the booker holds this week (D164 step 5): on a week without a big show, those with fewer
 * dates left than weeks left in their window. Never so many that the rest can't make the minimum card (I245): the
 * tick counts an attraction in his window as available, so holding him when the rest are one bout short would leave the
 * booker's own cards illegal. He spends the date instead, the attraction with the most dates to spare first.
 */
export function heldAttractions(view: BookerView, c: Pick<Constants, 'MIN_CARD_MATCHES'>): Set<string> {
  const cal = view.calendar;
  const held = new Set<string>();
  if (cal.isBigShowWeek) return held;
  for (const r of view.roster) {
    const att = r.attraction;
    if (att && att.datesLeft !== null && att.datesLeft < att.to - cal.week + 1) held.add(r.id);
  }
  const spare = (id: string) => view.roster.find((r) => r.id === id)!.attraction!.datesLeft ?? 0;
  const order = [...held].sort((a, b) => spare(b) - spare(a) || (a < b ? -1 : 1));
  // On a roster already short of the minimum (a smaller card is legal, §9), holding him costs nothing the rules require.
  const pairsWithout = () => legalPairCount(view.roster.filter((r) => !held.has(r.id)).map((r) => r.division));
  const needed = Math.min(c.MIN_CARD_MATCHES, legalPairCount(view.roster.map((r) => r.division)));
  const fits = () => pairsWithout() >= needed;
  for (const id of order) { if (fits()) break; held.delete(id); }
  return held;
}

/**
 * The running programs the booker keeps this week, hottest first, at most PROGRAMS_MAX and nobody in two, with whether
 * each blows off. Building to December [overrides O98, O100]: on the big shows of the build months, the booker saves at
 * most TENTPOLE_SAVED_FEUDS of the hottest feuds that can still reach the tentpole without going stale (program weeks at
 * the tentpole ≤ MAX_RUN); every other feud due a blowoff gets it on schedule. Saved feuds keep their promos. Draws
 * nothing: the same view always gives the same programs.
 */
export function runningPrograms(view: BookerView, c: Constants): RunningProgram[] {
  const programs = programsOf(view, c, null);
  if (!decemberNear(view, c)) return programs;
  // November's show would settle everything he has: he keeps the hottest for the Classic (I489).
  if (view.calendar.isBigShowWeek) {
    if (!programs.length || !programs.every((p) => p.blowoff)) return programs;
    const heat = (p: RunningProgram) => view.pairs.get(pairKey(p.a, p.b))?.estHeat ?? 0;
    const hottest = programs.reduce((best, p) => (heat(p) > heat(best) ? p : best));
    return programs.map((p) => (p === hottest ? { ...p, blowoff: false, waits: true as const } : p));
  }
  const old = agedForDecember(view, c);
  return old ? programsOf(view, c, old) : programs;
}

/** A feud on his running order: `runsOn`, to the next big show (D158); `waits`, for the Classic when it would have been settled or dropped (I489). */
export interface RunningProgram { a: string; b: string; weeks: number; blowoff: boolean; runsOn?: true; waits?: true }

/** Under the December rules (I489), from November's big show to the week before the Classic: too late for a new feud to be ready. */
const decemberNear = (view: BookerView, c: Constants): boolean => {
  if (!view.decemberRules || view.calendar.isTentpole) return false;
  return weeksToTentpole(view.calendar.week) <= c.BLOWOFF_MIN_WEEKS;
};

/**
 * The one feud past his usual limit he carries from November to the Classic (I489): his hottest, if it can be settled there.
 * The owner's feuds have no such limit, so a hotter one of theirs leaves his to be dropped as usual.
 */
function agedForDecember(view: BookerView, c: Constants): string | null {
  if (!decemberNear(view, c) || view.calendar.isBigShowWeek) return null;
  const division = new Map(view.roster.map((r) => [r.id, r.division] as const)), left = weeksToTentpole(view.calendar.week);
  const [k, p] = [...view.pairs].filter(([, q]) => q.program && division.has(q.a) && division.has(q.b) && sameDivision(division.get(q.a), division.get(q.b))
    && weeksToward(q.program, view.repeatRules, c) + left >= c.BLOWOFF_MIN_WEEKS)
    .sort(([k, q], [l, r]) => r.estHeat - q.estHeat || (k < l ? -1 : 1))[0] ?? [];
  return k && p!.program!.by !== 'owner' && p!.program!.weeks >= c.MAX_RUN ? k : null;
}

/**
 * How many feuds he keeps going this week. Under the December rules (I489) it's one more than usual in the weeks before
 * November's big show, while he runs his usual number and every one would be past MAX_RUN by the Classic. The week of
 * that show is the last that leaves a new feud time: with one feud or none for December, he starts one then.
 */
export function feudsWanted(view: BookerView, c: Constants): number {
  if (!view.decemberRules || view.calendar.isTentpole) return c.PROGRAMS_MIN;
  const left = weeksToTentpole(view.calendar.week);
  if (left >= 2 * c.BLOWOFF_MIN_WEEKS || left < c.BLOWOFF_MIN_WEEKS) return c.PROGRAMS_MIN;
  const running = runningPrograms(view, c);
  if (left === c.BLOWOFF_MIN_WEEKS) return running.filter((p) => !p.blowoff).length < 2 ? running.length + 1 : c.PROGRAMS_MIN;
  return running.length === c.PROGRAMS_MIN && running.every((p) => p.weeks + left > c.MAX_RUN) ? c.PROGRAMS_MIN + 1 : c.PROGRAMS_MIN;
}

/** The feuds he keeps by his usual rules, and `aged`, one he keeps past MAX_RUN for the Classic. */
function programsOf(view: BookerView, c: Constants, aged: string | null): RunningProgram[] {
  const cal = view.calendar;
  const division = new Map(view.roster.map((r) => [r.id, r.division] as const));
  const used = new Set<string>();
  // A feud across divisions (one restored from a cycle 1 save) can't be booked, so it isn't running (D144).
  // Under the feud rules (D209) the owner's feuds come first, run past MAX_RUN, and count toward his cap without being cut by it.
  const owned = (p: BookerPair) => view.feuds === true && p.program?.by === 'owner';
  const running = [...view.pairs.values()]
    .filter((p) => p.program && division.has(p.a) && division.has(p.b) && sameDivision(division.get(p.a), division.get(p.b)))
    .filter((p) => owned(p) || p.program!.weeks < c.MAX_RUN || pairKey(p.a, p.b) === aged || (cal.isBigShowWeek && blowoffReady(p.program, view.repeatRules, c)))
    .sort((p, q) => Number(owned(q)) - Number(owned(p)) || q.estHeat - p.estHeat || (p.a < q.a ? -1 : p.a > q.a ? 1 : p.b < q.b ? -1 : 1));
  const programs: RunningProgram[] = [];
  const building = cal.isBigShowWeek && !cal.isTentpole && cal.month > 12 - c.TENTPOLE_BUILD_MONTHS - 1 && cal.month < 12;
  const toTentpole = building ? weeksToTentpole(cal.week) : 0;
  let saved = 0;
  for (const p of running) {
    // A wrestler can be in two running programs (a substitution starts one); keep the hotter.
    if ((!owned(p) && programs.length >= c.PROGRAMS_MAX) || used.has(p.a) || used.has(p.b)) continue;
    const due = cal.isBigShowWeek && blowoffReady(p.program, view.repeatRules, c);
    const save = due && building && saved < c.TENTPOLE_SAVED_FEUDS && p.program!.weeks + toTentpole <= c.MAX_RUN;
    if (save) saved++;
    // Feud-first (D158): a proven feud runs on to the next big show instead of blowing off, while it stays fresh.
    const runsOn = due && !save && feudRunsOn(view, p, c);
    programs.push({ a: p.a, b: p.b, weeks: p.program!.weeks, blowoff: due && !save && !runsOn, ...(runsOn ? { runsOn: true as const } : {}), ...(pairKey(p.a, p.b) === aged ? { waits: true as const } : {}) });
    used.add(p.a).add(p.b);
  }
  return programs;
}

/** The two a broadcast sold this big Saturday on (I439), if both can work and the rules allow the match. */
function soldPair(view: BookerView, held: ReadonlySet<string>): readonly [string, string] | null {
  if (!view.sold || !view.calendar.isBigShowWeek) return null;
  const [a, b] = [...view.sold].sort().map((id) => view.roster.find((r) => r.id === id && !held.has(id)));
  return a && b && sameDivision(a.division, b.division) ? [a.id, b.id] : null;
}

/**
 * The feuds he drops this week under the feud rules (D209): his own or a grown one past MAX_RUN that isn't due a blowoff
 * at a big show. The owner's are the owner's to drop.
 */
export function feudDrops(view: BookerView, c: Constants): FeudDrop[] {
  if (!view.feuds) return [];
  const cal = view.calendar, aged = agedForDecember(view, c);
  return [...view.pairs.values()]
    .filter((p) => p.program && p.program.by !== 'owner' && p.program.weeks >= c.MAX_RUN && pairKey(p.a, p.b) !== aged && !(cal.isBigShowWeek && blowoffReady(p.program, view.repeatRules, c)))
    .map((p) => ({ a: p.a, b: p.b, by: 'booker' as const }));
}

/** The booker's estimated match value: estimated base quality × alignment × heat (spec §4.3, §4.6), from his estimates only. */
export function matchValue(x: BookerRosterEntry, y: BookerRosterEntry, estHeat: number, c: Constants): number {
  const qb = qbasePair(x.est, y.est);
  const q = (qb[0] + qb[1] + qb[2] + qb[3]) / 4;
  const same = x.alignment === y.alignment;
  const face = x.alignment === 'face' ? x : y, heel = x.alignment === 'heel' ? x : y;
  return q * alignMult(face.est.face * (face.turnShare ?? 1), heel.est.heel * (heel.turnShare ?? 1), same) * heatMult(estHeat, c);
}

// ---- registry ----------------------------------------------------------------

interface BookerCaseInput {
  readonly week: number;
  /** Per wrestler: alignment, Star Power, Do Business, estimated grade level (all grades). */
  readonly roster: ReadonlyArray<readonly [Alignment, number, number, number]>;
  /** Running programs: [index a, index b, weeks, estimated heat]. */
  readonly programs?: ReadonlyArray<readonly [number, number, number, number]>;
}

/** A small booker view for registry cases and tests: wrestlers W10, W11, … */
export function syntheticBookerView(i: BookerCaseInput): BookerView {
  const roster: BookerRosterEntry[] = i.roster.map(([alignment, starPower, doBusiness, g], k) => ({
    id: `W${k + 10}`, name: `W${k + 10}`, alignment, starPower, doBusiness, careerMatches: 2000,
    est: { physicality: g, storytelling: g, persona: g, face: alignment === 'face' ? g : 30, heel: alignment === 'heel' ? g : 30 },
  }));
  const pairs = new Map<string, BookerPair>();
  for (let x = 0; x < roster.length; x++) for (let y = x + 1; y < roster.length; y++) {
    const a = roster[x]!.id, b = roster[y]!.id;
    pairs.set(pairKey(a, b), { a, b, estBase: 1.2, exponent: 0, estHeat: 1, program: null });
  }
  for (const [x, y, weeks, heat] of i.programs ?? []) {
    const a = roster[x]!.id, b = roster[y]!.id;
    pairs.set(pairKey(a, b), { a, b, estBase: 1.2, exponent: Math.log(heat) / Math.log(1.2), estHeat: heat, program: { startWeek: i.week - weeks, weeks } });
  }
  return { calendar: calendarWeek(i.week), roster, pairs, booker: { matchMaking: 50, longTermPlanning: 50, talentEvaluation: 50, crowdReading: 100, lockerRoomMgmt: 50 } };
}

const ZEROS = { normals: new Array<number>(28).fill(0) }; // one draw per pair of 8 wrestlers
const eight: BookerCaseInput['roster'] = [
  ['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55],
  ['face', 5, 60, 50], ['heel', 4, 60, 45], ['face', 3, 60, 40], ['heel', 2, 60, 35],
];
const all = (wc: WeekCards) => [wc.loop, ...(wc.big ? [wc.big] : [])];

export const bookerEntry = defineEntry<BookerCaseInput, WeekCards>({
  id: 'ai.booker',
  specSection: '7.2',
  description: 'The M1a booker: keeps two or three programs going, fills the card with the best matches he thinks he has, protects his top stars, blows programs off at big shows and builds them with segments on the loop, each bout\'s finish following what already happened between the pair (D165).',
  formulaText: [
    'match value (his estimates only) = mean(Q_base phases) × ALIGN_MULT × heat_mult(estimated Heat);  × exp(σ_f × z), σ_f = 0.25 × (1.1 − CrowdReading/100), one `ai` draw per pair',
    'programs: keep the running ones (hottest first, ≤ PROGRAMS_MAX; past MAX_RUN only to blow off); start new opposite-alignment ones to PROGRAMS_MIN by value × estimated Base  [override O59]',
    'fill to MAX_CARD_MATCHES with the best remaining pairs: opposite alignments first, then same-alignment; main event = best value × heat (programs × 1.5)  [override O60]',
    'each bout\'s job (D165), from the pair\'s last three meetings: settle (a blowoff at a big show after BLOWOFF_MIN_WEEKS: clean, +3 min in the main, to the side escaped from, else the better prospect); build (a program: after two protected escapes in a row for one side the other wins, −2 min: clean, dirty in the loop\'s main event, by DQ when held for the Classic; after a clean win the loser steals one back dirty, −1 min; else protected: DQ in the main unless last week was one, dirty below, DQ after a dirty one in a significant bout); over (no program: the better estimated Persona + Storytelling wins clean; a close rematch (gap < 20) goes to last week\'s loser; a gap ≥ 40 is a squash, −3 min)  [overrides O61, O62]',
    'every idea: a top-3 Star Power wrestler never loses clean outside a blowoff (outside a program the star wins instead; in one he loses by DQ); nobody with Do Business < 40 loses a significant match (swap, else DQ)  [override O62]',
    'segments: one per building program on the loop card; the better talker by estimated Talk (≥ SPEAKER_MARGIN ahead) speaks, else the heel aimed at the face, else the better talker (D164);  tentpole: the main event and the semi split the focus, production and hype 50/50  [override O98]',
    'building to December: on the build months\' big shows, save at most TENTPOLE_SAVED_FEUDS of the hottest feuds due a blowoff whose program weeks at the tentpole stay ≤ MAX_RUN (built like any program, the turn by DQ; they keep their promos); the rest blow off  [overrides O98, O100]',
    'minutes = min(planned, ⌊10 + 25 × mean estimated Physicality/100⌋): never past the pair\'s estimated stamina  [override O100]',
    'minutes: t_opt of the slot (loop), +5 on big cards',
    'running time (D116, I233): while Σ minutes + PROMO_MINUTES × promos > the show\'s, −1 min from the longest bout below the main event (the lower on a tie), then from the main event; never below MATCH_MINUTES_MIN or a stipulation\'s shortest; a draw keeps its time limit (D207)',
  ].join('\n'),
  constants: ['PROGRAMS_MIN', 'PROGRAMS_MAX', 'BLOWOFF_MIN_WEEKS', 'TENTPOLE_BUILD_MONTHS', 'TENTPOLE_SAVED_FEUDS', 'MAX_RUN', 'MAX_CARD_MATCHES', 'SHOW_MINUTES_LOOP', 'SHOW_MINUTES_BIG', 'PROMO_MINUTES'],
  compute: (i: BookerCaseInput, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('ai.booker needs an RNG stream');
    return greedyBooker(syntheticBookerView(i), c, rng);
  },
  boundaryCases: [
    {
      input: { week: 2, roster: eight }, rng: ZEROS,
      expected: (o) => !o.big && o.loop.matches.length === 4 && o.loop.matches.every((m) => m.wrestlers.length === 2) && o.loop.matches.filter((m) => m.finish !== 'clean').length === 2 && (o.loop.segments?.length ?? 0) === 2,
      note: 'a loop week with 8 wrestlers: 4 matches, 2 new programs with protective finishes and a segment each',
    },
    {
      input: { week: 2, roster: eight }, rng: ZEROS,
      expected: (o) => o.loop.matches.every((m) => m.plannedWinner === m.wrestlers[0] || m.plannedWinner === m.wrestlers[1]) && new Set(o.loop.matches.flatMap((m) => m.wrestlers)).size === 8,
      note: 'nobody is booked twice; every winner is in his match',
    },
    {
      input: { week: 4, roster: eight, programs: [[0, 1, 5, 1.5]] }, rng: ZEROS,
      expected: (o) => { const m = o.big!.matches.find((x) => x.wrestlers.includes('W10') && x.wrestlers.includes('W11'))!; return m.blowoff === true && m.finish === 'clean'; },
      note: 'a big show blows off a program that has built five weeks: clean finish',
    },
    {
      input: { week: 43, roster: eight, programs: [[0, 1, 5, 1.5]] }, rng: ZEROS,
      expected: (o) => { const m = o.big!.matches.find((x) => x.wrestlers.includes('W10') && x.wrestlers.includes('W11'))!; return m.blowoff === true && m.finish === 'clean'; },
      note: 'October: a five-week feud would be thirteen weeks old by December (stale past MAX_RUN), so it blows off on schedule [override O100]',
    },
    {
      input: { week: 47, roster: eight, programs: [[0, 1, 5, 1.5]] }, rng: ZEROS,
      expected: (o) => {
        const m = o.big!.matches.find((x) => x.wrestlers.includes('W10') && x.wrestlers.includes('W11'))!;
        return !m.blowoff && m.finish !== 'clean' && (o.loop.segments ?? []).some((s) => [s.wrestlerId, s.targetId].includes('W10'));
      },
      note: 'November: a five-week feud reaches December at nine weeks, so it is saved, and keeps its promo on the loop card [override O100]',
    },
    {
      input: { week: 47, roster: eight, programs: [[0, 1, 5, 1.6], [2, 3, 5, 1.5], [4, 5, 7, 1.4]] }, rng: ZEROS,
      expected: (o) => {
        const blown = o.big!.matches.filter((m) => m.blowoff).map((m) => [...m.wrestlers].sort().join('+'));
        return blown.length === 1 && blown[0] === 'W14+W15';
      },
      note: 'at most two feuds are saved (the hottest that can reach December); a seven-week feud would be stale by then and blows off now',
    },
    {
      input: { week: 51, roster: eight, programs: [[0, 1, 9, 1.5]] }, rng: ZEROS,
      expected: (o) => { const m = o.big!.matches.find((x) => x.wrestlers.includes('W10') && x.wrestlers.includes('W11'))!; return m.blowoff === true && m.finish === 'clean'; },
      note: '…and the tentpole blows a saved feud off',
    },
    {
      input: { week: 51, roster: eight, programs: [[0, 1, 5, 1.5]] }, rng: ZEROS,
      expected: (o) => o.big!.kind === 'tentpole' && o.big!.allocation!.map((s) => s.focus).join() === [0, 0, 0.5, 0.5].join(),
      note: 'at the tentpole the main event and the semi split the focus, production and hype 50/50 [override O98]',
    },
    {
      input: { week: 4, roster: eight, programs: [[0, 1, 2, 1.5]] }, rng: ZEROS,
      expected: (o) => all(o).every((cd) => cd.matches.filter((x) => x.wrestlers.includes('W10') && x.wrestlers.includes('W11')).every((x) => !x.blowoff && x.finish !== 'clean')),
      note: 'a program only two weeks old is not blown off yet',
    },
    {
      input: { week: 2, roster: eight.map(([a, sp, , g], k) => [a, sp, k === 1 ? 20 : 60, k === 1 ? 10 : g] as const) }, rng: ZEROS,
      expected: (o) => all(o).every((cd) => cd.matches.filter((m, k) => k === cd.matches.length - 1 && m.wrestlers.includes('W11')).every((m) => m.plannedWinner === 'W11' || m.finish === 'dq')),
      note: 'a Do Business 20 wrestler in the main event is not booked to lose it clean',
    },
    {
      input: { week: 2, roster: eight.map(([a, sp, db, g], k) => [a, sp, db, k === 0 ? 20 : g] as const) }, rng: ZEROS,
      expected: (o) => all(o).every((cd) => cd.matches.filter((m) => m.wrestlers.includes('W10') && m.finish === 'clean' && !m.blowoff).every((m) => m.plannedWinner === 'W10')),
      note: 'the top Star Power wrestler never loses clean, even when the booker rates his work low',
    },
  ],
});
